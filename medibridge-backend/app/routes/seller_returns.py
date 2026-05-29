from datetime import datetime
from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity
from sqlalchemy import desc

from .. import db
from ..middleware.decorators import role_required, approved_required
from ..models.order import Order
from ..models.users import User
from ..models.medicine import Medicine
from ..models.kit import Kit
from ..models.inventory import Inventory
from ..models.kit_inventory import KitInventory
from ..models.return_request import ReturnRequest
from ..services.refund_service import process_razorpay_refund, process_credit_note
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import (
    log_action,
    RETURN_REQUEST_ACCEPTED,
    RETURN_REQUEST_REJECTED,
)

seller_returns_bp = Blueprint("seller_returns", __name__)


def _seller_id():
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
            inv = Inventory(
                medicine_id=order.item_id,
                seller_id=order.seller_id,
                available_quantity=0,
                is_active=True,
            )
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
    payload["order"] = order.to_dict() if order else None
    payload["item_name"] = _item_name(order) if order else None
    buyer = db.session.get(User, rr.buyer_id)
    payload["buyer_name"] = buyer.name if buyer else None
    payload["refund"] = rr.refund.to_dict() if rr.refund else None
    return payload


@seller_returns_bp.route("/returns", methods=["GET"])
@role_required("seller")
@approved_required
def list_seller_returns():
    seller_id = _seller_id()
    status = (request.args.get("status") or "").strip()
    page = request.args.get("page", 1, type=int)
    per_page = 20

    query = ReturnRequest.query.filter(ReturnRequest.seller_id == seller_id)
    if status:
        query = query.filter(ReturnRequest.status == status)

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


@seller_returns_bp.route("/returns/<int:return_id>", methods=["GET"])
@role_required("seller")
@approved_required
def get_seller_return_detail(return_id):
    seller_id = _seller_id()
    rr = db.session.get(ReturnRequest, return_id)
    if not rr or rr.seller_id != seller_id:
        return error_response("Return request not found", "NOT_FOUND", 404)
    return success_response(data=_serialize_return(rr))


@seller_returns_bp.route("/returns/<int:return_id>/accept", methods=["POST"])
@role_required("seller")
@approved_required
def accept_return(return_id):
    seller_id = _seller_id()
    rr = db.session.get(ReturnRequest, return_id)
    if not rr or rr.seller_id != seller_id:
        return error_response("Return request not found", "NOT_FOUND", 404)
    if rr.status != "pending":
        return error_response("Only pending returns can be accepted", "INVALID_STATUS", 400)

    data = request.get_json(silent=True) or {}
    seller_response = (data.get("seller_response") or "").strip() or None

    order = db.session.get(Order, rr.order_id)
    if not order:
        return error_response("Order not found", "ORDER_NOT_FOUND", 404)

    try:
        rr.status = "accepted"
        rr.seller_response = seller_response
        rr.seller_responded_at = datetime.utcnow()
        rr.refund_applicable = True

        refund_amount = float(order.total_amount or 0)
        if order.payment_method == "online":
            refund_result = process_razorpay_refund(order.id, rr.id, refund_amount, actor_id=seller_id)
        else:
            refund_result = process_credit_note(order.id, rr.id, refund_amount, actor_id=seller_id)

        if not refund_result.get("success"):
            db.session.rollback()
            return error_response(refund_result.get("error", "Refund failed"), "REFUND_FAILED", 500)

        _restore_inventory(order)
        log_action(seller_id, RETURN_REQUEST_ACCEPTED, "return_request", rr.id, {"order_id": order.id})
        db.session.commit()
    except Exception as exc:
        db.session.rollback()
        return error_response(str(exc), "TRANSACTION_FAILED", 500)

    payload = _serialize_return(rr)
    payload["refund"] = refund_result.get("refund")
    return success_response(data=payload, message="Return accepted and refund processed")


@seller_returns_bp.route("/returns/<int:return_id>/reject", methods=["POST"])
@role_required("seller")
@approved_required
def reject_return(return_id):
    seller_id = _seller_id()
    rr = db.session.get(ReturnRequest, return_id)
    if not rr or rr.seller_id != seller_id:
        return error_response("Return request not found", "NOT_FOUND", 404)
    if rr.status != "pending":
        return error_response("Only pending returns can be rejected", "INVALID_STATUS", 400)

    data = request.get_json(silent=True) or {}
    seller_response = (data.get("seller_response") or "").strip()
    if not seller_response:
        return error_response("seller_response is required", "SELLER_RESPONSE_REQUIRED", 400)

    rr.status = "rejected"
    rr.seller_response = seller_response
    rr.seller_responded_at = datetime.utcnow()
    rr.refund_applicable = False
    db.session.commit()

    log_action(seller_id, RETURN_REQUEST_REJECTED, "return_request", rr.id, {"order_id": rr.order_id})
    return success_response(data=_serialize_return(rr), message="Return rejected")
