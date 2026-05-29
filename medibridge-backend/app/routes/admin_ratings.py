from flask import Blueprint, request
from .. import db
from ..middleware.decorators import role_required
from ..models.rating import Rating
from ..models.order import Order
from ..models.entities import Entity
from ..utils.response_helper import success_response, error_response
from ..services.trust_score_service import recalculate_trust_score

admin_ratings_bp = Blueprint("admin_ratings", __name__)

@admin_ratings_bp.route("", methods=["GET"])
@role_required("admin")
def list_all_ratings():
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 20, type=int)
    score = request.args.get("score")
    status = request.args.get("status")
    print("HELLO WORLD FROM ADMIN RATINGS", flush=True)

    query = (
        db.session.query(Rating, Order, Entity)
        .join(Order, Order.id == Rating.order_id)
        .join(Entity, Entity.user_id == Rating.buyer_id)
        .order_by(Rating.created_at.desc())
    )

    if score and score.isdigit():
        query = query.filter(Rating.score == int(score))

    if status == 'visible':
        query = query.filter(Rating.is_visible == True)
    elif status == 'hidden':
        query = query.filter(Rating.is_visible == False)

    pagination = query.paginate(page=page, per_page=per_page, error_out=False)

    results = []
    for rating, order, entity in pagination.items:
        from ..models.users import User
        seller = db.session.query(User).get(rating.seller_id)
        
        payload = rating.to_dict()
        payload["order_id"] = order.id
        payload["buyer_entity_type"] = entity.entity_type
        payload["seller_name"] = seller.name if seller else "Unknown Seller"
        payload["status"] = "visible" if rating.is_visible else "hidden"
        payload["moderation_reason"] = rating.admin_note
        results.append(payload)

    return success_response(data={
        "ratings": results,
        "total_pages": pagination.pages,
        "current_page": page,
        "total": pagination.total
    })

@admin_ratings_bp.route("/<int:rating_id>/hide", methods=["PUT"])
@role_required("admin")
def hide_rating(rating_id):
    data = request.get_json(silent=True) or {}
    reason = data.get("moderation_reason")
    if not reason:
        return error_response("moderation_reason is required", "BAD_REQUEST", 400)

    rating = db.session.query(Rating).get(rating_id)
    if not rating:
        return error_response("Rating not found", "NOT_FOUND", 404)

    rating.is_visible = False
    rating.admin_note = reason
    db.session.commit()

    recalculate_trust_score(rating.seller_id)
    return success_response(message="Rating hidden successfully")

@admin_ratings_bp.route("/<int:rating_id>/restore", methods=["PUT"])
@role_required("admin")
def restore_rating(rating_id):
    rating = db.session.query(Rating).get(rating_id)
    if not rating:
        return error_response("Rating not found", "NOT_FOUND", 404)

    rating.is_visible = True
    rating.admin_note = None
    db.session.commit()

    recalculate_trust_score(rating.seller_id)
    return success_response(message="Rating restored successfully")
