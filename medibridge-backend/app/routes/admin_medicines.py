from flask import Blueprint, request
from sqlalchemy import select, desc
from datetime import datetime
from flask_jwt_extended import get_jwt_identity
from .. import db
from ..models.medicine import Medicine
from ..models.inventory import Inventory
from ..models.users import User
from ..models.entities import Entity
from ..middleware.decorators import role_required
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import log_action

admin_medicines_bp = Blueprint('admin_medicines', __name__)

@admin_medicines_bp.route('/pending', methods=['GET'])
@role_required('admin')
def get_pending_medicines():
    stmt = (
        select(Medicine, User, Entity)
        .join(User, Medicine.seller_id == User.id)
        .join(Entity, User.id == Entity.user_id)
        .where(Medicine.verification_status == 'pending')
        .order_by(Medicine.created_at.asc())
    )
    
    results = db.session.execute(stmt).all()
    
    data_list = []
    for med, user, entity in results:
        med_data = med.to_dict()
        med_data['seller_info'] = {
            "name": user.name,
            "email": user.email,
            "entity_type": entity.entity_type,
            "city": entity.city,
            "state": entity.state,
            "license": entity.license_number or entity.org_registration_number
        }
        data_list.append(med_data)
        
    return success_response(data=data_list)

@admin_medicines_bp.route('/all', methods=['GET'])
@role_required('admin')
def get_all_medicines():
    stmt = (
        select(Medicine, User, Entity)
        .join(User, Medicine.seller_id == User.id)
        .join(Entity, User.id == Entity.user_id)
        .order_by(desc(Medicine.created_at))
    )
    
    status = request.args.get('status')
    if status: stmt = stmt.where(Medicine.verification_status == status)
        
    results = db.session.execute(stmt).all()
    
    data_list = []
    for med, user, entity in results:
        med_data = med.to_dict()
        med_data['seller_name'] = user.name
        data_list.append(med_data)
        
    return success_response(data=data_list)

@admin_medicines_bp.route('/<int:med_id>', methods=['GET'])
@role_required('admin')
def get_medicine_detail(med_id):
    stmt = (
        select(Medicine, User, Entity)
        .join(User, Medicine.seller_id == User.id)
        .join(Entity, User.id == Entity.user_id)
        .where(Medicine.id == med_id)
    )
    result = db.session.execute(stmt).first()
    
    if not result:
        return error_response("Medicine not found", "NOT_FOUND", 404)
        
    med, user, entity = result
    med_data = med.to_dict()
    med_data['seller_info'] = {
        "name": user.name,
        "email": user.email,
        "entity_type": entity.entity_type,
        "city": entity.city,
        "state": entity.state,
        "contact": entity.contact_number,
        "license": entity.license_number or entity.org_registration_number
    }
    
    return success_response(data=med_data)

@admin_medicines_bp.route('/<int:med_id>/approve', methods=['POST'])
@role_required('admin')
def approve_medicine(med_id):
    admin_id = int(get_jwt_identity())
    med = db.session.get(Medicine, med_id)
    
    if not med: return error_response("Medicine not found", "NOT_FOUND", 404)
    if med.verification_status == 'approved': return success_response(message="Already approved")
    
    # Check expiry before approval
    if med.expiry_date <= datetime.utcnow().date():
        return error_response("Cannot approve expired medicine.", "EXPIRED", 400)
        
    try:
        med.verification_status = 'approved'
        med.rejection_reason = None
        
        # Create inventory entry (matches Inventory model: seller_id + no listed_price)
        inv = Inventory(
            medicine_id=med.id,
            seller_id=med.seller_id,
            available_quantity=med.quantity,
            is_active=True,
        )
        db.session.add(inv)
        db.session.commit()
        
        log_action(admin_id, 'MEDICINE_APPROVED', 'medicine', med.id, {"seller": med.seller_id})
        return success_response(data=med.to_dict(), message="Medicine approved & added to inventory.")
    except Exception as e:
        db.session.rollback()
        return error_response(f"Approval failed: {str(e)}", "ERROR", 500)

@admin_medicines_bp.route('/<int:med_id>/reject', methods=['POST'])
@role_required('admin')
def reject_medicine(med_id):
    admin_id = int(get_jwt_identity())
    data = request.get_json()
    reason = data.get('rejection_reason')
    
    if not reason or len(reason) < 10:
        return error_response("Rejection reason required (min 10 chars).", "REQ_REASON", 400)
        
    med = db.session.get(Medicine, med_id)
    if not med: return error_response("Medicine not found", "NOT_FOUND", 404)
    
    try:
        med.verification_status = 'rejected'
        med.rejection_reason = reason
        db.session.commit()
        log_action(admin_id, 'MEDICINE_REJECTED', 'medicine', med.id, {"reason": reason})
        return success_response(message="Medicine rejected.")
    except Exception as e:
        db.session.rollback()
        return error_response("Rejection failed", "ERROR", 500)
