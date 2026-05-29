import json
from datetime import datetime
from flask import Blueprint, request
from sqlalchemy import select, desc
from flask_jwt_extended import get_jwt_identity
from .. import db
from ..models.purchase_request import PurchaseRequest
from ..models.inventory import Inventory
from ..models.kit_inventory import KitInventory
from ..models.medicine import Medicine
from ..models.kit import Kit
from ..middleware.decorators import role_required, approved_required
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import (
    log_action,
    PURCHASE_REQUEST_APPROVED,
    PURCHASE_REQUEST_REJECTED,
    PURCHASE_REQUEST_CANCELLED,
)

buyer_requests_bp = Blueprint('buyer_requests', __name__)



def _get_inv_for_request(pr):
    """Fetch inventory record for an existing purchase request."""
    if pr.item_type == 'medicine':
        return db.session.execute(
            select(Inventory).where(Inventory.medicine_id == pr.item_id)
        ).scalar_one_or_none()
    else:
        return db.session.execute(
            select(KitInventory).where(KitInventory.kit_id == pr.item_id)
        ).scalar_one_or_none()


def _normalize_item_reference(item_type, item_id):
    """Accept either inventory ids or actual medicine/kit ids from the frontend."""
    if item_type == 'medicine':
        inventory = db.session.get(Inventory, item_id)
        if inventory:
            return inventory.medicine_id
        medicine = db.session.get(Medicine, item_id)
        return medicine.id if medicine else None

    kit_inventory = db.session.get(KitInventory, item_id)
    if kit_inventory:
        return kit_inventory.kit_id
    kit = db.session.get(Kit, item_id)
    return kit.id if kit else None


@buyer_requests_bp.route('/', methods=['POST'])
@role_required('buyer')
@approved_required
def create_request():
    buyer_id = int(get_jwt_identity())
    data = request.get_json()

    item_type = data.get('item_type')
    item_id = data.get('item_id')
    quantity_requested = data.get('quantity_requested')
    buyer_notes = data.get('buyer_notes', '').strip()

    if not all([item_type, item_id, quantity_requested]):
        return error_response("Missing required fields.", "FIELDS_REQUIRED", 400)

    try:
        item_id = int(item_id)
        quantity_requested = int(quantity_requested)
    except (ValueError, TypeError):
        return error_response("Invalid ID or quantity.", "INVALID_INPUT", 400)

    normalized_item_id = _normalize_item_reference(item_type, item_id)
    if normalized_item_id is None:
        return error_response("Requested item not found.", "ITEM_NOT_FOUND", 404)

    try:
        from ..services.allocation_engine import AllocationEngine
        from ..services.notifications import NotificationService
        engine = AllocationEngine()
        notifier = NotificationService()

        # 1. Run all checks and reserve stock
        status, passed, notes = engine.run_all_allocation_checks(
            normalized_item_id, item_type, quantity_requested, buyer_id
        )

        # 2. Create the request record
        pr = PurchaseRequest(
            buyer_id=buyer_id,
            item_type=item_type,
            item_id=normalized_item_id,
            quantity_requested=quantity_requested,
            buyer_notes=buyer_notes if buyer_notes else None,
            status=status,
            allocation_passed=passed,
            allocation_notes=json.dumps(notes),
            allocation_timestamp=datetime.utcnow() if passed else None
        )
        # If failed, add the failure reason from notes
        if not passed:
            # Flatten failed check messages
            failed_msgs = [v['message'] for k, v in notes['checks'].items() if v.get('message')]
            pr.rejection_reason = " | ".join(failed_msgs)

        db.session.add(pr)
        db.session.commit()

        # 3. Notify if rejected
        if not passed:
            notifier.send_buyer_alert(buyer_id, f"Purchase request for {item_type} #{normalized_item_id} was not approved: {pr.rejection_reason}")

        # 4. Success response
        item_name = "Item"
        if item_type == 'medicine':
            med = db.session.get(Medicine, normalized_item_id)
            item_name = med.name if med else f"Medicine #{normalized_item_id}"
        else:
            kit = db.session.get(Kit, normalized_item_id)
            item_name = kit.kit_name if kit else f"Kit #{normalized_item_id}"

        if status == 'approved':
            log_action(
                buyer_id,
                PURCHASE_REQUEST_APPROVED,
                'purchase_request',
                pr.id,
                {'qty': quantity_requested, 'passed': passed},
            )
        elif status == 'rejected':
            log_action(
                buyer_id,
                PURCHASE_REQUEST_REJECTED,
                'purchase_request',
                pr.id,
                {'qty': quantity_requested, 'passed': passed},
            )

        return success_response(
            data={**pr.to_dict(include_notes=True), 'item_name': item_name},
            message=f"Purchase request {status}.",
            status_code=201
        )

    except Exception as e:
        db.session.rollback()
        return error_response(str(e), "INTERNAL_ERROR", 500)


