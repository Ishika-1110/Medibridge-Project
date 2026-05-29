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
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import log_action, DELIVERY_DISPATCHED, DELIVERY_OUT_FOR_DELIVERY

seller_deliveries_bp = Blueprint("seller_deliveries", __name__)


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
    buyer = db.session.get(User, delivery.buyer_id)
    data = delivery.to_dict()
    if order:
        data["order"] = order.to_dict()
        data["item_name"] = _item_name(order)
        data["quantity"] = order.quantity
    if buyer:
        data["buyer_name"] = buyer.name
    return data


@seller_deliveries_bp.route("/deliveries", methods=["GET"])
@role_required("seller")
@approved_required
def list_seller_deliveries():
    seller_id = _jwt_user_id()
    page = request.args.get("page", 1, type=int)
    per_page = 20
    status = request.args.get("status")
    start_date = request.args.get("start_date")
    end_date = request.args.get("end_date")

    query = Delivery.query.filter_by(seller_id=seller_id)
    if status:
        query = query.filter(Delivery.status == status)
    if start_date:
        query = query.filter(Delivery.created_at >= datetime.fromisoformat(start_date))
    if end_date:
        query = query.filter(Delivery.created_at <= datetime.fromisoformat(end_date))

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


@seller_deliveries_bp.route("/deliveries/<int:delivery_id>", methods=["GET"])
@role_required("seller")
@approved_required
def get_seller_delivery_detail(delivery_id):
    seller_id = _jwt_user_id()
    delivery = db.session.get(Delivery, delivery_id)
    if not delivery:
        return error_response("Delivery not found", "DELIVERY_NOT_FOUND", 404)
    if delivery.seller_id != seller_id:
        return error_response("Forbidden", "FORBIDDEN", 403)
    return success_response(data=_delivery_payload(delivery))


@seller_deliveries_bp.route("/deliveries/<int:delivery_id>/dispatch", methods=["POST"])
@role_required("seller")
@approved_required
def dispatch_delivery(delivery_id):
    seller_id = _jwt_user_id()
    delivery = db.session.get(Delivery, delivery_id)
    if not delivery:
        return error_response("Delivery not found", "DELIVERY_NOT_FOUND", 404)
    if delivery.seller_id != seller_id:
        return error_response("Forbidden", "FORBIDDEN", 403)
    if delivery.status != "pending":
        return error_response("Only pending deliveries can be dispatched", "INVALID_DELIVERY_STATE", 400)

    order = db.session.get(Order, delivery.order_id)
    data = request.get_json() or {}
    try:
        delivery.status = "dispatched"
        delivery.dispatched_at = datetime.utcnow()
        delivery.tracking_number = data.get("tracking_number")
        delivery.courier_name = data.get("courier_name")
        delivery.dispatch_note = data.get("dispatch_note")
        order.delivery_status = "dispatched"
        order.seller_notified_dispatch = True
        order.buyer_notified_dispatch = False
        db.session.commit()
        log_action(seller_id, DELIVERY_DISPATCHED, "delivery", delivery.id, {"order_id": order.id})
    except Exception as exc:
        db.session.rollback()
        return error_response(f"Dispatch update failed: {str(exc)}", "TRANSACTION_FAILED", 500)

    return success_response(data=_delivery_payload(delivery), message="Delivery dispatched")


@seller_deliveries_bp.route("/deliveries/<int:delivery_id>/out-for-delivery", methods=["POST"])
@role_required("seller")
@approved_required
def mark_out_for_delivery(delivery_id):
    seller_id = _jwt_user_id()
    delivery = db.session.get(Delivery, delivery_id)
    if not delivery:
        return error_response("Delivery not found", "DELIVERY_NOT_FOUND", 404)
    if delivery.seller_id != seller_id:
        return error_response("Forbidden", "FORBIDDEN", 403)
    if delivery.status != "dispatched":
        return error_response("Only dispatched deliveries can be moved", "INVALID_DELIVERY_STATE", 400)

    order = db.session.get(Order, delivery.order_id)
    try:
        delivery.status = "out_for_delivery"
        delivery.out_for_delivery_at = datetime.utcnow()
        order.delivery_status = "out_for_delivery"
        order.buyer_notified_out_for_delivery = False
        db.session.commit()
        log_action(seller_id, DELIVERY_OUT_FOR_DELIVERY, "delivery", delivery.id, {"order_id": order.id})
    except Exception as exc:
        db.session.rollback()
        return error_response(f"Status update failed: {str(exc)}", "TRANSACTION_FAILED", 500)

    return success_response(data=_delivery_payload(delivery), message="Delivery marked out for delivery")
