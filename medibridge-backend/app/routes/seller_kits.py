from flask import Blueprint, request
from sqlalchemy import select, desc
from datetime import datetime
from flask_jwt_extended import get_jwt_identity
from .. import db
from ..models.kit import Kit
from ..models.kit_item import KitItem
from ..models.kit_inventory import KitInventory
from ..models.medicine import Medicine
from ..models.inventory import Inventory
from ..middleware.decorators import role_required, approved_required
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import log_action, KIT_CREATED, KIT_UPDATED, KIT_DELETED
from ..utils.sanitizer import sanitize_string, sanitize_int, sanitize_decimal

seller_kits_bp = Blueprint('seller_kits', __name__)

KIT_TYPES = ['fever_kit', 'diabetes_kit', 'first_aid_kit', 'bp_care_kit',
             'wound_care_kit', 'general_kit', 'other']


def _validate_and_build_items(seller_id, items_data, num_kits):
    """
    Validates each medicine in items_data for a given seller and num_kits.
    Returns (validated_items_list, error_response_or_None)
    validated_items_list is a list of dicts with medicine object + qty.
    """
    today = datetime.utcnow().date()
    validated = []

    for i, item in enumerate(items_data):
        med_id = item.get('medicine_id')
        qty = item.get('quantity_per_kit')

        if not med_id or not qty:
            return None, error_response(
                f"Item {i+1}: medicine_id and quantity_per_kit are required.", "ITEM_FIELDS_REQUIRED", 400
            )
        try:
            qty = int(qty)
            if qty <= 0:
                raise ValueError
        except (ValueError, TypeError):
            return None, error_response(f"Item {i+1}: quantity_per_kit must be a positive integer.", "INVALID_QTY", 400)

        # Fetch medicine and validate
        med = db.session.get(Medicine, med_id)
        if not med or med.seller_id != int(seller_id):
            return None, error_response(
                f"Item {i+1}: Medicine ID {med_id} not found or does not belong to you.", "MEDICINE_NOT_FOUND", 404
            )
        if med.verification_status != 'approved':
            return None, error_response(
                f"Item {i+1}: '{med.name}' is not approved. Only approved medicines can be in kits.", "MEDICINE_NOT_APPROVED", 400
            )
        if med.expiry_date <= today:
            return None, error_response(
                f"Item {i+1}: '{med.name}' has expired and cannot be added to kits.", "MEDICINE_EXPIRED", 400
            )

        # Stock check against inventory
        inv = db.session.execute(
            select(Inventory).where(Inventory.medicine_id == med_id, Inventory.is_active == True)
        ).scalar_one_or_none()

        if not inv:
            return None, error_response(
                f"Item {i+1}: '{med.name}' has no active inventory entry.", "NO_INVENTORY", 400
            )
        required_stock = qty * num_kits
        if inv.available_quantity < required_stock:
            return None, error_response(
                f"Item {i+1}: Insufficient stock for '{med.name}'. "
                f"Need {required_stock} units, only {inv.available_quantity} available.",
                "INSUFFICIENT_STOCK", 400
            )

        validated.append({'medicine': med, 'qty': qty})

    return validated, None


@seller_kits_bp.route('/eligible-medicines', methods=['GET'])
@role_required('seller')
@approved_required
def get_eligible_medicines():
    """Return approved, non-expired medicines with active inventory for this seller."""
    seller_id = int(get_jwt_identity())
    today = datetime.utcnow().date()

    stmt = (
        select(Medicine, Inventory)
        .join(Inventory, Inventory.medicine_id == Medicine.id)
        .where(
            Medicine.seller_id == int(seller_id),
            Medicine.verification_status == 'approved',
            Medicine.expiry_date > today,
            Inventory.is_active == True,
            Inventory.available_quantity > 0
        )
        .order_by(Medicine.name)
    )
    results = db.session.execute(stmt).all()

    data = []
    for med, inv in results:
        d = med.to_dict()
        d['available_quantity'] = inv.available_quantity
        data.append(d)

    return success_response(data=data)


