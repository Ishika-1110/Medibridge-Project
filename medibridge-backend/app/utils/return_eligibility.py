from datetime import datetime, timedelta
from .. import db
from ..models.order import Order
from ..models.delivery import Delivery
from ..models.return_request import ReturnRequest


def check_return_eligibility(order_id):
    order = db.session.get(Order, order_id)
    if not order:
        return {"eligible": False, "reason": "Order not found"}

    if order.delivery_status != "delivered":
        return {"eligible": False, "reason": "Order has not been delivered yet"}

    existing = db.session.query(ReturnRequest).filter(ReturnRequest.order_id == order.id).first()
    if existing:
        return {"eligible": False, "reason": "A return request already exists for this order"}

    delivery = db.session.query(Delivery).filter(Delivery.order_id == order.id).first()
    delivered_at = delivery.delivered_at if delivery else None
    if not delivered_at:
        return {"eligible": False, "reason": "Order delivery confirmation timestamp is missing"}

    if delivered_at + timedelta(days=7) < datetime.utcnow():
        return {
            "eligible": False,
            "reason": "Return window has expired. Returns must be raised within 7 days of delivery.",
        }

    if order.payment_status not in {"paid"} and not (
        order.payment_method == "cod" and order.delivery_status == "delivered"
    ):
        return {"eligible": False, "reason": "Cannot raise return for unpaid order"}

    return {"eligible": True, "reason": ""}
