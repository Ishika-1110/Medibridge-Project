import time

from flask import Blueprint, Response, request, stream_with_context
from flask_jwt_extended import decode_token, get_jwt_identity

from .. import db
from ..middleware.decorators import approved_required, role_required
from ..models.entities import Entity
from ..models.organization_profile import OrganizationProfile
from ..models.users import User
from ..services.maps_service import (
    calculate_distance_km,
    find_nearest_sellers,
    geocode_address,
    get_route_data,
    serialize_map_entity,
)
from ..services.realtime_map_service import map_realtime_bus, sse_encode
from ..utils.response_helper import error_response, success_response

maps_bp = Blueprint("maps", __name__)


def _jwt_user_id():
    return int(get_jwt_identity())


def _current_entity():
    return Entity.query.filter_by(user_id=_jwt_user_id()).first()


def _coerce_float(value):
    try:
        return float(value) if value is not None else None
    except (TypeError, ValueError):
        return None


def _location_payload(entity):
    if not entity:
        return {"city": None, "state": None, "lat": None, "lng": None}
    return {
        "city": entity.city,
        "state": entity.state,
        "lat": float(entity.lat) if entity.lat is not None else None,
        "lng": float(entity.lng) if entity.lng is not None else None,
    }


def _entity_by_user_id(user_id):
    user = db.session.get(User, user_id)
    entity = Entity.query.filter_by(user_id=user_id).first()
    return user, entity


def _map_scope_entities(user):
    current_entity = Entity.query.filter_by(user_id=user.id).first()
    current_lat = float(current_entity.lat) if current_entity and current_entity.lat is not None else None
    current_lng = float(current_entity.lng) if current_entity and current_entity.lng is not None else None

    query = (
        db.session.query(User, Entity)
        .join(Entity, Entity.user_id == User.id)
        .outerjoin(OrganizationProfile, OrganizationProfile.entity_id == Entity.id)
        .filter(Entity.lat.isnot(None), Entity.lng.isnot(None))
    )

    if user.role == "buyer":
        query = query.filter(
            User.status == "approved",
            Entity.approval_status == "approved",
            User.role == "seller",
            OrganizationProfile.verification_status == "verified",
            OrganizationProfile.is_active.is_(True),
        )
    elif user.role == "seller":
        query = query.filter(
            User.status == "approved",
            Entity.approval_status == "approved",
            User.role.in_(["seller", "buyer"]),
            OrganizationProfile.verification_status == "verified",
            OrganizationProfile.is_active.is_(True),
        ).filter(Entity.user_id != user.id)
    elif user.role == "admin":
        scope = (request.args.get("scope") or "organizations").strip().lower()
        verification_status = (request.args.get("verification_status") or "").strip().lower()
        category = (request.args.get("category") or "").strip().lower()
        role = (request.args.get("role") or "").strip().lower()

        if scope == "all":
            query = query.filter(User.role.in_(["buyer", "seller"]))
        else:
            query = query.filter(OrganizationProfile.id.isnot(None))
        if verification_status:
            query = query.filter(OrganizationProfile.verification_status == verification_status)
        if category:
            query = query.filter(OrganizationProfile.organization_category == category)
        if role:
            query = query.filter(User.role == role)
    else:
        query = query.filter(False)

    rows = query.order_by(User.name.asc()).all()
    entities = [serialize_map_entity(row_user, row_entity, current_lat, current_lng) for row_user, row_entity in rows]
    category = (request.args.get("category") or "").strip().lower()
    role_filter = (request.args.get("role") or "").strip().lower()
    if category:
        entities = [item for item in entities if (item.get("organization_category") or item.get("entity_type")) == category]
    if role_filter:
        entities = [item for item in entities if item.get("role") == role_filter]
    current_payload = serialize_map_entity(user, current_entity, current_lat, current_lng) if current_entity else None
    return current_payload, entities


def _sse_user_from_token():
    token = (request.args.get("access_token") or "").strip()
    if not token:
        return None
    try:
        payload = decode_token(token)
        identity = payload.get("sub")
        return db.session.get(User, int(identity)) if identity is not None else None
    except Exception:
        return None


@maps_bp.route("/nearest-sellers", methods=["GET"])
@role_required("buyer")
@approved_required
def nearest_sellers():
    item_type = (request.args.get("item_type") or "").strip().lower()
    item_id = request.args.get("item_id", type=int)
    if item_type not in {"medicine", "kit"} or not item_id:
        return error_response("item_type and item_id are required", "FIELDS_REQUIRED", 400)

    buyer_lat = _coerce_float(request.args.get("buyer_lat"))
    buyer_lng = _coerce_float(request.args.get("buyer_lng"))
    if buyer_lat is None or buyer_lng is None:
        entity = _current_entity()
        buyer_lat = float(entity.lat) if entity and entity.lat is not None else None
        buyer_lng = float(entity.lng) if entity and entity.lng is not None else None

    if buyer_lat is None or buyer_lng is None:
        return success_response(data={"sellers": [], "buyer_location": _location_payload(_current_entity())})

    sellers = find_nearest_sellers(buyer_lat, buyer_lng, item_type, item_id, limit=5)
    return success_response(data={"sellers": sellers, "buyer_location": {"lat": buyer_lat, "lng": buyer_lng}})


@maps_bp.route("/entities", methods=["GET"])
@role_required("buyer", "seller", "admin")
@approved_required
def map_entities():
    user = db.session.get(User, _jwt_user_id())
    current_entity, entities = _map_scope_entities(user)
    return success_response(data={"current_entity": current_entity, "entities": entities})


