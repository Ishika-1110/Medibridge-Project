from datetime import datetime, timedelta
from flask import Blueprint, request
from flask_jwt_extended import get_jwt_identity
from sqlalchemy import desc

from .. import db
from ..middleware.decorators import role_required, approved_required
from ..models.order import Order
from ..models.medicine import Medicine
from ..models.kit import Kit
from ..models.return_request import ReturnRequest
from ..utils.response_helper import success_response, error_response
from ..utils.return_eligibility import check_return_eligibility
from ..utils.audit_logger import log_action, RETURN_REQUEST_RAISED, RETURN_REQUEST_DISPUTED

buyer_returns_bp = Blueprint("buyer_returns", __name__)

VALID_REASONS = {"damaged", "wrong_medicine", "expired_on_delivery", "quantity_mismatch", "other"}


def _buyer_id():
    return int(get_jwt_identity())


def _item_name(order):
    if order.item_type == "medicine":
        med = db.session.get(Medicine, order.item_id)
        return med.name if med else f"Medicine #{order.item_id}"
    kit = db.session.get(Kit, order.item_id)
    return kit.kit_name if kit else f"Kit #{order.item_id}"


def _serialize_return(rr: ReturnRequest):
    payload = rr.to_dict()
    order = db.session.get(Order, rr.order_id)
    payload["order"] = order.to_dict() if order else None
    payload["item_name"] = _item_name(order) if order else None
    payload["refund"] = rr.refund.to_dict() if rr.refund else None
    return payload


@buyer_returns_bp.route("/returns", methods=["POST"])
@role_required("buyer")
@approved_required
def raise_return_request():
    buyer_id = _buyer_id()
    data = request.get_json(silent=True) or {}

    order_id = data.get("order_id")
    reason = (data.get("reason") or "").strip()
    reason_detail = (data.get("reason_detail") or "").strip() or None

    if not order_id or not reason:
        return error_response("order_id and reason are required", "FIELDS_REQUIRED", 400)

    try:
        order_id = int(order_id)
    except (TypeError, ValueError):
        return error_response("Invalid order_id", "INVALID_ORDER_ID", 400)

    if reason not in VALID_REASONS:
        return error_response("Invalid return reason", "INVALID_REASON", 400)

    order = db.session.get(Order, order_id)
    if not order or order.buyer_id != buyer_id:
        return error_response("Order not found", "ORDER_NOT_FOUND", 404)

    eligibility = check_return_eligibility(order_id)
    if not eligibility.get("eligible"):
        return error_response(eligibility.get("reason", "Order is not eligible for return"), "RETURN_NOT_ELIGIBLE", 400)

    rr = ReturnRequest(
        order_id=order.id,
        buyer_id=buyer_id,
        seller_id=order.seller_id,
        reason=reason,
        reason_detail=reason_detail,
        status="pending",
        raised_at=datetime.utcnow(),
    )
    db.session.add(rr)
    db.session.commit()

    log_action(buyer_id, RETURN_REQUEST_RAISED, "return_request", rr.id, {"order_id": order.id, "reason": reason})
    return success_response(data=_serialize_return(rr), message="Return request raised", status_code=201)


@buyer_returns_bp.route("/returns", methods=["GET"])
@role_required("buyer")
@approved_required
def list_my_returns():
    buyer_id = _buyer_id()
    status = (request.args.get("status") or "").strip()
    page = request.args.get("page", 1, type=int)
    per_page = 20

    query = ReturnRequest.query.filter(ReturnRequest.buyer_id == buyer_id)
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


@buyer_returns_bp.route("/returns/<int:return_id>", methods=["GET"])
@role_required("buyer")
@approved_required
def get_return_detail(return_id):
    buyer_id = _buyer_id()
    rr = db.session.get(ReturnRequest, return_id)
    if not rr or rr.buyer_id != buyer_id:
        return error_response("Return request not found", "NOT_FOUND", 404)
    return success_response(data=_serialize_return(rr))


@buyer_returns_bp.route("/returns/<int:return_id>/dispute", methods=["POST"])
@role_required("buyer")
@approved_required
def dispute_return(return_id):
    buyer_id = _buyer_id()
    rr = db.session.get(ReturnRequest, return_id)

    if not rr or rr.buyer_id != buyer_id:
        return error_response("Return request not found", "NOT_FOUND", 404)
    if rr.status != "rejected":
        return error_response("Only rejected returns can be disputed", "INVALID_STATUS", 400)
    if not rr.seller_responded_at:
        return error_response("Seller response timestamp is missing", "INVALID_STATE", 400)

    if rr.seller_responded_at + timedelta(days=3) < datetime.utcnow():
        return error_response("Dispute window has expired", "DISPUTE_WINDOW_EXPIRED", 400)

    rr.status = "disputed"
    db.session.commit()
    log_action(buyer_id, RETURN_REQUEST_DISPUTED, "return_request", rr.id, {"order_id": rr.order_id})

    return success_response(data=_serialize_return(rr), message="Return request marked as disputed")
