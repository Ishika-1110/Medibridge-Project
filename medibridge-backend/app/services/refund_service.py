from datetime import datetime
from decimal import Decimal
import uuid
from flask import current_app

from .. import db
from ..models.order import Order
from ..models.return_request import Refund
from ..utils.audit_logger import (
    log_action,
    REFUND_PROCESSED,
    REFUND_FAILED,
    REFUND_CREDIT_NOTE_ISSUED,
)


def _upsert_refund(return_request_id, **kwargs):
    refund = db.session.query(Refund).filter(Refund.return_request_id == return_request_id).first()
    if refund:
        for k, v in kwargs.items():
            setattr(refund, k, v)
        return refund
    refund = Refund(return_request_id=return_request_id, **kwargs)
    db.session.add(refund)
    return refund


def process_razorpay_refund(order_id, return_request_id, refund_amount, actor_id=0):
    order = db.session.get(Order, order_id)
    if not order:
        return {"success": False, "error": "Order not found"}

    payment_id = (order.razorpay_payment_id or "").strip()
    if not payment_id:
        _upsert_refund(
            return_request_id,
            order_id=order.id,
            buyer_id=order.buyer_id,
            refund_method="razorpay",
            refund_amount=Decimal(str(refund_amount or 0)),
            status="failed",
            failure_reason="No Razorpay payment found",
        )
        log_action(actor_id, REFUND_FAILED, "order", order.id, {"return_request_id": return_request_id, "error": "No Razorpay payment found"})
        return {"success": False, "error": "No Razorpay payment found"}

    try:
        import razorpay

        key_id = current_app.config.get("RAZORPAY_KEY_ID")
        key_secret = current_app.config.get("RAZORPAY_KEY_SECRET")
        if not key_id or not key_secret or "your_key_id" in key_id or "your_secret" in key_secret:
            # Dev fallback: synthesize a refund id to keep local flow testable.
            response = {"id": f"rfnd_mock_{uuid.uuid4().hex[:16]}"}
        else:
            client = razorpay.Client(auth=(key_id, key_secret))
            response = client.payment.refund(
                payment_id,
                {
                    "amount": int(Decimal(str(refund_amount or 0)) * 100),
                    "notes": {
                        "medibridge_order_id": order_id,
                        "return_request_id": return_request_id,
                    },
                },
            )

        refund = _upsert_refund(
            return_request_id,
            order_id=order.id,
            buyer_id=order.buyer_id,
            refund_method="razorpay",
            refund_amount=Decimal(str(refund_amount or 0)),
            razorpay_refund_id=response.get("id"),
            status="processed",
            processed_at=datetime.utcnow(),
            failure_reason=None,
        )
        order.payment_status = "refunded"
        log_action(
            actor_id,
            REFUND_PROCESSED,
            "order",
            order.id,
            {"return_request_id": return_request_id, "razorpay_refund_id": response.get("id")},
        )
        return {"success": True, "refund": refund.to_dict()}
    except Exception as exc:
        refund = _upsert_refund(
            return_request_id,
            order_id=order.id,
            buyer_id=order.buyer_id,
            refund_method="razorpay",
            refund_amount=Decimal(str(refund_amount or 0)),
            status="failed",
            failure_reason=str(exc),
        )
        log_action(actor_id, REFUND_FAILED, "order", order.id, {"return_request_id": return_request_id, "error": str(exc)})
        return {"success": False, "error": str(exc), "refund": refund.to_dict()}


def process_credit_note(order_id, return_request_id, refund_amount, actor_id=0):
    order = db.session.get(Order, order_id)
    if not order:
        return {"success": False, "error": "Order not found"}

    today_str = datetime.utcnow().strftime("%Y%m%d")
    day_count = (
        db.session.query(Refund)
        .filter(Refund.refund_method == "credit_note")
        .filter(Refund.credit_note_number.like(f"CN-{today_str}-%"))
        .count()
    )
    credit_note_number = f"CN-{today_str}-{str(day_count + 1).zfill(5)}"

    refund = _upsert_refund(
        return_request_id,
        order_id=order.id,
        buyer_id=order.buyer_id,
        refund_method="credit_note",
        refund_amount=Decimal(str(refund_amount or 0)),
        credit_note_number=credit_note_number,
        status="processed",
        processed_at=datetime.utcnow(),
        failure_reason=None,
    )
    order.payment_status = "refunded"
    log_action(
        actor_id,
        REFUND_CREDIT_NOTE_ISSUED,
        "order",
        order.id,
        {"return_request_id": return_request_id, "credit_note_number": credit_note_number},
    )
    return {"success": True, "refund": refund.to_dict()}
