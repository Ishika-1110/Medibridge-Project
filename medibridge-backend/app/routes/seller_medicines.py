from flask import Blueprint, request
from sqlalchemy import select, desc
from datetime import datetime
from flask_jwt_extended import get_jwt_identity
from .. import db
from ..models.medicine import Medicine
from ..models.inventory import Inventory
from ..middleware.decorators import role_required, approved_required
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import log_action, MEDICINE_LISTED, MEDICINE_UPDATED, MEDICINE_DELETED
from ..utils.sanitizer import sanitize_string, sanitize_int, sanitize_decimal, sanitize_date

seller_medicines_bp = Blueprint('seller_medicines', __name__)


def _seller_id():
    return int(get_jwt_identity())


def _parse_expiry_date(raw):
    """Accept YYYY-MM-DD (from <input type=\"date\">) and common slash formats."""
    if raw is None or raw == '':
        raise ValueError('empty')
    s = str(raw).strip()
    if 'T' in s:
        s = s[:10]
    for fmt in ('%Y-%m-%d', '%d/%m/%Y', '%m/%d/%Y'):
        try:
            return datetime.strptime(s[:10], fmt).date()
        except ValueError:
            continue
    raise ValueError('bad format')


@seller_medicines_bp.route('/', methods=['POST'])
@role_required('seller')
@approved_required
def create_medicine():
    seller_id = _seller_id()
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return error_response("Invalid JSON body", "INVALID_JSON", 400)

    # Required fields
    required = ['name', 'batch_number', 'quantity', 'expiry_date', 'mrp', 'category', 'is_sealed_confirmed']
    if not all(field in data for field in required):
        return error_response("Missing required medicine fields", "FIELDS_REQUIRED", 400)

    if not data.get('is_sealed_confirmed'):
        return error_response("Medicines must be confirmed as sealed and unused.", "NOT_SEALED", 400)

    try:
        quantity = sanitize_int(data['quantity'], min_val=1, max_val=10000000)
        mrp = sanitize_decimal(data['mrp'], min_val=0.01)
        if quantity <= 0 or mrp <= 0:
            raise ValueError
    except (TypeError, ValueError):
        return error_response("Quantity and MRP must be positive numbers.", "INVALID_NUMBERS", 400)

    try:
        expiry = sanitize_date(data['expiry_date'])
        if expiry <= datetime.utcnow().date():
            return error_response("Expiry date must be in the future.", "INVALID_EXPIRY", 400)
    except ValueError:
        return error_response("Invalid expiry_date. Use YYYY-MM-DD or DD/MM/YYYY.", "INVALID_DATE", 400)

    allowed_categories = ['tablet', 'syrup', 'injection', 'ointment', 'capsule', 'drops', 'inhaler', 'other']
    category = (data.get('category') or '').strip().lower()
    if category not in allowed_categories:
        return error_response("Invalid category.", "INVALID_CATEGORY", 400)

    try:
        new_med = Medicine(
            seller_id=seller_id,
            name=sanitize_string(data.get('name'), 150),
            generic_name=sanitize_string(data.get('generic_name'), 150) or None,
            batch_number=sanitize_string(data.get('batch_number'), 100),
            quantity=quantity,
            expiry_date=expiry,
            mrp=mrp,
            category=category,
            manufacturer=sanitize_string(data.get('manufacturer'), 150) or None,
            description=sanitize_string(data.get('description'), 1000) or None,
            is_sealed_confirmed=True,
            verification_status='approved'
        )

        db.session.add(new_med)
        db.session.flush()

        inventory = Inventory(
            medicine_id=new_med.id,
            seller_id=seller_id,
            available_quantity=quantity,
            is_active=quantity > 0,
        )
        db.session.add(inventory)
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        return error_response(f"Could not save listing: {str(e)}", "SAVE_FAILED", 500)

    log_action(seller_id, MEDICINE_LISTED, 'medicine', new_med.id, {"name": new_med.name})

    return success_response(data=new_med.to_dict(), message="Medicine listed successfully and added to inventory.", status_code=201)

@seller_medicines_bp.route('/', methods=['GET'])
@role_required('seller')
@approved_required
def get_my_medicines():
    seller_id = _seller_id()
    status = request.args.get('status')
    category = request.args.get('category')
    
    stmt = select(Medicine).where(Medicine.seller_id == seller_id)
    
    if status:
        stmt = stmt.where(Medicine.verification_status == status)
    if category:
        stmt = stmt.where(Medicine.category == category)
        
    stmt = stmt.order_by(desc(Medicine.created_at))
    
    results = db.session.execute(stmt).scalars().all()
    
    return success_response(data=[med.to_dict() for med in results])

