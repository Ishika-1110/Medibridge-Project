from datetime import datetime
from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity
from .. import db
from ..middleware.decorators import role_required, approved_required
from ..models.delivery import Delivery
from ..models.order import Order
from ..models.users import User
from ..models.medicine import Medicine
from ..models.kit import Kit
from ..services.inventory_service import process_delivery_confirmation
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import log_action, DELIVERY_CONFIRMED

buyer_deliveries_bp = Blueprint("buyer_deliveries", __name__)


def _jwt_user_id():
    return int(get_jwt_identity())


def _item_name(order):
    if order.item_type == "medicine":
        item = db.session.get(Medicine, order.item_id)
    else:
        item = db.session.get(Kit, order.item_id)
    if not item:
        return f"{order.item_type.title()} #{order.item_id}"
    return item.name if order.item_type == "medicine" else item.kit_name


def _delivery_payload(delivery):
    order = db.session.get(Order, delivery.order_id)
    seller = db.session.get(User, delivery.seller_id)
    data = delivery.to_dict()
    if order:
        data["order"] = order.to_dict()
        data["item_name"] = _item_name(order)
        data["quantity"] = order.quantity
    if seller:
        data["seller_name"] = seller.name
    data["timeline"] = {
        "pending_at": data["created_at"],
        "dispatched_at": data["dispatched_at"],
        "out_for_delivery_at": data["out_for_delivery_at"],
        "delivered_at": data["delivered_at"],
    }
    return data


@buyer_deliveries_bp.route("/deliveries", methods=["GET"])
@role_required("buyer")
@approved_required
def list_buyer_deliveries():
    buyer_id = _jwt_user_id()
    page = request.args.get("page", 1, type=int)
    per_page = 20
    status = request.args.get("status")
    order_id = request.args.get("order_id", type=int)

    query = Delivery.query.filter_by(buyer_id=buyer_id)
    if status:
        query = query.filter(Delivery.status == status)
    if order_id:
        query = query.filter(Delivery.order_id == order_id)

    paginated = query.order_by(Delivery.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return success_response(
        data={
            "items": [_delivery_payload(item) for item in paginated.items],
            "page": paginated.page,
            "per_page": paginated.per_page,
            "total": paginated.total,
            "pages": paginated.pages,
        }
    )


@buyer_deliveries_bp.route("/deliveries/<int:delivery_id>", methods=["GET"])
@role_required("buyer")
@approved_required
def get_buyer_delivery_detail(delivery_id):
    buyer_id = _jwt_user_id()
    delivery = db.session.get(Delivery, delivery_id)
    if not delivery:
        return error_response("Delivery not found", "DELIVERY_NOT_FOUND", 404)
    if delivery.buyer_id != buyer_id:
        return error_response("Forbidden", "FORBIDDEN", 403)
    return success_response(data=_delivery_payload(delivery))


@buyer_deliveries_bp.route("/deliveries/<int:delivery_id>/confirm", methods=["POST"])
@role_required("buyer")
@approved_required
def confirm_delivery(delivery_id):
    buyer_id = _jwt_user_id()
    delivery = db.session.get(Delivery, delivery_id)
    if not delivery:
        return error_response("Delivery not found", "DELIVERY_NOT_FOUND", 404)
    if delivery.buyer_id != buyer_id:
        return error_response("Forbidden", "FORBIDDEN", 403)

    can_confirm = delivery.status == "out_for_delivery" or (
        delivery.delivery_option == "self_pickup" and delivery.status == "dispatched"
    )
    if not can_confirm:
        return error_response("Delivery cannot be confirmed in current state", "INVALID_DELIVERY_STATE", 400)

    order = db.session.get(Order, delivery.order_id)
    try:
        now = datetime.utcnow()
        delivery.status = "delivered"
        delivery.delivered_at = now
        delivery.buyer_confirmed = True
        delivery.buyer_confirmed_at = now
        order.delivery_status = "delivered"
        order.buyer_notified_delivered = False
        ok, code = process_delivery_confirmation(order.id, actor_id=buyer_id)
        if not ok:
            db.session.rollback()
            return error_response("Inventory update failed", code, 400)
        db.session.commit()
        log_action(buyer_id, DELIVERY_CONFIRMED, "delivery", delivery.id, {"order_id": order.id})
    except Exception as exc:
        db.session.rollback()
        return error_response(f"Confirmation failed: {str(exc)}", "TRANSACTION_FAILED", 500)

    return success_response(data=_delivery_payload(delivery), message="Order confirmed! Inventory updated.")


@buyer_deliveries_bp.route("/notifications", methods=["GET"])
@role_required("buyer")
@approved_required
def buyer_notifications():
    buyer_id = _jwt_user_id()
    orders = (
        Order.query.filter_by(buyer_id=buyer_id)
        .filter(
            (Order.buyer_notified_dispatch.is_(False))
            | (Order.buyer_notified_out_for_delivery.is_(False))
            | (Order.buyer_notified_delivered.is_(False))
        )
        .order_by(Order.created_at.desc())
        .all()
    )

    notifications = []
    now_iso = datetime.utcnow().isoformat()
    for order in orders:
        if not order.buyer_notified_dispatch and order.delivery_status in ["dispatched", "out_for_delivery", "delivered"]:
            notifications.append(
                {
                    "order_id": order.id,
                    "message": f"Order #{order.id} has been dispatched.",
                    "type": "dispatch",
                    "created_at": now_iso,
                }
            )
            order.buyer_notified_dispatch = True
        if not order.buyer_notified_out_for_delivery and order.delivery_status in ["out_for_delivery", "delivered"]:
            notifications.append(
                {
                    "order_id": order.id,
                    "message": f"Order #{order.id} is out for delivery.",
                    "type": "out_for_delivery",
                    "created_at": now_iso,
                }
            )
            order.buyer_notified_out_for_delivery = True
        if not order.buyer_notified_delivered and order.delivery_status == "delivered":
            notifications.append(
                {
                    "order_id": order.id,
                    "message": f"Order #{order.id} has been delivered.",
                    "type": "delivered",
                    "created_at": now_iso,
                }
            )
            order.buyer_notified_delivered = True

    db.session.commit()
    return success_response(data={"items": notifications, "count": len(notifications)})
