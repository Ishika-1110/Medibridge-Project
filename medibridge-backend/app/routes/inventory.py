from datetime import datetime
from decimal import Decimal
from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity
from .. import db
from ..middleware.decorators import role_required, approved_required
from ..models.medicine import Medicine
from ..models.inventory import Inventory, KitStockpile
from ..models.kit import Kit
from ..models.kit_item import KitItem
from ..models.entities import Entity
from ..services.maps_service import calculate_distance_km, find_nearest_sellers
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import log_action, MEDICINE_LISTED, KIT_CREATED

inventory_bp = Blueprint("inventory", __name__)


def _jwt_user_id():
    return int(get_jwt_identity())


def _parse_buyer_coordinates():
    try:
        buyer_lat = float(request.args.get("buyer_lat")) if request.args.get("buyer_lat") is not None else None
        buyer_lng = float(request.args.get("buyer_lng")) if request.args.get("buyer_lng") is not None else None
    except (TypeError, ValueError):
        return None, None, error_response("buyer_lat and buyer_lng must be valid decimals", "INVALID_COORDINATES", 400)
    return buyer_lat, buyer_lng, None


@inventory_bp.route("/medicines", methods=["POST"])
@role_required("seller")
@approved_required
def add_medicine():
    seller_id = _jwt_user_id()
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    expiry_date = data.get("expiry_date")
    available_quantity = data.get("available_quantity", 0)

    if not name or not expiry_date:
        return error_response("name and expiry_date are required", "FIELDS_REQUIRED", 400)

    try:
        available_quantity = int(available_quantity)
        if available_quantity < 0:
            return error_response("available_quantity must be >= 0", "INVALID_QUANTITY", 400)

        exp = datetime.fromisoformat(expiry_date).date()
        medicine = Medicine(
            seller_id=seller_id,
            name=name,
            generic_name=None,
            batch_number=f"INV-{seller_id}-{int(datetime.utcnow().timestamp())}",
            quantity=available_quantity,
            expiry_date=exp,
            mrp=Decimal("0.01"),
            category="other",
            manufacturer=None,
            description=None,
            is_sealed_confirmed=True,
            verification_status="approved",
            is_expired_flagged=False,
        )
        db.session.add(medicine)
        db.session.flush()

        inventory = Inventory(
            medicine_id=medicine.id,
            seller_id=seller_id,
            available_quantity=available_quantity,
            is_active=available_quantity > 0,
        )
        db.session.add(inventory)
        db.session.commit()
        log_action(
            seller_id,
            MEDICINE_LISTED,
            "medicine",
            medicine.id,
            {"inventory_id": inventory.id, "available_quantity": available_quantity},
        )
    except ValueError:
        db.session.rollback()
        return error_response("Invalid expiry_date format. Use YYYY-MM-DD", "INVALID_DATE", 400)
    except Exception as exc:
        db.session.rollback()
        return error_response(f"Unable to add medicine: {str(exc)}", "TRANSACTION_FAILED", 500)

    return success_response(
        data={"medicine": medicine.to_dict(), "inventory": inventory.to_dict()},
        message="Medicine added successfully",
        status_code=201,
    )


@inventory_bp.route("/kits", methods=["POST"])
@role_required("seller")
@approved_required
def add_kit():
    seller_id = _jwt_user_id()
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    available_kits = data.get("available_kits", 0)
    medicine_ids = data.get("medicine_ids") or []

    if not name:
        return error_response("name is required", "FIELDS_REQUIRED", 400)
    if not isinstance(medicine_ids, list):
        return error_response("medicine_ids must be a list", "INVALID_MEDICINE_IDS", 400)

    try:
        available_kits = int(available_kits)
        if available_kits < 0:
            return error_response("available_kits must be >= 0", "INVALID_QUANTITY", 400)

        kit = Kit(
            seller_id=seller_id,
            kit_type="other",
            kit_name=name,
            description=None,
            num_kits=available_kits,
            price_per_kit=Decimal("0.01"),
            is_sealed_confirmed=True,
            verification_status="approved",
            is_expired_flagged=False,
        )
        db.session.add(kit)
        db.session.flush()

        for med_id in medicine_ids:
            medicine = db.session.get(Medicine, int(med_id))
            if not medicine:
                db.session.rollback()
                return error_response(f"Medicine {med_id} not found", "MEDICINE_NOT_FOUND", 404)
            db.session.add(KitItem(kit_id=kit.id, medicine_id=medicine.id, quantity_per_kit=1))

        kit_stock = KitStockpile(
            kit_id=kit.id,
            seller_id=seller_id,
            available_kits=available_kits,
            is_active=available_kits > 0,
        )
        db.session.add(kit_stock)
        db.session.commit()
        log_action(
            seller_id,
            KIT_CREATED,
            "kit",
            kit.id,
            {"available_kits": available_kits, "medicine_count": len(medicine_ids)},
        )
    except Exception as exc:
        db.session.rollback()
        return error_response(f"Unable to add kit: {str(exc)}", "TRANSACTION_FAILED", 500)

    return success_response(
        data={"kit": kit.to_dict(), "kit_stockpile": kit_stock.to_dict()},
        message="Kit added successfully",
        status_code=201,
    )