@buyer_requests_bp.route('/<int:req_id>/allocate', methods=['POST'])
@role_required('buyer')
@approved_required
def allocate_request(req_id):
    """Explicitly trigger allocation for a pending request."""
    buyer_id = int(get_jwt_identity())
    pr = db.session.get(PurchaseRequest, req_id)

    if not pr or pr.buyer_id != buyer_id:
        return error_response("Request not found.", "NOT_FOUND", 404)
    if pr.status != 'pending':
        return error_response("Only pending requests can be allocated.", "INVALID_STATUS", 400)

    try:
        from ..services.allocation_engine import AllocationEngine
        engine = AllocationEngine()
        
        status, passed, notes = engine.run_all_allocation_checks(
            pr.item_id, pr.item_type, pr.quantity_requested, buyer_id
        )

        pr.status = status
        pr.allocation_passed = passed
        pr.allocation_notes = json.dumps(notes)
        pr.allocation_timestamp = datetime.utcnow() if passed else None
        
        if not passed:
            failed_msgs = [v['message'] for k, v in notes['checks'].items() if v.get('message')]
            pr.rejection_reason = " | ".join(failed_msgs)

        db.session.commit()
        return success_response(data=pr.to_dict(include_notes=True), message=f"Allocation completed. Status: {status}")

    except Exception as e:
        db.session.rollback()
        return error_response(str(e), "INTERNAL_ERROR", 500)


@buyer_requests_bp.route('/', methods=['GET'])
@role_required('buyer')
@approved_required
def get_my_requests():
    buyer_id = int(get_jwt_identity())
    status = request.args.get('status')
    item_type = request.args.get('item_type')
    page = int(request.args.get('page', 1))
    per_page = int(request.args.get('per_page', 20))

    stmt = select(PurchaseRequest).where(PurchaseRequest.buyer_id == buyer_id)
    if status:
        stmt = stmt.where(PurchaseRequest.status == status)
    if item_type:
        stmt = stmt.where(PurchaseRequest.item_type == item_type)
    stmt = stmt.order_by(desc(PurchaseRequest.created_at))

    total = db.session.execute(select(db.func.count()).select_from(stmt.subquery())).scalar()
    results = db.session.execute(stmt.offset((page - 1) * per_page).limit(per_page)).scalars().all()

    # Enrich with item names
    def enrich(pr):
        d = pr.to_dict()
        if pr.item_type == 'medicine':
            med = db.session.get(Medicine, pr.item_id)
            d['item_name'] = med.name if med else f"Medicine #{pr.item_id}"
        else:
            kit = db.session.get(Kit, pr.item_id)
            d['item_name'] = kit.kit_name if kit else f"Kit #{pr.item_id}"
        return d

    return success_response(data={
        'requests': [enrich(pr) for pr in results],
        'page': page, 'per_page': per_page,
        'total': total, 'total_pages': (total + per_page - 1) // per_page
    })


@buyer_requests_bp.route('/<int:req_id>', methods=['GET'])
@role_required('buyer')
@approved_required
def get_request_detail(req_id):
    buyer_id = int(get_jwt_identity())
    pr = db.session.get(PurchaseRequest, req_id)

    if not pr or pr.buyer_id != buyer_id:
        return error_response("Request not found.", "NOT_FOUND", 404)

    d = pr.to_dict(include_notes=True)
    if pr.item_type == 'medicine':
        med = db.session.get(Medicine, pr.item_id)
        d['item_name'] = med.name if med else f"Medicine #{pr.item_id}"
    else:
        kit = db.session.get(Kit, pr.item_id)
        d['item_name'] = kit.kit_name if kit else f"Kit #{pr.item_id}"

    return success_response(data=d)


@buyer_requests_bp.route('/<int:req_id>', methods=['DELETE'])
@role_required('buyer')
@approved_required
def cancel_request(req_id):
    buyer_id = int(get_jwt_identity())
    pr = db.session.get(PurchaseRequest, req_id)

    if not pr or pr.buyer_id != buyer_id:
        return error_response("Request not found.", "NOT_FOUND", 404)

    if pr.status not in ('pending', 'approved'):
        return error_response("Only pending or approved requests can be cancelled.", "INVALID_STATUS", 400)

    # Restore stock if it was reserved (i.e., was approved)
    if pr.status == 'approved':
        try:
            from ..repositories.stock_movement_repository import StockMovementRepository
            movement_repo = StockMovementRepository()
            movement_repo.update_stock(pr.item_type, pr.item_id, pr.quantity_requested)
        except Exception as e:
            return error_response(f"Failed to restore stock: {str(e)}", "INTERNAL_ERROR", 500)

    pr.status = 'cancelled'
    db.session.commit()
    log_action(buyer_id, PURCHASE_REQUEST_CANCELLED, 'purchase_request', pr.id, {
        'item_type': pr.item_type, 'item_id': pr.item_id, 'qty': pr.quantity_requested
    })
    return success_response(message="Request cancelled and stock restored.")
