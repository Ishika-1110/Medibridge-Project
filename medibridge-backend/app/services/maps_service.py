import json
import math
import time
from decimal import Decimal
from hashlib import sha256
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from flask import current_app

from .. import db
from ..models.entities import Entity
from ..models.inventory import Inventory
from ..models.kit import Kit
from ..models.kit_inventory import KitInventory
from ..models.medicine import Medicine
from ..models.organization_profile import OrganizationProfile
from ..models.users import User

FALLBACK_CITY_COORDINATES = {
    ("bareilly", "uttar pradesh"): (28.3670, 79.4304),
    ("new delhi", "delhi"): (28.6139, 77.2090),
    ("delhi", "delhi"): (28.7041, 77.1025),
    ("noida", "uttar pradesh"): (28.5355, 77.3910),
    ("gurugram", "haryana"): (28.4595, 77.0266),
    ("mumbai", "maharashtra"): (19.0760, 72.8777),
    ("pune", "maharashtra"): (18.5204, 73.8567),
    ("bengaluru", "karnataka"): (12.9716, 77.5946),
    ("bangalore", "karnataka"): (12.9716, 77.5946),
    ("hyderabad", "telangana"): (17.3850, 78.4867),
    ("chennai", "tamil nadu"): (13.0827, 80.2707),
    ("kolkata", "west bengal"): (22.5726, 88.3639),
    ("ahmedabad", "gujarat"): (23.0225, 72.5714),
    ("jaipur", "rajasthan"): (26.9124, 75.7873),
    ("lucknow", "uttar pradesh"): (26.8467, 80.9462),
    ("bhopal", "madhya pradesh"): (23.2599, 77.4126),
    ("kochi", "kerala"): (9.9312, 76.2673),
}

FALLBACK_STATE_COORDINATES = {
    "andhra pradesh": (16.5062, 80.6480),
    "arunachal pradesh": (27.0844, 93.6053),
    "assam": (26.1445, 91.7362),
    "bihar": (25.5941, 85.1376),
    "chhattisgarh": (21.2514, 81.6296),
    "delhi": (28.7041, 77.1025),
    "goa": (15.4909, 73.8278),
    "gujarat": (23.0225, 72.5714),
    "haryana": (30.7333, 76.7794),
    "himachal pradesh": (31.1048, 77.1734),
    "jharkhand": (23.3441, 85.3096),
    "karnataka": (12.9716, 77.5946),
    "kerala": (8.5241, 76.9366),
    "madhya pradesh": (23.2599, 77.4126),
    "maharashtra": (19.0760, 72.8777),
    "odisha": (20.2961, 85.8245),
    "punjab": (30.7333, 76.7794),
    "rajasthan": (26.9124, 75.7873),
    "tamil nadu": (13.0827, 80.2707),
    "telangana": (17.3850, 78.4867),
    "uttar pradesh": (26.8467, 80.9462),
    "uttarakhand": (30.3165, 78.0322),
    "west bengal": (22.5726, 88.3639),
}

BAREILLY_CENTER = (28.3670, 79.4304)
BAREILLY_RING_LOCATIONS = [
    ("Faridpur Road", 28.2578, 79.4402),
    ("Nawabganj Road", 28.4806, 79.5141),
    ("Bhojipura Belt", 28.4301, 79.6728),
    ("Fatehganj West Corridor", 28.5214, 79.3138),
    ("Baheri Approach", 28.5617, 79.4944),
    ("Aonla Road", 28.2507, 79.1745),
    ("Meerganj Side", 28.5459, 79.2044),
    ("Bhadpura Edge", 28.1962, 79.3389),
]


def _safe_float(value):
    if value is None:
        return None
    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _fetch_json(url, params=None, headers=None):
    try:
        query_string = urlencode(params or {})
        final_url = f"{url}?{query_string}" if query_string else url
        request = Request(final_url, headers=headers or {})
        with urlopen(request, timeout=10) as response:
            return json.loads(response.read().decode("utf-8"))
    except Exception as exc:
        try:
            current_app.logger.warning("Maps request failed: %s", str(exc))
        except Exception:
            pass
        return None


