import re
from flask import Blueprint, request
from flask_jwt_extended import jwt_required, get_jwt_identity
from .. import db
from ..models.users import User
from ..models.entities import Entity
from ..models.organization_profile import OrganizationProfile
from ..services.organization_verification_service import (
    apply_admin_verification,
    evaluate_organization_submission,
    map_category_to_entity_type,
    normalize_text,
)
from ..services.maps_service import geocode_address, normalize_seller_entity_to_bareilly_radius, serialize_map_entity
from ..services.realtime_map_service import map_realtime_bus
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import log_action, ONBOARDING_SUBMITTED
from ..utils.sanitizer import sanitize_string

onboarding_bp = Blueprint('onboarding', __name__)

# Regex for validation
PINCODE_REGEX = r'^[1-9][0-9]{5}$'
PHONE_REGEX = r'^\+?[0-9\-\s]{10,15}$'

@onboarding_bp.route('/submit', methods=['POST'])
@jwt_required()
def submit_onboarding():
    user_id = int(get_jwt_identity())
    user = User.query.get(user_id)
    
    if not user:
        return error_response("User not found", "USER_NOT_FOUND", 404)

    # Check if user already submitted onboarding
    if Entity.query.filter_by(user_id=user_id).first():
        return error_response("Onboarding already submitted for this user.", "ENTITY_EXISTS", 409)

    data = request.get_json()
    
    # Required fields check
    organization_category = sanitize_string(data.get('organization_category') or data.get('entity_type'), 50)
    entity_type = sanitize_string(data.get('entity_type'), 20) or map_category_to_entity_type(organization_category)
    address = sanitize_string(data.get('address'), 255)
    city = sanitize_string(data.get('city'), 100)
    state = sanitize_string(data.get('state'), 100)
    pincode = sanitize_string(data.get('pincode'), 10)
    contact_number = sanitize_string(data.get('contact_number'), 20)
    locality = sanitize_string(data.get('locality'), 120)
    organization_name = sanitize_string(data.get('organization_name') or user.name, 150)
    organization_email = sanitize_string(data.get('organization_email') or user.email, 150)
    website = sanitize_string(data.get('website'), 255)
    description = sanitize_string(data.get('description'), 500)
    proof_document_url = sanitize_string(data.get('proof_document_url'), 255)

    if not all([entity_type, address, city, state, pincode, contact_number, organization_category, organization_name]):
        return error_response("Missing required demographic fields", "FIELDS_REQUIRED", 400)

    # Role-specific required fields
    license_number = sanitize_string(data.get('license_number'), 100)
    org_registration_number = sanitize_string(data.get('org_registration_number') or data.get('registration_number'), 100)

    if user.role == 'seller' and not license_number:
        return error_response("License number is required for sellers", "LICENSE_REQUIRED", 400)
    
    if user.role == 'buyer' and entity_type == 'ngo' and not org_registration_number:
        return error_response("Registration number is required for NGOs", "REGISTRATION_REQUIRED", 400)

    # Validation
    if not re.match(PINCODE_REGEX, str(pincode)):
        return error_response("Invalid Indian pincode format", "INVALID_PINCODE", 400)
    
    if not re.match(PHONE_REGEX, str(contact_number)):
        return error_response("Invalid Indian mobile number format", "INVALID_PHONE", 400)

    # Create entity
    coordinates = None
    if data.get('lat') is not None and data.get('lng') is not None:
        try:
            coordinates = {"lat": round(float(data.get('lat')), 7), "lng": round(float(data.get('lng')), 7)}
        except (TypeError, ValueError):
            coordinates = None
    if not coordinates:
        coordinates = geocode_address(address, city, state, pincode)

    new_entity = Entity(
        user_id=user_id,
        entity_type=entity_type,
        license_number=license_number,
        org_registration_number=org_registration_number,
        address=address,
        city=city,
        state=state,
        pincode=pincode,
        lat=coordinates["lat"] if coordinates else None,
        lng=coordinates["lng"] if coordinates else None,
        contact_number=contact_number,
        approval_status='pending'
    )
    
    db.session.add(new_entity)
    db.session.commit()

    verification_result = evaluate_organization_submission(
        {
            "organization_name": organization_name,
            "organization_category": organization_category,
            "address": address,
            "locality": locality,
            "city": city,
            "state": state,
            "pincode": pincode,
        },
        coordinates=coordinates,
        entity_id=new_entity.id,
    )

    profile = OrganizationProfile(
        entity_id=new_entity.id,
        organization_name=organization_name,
        normalized_name=normalize_text(organization_name),
        organization_category=organization_category,
        locality=locality,
        email=organization_email,
        website=website,
        description=description,
        registration_number=org_registration_number or license_number,
        proof_document_url=proof_document_url,
        verification_status=verification_result["verification_status"],
        verification_source=verification_result["verification_source"],
        verification_notes=verification_result["verification_notes"],
        review_notes=verification_result["verification_notes"],
        is_active=verification_result["is_active"],
        verified_at=verification_result["verified_at"],
        matched_source_id=verification_result["matched_source"].id if verification_result["matched_source"] else None,
        matched_source_name=verification_result["matched_source_name"],
        is_bareilly_validated=verification_result["is_bareilly_validated"],
        validation_score=verification_result["validation_score"],
    )
    db.session.add(profile)
    db.session.commit()

    if user.role == "seller":
        normalize_seller_entity_to_bareilly_radius(new_entity, user_id)
        db.session.commit()

    if verification_result["verification_status"] == "verified":
        apply_admin_verification(new_entity, user, "verified", verification_result["verification_notes"])

    # Log action
    log_action(user_id, ONBOARDING_SUBMITTED, 'entity', new_entity.id, {"entity_type": entity_type})
    realtime_event = {
        "pending": "organization_submitted",
        "under_review": "organization_under_review",
        "verified": "organization_verified",
        "rejected": "organization_rejected",
    }.get(profile.verification_status, "organization_submitted")
    map_realtime_bus.publish(realtime_event, {"entity": serialize_map_entity(user, new_entity)})
    map_realtime_bus.publish("entity_added", {"entity": serialize_map_entity(user, new_entity)})

    return success_response(
        data={
            "entity_id": new_entity.id,
            "approval_status": new_entity.approval_status,
            "verification_status": profile.verification_status,
            "verification_notes": profile.verification_notes,
            "matched_source_name": profile.matched_source_name,
            "is_bareilly_validated": profile.is_bareilly_validated,
        },
        message="Organization onboarding submitted successfully.",
        status_code=201,
    )

@onboarding_bp.route('/status', methods=['GET'])
@jwt_required()
def get_onboarding_status():
    user_id = int(get_jwt_identity())
    entity = Entity.query.filter_by(user_id=user_id).first()
    
    if not entity:
        return success_response(data={"approval_status": None}, message="No onboarding submission found.")
    
    return success_response(data={
        "approval_status": entity.approval_status,
        "rejection_reason": entity.rejection_reason,
        "organization_profile": entity.organization_profile.to_dict() if entity.organization_profile else None,
    })
