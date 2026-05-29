from datetime import datetime
from difflib import SequenceMatcher
from math import fabs
import re

from .. import db
from ..data.bareilly_organizations import BAREILLY_APPROVED_ORGANIZATIONS
from ..models.entities import Entity
from ..models.organization_profile import ApprovedOrganizationSource, OrganizationProfile
from ..models.users import User
from .maps_service import calculate_distance_km

BAREILLY_CITY = "bareilly"
BAREILLY_STATE = "uttar pradesh"
BAREILLY_CENTER = (28.3670, 79.4304)
ALLOWED_VISIBLE_STATUSES = {"verified"}
BAREILLY_LOCALITIES = {
    "civil lines",
    "izzatnagar",
    "rampur garden",
    "pilibhit bypass road",
    "delapeer",
    "prem nagar",
    "subhash nagar",
    "model town",
    "deen dayal puram",
    "rajendra nagar",
    "cantt",
    "stadium road",
    "rampur road",
}


def normalize_text(value):
    value = re.sub(r"[^a-z0-9\s]", " ", str(value or "").strip().lower())
    return re.sub(r"\s+", " ", value).strip()


def seed_approved_organizations():
    for item in BAREILLY_APPROVED_ORGANIZATIONS:
        normalized_name = normalize_text(item["name"])
        source = ApprovedOrganizationSource.query.filter_by(normalized_name=normalized_name).first()
        if not source:
            source = ApprovedOrganizationSource(name=item["name"], normalized_name=normalized_name)
            db.session.add(source)
        source.category = item["category"]
        source.address = item["address"]
        source.locality = item.get("locality")
        source.city = item.get("city") or "Bareilly"
        source.state = item.get("state") or "Uttar Pradesh"
        source.pincode = item.get("pincode")
        source.lat = item.get("lat")
        source.lng = item.get("lng")
        source.contact_number = item.get("contact_number")
        source.website = item.get("website")
        source.source_kind = item.get("source_kind") or "curated_seed"
        source.source_url = item.get("source_url")
        source.is_active = True
    db.session.commit()


def map_category_to_entity_type(category):
    category = normalize_text(category)
    if category in {"pharmacy"}:
        return "pharmacy"
    if category in {"ngo", "medical support center", "medical support", "support organization"}:
        return "ngo"
    return "hospital"


def is_bareilly_location(city=None, state=None, locality=None, lat=None, lng=None):
    city_ok = normalize_text(city) == BAREILLY_CITY
    state_ok = normalize_text(state) == BAREILLY_STATE
    locality_ok = normalize_text(locality) in BAREILLY_LOCALITIES if locality else False
    coord_ok = False
    if lat is not None and lng is not None:
        distance = calculate_distance_km(lat, lng, BAREILLY_CENTER[0], BAREILLY_CENTER[1])
        coord_ok = distance is not None and distance <= 35
    return (city_ok and state_ok) or locality_ok or coord_ok


def _similarity(left, right):
    if not left or not right:
        return 0.0
    return SequenceMatcher(None, left, right).ratio()


def _find_source_match(name, category, locality=None, lat=None, lng=None):
    normalized_name = normalize_text(name)
    normalized_category = normalize_text(category)
    best_match = None
    best_score = 0
    for source in ApprovedOrganizationSource.query.filter_by(is_active=True).all():
        score = int(_similarity(normalized_name, source.normalized_name) * 100)
        if normalize_text(source.category) == normalized_category:
            score += 15
        if locality and normalize_text(source.locality) == normalize_text(locality):
            score += 10
        if lat is not None and lng is not None and source.lat is not None and source.lng is not None:
            distance = calculate_distance_km(lat, lng, source.lat, source.lng)
            if distance is not None:
                if distance <= 3:
                    score += 20
                elif distance <= 10:
                    score += 10
                elif distance > 25:
                    score -= 20
        if normalized_name == source.normalized_name:
            score += 25
        if score > best_score:
            best_score = score
            best_match = source
    return best_match, best_score


def _has_duplicate_verified(source_id, organization_name, current_entity_id=None):
    if source_id:
        query = OrganizationProfile.query.filter(
            OrganizationProfile.matched_source_id == source_id,
            OrganizationProfile.verification_status == "verified",
            OrganizationProfile.is_active.is_(True),
        )
        if current_entity_id:
            query = query.filter(OrganizationProfile.entity_id != current_entity_id)
        if query.first():
            return True

    normalized_name = normalize_text(organization_name)
    query = OrganizationProfile.query.filter(
        OrganizationProfile.normalized_name == normalized_name,
        OrganizationProfile.verification_status == "verified",
        OrganizationProfile.is_active.is_(True),
    )
    if current_entity_id:
        query = query.filter(OrganizationProfile.entity_id != current_entity_id)
    return query.first() is not None