def _destination_from_bearing(lat, lng, bearing_degrees, distance_km):
    radius = 6371.0
    bearing = math.radians(bearing_degrees)
    lat1 = math.radians(lat)
    lng1 = math.radians(lng)
    angular_distance = distance_km / radius

    lat2 = math.asin(
        math.sin(lat1) * math.cos(angular_distance)
        + math.cos(lat1) * math.sin(angular_distance) * math.cos(bearing)
    )
    lng2 = lng1 + math.atan2(
        math.sin(bearing) * math.sin(angular_distance) * math.cos(lat1),
        math.cos(angular_distance) - math.sin(lat1) * math.sin(lat2),
    )
    return round(math.degrees(lat2), 7), round(math.degrees(lng2), 7)


def generate_bareilly_seller_coordinates(seed_value):
    base_lat, base_lng = BAREILLY_CENTER
    digest = sha256(str(seed_value).encode("utf-8")).hexdigest()
    angle = int(digest[:8], 16) % 360
    distance = 20 + (int(digest[8:16], 16) % 6)
    lat, lng = _destination_from_bearing(base_lat, base_lng, angle, distance)
    locality_name, local_lat, local_lng = BAREILLY_RING_LOCATIONS[int(digest[16:24], 16) % len(BAREILLY_RING_LOCATIONS)]
    blended_lat = round((lat * 0.6) + (local_lat * 0.4), 7)
    blended_lng = round((lng * 0.6) + (local_lng * 0.4), 7)
    final_distance = calculate_distance_km(base_lat, base_lng, blended_lat, blended_lng)
    if final_distance is None or final_distance < 20 or final_distance > 25:
        blended_lat, blended_lng = lat, lng
        final_distance = calculate_distance_km(base_lat, base_lng, blended_lat, blended_lng)
    return {
        "lat": Decimal(str(blended_lat)),
        "lng": Decimal(str(blended_lng)),
        "locality_hint": locality_name,
        "distance_from_bareilly_km": final_distance,
    }


def normalize_seller_entity_to_bareilly_radius(entity, seed_value=None):
    coordinates = generate_bareilly_seller_coordinates(seed_value or entity.user_id or entity.id)
    entity.lat = coordinates["lat"]
    entity.lng = coordinates["lng"]
    if not entity.city:
        entity.city = "Bareilly"
    if not entity.state:
        entity.state = "Uttar Pradesh"
    return coordinates


def get_route_data(source_lat, source_lng, destination_lat, destination_lng):
    source_lat = _safe_float(source_lat)
    source_lng = _safe_float(source_lng)
    destination_lat = _safe_float(destination_lat)
    destination_lng = _safe_float(destination_lng)

    if None in {source_lat, source_lng, destination_lat, destination_lng}:
        return None

    payload = _fetch_json(
        "https://router.project-osrm.org/route/v1/driving/"
        f"{source_lng},{source_lat};{destination_lng},{destination_lat}",
        params={"overview": "full", "geometries": "geojson", "steps": "false"},
        headers={"User-Agent": "MediBridge/1.0"},
    )
    if payload and payload.get("routes"):
        route = payload["routes"][0]
        coordinates = route.get("geometry", {}).get("coordinates") or []
        return {
            "distance_km": round((route.get("distance") or 0) / 1000, 1),
            "duration_minutes": int(round((route.get("duration") or 0) / 60)),
            "polyline": [[lat, lng] for lng, lat in coordinates],
            "source": {"lat": source_lat, "lng": source_lng},
            "destination": {"lat": destination_lat, "lng": destination_lng},
            "mode": "road",
        }

    fallback_distance = calculate_distance_km(source_lat, source_lng, destination_lat, destination_lng)
    return {
        "distance_km": fallback_distance,
        "duration_minutes": int(round(((fallback_distance or 0) / 35) * 60)) if fallback_distance is not None else None,
        "polyline": [[source_lat, source_lng], [destination_lat, destination_lng]],
        "source": {"lat": source_lat, "lng": source_lng},
        "destination": {"lat": destination_lat, "lng": destination_lng},
        "mode": "straight_line",
    }