@seller_kits_bp.route('/', methods=['POST'])
@role_required('seller')
@approved_required
def create_kit():
    seller_id = int(get_jwt_identity())
    data = request.get_json()

    # Required field checks
    required = ['kit_type', 'kit_name', 'num_kits', 'price_per_kit', 'is_sealed_confirmed', 'items']
    if not all(f in data for f in required):
        return error_response("Missing required kit fields.", "FIELDS_REQUIRED", 400)

    if not data.get('is_sealed_confirmed'):
        return error_response("Kits must be confirmed as sealed and valid.", "NOT_SEALED", 400)

    if data['kit_type'] not in KIT_TYPES:
        return error_response("Invalid kit_type.", "INVALID_KIT_TYPE", 400)

    try:
        num_kits = sanitize_int(data['num_kits'], min_val=1, max_val=10000000)
        price = sanitize_decimal(data['price_per_kit'], min_val=0.01)
        if num_kits <= 0 or price <= 0:
            raise ValueError
    except (ValueError, TypeError):
        return error_response("num_kits and price_per_kit must be positive numbers.", "INVALID_NUMBERS", 400)

    items_data = data.get('items', [])
    if not items_data:
        return error_response("At least one medicine item is required.", "NO_ITEMS", 400)

    validated_items, err = _validate_and_build_items(seller_id, items_data, num_kits)
    if err:
        return err

    # Create Kit
    kit = Kit(
        seller_id=int(seller_id),
        kit_type=data['kit_type'],
        kit_name=sanitize_string(data.get('kit_name'), 150),
        description=sanitize_string(data.get('description'), 1000) or None,
        num_kits=num_kits,
        price_per_kit=price,
        is_sealed_confirmed=True,
        verification_status='approved'
    )
    db.session.add(kit)
    db.session.flush()  # Get kit.id without committing

    for v in validated_items:
        db.session.add(KitItem(
            kit_id=kit.id,
            medicine_id=v['medicine'].id,
            quantity_per_kit=v['qty']
        ))

    db.session.add(
        KitInventory(
            kit_id=kit.id,
            available_kits=num_kits,
            listed_price=price,
            is_active=num_kits > 0
        )
    )

    db.session.commit()
    log_action(int(seller_id), KIT_CREATED, 'kit', kit.id, {'kit_name': kit.kit_name})

    return success_response(data=kit.to_dict(include_items=True), message="Kit created successfully and added to kit inventory.", status_code=201)


@seller_kits_bp.route('/', methods=['GET'])
@role_required('seller')
@approved_required
def get_my_kits():
    seller_id = int(get_jwt_identity())
    status = request.args.get('status')
    kit_type = request.args.get('kit_type')
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 20))

    stmt = select(Kit).where(Kit.seller_id == int(seller_id))
    if status:
        stmt = stmt.where(Kit.verification_status == status)
    if kit_type:
        stmt = stmt.where(Kit.kit_type == kit_type)
    stmt = stmt.order_by(desc(Kit.created_at))

    total = db.session.execute(select(db.func.count()).select_from(stmt.subquery())).scalar()
    kits = db.session.execute(stmt.offset((page - 1) * per_page).limit(per_page)).scalars().all()

    return success_response(data={
        'kits': [k.to_dict(include_items=True) for k in kits],
        'page': page,
        'per_page': per_page,
        'total': total,
        'total_pages': (total + per_page - 1) // per_page
    })


@seller_kits_bp.route('/<int:kit_id>', methods=['GET'])
@role_required('seller')
@approved_required
def get_kit_detail(kit_id):
    seller_id = int(get_jwt_identity())
    kit = db.session.get(Kit, kit_id)

    if not kit or kit.seller_id != int(seller_id):
        return error_response("Kit not found or unauthorized.", "NOT_FOUND", 404)

    return success_response(data=kit.to_dict(include_items=True))