@inventory_bp.route("/my-medicines", methods=["GET"])
@role_required("seller")
@approved_required
def my_medicines():
    seller_id = _jwt_user_id()
    rows = (
        db.session.query(Medicine, Inventory)
        .join(Inventory, Inventory.medicine_id == Medicine.id)
        .filter(Medicine.seller_id == seller_id)
        .order_by(Medicine.created_at.desc())
        .all()
    )
    items = []
    for medicine, inventory in rows:
        payload = medicine.to_dict()
        payload["inventory"] = inventory.to_dict()
        items.append(payload)
    return success_response(data={"items": items})


@inventory_bp.route("/medicines", methods=["GET"])
@role_required("buyer", "seller", "admin")
@approved_required
def list_medicines():
    page = int(request.args.get("page", 1))
    per_page = int(request.args.get("per_page", 20))
    name = (request.args.get("name") or "").strip()
    category = (request.args.get("category") or "").strip()
    expiry_from = (request.args.get("expiry_from") or "").strip()
    city = (request.args.get("city") or "").strip()
    state = (request.args.get("state") or "").strip()
    sort_by = (request.args.get("sort_by") or "").strip().lower()
    buyer_lat, buyer_lng, coordinate_error = _parse_buyer_coordinates()
    if coordinate_error:
        return coordinate_error

    from ..models.seller_trust_score import SellerTrustScore
    query = (
        db.session.query(Inventory, Medicine, Entity, SellerTrustScore)
        .join(Medicine, Medicine.id == Inventory.medicine_id)
        .join(Entity, Entity.user_id == Medicine.seller_id)
        .outerjoin(SellerTrustScore, SellerTrustScore.seller_id == Medicine.seller_id)
        .filter(
            Inventory.is_active.is_(True),
            Inventory.available_quantity > 0,
            Medicine.verification_status == "approved",
        )
        .order_by(Medicine.created_at.desc())
    )

    if name:
        query = query.filter(Medicine.name.ilike(f"%{name}%"))
    if category:
        query = query.filter(Medicine.category == category)
    if expiry_from:
        try:
            query = query.filter(Medicine.expiry_date >= datetime.fromisoformat(expiry_from).date())
        except ValueError:
            return error_response("Invalid expiry_from format. Use YYYY-MM-DD", "INVALID_DATE", 400)
    if city:
        query = query.filter(Entity.city.ilike(f"%{city}%"))
    if state:
        query = query.filter(Entity.state.ilike(f"%{state}%"))

    rows = query.offset((page - 1) * per_page).limit(per_page).all()
    items = []
    for inv, med, ent, ts in rows:
        distance_km = None
        if buyer_lat is not None and buyer_lng is not None and ent.lat is not None and ent.lng is not None:
            distance_km = calculate_distance_km(buyer_lat, buyer_lng, ent.lat, ent.lng)
        items.append(
            {
                "inventory_id": inv.id,
                "name": med.name,
                "generic_name": med.generic_name,
                "category": med.category,
                "available_quantity": inv.available_quantity,
                "listed_price": float(med.mrp),
                "expiry_date": med.expiry_date.isoformat(),
                "seller": {
                    "id": ent.user_id,
                    "name": med.seller.name if med.seller else None,
                    "city": ent.city,
                    "state": ent.state,
                    "entity_type": ent.entity_type,
                },
                "distance_km": distance_km,
                "seller_trust_level": ts.trust_level if ts else "unrated",
                "seller_average_score": float(ts.average_score) if ts else 0.00,
                "seller_total_ratings": ts.total_ratings if ts else 0,
                "medicine": med.to_dict(),
                "inventory": {**inv.to_dict(), "listed_price": float(med.mrp), "distance_km": distance_km},
            }
        )

    if sort_by == "distance":
        items.sort(key=lambda item: (item["distance_km"] is None, item["distance_km"] or 0))

    return success_response(data=items)


