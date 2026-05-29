from datetime import datetime
from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity
from .. import db, limiter
from ..middleware.decorators import role_required, approved_required
from ..models.order import Order
from ..models.delivery import Delivery
from ..models.users import User
from ..models.entities import Entity
from ..models.medicine import Medicine
from ..models.kit import Kit
from ..models.inventory import Inventory
from ..models.kit_inventory import KitInventory
from ..models.purchase_request import PurchaseRequest
from ..services.maps_service import find_nearest_sellers
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import (
    log_action,
    ORDER_CREATED_COD,
    ORDER_PAYMENT_SUCCESS,
    ORDER_PAYMENT_FAILED,
)

orders_bp = Blueprint("orders", __name__)


def _jwt_user_id():
    return int(get_jwt_identity())


def _item_name(order):
    if order.item_type == "medicine":
        medicine = db.session.get(Medicine, order.item_id)
        return medicine.name if medicine else f"Medicine #{order.item_id}"
    kit = db.session.get(Kit, order.item_id)
    return kit.kit_name if kit else f"Kit #{order.item_id}"


def _item_unit_price(item_type, item_id):
    if item_type == "medicine":
        inventory = db.session.scalar(db.select(Inventory).where(Inventory.medicine_id == item_id))
        medicine = db.session.get(Medicine, item_id)
        if inventory and medicine and medicine.mrp is not None:
            return float(medicine.mrp)
        return float(medicine.mrp) if medicine and medicine.mrp is not None else 0.0
    kit_inventory = db.session.scalar(db.select(KitInventory).where(KitInventory.kit_id == item_id))
    if kit_inventory and kit_inventory.listed_price is not None:
        return float(kit_inventory.listed_price)
    kit = db.session.get(Kit, item_id)
    return float(kit.price_per_kit) if kit and kit.price_per_kit is not None else 0.0


def _resolve_purchase_request(request_id, buyer_id):
    purchase_request = db.session.get(PurchaseRequest, request_id)
    if not purchase_request or purchase_request.buyer_id != buyer_id:
        return None, error_response("Purchase request not found", "PURCHASE_REQUEST_NOT_FOUND", 404)
    if purchase_request.status != "approved":
        return None, error_response("Purchase request is not approved", "PURCHASE_REQUEST_NOT_APPROVED", 400)

    existing_order = (
        Order.query.filter_by(
            buyer_id=buyer_id,
            item_type=purchase_request.item_type,
            item_id=purchase_request.item_id,
            quantity=purchase_request.quantity_requested,
        )
        .order_by(Order.created_at.desc())
        .first()
    )
    if existing_order and (datetime.utcnow() - existing_order.created_at).total_seconds() < 300:
        return None, error_response("An order has already been created for this request", "DUPLICATE_ORDER", 409)

    return purchase_request, None


def _derive_seller_id(item_type, item_id):
    if item_type == "medicine":
        medicine = db.session.get(Medicine, item_id)
        return medicine.seller_id if medicine else None
    kit = db.session.get(Kit, item_id)
    return kit.seller_id if kit else None


def _inventory_for_seller(item_type, item_id, seller_id):
    if item_type == "medicine":
        medicine = (
            db.session.query(Medicine)
            .filter(Medicine.id == item_id, Medicine.seller_id == seller_id)
            .first()
        )
        inventory = (
            db.session.query(Inventory)
            .filter(Inventory.medicine_id == item_id, Inventory.seller_id == seller_id)
            .first()
        )
        return medicine, inventory

    kit = db.session.query(Kit).filter(Kit.id == item_id, Kit.seller_id == seller_id).first()
    inventory = db.session.query(KitInventory).filter(KitInventory.kit_id == item_id).first()
    if kit and inventory:
        return kit, inventory
    return kit, None