def serialize_map_entity(user, entity, current_lat=None, current_lng=None):
    profile = getattr(entity, "organization_profile", None)
    distance_km = None
    if current_lat is not None and current_lng is not None and entity.lat is not None and entity.lng is not None:
        distance_km = calculate_distance_km(current_lat, current_lng, entity.lat, entity.lng)

    return {
        "id": entity.id,
        "user_id": user.id,
        "name": user.name,
        "role": user.role,
        "entity_type": entity.entity_type,
        "address": entity.address,
        "city": entity.city,
        "state": entity.state,
        "pincode": entity.pincode,
        "contact_number": entity.contact_number,
        "lat": _safe_float(entity.lat),
        "lng": _safe_float(entity.lng),
        "distance_km": distance_km,
        "approval_status": entity.approval_status,
        "organization_name": profile.organization_name if profile else user.name,
        "organization_category": profile.organization_category if profile else entity.entity_type,
        "locality": profile.locality if profile else None,
        "email": profile.email if profile else user.email,
        "website": profile.website if profile else None,
        "description": profile.description if profile else None,
        "verification_status": profile.verification_status if profile else entity.approval_status,
        "verification_source": profile.verification_source if profile else None,
        "review_notes": profile.review_notes if profile else None,
        "matched_source_name": profile.matched_source_name if profile else None,
        "is_publicly_visible": bool(profile and profile.verification_status == "verified" and profile.is_active),
        "created_at": entity.created_at.isoformat() if entity.created_at else None,
    }


def _fallback_coordinates(city, state):
    city_key = str(city or "").strip().lower()
    state_key = str(state or "").strip().lower()

    if (city_key, state_key) in FALLBACK_CITY_COORDINATES:
        lat, lng = FALLBACK_CITY_COORDINATES[(city_key, state_key)]
        return {"lat": Decimal(str(lat)), "lng": Decimal(str(lng))}

    if state_key in FALLBACK_STATE_COORDINATES:
        lat, lng = FALLBACK_STATE_COORDINATES[state_key]
        return {"lat": Decimal(str(lat)), "lng": Decimal(str(lng))}

    return None


def geocode_address(address, city, state, pincode):
    full_address = ", ".join(
        [
            part
            for part in [address, city, state, pincode, "India"]
            if part not in (None, "")
        ]
    )
    if not full_address:
        return None

    provider = str(current_app.config.get("MAPS_PROVIDER", "google")).strip().lower()
    api_key = current_app.config.get("GOOGLE_MAPS_API_KEY")

    try:
        if provider == "openstreetmap":
            time.sleep(1)
            payload = _fetch_json(
                "https://nominatim.openstreetmap.org/search",
                params={"q": full_address, "format": "json", "limit": 1},
                headers={"User-Agent": "MediBridge/1.0"},
            )
            if not payload:
                return _fallback_coordinates(city, state)
            first = payload[0]
            lat = _safe_float(first.get("lat"))
            lng = _safe_float(first.get("lon"))
        else:
            if not api_key:
                return _fallback_coordinates(city, state)
            payload = _fetch_json(
                "https://maps.googleapis.com/maps/api/geocode/json",
                params={"address": full_address, "key": api_key},
            )
            if not payload or payload.get("status") != "OK":
                return _fallback_coordinates(city, state)
            location = ((payload.get("results") or [{}])[0].get("geometry") or {}).get("location") or {}
            lat = _safe_float(location.get("lat"))
            lng = _safe_float(location.get("lng"))
    except Exception:
        return _fallback_coordinates(city, state)

    if lat is None or lng is None:
        return _fallback_coordinates(city, state)

    return {
        "lat": Decimal(str(round(lat, 7))),
        "lng": Decimal(str(round(lng, 7))),
    }


