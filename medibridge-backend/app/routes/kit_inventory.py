from flask import Blueprint, request
from sqlalchemy import select, desc, and_
from flask_jwt_extended import get_jwt_identity
from .. import db
from ..models.kit import Kit
from ..models.kit_inventory import KitInventory
from ..models.entities import Entity
from ..services.maps_service import calculate_distance_km, find_nearest_sellers
from ..middleware.decorators import role_required, approved_required
from ..utils.response_helper import success_response, error_response

kit_inventory_bp = Blueprint('kit_inventory', __name__)


def _serialize_kit_inventory(kit_inv):
    kit = kit_inv.kit
    entity = db.session.execute(
        select(Entity).where(Entity.user_id == kit.seller_id)
    ).scalar_one_or_none()

    return {
        'kit_inventory_id': kit_inv.id,
        'kit_id': kit.id,
        'kit_name': kit.kit_name,
        'kit_type': kit.kit_type,
        'description': kit.description,
        'available_kits': kit_inv.available_kits,
        'listed_price': float(kit_inv.listed_price) if kit_inv.listed_price else None,
        'num_medicines': len(kit.items),
        'seller': {
            'id': entity.user_id if entity else None,
            'name': kit.seller.name if kit.seller else None,
            'city': entity.city if entity else None,
            'state': entity.state if entity else None,
            'entity_type': entity.entity_type if entity else None,
        },
        'distance_km': getattr(kit_inv, 'distance_km', None),
        'seller_trust_score': kit_inv.trusted_score_dict if hasattr(kit_inv, 'trusted_score_dict') else None,
        'items': [item.to_dict() for item in kit.items],
    }


def _parse_buyer_coordinates():
    try:
        buyer_lat = float(request.args.get("buyer_lat")) if request.args.get("buyer_lat") is not None else None
        buyer_lng = float(request.args.get("buyer_lng")) if request.args.get("buyer_lng") is not None else None
    except (TypeError, ValueError):
        return None, None, error_response("buyer_lat and buyer_lng must be valid decimals", "INVALID_COORDINATES", 400)
    return buyer_lat, buyer_lng, None


@kit_inventory_bp.route('/', methods=['GET'])
@role_required('buyer', 'admin')
@approved_required
def browse_kit_inventory():
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 20))
    kit_type = request.args.get('kit_type')
    kit_name = request.args.get('kit_name')
    city = request.args.get('city')
    state = request.args.get('state')
    min_price = request.args.get('min_price', type=float)
    max_price = request.args.get('max_price', type=float)
    sort_by = (request.args.get('sort_by') or '').strip().lower()
    buyer_lat, buyer_lng, coordinate_error = _parse_buyer_coordinates()
    if coordinate_error:
        return coordinate_error

    from ..models.seller_trust_score import SellerTrustScore
    
    # We use add_columns to fetch SellerTrustScore along with KitInventory
    stmt = (
        select(KitInventory, SellerTrustScore)
        .join(Kit, Kit.id == KitInventory.kit_id)
        .outerjoin(SellerTrustScore, SellerTrustScore.seller_id == Kit.seller_id)
        .where(KitInventory.is_active == True)
    )

    if kit_type:
        stmt = stmt.where(Kit.kit_type == kit_type)
    if kit_name:
        stmt = stmt.where(Kit.kit_name.ilike(f'%{kit_name}%'))
    if min_price is not None:
        stmt = stmt.where(KitInventory.listed_price >= min_price)
    if max_price is not None:
        stmt = stmt.where(KitInventory.listed_price <= max_price)

    # Location filters require joining Entity
    if city or state:
        stmt = stmt.join(Entity, Entity.user_id == Kit.seller_id)
        if city:
            stmt = stmt.where(Entity.city.ilike(f'%{city}%'))
        if state:
            stmt = stmt.where(Entity.state.ilike(f'%{state}%'))

    stmt = stmt.order_by(KitInventory.listed_price.asc())

    total = db.session.execute(select(db.func.count()).select_from(stmt.subquery())).scalar()
    results = db.session.execute(stmt.offset((page - 1) * per_page).limit(per_page)).all()

    items = []
    for row in results:
        ki = row.KitInventory
        ts = row.SellerTrustScore
        # Attach the trust score dict temporarily to serialization logic
        ki.trusted_score_dict = ts.to_dict() if ts else None
        entity = db.session.execute(select(Entity).where(Entity.user_id == ki.kit.seller_id)).scalar_one_or_none()
        ki.distance_km = (
            calculate_distance_km(buyer_lat, buyer_lng, entity.lat, entity.lng)
            if buyer_lat is not None and buyer_lng is not None and entity and entity.lat is not None and entity.lng is not None
            else None
        )
        items.append(_serialize_kit_inventory(ki))

    if sort_by == 'distance':
        items.sort(key=lambda item: (item['distance_km'] is None, item['distance_km'] or 0))

    return success_response(data={
        'kits': items,
        'page': page, 'per_page': per_page, 'total': total,
        'total_pages': (total + per_page - 1) // per_page
    })


@kit_inventory_bp.route('/<int:kit_inv_id>', methods=['GET'])
@role_required('buyer', 'admin')
@approved_required
def get_kit_inventory_detail(kit_inv_id):
    from ..models.seller_trust_score import SellerTrustScore
    
    result = db.session.execute(
        select(KitInventory, SellerTrustScore)
        .join(Kit, Kit.id == KitInventory.kit_id)
        .outerjoin(SellerTrustScore, SellerTrustScore.seller_id == Kit.seller_id)
        .where(
            ((KitInventory.id == kit_inv_id) | (KitInventory.kit_id == kit_inv_id)),
            KitInventory.is_active == True,
        )
    ).first()
    
    if not result:
        return error_response("Kit not found in inventory.", "NOT_FOUND", 404)

    kit_inv, ts = result
    kit_inv.trusted_score_dict = ts.to_dict() if ts else None
    buyer_lat, buyer_lng, coordinate_error = _parse_buyer_coordinates()
    if coordinate_error:
        return coordinate_error

    # --- Allocation Rule & Stats ---
    from ..repositories.allocation_rule_repository import AllocationRuleRepository
    from ..repositories.inventory_repository import InventoryRepository
    from datetime import datetime
    rule_repo = AllocationRuleRepository()
    inv_repo = InventoryRepository()
    
    rule = rule_repo.get_rule_for_item('kit')
    buyer_id = int(get_jwt_identity())
    today = datetime.utcnow()
    month_start = today.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    
    usage_stats = {
        'monthly_total': inv_repo.get_monthly_total(buyer_id, kit_inv.kit_id, 'kit', month_start),
        'lifetime_total': inv_repo.get_buyer_total(buyer_id, kit_inv.kit_id, 'kit')
    }
    entity = db.session.execute(select(Entity).where(Entity.user_id == kit_inv.kit.seller_id)).scalar_one_or_none()
    kit_inv.distance_km = (
        calculate_distance_km(buyer_lat, buyer_lng, entity.lat, entity.lng)
        if buyer_lat is not None and buyer_lng is not None and entity and entity.lat is not None and entity.lng is not None
        else None
    )

    data = _serialize_kit_inventory(kit_inv)
    data['allocation_rule'] = rule.to_dict() if rule else None
    data['usage_stats'] = usage_stats
    data['nearest_sellers'] = find_nearest_sellers(buyer_lat, buyer_lng, 'kit', kit_inv.kit_id, limit=3) if buyer_lat is not None and buyer_lng is not None else []
    
    return success_response(data=data)
