from datetime import datetime, timedelta
from .. import db
from ..models.order import Order
from ..models.delivery import Delivery
from ..models.rating import Rating

def check_rating_eligibility(order_id, buyer_id):
    order = db.session.query(Order).filter_by(id=order_id).first()
    if not order:
        return {"eligible": False, "reason": "Order not found"}
        
    if order.buyer_id != buyer_id:
        return {"eligible": False, "reason": "Order does not belong to this buyer"}

    if order.delivery_status != "delivered":
        return {"eligible": False, "reason": "Cannot rate an undelivered order"}

    # Check for existing rating
    existing_rating = db.session.query(Rating).filter_by(order_id=order_id).first()
    if existing_rating:
        return {"eligible": False, "reason": "You have already rated this order"}

    # Check 30-day window
    delivery = db.session.query(Delivery).filter_by(order_id=order_id).first()
    if not delivery or not delivery.delivered_at:
        return {"eligible": False, "reason": "Delivery confirmation missing"}
        
    window_end = delivery.delivered_at + timedelta(days=30)
    if window_end < datetime.utcnow():
        return {
            "eligible": False, 
            "reason": "Rating window has expired. Ratings must be submitted within 30 days of delivery."
        }

    return {"eligible": True}
