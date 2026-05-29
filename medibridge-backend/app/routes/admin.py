from flask import Blueprint, request
from sqlalchemy import select, desc
from .. import db
from ..models.users import User
from ..models.entities import Entity
from ..models.organization_profile import OrganizationProfile
from ..middleware.decorators import role_required
from ..services.maps_service import serialize_map_entity
from ..services.maps_service import normalize_seller_entity_to_bareilly_radius
from ..services.realtime_map_service import map_realtime_bus
from ..services.organization_verification_service import (
    apply_admin_verification,
    serialize_organization_record,
)
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import log_action, ENTITY_APPROVED, ENTITY_REJECTED
from flask_jwt_extended import get_jwt_identity

admin_bp = Blueprint('admin', __name__)

@admin_bp.route('/entities/pending', methods=['GET'])
@role_required('admin')
def get_pending_entities():
    """
    Returns only entities where approval_status is 'pending'.
    Joined with user info (name, email, role).
    """
    stmt = (
        select(Entity, User)
        .join(User, Entity.user_id == User.id)
        .where(Entity.approval_status == 'pending')
        .order_by(Entity.created_at.asc()) # Oldest first for fair processing
    )
    
    results = db.session.execute(stmt).all()
    
    pending_list = []
    for entity, user in results:
        pending_list.append(serialize_organization_record(entity, user))
        
    return success_response(data=pending_list)

@admin_bp.route('/entities/all', methods=['GET'])
@role_required('admin')
def get_all_entities():
    """
    Returns all entities with filtering by status, entity_type, and city.
    """
    status = request.args.get('status')
    entity_type = request.args.get('entity_type')
    city = request.args.get('city')
    page = request.args.get('page', 1, type=int)
    per_page = 20

    stmt = select(Entity, User).join(User, Entity.user_id == User.id)
    
    if status:
        stmt = stmt.where(Entity.approval_status == status)
    if entity_type:
        stmt = stmt.where(Entity.entity_type == entity_type)
    if city:
        stmt = stmt.where(Entity.city.ilike(f"%{city}%"))

    stmt = stmt.order_by(desc(Entity.created_at))
    
    # Simple pagination
    results = db.session.execute(stmt).all()
    
    all_list = []
    for entity, user in results:
        all_list.append(serialize_organization_record(entity, user))
        
    return success_response(data=all_list)

@admin_bp.route('/entities/<int:entity_id>/approve', methods=['POST'])
@role_required('admin')
def approve_entity(entity_id):
    admin_id = int(get_jwt_identity())
    entity = db.session.get(Entity, entity_id)

    if not entity:
        return error_response("Entity not found", "ENTITY_NOT_FOUND", 404)
    
    if entity.approval_status == 'approved':
        return success_response(message="Entity already approved")

    user = db.session.get(User, entity.user_id)
    
    try:
        if entity.organization_profile:
            apply_admin_verification(entity, user, 'verified', 'Approved by admin review.')
        else:
            entity.approval_status = 'approved'
            user.status = 'approved' # Synchronized status
            db.session.commit()
        
        log_action(admin_id, ENTITY_APPROVED, 'entity', entity.id, {
            "user_id": user.id,
            "entity_type": entity.entity_type
        })
        map_realtime_bus.publish(
            "organization_verified" if entity.organization_profile else "entity_approved",
            {"entity": serialize_map_entity(user, entity)},
        )
        
        return success_response(message=f"Entity {entity_id} approved successfully")
    except Exception as e:
        db.session.rollback()
        return error_response(f"Approval failed: {str(e)}", "TRANSACTION_FAILED", 500)

@admin_bp.route('/entities/<int:entity_id>/reject', methods=['POST'])
@role_required('admin')
def reject_entity(entity_id):
    admin_id = int(get_jwt_identity())
    data = request.get_json()
    reason = data.get('rejection_reason')

    if not reason or len(reason) < 10:
        return error_response("Rejection reason required (min 10 chars)", "REASON_REQUIRED", 400)

    entity = db.session.get(Entity, entity_id)
    if not entity:
        return error_response("Entity not found", "ENTITY_NOT_FOUND", 404)

    user = db.session.get(User, entity.user_id)
    
    try:
        if entity.organization_profile:
            apply_admin_verification(entity, user, 'rejected', reason)
        else:
            entity.approval_status = 'rejected'
            entity.rejection_reason = reason
            user.status = 'rejected' # Synchronized status
            db.session.commit()
        
        log_action(admin_id, ENTITY_REJECTED, 'entity', entity.id, {
            "user_id": user.id,
            "reason": reason
        })
        map_realtime_bus.publish(
            "organization_rejected" if entity.organization_profile else "entity_rejected",
            {"entity_id": entity.id, "user_id": user.id},
        )
        
        return success_response(message=f"Entity {entity_id} rejected successfully")
    except Exception as e:
        db.session.rollback()
        return error_response(f"Rejection failed: {str(e)}", "TRANSACTION_FAILED", 500)