@inventory_bp.route("/medicines/<int:inventory_id>", methods=["GET"])
@role_required("buyer", "seller", "admin")
@approved_required
def get_medicine_detail(inventory_id):
    from ..models.seller_trust_score import SellerTrustScore
    row = (
        db.session.query(Inventory, Medicine, Entity, SellerTrustScore)
        .join(Medicine, Medicine.id == Inventory.medicine_id)
        .join(Entity, Entity.user_id == Medicine.seller_id)
        .outerjoin(SellerTrustScore, SellerTrustScore.seller_id == Medicine.seller_id)
        .filter(
            (Inventory.id == inventory_id) | (Inventory.medicine_id == inventory_id),
            Inventory.is_active.is_(True),
        )
        .first()
    )
    if not row:
        return error_response("Medicine inventory not found.", "NOT_FOUND", 404)

    inv, med, ent, ts = row
    buyer_lat, buyer_lng, coordinate_error = _parse_buyer_coordinates()
    if coordinate_error:
        return coordinate_error

    from ..repositories.allocation_rule_repository import AllocationRuleRepository
    from ..repositories.inventory_repository import InventoryRepository

    buyer_id = int(get_jwt_identity())
    today = datetime.utcnow()
    month_start = today.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    rule_repo = AllocationRuleRepository()
    inv_repo = InventoryRepository()

    rule = rule_repo.get_rule_for_item("medicine")
    usage_stats = {
        "monthly_total": inv_repo.get_monthly_total(buyer_id, med.id, "medicine", month_start),
        "lifetime_total": inv_repo.get_buyer_total(buyer_id, med.id, "medicine"),
    }
    distance_km = None
    nearest_sellers = []
    if buyer_lat is not None and buyer_lng is not None:
        distance_km = calculate_distance_km(buyer_lat, buyer_lng, ent.lat, ent.lng)
        nearest_sellers = find_nearest_sellers(buyer_lat, buyer_lng, "medicine", med.id, limit=3)

    return success_response(
        data={
            "inventory": {**inv.to_dict(), "listed_price": float(med.mrp), "distance_km": distance_km},
            "medicine": med.to_dict(),
            "seller": {
                "id": ent.user_id,
                "name": med.seller.name if med.seller else None,
                "city": ent.city,
                "state": ent.state,
                "entity_type": ent.entity_type,
            },
            "allocation_rule": rule.to_dict() if rule else None,
            "usage_stats": usage_stats,
            "seller_trust_score": ts.to_dict() if ts else None,
            "distance_km": distance_km,
            "nearest_sellers": nearest_sellers,
        }
    )


@inventory_bp.route("/catalog", methods=["GET"])
@role_required("buyer", "seller", "admin")
def catalog():
    medicines = (
        db.session.query(Medicine, Inventory)
        .join(Inventory, Inventory.medicine_id == Medicine.id)
        .filter(Inventory.is_active.is_(True), Inventory.available_quantity > 0)
        .all()
    )
    kits = (
        db.session.query(Kit, KitStockpile)
        .join(KitStockpile, KitStockpile.kit_id == Kit.id)
        .filter(KitStockpile.is_active.is_(True), KitStockpile.available_kits > 0)
        .all()
    )

    medicine_items = []
    for medicine, inventory in medicines:
        medicine_items.append(
            {
                "item_type": "medicine",
                "item_id": medicine.id,
                "name": medicine.name,
                "seller_id": medicine.seller_id,
                "available_quantity": inventory.available_quantity,
                "expiry_date": medicine.expiry_date.isoformat(),
            }
        )

    kit_items = []
    for kit, kit_stock in kits:
        kit_items.append(
            {
                "item_type": "kit",
                "item_id": kit.id,
                "name": kit.kit_name,
                "seller_id": kit.seller_id,
                "available_kits": kit_stock.available_kits,
            }
        )

    return success_response(data={"medicines": medicine_items, "kits": kit_items})


@inventory_bp.route("/sellers/<int:seller_id>/ratings", methods=["GET"])
@role_required("buyer", "seller", "admin")
@approved_required
def get_public_seller_ratings(seller_id):
    page = int(request.args.get("page", 1))
    per_page = int(request.args.get("per_page", 10))
    
    from ..models.rating import Rating
    from ..models.order import Order
    from ..models.entities import Entity

    query = (
        db.session.query(Rating, Order, Entity)
        .join(Order, Order.id == Rating.order_id)
        .join(Entity, Entity.user_id == Rating.buyer_id)
        .filter(Rating.seller_id == seller_id, Rating.is_visible == True)
        .order_by(Rating.created_at.desc())
    )
    
    pagination = query.paginate(page=page, per_page=per_page, error_out=False)
    
    results = []
    for rating, order, entity in pagination.items:
        results.append({
            "id": rating.id,
            "score": rating.score,
            "review": rating.review,
            "created_at": rating.created_at.isoformat(),
            "buyer_entity_type": entity.entity_type,
        })
        
    return success_response(data={
        "ratings": results,
        "total": pagination.total,
        "pages": pagination.pages,
        "current_page": page
    })


@inventory_bp.route("/sellers/<int:seller_id>/trust-score", methods=["GET"])
@role_required("buyer", "seller", "admin")
@approved_required
def get_public_seller_trust_score(seller_id):
    from ..models.seller_trust_score import SellerTrustScore
    ts = db.session.query(SellerTrustScore).filter_by(seller_id=seller_id).first()
    
    if not ts:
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
