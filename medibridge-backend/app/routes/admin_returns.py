from datetime import datetime
from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity
from sqlalchemy import desc

from .. import db
from ..middleware.decorators import role_required
from ..models.order import Order
from ..models.users import User
from ..models.entities import Entity
from ..models.medicine import Medicine
from ..models.kit import Kit
from ..models.inventory import Inventory
from ..models.kit_inventory import KitInventory
from ..models.return_request import ReturnRequest, Refund
from ..models.rating import Rating
from ..services.refund_service import process_razorpay_refund, process_credit_note
from ..services.trust_score_service import recalculate_trust_score
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import log_action, RETURN_REQUEST_RESOLVED, RATING_HIDDEN_BY_ADMIN, RATING_RESTORED_BY_ADMIN

admin_returns_bp = Blueprint("admin_returns", __name__)


def _admin_id():
    return int(get_jwt_identity())


def _item_name(order):
    if order.item_type == "medicine":
        med = db.session.get(Medicine, order.item_id)
        return med.name if med else f"Medicine #{order.item_id}"
    kit = db.session.get(Kit, order.item_id)
    return kit.kit_name if kit else f"Kit #{order.item_id}"


def _restore_inventory(order):
    if order.item_type == "medicine":
        inv = db.session.query(Inventory).filter(Inventory.medicine_id == order.item_id).first()
        if not inv:
            inv = Inventory(medicine_id=order.item_id, seller_id=order.seller_id, available_quantity=0, is_active=True)
            db.session.add(inv)
            db.session.flush()
        inv.available_quantity = int(inv.available_quantity or 0) + int(order.quantity or 0)
        inv.is_active = True
    else:
        kit_inv = db.session.query(KitInventory).filter(KitInventory.kit_id == order.item_id).first()
        if not kit_inv:
            kit = db.session.get(Kit, order.item_id)
            listed_price = float(kit.price_per_kit) if kit and kit.price_per_kit is not None else 0.0
            kit_inv = KitInventory(kit_id=order.item_id, available_kits=0, listed_price=listed_price, is_active=True)
            db.session.add(kit_inv)
            db.session.flush()
        kit_inv.available_kits = int(kit_inv.available_kits or 0) + int(order.quantity or 0)
        kit_inv.is_active = True


def _serialize_return(rr: ReturnRequest):
    payload = rr.to_dict()
    order = db.session.get(Order, rr.order_id)
    buyer = db.session.get(User, rr.buyer_id)
    seller = db.session.get(User, rr.seller_id)
    payload["order"] = order.to_dict() if order else None
    payload["item_name"] = _item_name(order) if order else None
    payload["order_total"] = float(order.total_amount) if order and order.total_amount is not None else 0.0
    payload["buyer_name"] = buyer.name if buyer else None
    payload["seller_name"] = seller.name if seller else None
    payload["refund"] = rr.refund.to_dict() if rr.refund else None
    return payload


@admin_returns_bp.route("/returns", methods=["GET"])
@role_required("admin")
def list_admin_returns():
    status = (request.args.get("status") or "").strip()
    reason = (request.args.get("reason") or "").strip()
    buyer_id = request.args.get("buyer_id", type=int)
    seller_id = request.args.get("seller_id", type=int)
    date_from = (request.args.get("date_from") or "").strip()
    date_to = (request.args.get("date_to") or "").strip()
    page = request.args.get("page", 1, type=int)
    per_page = 20

    query = ReturnRequest.query
    if status:
        query = query.filter(ReturnRequest.status == status)
    if reason:
        query = query.filter(ReturnRequest.reason == reason)
    if buyer_id:
        query = query.filter(ReturnRequest.buyer_id == buyer_id)
    if seller_id:
        query = query.filter(ReturnRequest.seller_id == seller_id)
    if date_from:
        try:
            query = query.filter(ReturnRequest.raised_at >= datetime.fromisoformat(date_from + "T00:00:00"))
        except ValueError:
            return error_response("Invalid date_from", "INVALID_DATE_FROM", 400)
    if date_to:
        try:
            query = query.filter(ReturnRequest.raised_at <= datetime.fromisoformat(date_to + "T23:59:59"))
        except ValueError:
            return error_response("Invalid date_to", "INVALID_DATE_TO", 400)

    paginated = query.order_by(desc(ReturnRequest.raised_at)).paginate(page=page, per_page=per_page, error_out=False)

    return success_response(
        data={
            "items": [_serialize_return(rr) for rr in paginated.items],
            "page": paginated.page,
            "per_page": paginated.per_page,
            "total": paginated.total,
            "pages": paginated.pages,
        }
    )