def evaluate_organization_submission(payload, coordinates=None, entity_id=None):
    coordinates = coordinates or {}
    lat = coordinates.get("lat")
    lng = coordinates.get("lng")

    is_bareilly = is_bareilly_location(
        city=payload.get("city"),
        state=payload.get("state"),
        locality=payload.get("locality"),
        lat=lat,
        lng=lng,
    )
    source_match, score = _find_source_match(
        payload.get("organization_name"),
        payload.get("organization_category"),
        payload.get("locality"),
        lat=lat,
        lng=lng,
    )

    result = {
        "verification_status": "pending",
        "verification_source": "manual_review",
        "verification_notes": "Registration submitted and waiting for verification.",
        "matched_source": source_match,
        "matched_source_name": source_match.name if source_match else None,
        "is_bareilly_validated": bool(is_bareilly),
        "validation_score": max(score, 0),
        "is_active": False,
        "verified_at": None,
    }

    if not is_bareilly:
        result.update(
            {
                "verification_status": "rejected",
                "verification_source": "bareilly_location_check",
                "verification_notes": "Submitted location could not be confirmed within Bareilly, Uttar Pradesh.",
            }
        )
        return result

    if _has_duplicate_verified(source_match.id if source_match else None, payload.get("organization_name"), entity_id):
        result.update(
            {
                "verification_status": "under_review",
                "verification_source": "duplicate_review",
                "verification_notes": "A similar verified Bareilly organization already exists. Admin review is required to prevent duplicates.",
            }
        )
        return result

    if source_match and score >= 105:
        result.update(
            {
                "verification_status": "verified",
                "verification_source": "trusted_bareilly_seed",
                "verification_notes": f"Automatically matched with trusted Bareilly organization dataset: {source_match.name}.",
                "is_active": True,
                "verified_at": datetime.utcnow(),
            }
        )
        return result

    if source_match and score >= 75:
        result.update(
            {
                "verification_status": "under_review",
                "verification_source": "possible_seed_match",
                "verification_notes": f"Possible Bareilly organization match found: {source_match.name}. Admin review required.",
            }
        )
        return result

    result.update(
        {
            "verification_status": "under_review",
            "verification_source": "bareilly_manual_review",
            "verification_notes": "Bareilly location is plausible, but no strong trusted-source match was found. Admin review required.",
        }
    )
    return result


def serialize_organization_record(entity, user):
    profile = entity.organization_profile
    payload = entity.to_dict()
    payload.update(
        {
            "user_name": user.name,
            "user_email": user.email,
            "user_role": user.role,
            "organization_profile": profile.to_dict() if profile else None,
        }
    )
    return payload


def apply_admin_verification(entity, user, target_status, review_notes=None, corrected_fields=None):
    profile = entity.organization_profile
    if not profile:
        raise ValueError("Organization verification profile missing")

    corrected_fields = corrected_fields or {}
    for field in ("address", "city", "state", "pincode", "lat", "lng", "contact_number"):
        if corrected_fields.get(field) not in (None, ""):
            setattr(entity, field, corrected_fields[field])
    if corrected_fields.get("locality") not in (None, ""):
        profile.locality = corrected_fields["locality"]

    profile.review_notes = review_notes or profile.review_notes
    profile.verification_status = target_status
    profile.is_bareilly_validated = is_bareilly_location(
        city=entity.city,
        state=entity.state,
        locality=profile.locality,
        lat=entity.lat,
        lng=entity.lng,
    )

    if target_status == "verified":
        profile.verification_source = profile.verification_source or "admin_review"
        profile.is_active = True
        profile.verified_at = datetime.utcnow()
        entity.approval_status = "approved"
        entity.rejection_reason = None
        user.status = "approved"
    elif target_status == "rejected":
        profile.is_active = False
        entity.approval_status = "rejected"
        entity.rejection_reason = review_notes or entity.rejection_reason
        user.status = "rejected"
    else:
        profile.is_active = False
        entity.approval_status = "pending"
        user.status = "pending"

    db.session.commit()
    return profile
