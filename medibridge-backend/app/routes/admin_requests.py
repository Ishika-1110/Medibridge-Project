from datetime import datetime
from flask import Blueprint, request
from sqlalchemy import select, desc
from flask_jwt_extended import get_jwt_identity
from .. import db
from ..models.purchase_request import PurchaseRequest
from ..models.allocation_rule import AllocationRule
from ..models.inventory import Inventory
from ..models.kit_inventory import KitInventory
from ..models.medicine import Medicine
from ..models.kit import Kit
from ..models.users import User
from ..models.entities import Entity
from ..middleware.decorators import role_required
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import (
    log_action,
    PURCHASE_REQUEST_OVERRIDE_APPROVED,
    PURCHASE_REQUEST_OVERRIDE_REJECTED,
)

admin_requests_bp = Blueprint('admin_requests', __name__)


def _enrich_request(pr):
    """Add item name and buyer entity info to a request dict."""
    d = pr.to_dict(include_notes=True)

    # Item name
    if pr.item_type == 'medicine':
        med = db.session.get(Medicine, pr.item_id)
        d['item_name'] = med.name if med else f"Medicine #{pr.item_id}"
    else:
        kit = db.session.get(Kit, pr.item_id)
        d['item_name'] = kit.kit_name if kit else f"Kit #{pr.item_id}"

    # Buyer info
    buyer = db.session.get(User, pr.buyer_id)
    entity = db.session.execute(
        select(Entity).where(Entity.user_id == pr.buyer_id)
    ).scalar_one_or_none()
    d['buyer'] = {
        'name': buyer.name if buyer else None,
        'email': buyer.email if buyer else None,
        'entity_type': entity.entity_type if entity else None,
        'city': entity.city if entity else None,
        'state': entity.state if entity else None,
    }
    return d


# ─── Admin: View Requests ──────────────────────────────────────────────────────

@admin_requests_bp.route('/requests', methods=['GET'])
@role_required('admin')
def get_all_requests():
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 20))
    status = request.args.get('status')
    item_type = request.args.get('item_type')
    buyer_id = request.args.get('buyer_id')
    flagged = request.args.get('flagged')  # 'true' to show only hoarding-flagged

    stmt = select(PurchaseRequest).order_by(desc(PurchaseRequest.created_at))
    if status:
        stmt = stmt.where(PurchaseRequest.status == status)
    if item_type:
        stmt = stmt.where(PurchaseRequest.item_type == item_type)
    if buyer_id:
        stmt = stmt.where(PurchaseRequest.buyer_id == int(buyer_id))

    total = db.session.execute(select(db.func.count()).select_from(stmt.subquery())).scalar()
    results = db.session.execute(stmt.offset((page - 1) * per_page).limit(per_page)).scalars().all()

    enriched = [_enrich_request(pr) for pr in results]

    if flagged == 'true':
        import json
        enriched = [
            e for e in enriched
            if isinstance(e.get('allocation_notes'), dict) and e['allocation_notes'].get('hoarding_flagged')
        ]

    return success_response(data={
        'requests': enriched, 'page': page, 'per_page': per_page,
        'total': total, 'total_pages': (total + per_page - 1) // per_page
    })


@admin_requests_bp.route('/requests/<int:req_id>', methods=['GET'])
@role_required('admin')
def get_request_detail(req_id):
    pr = db.session.get(PurchaseRequest, req_id)
    if not pr:
        return error_response("Request not found.", "NOT_FOUND", 404)
    return success_response(data=_enrich_request(pr))


# ─── Admin: Override Actions ───────────────────────────────────────────────────

@admin_requests_bp.route('/requests/<int:req_id>/override/approve', methods=['POST'])
@role_required('admin')
def approve_override(req_id):
    """Approve a purchase request that exceeded allocation rules. Requires written reason."""
    admin_id = int(get_jwt_identity())
    pr = db.session.get(PurchaseRequest, req_id)

    if not pr:
        return error_response("Request not found.", "NOT_FOUND", 404)
    if pr.status != 'rejected':
        return error_response("Only rejected or pending requests can be override-approved.", "INVALID_STATUS", 400)

    data = request.get_json()
    reason = data.get('reason') or data.get('override_reason') # Support both naming styles
    if not reason or len(reason) < 20:
        return error_response("Reason must be at least 20 characters long.", "REASON_REQUIRED", 400)

    try:
        from ..services.allocation_engine import AllocationEngine
        engine = AllocationEngine()
        
        # In override approve, we manually approve regardless of check failures
        # However, we must still have stock
        available_stock = engine.inventory_repo.get_available_stock(pr.item_id, pr.item_type)
        if available_stock < pr.quantity_requested:
            return error_response("Insufficient stock for override approval.", "INSUFFICIENT_STOCK", 400)

        # Record manual allocation
        engine.movement_repo.update_stock(pr.item_type, pr.item_id, -pr.quantity_requested)
        engine.movement_repo.record_allocation(
            item_type=pr.item_type,
            item_id=pr.item_id,
            buyer_id=pr.buyer_id,
            allocated=pr.quantity_requested,
            allocated_to='admin_override',
            allocation_note=f"Admin override approval: {reason}"
        )

        pr.status = 'approved'
        pr.allocation_passed = True
        pr.rejection_reason = None
        pr.allocation_timestamp = datetime.utcnow()
        db.session.commit()

        log_action(admin_id, PURCHASE_REQUEST_OVERRIDE_APPROVED, 'purchase_request', pr.id, {
            'reason': reason
        })
        return success_response(data=_enrich_request(pr), message=f"Purchase request #{req_id} approved with override.")

    except Exception as e:
        db.session.rollback()
        return error_response(str(e), "INTERNAL_ERROR", 500)


