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
from ..models.entities import Entity
from ..models.users import User
from ..middleware.decorators import role_required
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import log_action

admin_kits_bp = Blueprint('admin_kits', __name__)


def _kit_to_admin_dict(kit):
    """Serialize a kit with seller info and items for admin views."""
    seller = kit.seller
    entity = db.session.execute(
        select(Entity).where(Entity.user_id == kit.seller_id)
    ).scalar_one_or_none()

    d = kit.to_dict(include_items=True)
    d['seller_info'] = {
        'name': seller.name if seller else None,
        'entity_type': entity.entity_type if entity else None,
        'city': entity.city if entity else None,
        'state': entity.state if entity else None,
        'license': entity.license_number if entity else None,
    }
    return d


@admin_kits_bp.route('/pending', methods=['GET'])
@role_required('admin')
def get_pending_kits():
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 20))

    stmt = select(Kit).where(Kit.verification_status == 'pending').order_by(desc(Kit.created_at))
    total = db.session.execute(select(db.func.count()).select_from(stmt.subquery())).scalar()
    kits = db.session.execute(stmt.offset((page - 1) * per_page).limit(per_page)).scalars().all()

    return success_response(data={
        'kits': [_kit_to_admin_dict(k) for k in kits],
        'page': page, 'per_page': per_page, 'total': total,
        'total_pages': (total + per_page - 1) // per_page
    })


@admin_kits_bp.route('/all', methods=['GET'])
@role_required('admin')
def get_all_kits():
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 20))
    status = request.args.get('status')
    kit_type = request.args.get('kit_type')
    seller_id = request.args.get('seller_id')

    stmt = select(Kit).order_by(desc(Kit.created_at))
    if status:
        stmt = stmt.where(Kit.verification_status == status)
    if kit_type:
        stmt = stmt.where(Kit.kit_type == kit_type)
    if seller_id:
        stmt = stmt.where(Kit.seller_id == int(seller_id))

    total = db.session.execute(select(db.func.count()).select_from(stmt.subquery())).scalar()
    kits = db.session.execute(stmt.offset((page - 1) * per_page).limit(per_page)).scalars().all()

    return success_response(data={
        'kits': [_kit_to_admin_dict(k) for k in kits],
        'page': page, 'per_page': per_page, 'total': total,
        'total_pages': (total + per_page - 1) // per_page
    })


@admin_kits_bp.route('/<int:kit_id>', methods=['GET'])
@role_required('admin')
def get_kit_detail(kit_id):
    kit = db.session.get(Kit, kit_id)
    if not kit:
        return error_response("Kit not found.", "NOT_FOUND", 404)
    return success_response(data=_kit_to_admin_dict(kit))


@admin_kits_bp.route('/<int:kit_id>/approve', methods=['POST'])
@role_required('admin')
def approve_kit(kit_id):
    admin_id = int(get_jwt_identity())
    kit = db.session.get(Kit, kit_id)

    if not kit:
        return error_response("Kit not found.", "NOT_FOUND", 404)
    if kit.verification_status != 'pending':
        return error_response("Only pending kits can be approved.", "INVALID_STATUS", 400)

    # Re-validate all medicines at time of approval
    today = datetime.utcnow().date()
    for item in kit.items:
        med = item.medicine
        if med.verification_status != 'approved':
            return error_response(
                f"Medicine '{med.name}' is no longer approved.", "MEDICINE_NOT_APPROVED", 400
            )
        if med.expiry_date <= today:
            return error_response(
                f"Medicine '{med.name}' has expired since the kit was submitted.", "MEDICINE_EXPIRED", 400
            )
        inv = db.session.execute(
            select(Inventory).where(Inventory.medicine_id == med.id, Inventory.is_active == True)
        ).scalar_one_or_none()
        if not inv or inv.available_quantity < item.quantity_per_kit * kit.num_kits:
            return error_response(
                f"Insufficient stock for '{med.name}' to fulfill this kit order.", "INSUFFICIENT_STOCK", 400
            )

    kit.verification_status = 'approved'

    kit_inv = KitInventory(
        kit_id=kit.id,
        available_kits=kit.num_kits,
        listed_price=kit.price_per_kit,
        is_active=True
    )
    db.session.add(kit_inv)
    db.session.commit()

    log_action(int(admin_id), 'KIT_APPROVED', 'kit', kit.id, {'kit_name': kit.kit_name})
    return success_response(data=kit.to_dict(include_items=True), message="Kit approved and added to Kit Inventory.")


@admin_kits_bp.route('/<int:kit_id>/reject', methods=['POST'])
@role_required('admin')
def reject_kit(kit_id):
    admin_id = int(get_jwt_identity())
    kit = db.session.get(Kit, kit_id)

    if not kit:
        return error_response("Kit not found.", "NOT_FOUND", 404)
    if kit.verification_status != 'pending':
        return error_response("Only pending kits can be rejected.", "INVALID_STATUS", 400)

    data = request.get_json()
    reason = data.get('rejection_reason', '').strip()
    if not reason:
        return error_response("rejection_reason is required.", "REASON_REQUIRED", 400)

    kit.verification_status = 'rejected'
    kit.rejection_reason = reason
    db.session.commit()

    log_action(int(admin_id), 'KIT_REJECTED', 'kit', kit.id, {'reason': reason})
    return success_response(message="Kit rejected.")
