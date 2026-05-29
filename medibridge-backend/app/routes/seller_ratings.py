from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity
from .. import db
from ..middleware.decorators import role_required, approved_required
from ..models.rating import Rating
from ..models.order import Order
from ..models.entities import Entity
from ..models.seller_trust_score import SellerTrustScore
from ..utils.response_helper import success_response, error_response

seller_ratings_bp = Blueprint("seller_ratings", __name__)

@seller_ratings_bp.route("", methods=["GET"])
@role_required("seller")
@approved_required
def list_my_received_ratings():
    seller_id = int(get_jwt_identity())
    page = int(request.args.get("page", 1))
    per_page = int(request.args.get("per_page", 20))
    score_filter = request.args.get("score")
    
    query = (
        db.session.query(Rating, Order, Entity)
        .join(Order, Order.id == Rating.order_id)
        .join(Entity, Entity.user_id == Rating.buyer_id)
        .filter(Rating.seller_id == seller_id, Rating.is_visible == True)
        .order_by(Rating.created_at.desc())
    )
    
    if score_filter and score_filter.isdigit():
        query = query.filter(Rating.score == int(score_filter))
        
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
            
        # DO NOT include buyer name, only entity type for anonymity
        payload = {
            "id": rating.id,
            "score": rating.score,
            "review": rating.review,
            "created_at": rating.created_at.isoformat(),
            "buyer_entity_type": entity.entity_type,
            "item_name": item_name,
            "order_id": order.id
        }
        results.append(payload)
        
    return success_response(data={
        "ratings": results,
        "total": pagination.total,
        "pages": pagination.pages,
        "current_page": page
    })

@seller_ratings_bp.route("/trust-score", methods=["GET"])
@role_required("seller")
@approved_required
def get_my_trust_score():
    seller_id = int(get_jwt_identity())
    ts = db.session.query(SellerTrustScore).filter_by(seller_id=seller_id).first()
    
    if not ts:
        # Provide default Unrated layout
        return success_response(data={
            "total_ratings": 0,
            "average_score": 0.0,
            "five_star_count": 0,
            "four_star_count": 0,
            "three_star_count": 0,
            "two_star_count": 0,
            "one_star_count": 0,
            "trust_level": "unrated",
        })
        
    return success_response(data=ts.to_dict())