@admin_bp.route('/organizations', methods=['GET'])
@role_required('admin')
def get_organizations():
    verification_status = (request.args.get('verification_status') or '').strip().lower()
    category = (request.args.get('category') or '').strip().lower()
    role = (request.args.get('role') or '').strip().lower()

    stmt = (
        select(Entity, User, OrganizationProfile)
        .join(User, Entity.user_id == User.id)
        .join(OrganizationProfile, OrganizationProfile.entity_id == Entity.id)
        .order_by(desc(Entity.created_at))
    )
    if verification_status:
        stmt = stmt.where(OrganizationProfile.verification_status == verification_status)
    if category:
        stmt = stmt.where(OrganizationProfile.organization_category == category)
    if role:
        stmt = stmt.where(User.role == role)

    rows = db.session.execute(stmt).all()
    return success_response(data=[serialize_organization_record(entity, user) for entity, user, _profile in rows])


def _admin_status_transition(entity_id, target_status):
    admin_id = int(get_jwt_identity())
    entity = db.session.get(Entity, entity_id)
    if not entity:
        return error_response("Entity not found", "ENTITY_NOT_FOUND", 404)
    user = db.session.get(User, entity.user_id)
    if not user:
        return error_response("User not found", "USER_NOT_FOUND", 404)
    if not entity.organization_profile:
        return error_response("Organization verification profile not found", "PROFILE_NOT_FOUND", 404)

    data = request.get_json(silent=True) or {}
    review_notes = data.get('review_notes') or data.get('rejection_reason')
    corrected_fields = {
        "address": data.get("address"),
        "city": data.get("city"),
        "state": data.get("state"),
        "pincode": data.get("pincode"),
        "lat": data.get("lat"),
        "lng": data.get("lng"),
        "contact_number": data.get("contact_number"),
        "locality": data.get("locality"),
    }

    try:
        profile = apply_admin_verification(entity, user, target_status, review_notes, corrected_fields)
        if target_status == 'verified':
            log_action(admin_id, ENTITY_APPROVED, 'entity', entity.id, {"user_id": user.id, "entity_type": entity.entity_type})
        elif target_status == 'rejected':
            log_action(admin_id, ENTITY_REJECTED, 'entity', entity.id, {"user_id": user.id, "reason": review_notes})

        map_realtime_bus.publish(
            f"organization_{target_status}" if target_status in {'verified', 'rejected'} else "organization_status_changed",
            {
                "entity": serialize_map_entity(user, entity),
                "verification_status": profile.verification_status,
            },
        )
        map_realtime_bus.publish(
            "entity_status_changed",
            {"entity": serialize_map_entity(user, entity), "verification_status": profile.verification_status},
        )
        return success_response(
            data={"entity": serialize_organization_record(entity, user)},
            message=f"Organization marked as {target_status}",
        )
    except Exception as exc:
        db.session.rollback()
        return error_response(f"Status update failed: {str(exc)}", "TRANSACTION_FAILED", 500)


@admin_bp.route('/organizations/<int:entity_id>/verify', methods=['PATCH'])
@role_required('admin')
def verify_organization(entity_id):
    return _admin_status_transition(entity_id, 'verified')


@admin_bp.route('/organizations/<int:entity_id>/reject', methods=['PATCH'])
@role_required('admin')
def reject_organization(entity_id):
    return _admin_status_transition(entity_id, 'rejected')


@admin_bp.route('/organizations/<int:entity_id>/review', methods=['PATCH'])
@role_required('admin')
def review_organization(entity_id):
    return _admin_status_transition(entity_id, 'under_review')


@admin_bp.route('/maps/normalize-seller-radius', methods=['POST'])
@role_required('admin')
def normalize_seller_radius():
    rows = (
        db.session.query(Entity, User)
        .join(User, Entity.user_id == User.id)
        .filter(User.role == 'seller')
        .all()
    )
    updated = []
    for entity, user in rows:
        coordinates = normalize_seller_entity_to_bareilly_radius(entity, user.id)
        updated.append(
            {
                "entity_id": entity.id,
                "user_id": user.id,
                "seller_name": user.name,
                "lat": float(entity.lat) if entity.lat is not None else None,
                "lng": float(entity.lng) if entity.lng is not None else None,
                "distance_from_bareilly_km": coordinates["distance_from_bareilly_km"],
                "locality_hint": coordinates["locality_hint"],
            }
        )
        serialized = serialize_map_entity(user, entity)
        map_realtime_bus.publish("entity_updated", {"entity": serialized})
        map_realtime_bus.publish("location_updated", {"entity": serialized})
        if entity.organization_profile:
            map_realtime_bus.publish("organization_location_updated", {"entity": serialized})
    db.session.commit()
    return success_response(
        data={"total_sellers": len(updated), "updated_sellers": updated},
        message="Seller locations normalized within the Bareilly 20-25 km service radius.",
    )