def calculate_distance_km(lat1, lng1, lat2, lng2):
    lat1 = _safe_float(lat1)
    lng1 = _safe_float(lng1)
    lat2 = _safe_float(lat2)
    lng2 = _safe_float(lng2)
    if None in {lat1, lng1, lat2, lng2}:
        return None

    radius = 6371
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1))
        * math.cos(math.radians(lat2))
        * math.sin(dlng / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(radius * c, 1)


def _serialize_seller_row(user, entity, available_quantity, listed_price, distance_km, item_id, inventory_id):
    return {
        "seller_id": user.id,
        "seller_name": user.name,
        "entity_type": entity.entity_type,
        "city": entity.city,
        "state": entity.state,
        "lat": _safe_float(entity.lat),
        "lng": _safe_float(entity.lng),
        "distance_km": distance_km,
        "item_id": int(item_id),
        "inventory_id": int(inventory_id),
        "available_quantity": int(available_quantity or 0),
        "listed_price": float(listed_price or 0),
    }


def _matching_medicine_rows(item_id):
    base = db.session.get(Medicine, item_id)
    if not base:
        return []

    query = (
        db.session.query(Inventory, Medicine, Entity, User)
        .join(Medicine, Medicine.id == Inventory.medicine_id)
        .join(User, User.id == Medicine.seller_id)
        .join(Entity, Entity.user_id == Medicine.seller_id)
        .filter(
            Inventory.is_active.is_(True),
            Inventory.available_quantity > 0,
            Medicine.verification_status == "approved",
            Entity.approval_status == "approved",
            Entity.lat.isnot(None),
            Entity.lng.isnot(None),
            Medicine.name == base.name,
        )
    )
    if base.generic_name:
        query = query.filter(Medicine.generic_name == base.generic_name)
    return query.all()


def _matching_kit_rows(item_id):
    base = db.session.get(Kit, item_id)
    if not base:
        return []

    query = (
        db.session.query(KitInventory, Kit, Entity, User)
        .join(Kit, Kit.id == KitInventory.kit_id)
        .join(User, User.id == Kit.seller_id)
        .join(Entity, Entity.user_id == Kit.seller_id)
        .filter(
            KitInventory.is_active.is_(True),
            KitInventory.available_kits > 0,
            Kit.verification_status == "approved",
            Entity.approval_status == "approved",
            Entity.lat.isnot(None),
            Entity.lng.isnot(None),
        )
        .filter((Kit.kit_name == base.kit_name) | (Kit.kit_type == base.kit_type))
    )
    return query.all()


def find_nearest_sellers(buyer_lat, buyer_lng, item_type, item_id, limit=5):
    buyer_lat = _safe_float(buyer_lat)
    buyer_lng = _safe_float(buyer_lng)
    if buyer_lat is None or buyer_lng is None:
        return []

    rows = _matching_medicine_rows(item_id) if item_type == "medicine" else _matching_kit_rows(item_id)
    sellers = []

    for row in rows:
        if item_type == "medicine":
            inventory, medicine, entity, user = row
            available_quantity = inventory.available_quantity
            listed_price = medicine.mrp
            item_id = medicine.id
            inventory_id = inventory.id
        else:
            inventory, kit, entity, user = row
            available_quantity = inventory.available_kits
            listed_price = inventory.listed_price or kit.price_per_kit
            item_id = kit.id
            inventory_id = inventory.id

        distance_km = calculate_distance_km(buyer_lat, buyer_lng, entity.lat, entity.lng)
        sellers.append(
            _serialize_seller_row(
                user=user,
                entity=entity,
                available_quantity=available_quantity,
                listed_price=listed_price,
                distance_km=distance_km,
                item_id=item_id,
                inventory_id=inventory_id,
            )
        )

    sellers.sort(key=lambda item: (item["distance_km"] is None, item["distance_km"] or 0, item["listed_price"]))
    return sellers[: max(1, int(limit or 5))]