@orders_bp.route("/initiate", methods=["POST"])
@role_required("buyer")
@approved_required
@limiter.limit("30 per hour")
def initiate_order():
    data = request.get_json() or {}
    buyer_id = _jwt_user_id()

    purchase_request = None
    if data.get("purchase_request_id") is not None:
        try:
            purchase_request_id = int(data["purchase_request_id"])
        except (TypeError, ValueError):
            return error_response("Invalid purchase_request_id", "INVALID_PURCHASE_REQUEST_ID", 400)
        purchase_request, err = _resolve_purchase_request(purchase_request_id, buyer_id)
        if err:
            return err
        data = {
            **data,
            "seller_id": _derive_seller_id(purchase_request.item_type, purchase_request.item_id),
            "item_type": purchase_request.item_type,
            "item_id": purchase_request.item_id,
            "quantity": purchase_request.quantity_requested,
        }
    else:
        required_fields = ["seller_id", "item_type", "item_id", "quantity", "delivery_option"]
        if any(data.get(field) is None for field in required_fields):
            return error_response("Missing required fields", "FIELDS_REQUIRED", 400)

    if data.get("item_type") not in ["medicine", "kit"]:
        return error_response("Invalid item_type", "INVALID_ITEM_TYPE", 400)
    if data["delivery_option"] not in ["courier", "self_pickup"]:
        return error_response("Invalid delivery_option", "INVALID_DELIVERY_OPTION", 400)
    buyer_entity = Entity.query.filter_by(user_id=buyer_id).first()
    selected_seller_id = data.get("selected_seller_id")
    seller_distance_km = None
    seller_city = None
    seller_state = None
    seller_candidates = []
    if buyer_entity and buyer_entity.lat is not None and buyer_entity.lng is not None:
        seller_candidates = find_nearest_sellers(
            float(buyer_entity.lat),
            float(buyer_entity.lng),
            data["item_type"],
            int(data["item_id"]),
            limit=5,
        )

    if selected_seller_id is not None:
        try:
            selected_seller_id = int(selected_seller_id)
        except (TypeError, ValueError):
            return error_response("Invalid selected_seller_id", "INVALID_SELLER", 400)
        matching_seller = next((seller for seller in seller_candidates if seller["seller_id"] == selected_seller_id), None)
        if matching_seller:
            data["seller_id"] = matching_seller["seller_id"]
            data["item_id"] = matching_seller["item_id"]
            seller_distance_km = matching_seller["distance_km"]
            seller_city = matching_seller["city"]
            seller_state = matching_seller["state"]
    elif seller_candidates:
        requested_quantity = max(1, int(data["quantity"]))
        matching_seller = next(
            (seller for seller in seller_candidates if int(seller["available_quantity"]) >= requested_quantity),
            None,
        )
        if matching_seller:
            data["seller_id"] = matching_seller["seller_id"]
            data["item_id"] = matching_seller["item_id"]
            seller_distance_km = matching_seller["distance_km"]
            seller_city = matching_seller["city"]
            seller_state = matching_seller["state"]

    if not data.get("seller_id"):
        return error_response("Unable to determine seller for this order", "SELLER_NOT_FOUND", 400)

    seller = db.session.get(User, data["seller_id"])
    if not seller or seller.role != "seller":
        return error_response("Invalid seller", "INVALID_SELLER", 400)

    try:
        quantity = max(1, int(data["quantity"]))
        payment_status = data.get("payment_status", "paid")
        payment_method = data.get("payment_method")
        if payment_method not in {"online", "cod"}:
            payment_method = "online" if payment_status == "paid" else "cod"

        unit_price = _item_unit_price(data["item_type"], data["item_id"])
        total_amount = round(unit_price * quantity, 2)

        order = Order(
            seller_id=data["seller_id"],
            buyer_id=buyer_id,
            item_type=data["item_type"],
            item_id=data["item_id"],
            quantity=quantity,
            delivery_option=data["delivery_option"],
            payment_status=payment_status,
            payment_method=payment_method,
            total_amount=total_amount,
            razorpay_payment_id=(data.get("razorpay_payment_id") or "").strip() or None,
            delivery_status="pending",
        )
        db.session.add(order)
        db.session.flush()

        delivery = Delivery(
            order_id=order.id,
            seller_id=order.seller_id,
            buyer_id=order.buyer_id,
            delivery_option=order.delivery_option,
            status="pending",
        )
        db.session.add(delivery)
        db.session.commit()
        seller_entity = Entity.query.filter_by(user_id=order.seller_id).first()
        seller_city = seller_city or (seller_entity.city if seller_entity else None)
        seller_state = seller_state or (seller_entity.state if seller_entity else None)
        payment_status = order.payment_status or "paid"
        if payment_status == "paid":
            log_action(buyer_id, ORDER_PAYMENT_SUCCESS, "order", order.id, {"delivery_id": delivery.id})
        elif payment_status == "failed":
            log_action(buyer_id, ORDER_PAYMENT_FAILED, "order", order.id, {"delivery_id": delivery.id})
        else:
            log_action(buyer_id, ORDER_CREATED_COD, "order", order.id, {"delivery_id": delivery.id, "payment_status": payment_status})
    except Exception as exc:
        db.session.rollback()
        return error_response(f"Failed to initiate order: {str(exc)}", "TRANSACTION_FAILED", 500)

    return success_response(
        data={
            **order.to_dict(),
            "order": order.to_dict(),
            "delivery": delivery.to_dict(),
            "item_name": _item_name(order),
            "purchase_request_id": purchase_request.id if purchase_request else data.get("purchase_request_id"),
            "seller_distance_km": seller_distance_km,
            "seller_city": seller_city,
            "seller_state": seller_state,
        },
        message="Order initiated successfully",
        status_code=201,
    )


@orders_bp.route("/my", methods=["GET"])
@role_required("buyer")
@approved_required
def get_my_orders():
    buyer_id = _jwt_user_id()
    page = request.args.get("page", 1, type=int)
    per_page = 20

    query = Order.query.filter_by(buyer_id=buyer_id).order_by(Order.created_at.desc())
    paginated = query.paginate(page=page, per_page=per_page, error_out=False)

    items = []
    for order in paginated.items:
        payload = order.to_dict()
        payload["item_name"] = _item_name(order)
        items.append(payload)

    return success_response(
        data={
            "items": items,
            "page": paginated.page,
            "per_page": paginated.per_page,
            "total": paginated.total,
            "pages": paginated.pages,
        }
    )


@orders_bp.route("/<int:order_id>", methods=["GET"])
@role_required("buyer", "seller", "admin")
def get_order_detail(order_id):
    user_id = _jwt_user_id()
    user = db.session.get(User, user_id)
    order = db.session.get(Order, order_id)
    if not order:
        return error_response("Order not found", "ORDER_NOT_FOUND", 404)

    if user.role == "buyer" and order.buyer_id != user_id:
        return error_response("Forbidden", "FORBIDDEN", 403)
    if user.role == "seller" and order.seller_id != user_id:
        return error_response("Forbidden", "FORBIDDEN", 403)

    delivery = Delivery.query.filter_by(order_id=order.id).first()
    payload = order.to_dict()
    payload["item_name"] = _item_name(order)
    payload["delivery"] = delivery.to_dict() if delivery else None

    return success_response(data=payload)