@admin_returns_bp.route("/returns/<int:return_id>", methods=["GET"])
@role_required("admin")
def get_admin_return_detail(return_id):
    rr = db.session.get(ReturnRequest, return_id)
    if not rr:
        return error_response("Return request not found", "NOT_FOUND", 404)

    payload = _serialize_return(rr)
    buyer_entity = db.session.query(Entity).filter(Entity.user_id == rr.buyer_id).first()
    seller_entity = db.session.query(Entity).filter(Entity.user_id == rr.seller_id).first()
    payload["buyer_entity"] = buyer_entity.to_dict() if buyer_entity else None
    payload["seller_entity"] = seller_entity.to_dict() if seller_entity else None
    return success_response(data=payload)


@admin_returns_bp.route("/returns/<int:return_id>/resolve", methods=["POST"])
@role_required("admin")
def resolve_disputed_return(return_id):
    admin_id = _admin_id()
    rr = db.session.get(ReturnRequest, return_id)
    if not rr:
        return error_response("Return request not found", "NOT_FOUND", 404)
    if rr.status != "disputed":
        return error_response("Only disputed returns can be resolved", "INVALID_STATUS", 400)

    data = request.get_json(silent=True) or {}
    resolution = (data.get("resolution") or "").strip()
    admin_note = (data.get("admin_note") or "").strip()

    if resolution not in {"approve_return", "deny_return"}:
        return error_response("Invalid resolution", "INVALID_RESOLUTION", 400)
    if not admin_note:
        return error_response("admin_note is required", "ADMIN_NOTE_REQUIRED", 400)

    order = db.session.get(Order, rr.order_id)
    if not order:
        return error_response("Order not found", "ORDER_NOT_FOUND", 404)

    refund_result = None
    try:
        rr.status = "resolved"
        rr.admin_note = admin_note
        rr.admin_resolved_at = datetime.utcnow()

        if resolution == "approve_return":
            rr.refund_applicable = True
            refund_amount = float(order.total_amount or 0)
            if order.payment_method == "online":
                refund_result = process_razorpay_refund(order.id, rr.id, refund_amount, actor_id=admin_id)
            else:
                refund_result = process_credit_note(order.id, rr.id, refund_amount, actor_id=admin_id)

            if not refund_result.get("success"):
                db.session.rollback()
                return error_response(refund_result.get("error", "Refund failed"), "REFUND_FAILED", 500)

            _restore_inventory(order)
        else:
            rr.refund_applicable = False

        log_action(
            admin_id,
            RETURN_REQUEST_RESOLVED,
            "return_request",
            rr.id,
            {"order_id": rr.order_id, "resolution": resolution},
        )

        db.session.commit()
    except Exception as exc:
        db.session.rollback()
        return error_response(str(exc), "TRANSACTION_FAILED", 500)

    payload = _serialize_return(rr)
    if refund_result:
        payload["refund"] = refund_result.get("refund")
    return success_response(data=payload, message="Return resolved")


@admin_returns_bp.route("/refunds", methods=["GET"])
@role_required("admin")
def list_admin_refunds():
    status = (request.args.get("status") or "").strip()
    refund_method = (request.args.get("refund_method") or "").strip()
    date_from = (request.args.get("date_from") or "").strip()
    date_to = (request.args.get("date_to") or "").strip()
    page = request.args.get("page", 1, type=int)
    per_page = 20

    query = Refund.query
    if status:
        query = query.filter(Refund.status == status)
    if refund_method:
        query = query.filter(Refund.refund_method == refund_method)
    if date_from:
        try:
            query = query.filter(Refund.created_at >= datetime.fromisoformat(date_from + "T00:00:00"))
        except ValueError:
            return error_response("Invalid date_from", "INVALID_DATE_FROM", 400)
    if date_to:
        try:
            query = query.filter(Refund.created_at <= datetime.fromisoformat(date_to + "T23:59:59"))
        except ValueError:
            return error_response("Invalid date_to", "INVALID_DATE_TO", 400)

    paginated = query.order_by(desc(Refund.created_at)).paginate(page=page, per_page=per_page, error_out=False)

    items = []
    for refund in paginated.items:
        payload = refund.to_dict()
        buyer = db.session.get(User, refund.buyer_id)
        order = db.session.get(Order, refund.order_id)
        payload["buyer_name"] = buyer.name if buyer else None
        payload["order"] = order.to_dict() if order else None
        items.append(payload)

    return success_response(
        data={
            "items": items,
            "page": paginated.page,
            "per_page": paginated.per_page,
            "total": paginated.total,
            "pages": paginated.pages,
        }
    )



