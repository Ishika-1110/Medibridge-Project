from datetime import datetime
from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity
from .. import db
from ..middleware.decorators import role_required, approved_required
from ..models.order import Order
from ..models.rating import Rating
from ..models.delivery import Delivery
from ..models.seller_trust_score import SellerTrustScore
from ..models.entities import Entity
from ..services.trust_score_service import recalculate_trust_score
from ..utils.rating_eligibility import check_rating_eligibility
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import log_action, RATING_SUBMITTED

buyer_ratings_bp = Blueprint("buyer_ratings", __name__)

@buyer_ratings_bp.route("", methods=["POST"])
@role_required("buyer")
@approved_required
def submit_rating():
    buyer_id = int(get_jwt_identity())
    data = request.get_json(silent=True) or {}
    
    order_id = data.get("order_id")
    score = data.get("score")
    review = (data.get("review") or "").strip()
    
    if order_id is None or score is None:
        return error_response("order_id and score are required", "FIELDS_REQUIRED", 400)
        
    try:
        score = int(score)
        if score < 1 or score > 5:
            return error_response("score must be between 1 and 5", "INVALID_SCORE", 400)
    except ValueError:
        return error_response("score must be an integer", "INVALID_SCORE", 400)
        
    if len(review) > 500:
        return error_response("review cannot exceed 500 characters", "INVALID_REVIEW", 400)
        
    eligibility = check_rating_eligibility(order_id, buyer_id)
    if not eligibility.get("eligible"):
        return error_response(eligibility.get("reason"), "NOT_ELIGIBLE", 400)
        
    order = db.session.query(Order).get(order_id)
    
    # Create rating
    rating = Rating(
        order_id=order_id,
        buyer_id=buyer_id,
        seller_id=order.seller_id,
        score=score,
        review=review if review else None,
        is_visible=True
    )
    db.session.add(rating)
    db.session.commit()
    
    # Recalculate
    updated_trust_score = recalculate_trust_score(order.seller_id)
    
    # Audit log
    log_action(
        buyer_id, 
        RATING_SUBMITTED, 
        "rating", 
        rating.id, 
        {"score": score, "has_review": bool(review)}
    )
    db.session.commit()
    
    return success_response(
        data={
            "rating": rating.to_dict(),
            "updated_trust_score": updated_trust_score.to_dict()
        },
        message="Rating submitted successfully",
        status_code=201
    )


@buyer_ratings_bp.route("", methods=["GET"])
@role_required("buyer")
@approved_required
def list_my_ratings():
    buyer_id = int(get_jwt_identity())
    page = int(request.args.get("page", 1))
    per_page = int(request.args.get("per_page", 20))
    
    query = (
        db.session.query(Rating, Order, Entity)
        .join(Order, Order.id == Rating.order_id)
        .join(Entity, Entity.user_id == Rating.seller_id)
        .filter(Rating.buyer_id == buyer_id)
        .order_by(Rating.created_at.desc())
    )
    
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)
    
    results = []
    for rating, order, entity in pagination.items:
        from ..models.medicine import Medicine
        from ..models.kit import Kit
        item_name = "Unknown"
        if order.item_type == "medicine":
            m = db.session.query(Medicine).get(order.item_id)
            if m: item_name = m.name
        elif order.item_type == "kit":
            k = db.session.query(Kit).get(order.item_id)
            if k: item_name = k.kit_name
            
        payload = rating.to_dict()
        payload["order"] = order.to_dict()
        payload["item_name"] = item_name
        payload["seller_entity_type"] = entity.entity_type
        # Seller Trust Score at current time (mocking "at time of rating" for simplicity)
        ts = db.session.query(SellerTrustScore).filter_by(seller_id=rating.seller_id).first()
        payload["current_trust_level"] = ts.trust_level if ts else 'unrated'
        
        results.append(payload)
        
    return success_response(data={
        "ratings": results,
        "total": pagination.total,
        "pages": pagination.pages,
        "current_page": page
    })


@buyer_ratings_bp.route("/eligible-orders", methods=["GET"])
@role_required("buyer")
@approved_required
def eligible_orders():
    buyer_id = int(get_jwt_identity())
    
    # Look for deliveries that are delivered and within 30 days
    # And have no rating
    from datetime import timedelta
    thirty_days_ago = datetime.utcnow() - timedelta(days=30)
    
    # Subquery for existing ratings by this buyer
    rated_order_ids_subquery = db.session.query(Rating.order_id).filter_by(buyer_id=buyer_id).subquery()
    
    query = (
        db.session.query(Order, Delivery, Entity)
        .join(Delivery, Delivery.order_id == Order.id)
        .join(Entity, Entity.user_id == Order.seller_id)
        .filter(
            Order.buyer_id == buyer_id,
            Order.delivery_status == "delivered",
            Delivery.delivered_at >= thirty_days_ago,
            ~Order.id.in_(rated_order_ids_subquery)
        )
        .order_by(Delivery.delivered_at.desc())
    )
    
    # Optional filter by single order_id 
    order_id_filter = request.args.get("order_id")
    if order_id_filter and order_id_filter.isdigit():
        query = query.filter(Order.id == int(order_id_filter))
        
    rows = query.all()
    results = []
    
    for order, delivery, entity in rows:
        from ..models.medicine import Medicine
        from ..models.kit import Kit
        item_name = "Unknown"
        if order.item_type == "medicine":
            m = db.session.query(Medicine).get(order.item_id)
            if m: item_name = m.name
        elif order.item_type == "kit":
            k = db.session.query(Kit).get(order.item_id)
            if k: item_name = k.kit_name
            
        remaining_time = (delivery.delivered_at + timedelta(days=30)) - datetime.utcnow()
        days_remaining = max(0, remaining_time.days)
            
        payload = {
            "order": order.to_dict(),
            "delivery": delivery.to_dict(),
            "seller_entity_type": entity.entity_type,
            "seller_name": order.seller.name if order.seller else None,
            "item_name": item_name,
            "days_remaining_to_rate": days_remaining
        }
        results.append(payload)
        
    return success_response(data={"eligible_orders": results})