@seller_medicines_bp.route('/<int:med_id>', methods=['GET'])
@role_required('seller')
@approved_required
def get_medicine_detail(med_id):
    seller_id = _seller_id()
    med = db.session.get(Medicine, med_id)
    
    if not med or med.seller_id != seller_id:
        return error_response("Medicine not found or unauthorized.", "NOT_FOUND", 404)
        
    return success_response(data=med.to_dict())

@seller_medicines_bp.route('/<int:med_id>', methods=['PUT'])
@role_required('seller')
@approved_required
def update_medicine(med_id):
    seller_id = _seller_id()
    med = db.session.get(Medicine, med_id)
    
    if not med or med.seller_id != seller_id:
        return error_response("Medicine not found or unauthorized.", "NOT_FOUND", 404)
        
    if med.verification_status == 'rejected':
        return error_response("Rejected medicines cannot be edited.", "INVALID_STATUS", 400)
    
    data = request.get_json()
    
    if 'name' in data: med.name = sanitize_string(data['name'], 150)
    if 'generic_name' in data: med.generic_name = sanitize_string(data['generic_name'], 150) or None
    if 'batch_number' in data: med.batch_number = sanitize_string(data['batch_number'], 100)
    if 'category' in data: med.category = data['category']
    if 'manufacturer' in data: med.manufacturer = sanitize_string(data['manufacturer'], 150) or None
    if 'description' in data: med.description = sanitize_string(data['description'], 1000) or None
    
    quantity_updated = False
    new_quantity = med.quantity
    if 'quantity' in data:
        q = sanitize_int(data['quantity'], min_val=1, max_val=10000000)
        if q <= 0: return error_response("Quantity must be positive.", "INVALID", 400)
        med.quantity = q
        new_quantity = q
        quantity_updated = True
        
    if 'mrp' in data:
        m = sanitize_decimal(data['mrp'], min_val=0.01)
        if m <= 0: return error_response("MRP must be positive.", "INVALID", 400)
        med.mrp = m
        
    if 'expiry_date' in data:
        try:
            expiry = sanitize_date(data['expiry_date'])
            if expiry <= datetime.utcnow().date():
                return error_response("Expiry must be in future.", "INVALID_EXPIRY", 400)
            med.expiry_date = expiry
        except ValueError:
             return error_response("Invalid date format.", "INVALID_DATE", 400)
             
    if quantity_updated:
        inv = db.session.execute(
            select(Inventory).where(
                Inventory.medicine_id == med.id,
                Inventory.seller_id == seller_id
            )
        ).scalar_one_or_none()
        if inv:
            inv.available_quantity = new_quantity
            inv.is_active = new_quantity > 0
        else:
            db.session.add(
                Inventory(
                    medicine_id=med.id,
                    seller_id=seller_id,
                    available_quantity=new_quantity,
                    is_active=new_quantity > 0,
                )
            )

    db.session.commit()
    log_action(seller_id, MEDICINE_UPDATED, 'medicine', med.id, {"updates": "fields_changed"})
    
    return success_response(data=med.to_dict(), message="Medicine updated successfully.")

@seller_medicines_bp.route('/<int:med_id>', methods=['DELETE'])
@role_required('seller')
@approved_required
def delete_medicine(med_id):
    seller_id = _seller_id()
    med = db.session.get(Medicine, med_id)
    
    if not med or med.seller_id != seller_id:
        return error_response("Medicine not found or unauthorized.", "NOT_FOUND", 404)
        
    if med.verification_status == 'rejected':
        return error_response("Medicine is already inactive.", "INVALID_STATUS", 400)
        
    # Soft delete
    med.verification_status = 'rejected'
    med.rejection_reason = 'Deleted by seller'
    inv = db.session.execute(
        select(Inventory).where(
            Inventory.medicine_id == med.id,
            Inventory.seller_id == seller_id
        )
    ).scalar_one_or_none()
    if inv:
        inv.available_quantity = 0
        inv.is_active = False
    db.session.commit()
    
    log_action(seller_id, MEDICINE_DELETED, 'medicine', med.id, {"reason": "Soft delete by seller"})
    
    return success_response(message="Medicine deleted successfully.")