@seller_kits_bp.route('/<int:kit_id>', methods=['PUT'])
@role_required('seller')
@approved_required
def update_kit(kit_id):
    seller_id = int(get_jwt_identity())
    kit = db.session.get(Kit, kit_id)

    if not kit or kit.seller_id != int(seller_id):
        return error_response("Kit not found or unauthorized.", "NOT_FOUND", 404)

    if kit.verification_status == 'rejected':
        return error_response("Rejected kits cannot be edited.", "INVALID_STATUS", 400)

    data = request.get_json()

    if 'kit_type' in data:
        if data['kit_type'] not in KIT_TYPES:
            return error_response("Invalid kit_type.", "INVALID_KIT_TYPE", 400)
        kit.kit_type = data['kit_type']

    if 'kit_name' in data:
        kit.kit_name = sanitize_string(data['kit_name'], 150)
    if 'description' in data:
        kit.description = sanitize_string(data['description'], 1000) or None

    if 'num_kits' in data:
        try:
            n = sanitize_int(data['num_kits'], min_val=1, max_val=10000000)
            if n <= 0: raise ValueError
            kit.num_kits = n
        except (ValueError, TypeError):
            return error_response("num_kits must be a positive integer.", "INVALID_NUMBERS", 400)

    if 'price_per_kit' in data:
        try:
            p = sanitize_decimal(data['price_per_kit'], min_val=0.01)
            if p <= 0: raise ValueError
            kit.price_per_kit = p
        except (ValueError, TypeError):
            return error_response("price_per_kit must be a positive number.", "INVALID_NUMBERS", 400)

    # Replace items if provided
    if 'items' in data:
        items_data = data['items']
        if not items_data:
            return error_response("At least one medicine item is required.", "NO_ITEMS", 400)

        validated_items, err = _validate_and_build_items(seller_id, items_data, kit.num_kits)
        if err:
            return err

        # Delete existing items and replace
        for old_item in kit.items:
            db.session.delete(old_item)
        db.session.flush()

        for v in validated_items:
            db.session.add(KitItem(kit_id=kit.id, medicine_id=v['medicine'].id, quantity_per_kit=v['qty']))

    kit_inv = db.session.execute(
        select(KitInventory).where(KitInventory.kit_id == kit.id)
    ).scalar_one_or_none()
    if kit_inv:
        kit_inv.available_kits = kit.num_kits
        kit_inv.listed_price = kit.price_per_kit
        kit_inv.is_active = kit.num_kits > 0
    else:
        db.session.add(
            KitInventory(
                kit_id=kit.id,
                available_kits=kit.num_kits,
                listed_price=kit.price_per_kit,
                is_active=kit.num_kits > 0
            )
        )

    db.session.commit()
    log_action(int(seller_id), KIT_UPDATED, 'kit', kit.id, {'kit_name': kit.kit_name})

    return success_response(data=kit.to_dict(include_items=True), message="Kit updated successfully.")


@seller_kits_bp.route('/<int:kit_id>', methods=['DELETE'])
@role_required('seller')
@approved_required
def delete_kit(kit_id):
    seller_id = int(get_jwt_identity())
    kit = db.session.get(Kit, kit_id)

    if not kit or kit.seller_id != int(seller_id):
        return error_response("Kit not found or unauthorized.", "NOT_FOUND", 404)

    if kit.verification_status == 'rejected':
        return error_response("Kit is already inactive.", "INVALID_STATUS", 400)

    kit.verification_status = 'rejected'
    kit.rejection_reason = 'Deleted by seller'
    kit_inv = db.session.execute(
        select(KitInventory).where(KitInventory.kit_id == kit.id)
    ).scalar_one_or_none()
    if kit_inv:
        kit_inv.available_kits = 0
        kit_inv.is_active = False
    db.session.commit()

    log_action(int(seller_id), KIT_DELETED, 'kit', kit.id, {'reason': 'Soft delete by seller'})
    return success_response(message="Kit deleted successfully.")