@admin_requests_bp.route('/requests/<int:req_id>/override/reject', methods=['POST'])
@role_required('admin')
def reject_override(req_id):
    """Reject a pending/approved purchase request even if it meets rules. Requires written reason."""
    admin_id = int(get_jwt_identity())
    pr = db.session.get(PurchaseRequest, req_id)

    if not pr:
        return error_response("Request not found.", "NOT_FOUND", 404)

    data = request.get_json()
    reason = data.get('reason') or data.get('rejection_reason')
    if not reason or len(reason) < 20:
        return error_response("Reason must be at least 20 characters long.", "REASON_REQUIRED", 400)

    try:
        # If it was approved, we must restore stock
        if pr.status == 'approved':
            from ..services.allocation_engine import AllocationEngine
            engine = AllocationEngine()
            engine.movement_repo.update_stock(pr.item_type, pr.item_id, pr.quantity_requested)

        pr.status = 'rejected'
        pr.allocation_passed = False
        pr.rejection_reason = reason
        db.session.commit()

        log_action(admin_id, PURCHASE_REQUEST_OVERRIDE_REJECTED, 'purchase_request', pr.id, {
            'reason': reason
        })
        return success_response(message=f"Purchase request #{req_id} rejected with override.")

    except Exception as e:
        db.session.rollback()
        return error_response(str(e), "INTERNAL_ERROR", 500)


# ─── Admin: Allocation Rules CRUD ─────────────────────────────────────────────

@admin_requests_bp.route('/allocation-rules', methods=['GET'])
@role_required('admin')
def get_allocation_rules():
    rules = db.session.execute(select(AllocationRule).order_by(AllocationRule.item_type)).scalars().all()
    return success_response(data=[r.to_dict() for r in rules])


@admin_requests_bp.route('/allocation-rules', methods=['POST'])
@role_required('admin')
def create_allocation_rule():
    admin_id = int(get_jwt_identity())
    data = request.get_json()

    required = ['item_type', 'max_quantity_per_request', 'max_quantity_per_month']
    if not all(f in data for f in required):
        return error_response("Missing required fields.", "FIELDS_REQUIRED", 400)

    if data['item_type'] not in ('medicine', 'kit', 'all'):
        return error_response("item_type must be 'medicine', 'kit', or 'all'.", "INVALID_TYPE", 400)

    rule = AllocationRule(
        item_type=data['item_type'],
        max_quantity_per_request=int(data['max_quantity_per_request']),
        max_quantity_per_month=int(data['max_quantity_per_month']),
        max_quantity_per_buyer_total=data.get('max_quantity_per_buyer_total'),
        lifetime_cap=data.get('lifetime_cap'),
        hoarding_threshold=data.get('hoarding_threshold'),
        note=data.get('note'),
        is_active=True
    )
    db.session.add(rule)
    db.session.commit()
    log_action(admin_id, 'ALLOCATION_RULE_CREATED', 'allocation_rule', rule.id, {'item_type': rule.item_type})
    return success_response(data=rule.to_dict(), message="Allocation rule created.", status_code=201)


@admin_requests_bp.route('/allocation-rules/<int:rule_id>', methods=['PUT'])
@role_required('admin')
def update_allocation_rule(rule_id):
    admin_id = int(get_jwt_identity())
    rule = db.session.get(AllocationRule, rule_id)
    if not rule:
        return error_response("Rule not found.", "NOT_FOUND", 404)

    data = request.get_json()
    if 'max_quantity_per_request' in data:
        rule.max_quantity_per_request = int(data['max_quantity_per_request'])
    if 'max_quantity_per_month' in data:
        rule.max_quantity_per_month = int(data['max_quantity_per_month'])
    if 'max_quantity_per_buyer_total' in data:
        rule.max_quantity_per_buyer_total = data['max_quantity_per_buyer_total']
    if 'lifetime_cap' in data:
        rule.lifetime_cap = data['lifetime_cap']
    if 'hoarding_threshold' in data:
        rule.hoarding_threshold = data['hoarding_threshold']
    if 'note' in data:
        rule.note = data['note']
    if 'is_active' in data:
        rule.is_active = bool(data['is_active'])

    db.session.commit()
    log_action(admin_id, 'ALLOCATION_RULE_UPDATED', 'allocation_rule', rule.id, {})
    return success_response(data=rule.to_dict(), message="Allocation rule updated.")


@admin_requests_bp.route('/allocation-rules/<int:rule_id>', methods=['DELETE'])
@role_required('admin')
def deactivate_allocation_rule(rule_id):
    admin_id = int(get_jwt_identity())
    rule = db.session.get(AllocationRule, rule_id)
    if not rule:
        return error_response("Rule not found.", "NOT_FOUND", 404)

    rule.is_active = False
    db.session.commit()
    log_action(admin_id, 'ALLOCATION_RULE_DEACTIVATED', 'allocation_rule', rule.id, {})
    return success_response(message="Allocation rule deactivated.")