@maps_bp.route("/nearby", methods=["GET"])
@role_required("buyer", "seller", "admin")
@approved_required
def nearby_entities():
    user = db.session.get(User, _jwt_user_id())
    current_entity, entities = _map_scope_entities(user)
    lat = _coerce_float(request.args.get("lat")) or (current_entity or {}).get("lat")
    lng = _coerce_float(request.args.get("lng")) or (current_entity or {}).get("lng")
    radius = _coerce_float(request.args.get("radius")) or 10
    if lat is None or lng is None:
        return success_response(data={"current_entity": current_entity, "entities": []})

    nearby = []
    for entity in entities:
        distance_km = calculate_distance_km(lat, lng, entity.get("lat"), entity.get("lng"))
        if distance_km is not None and distance_km <= radius:
            entity["distance_km"] = distance_km
            nearby.append(entity)
    nearby.sort(key=lambda item: item.get("distance_km") or 0)
    return success_response(data={"current_entity": current_entity, "entities": nearby, "radius_km": radius})


@maps_bp.route("/seller-location/<int:seller_id>", methods=["GET"])
@role_required("buyer", "seller", "admin")
def seller_location(seller_id):
    seller = db.session.get(User, seller_id)
    entity = Entity.query.filter_by(user_id=seller_id).first()
    if not seller or not entity:
        return error_response("Seller not found", "SELLER_NOT_FOUND", 404)

    return success_response(
        data={
            "seller_id": seller.id,
            "seller_name": seller.name,
            "entity_type": entity.entity_type,
            **_location_payload(entity),
        }
    )


@maps_bp.route("/buyer-location", methods=["GET"])
@role_required("buyer")
@approved_required
def buyer_location():
    return success_response(data=_location_payload(_current_entity()))


@maps_bp.route("/my-location", methods=["GET"])
@role_required("buyer", "seller")
@approved_required
def my_location():
    entity = _current_entity()
    return success_response(data=_location_payload(entity))


@maps_bp.route("/route", methods=["GET"])
@role_required("buyer", "seller", "admin")
@approved_required
def route_between_entities():
    destination_user_id = request.args.get("destination_user_id", type=int)
    source_user_id = request.args.get("source_user_id", type=int)
    if not destination_user_id:
        return error_response("destination_user_id is required", "FIELDS_REQUIRED", 400)

    acting_user = db.session.get(User, _jwt_user_id())
    if acting_user.role == "admin" and source_user_id:
        source_user, source_entity = _entity_by_user_id(source_user_id)
    else:
        source_user, source_entity = _entity_by_user_id(_jwt_user_id())
    destination_user, destination_entity = _entity_by_user_id(destination_user_id)
    if not source_user or not source_entity or not destination_user or not destination_entity:
        return error_response("Source or destination entity not found", "ENTITY_NOT_FOUND", 404)

    route_data = get_route_data(source_entity.lat, source_entity.lng, destination_entity.lat, destination_entity.lng)
    if not route_data:
        return error_response("Route unavailable for the selected entities", "ROUTE_UNAVAILABLE", 400)

    return success_response(
        data={
            **route_data,
            "source_entity": serialize_map_entity(source_user, source_entity),
            "destination_entity": serialize_map_entity(destination_user, destination_entity, route_data["source"]["lat"], route_data["source"]["lng"]),
        }
    )


@maps_bp.route("/update-my-location", methods=["POST"])
@role_required("buyer", "seller")
@approved_required
def update_my_location():
    entity = _current_entity()
    if not entity:
        return error_response("Entity profile not found", "ENTITY_NOT_FOUND", 404)

    data = request.get_json(silent=True) or {}
    lat = _coerce_float(data.get("lat"))
    lng = _coerce_float(data.get("lng"))

    if lat is not None and lng is not None:
        entity.lat = lat
        entity.lng = lng
    else:
        coordinates = geocode_address(
            data.get("address") or entity.address,
            data.get("city") or entity.city,
            data.get("state") or entity.state,
            data.get("pincode") or entity.pincode,
        )
        if not coordinates:
            return error_response("Unable to geocode this location", "GEOCODING_FAILED", 400)
        entity.address = data.get("address") or entity.address
        entity.city = data.get("city") or entity.city
        entity.state = data.get("state") or entity.state
        entity.pincode = data.get("pincode") or entity.pincode
        entity.lat = coordinates["lat"]
        entity.lng = coordinates["lng"]

    try:
        db.session.commit()
    except Exception as exc:
        db.session.rollback()
        return error_response(f"Failed to update location: {str(exc)}", "TRANSACTION_FAILED", 500)

    user = db.session.get(User, entity.user_id)
    map_realtime_bus.publish(
        "organization_location_updated" if entity.organization_profile else "location_updated",
        {"entity": serialize_map_entity(user, entity)},
    )
    map_realtime_bus.publish("entity_updated", {"entity": serialize_map_entity(user, entity)})

    return success_response(data=_location_payload(entity), message="Location updated successfully")


@maps_bp.route("/stream", methods=["GET"])
def stream_updates():
    user = _sse_user_from_token()
    if not user or (user.role != "admin" and user.status != "approved"):
        return error_response("Unauthorized", "UNAUTHORIZED", 401)

    last_event_id = request.args.get("last_event_id", default=0, type=int)

    @stream_with_context
    def event_stream():
        current_event_id = last_event_id
        while True:
            events = map_realtime_bus.since(current_event_id)
            if events:
                for event in events:
                    current_event_id = event["id"]
                    yield sse_encode(event)
            else:
                yield ": keep-alive\n\n"
            time.sleep(3)

    return Response(event_stream(), mimetype="text/event-stream")
