from datetime import datetime, timedelta
from flask import Blueprint, request
from sqlalchemy import func
from flask_jwt_extended import get_jwt_identity
from .. import db
from ..middleware.decorators import role_required
from ..models.delivery import Delivery
from ..models.order import Order
from ..models.users import User
from ..models.medicine import Medicine
from ..models.kit import Kit
from ..models.chatbot_log import ChatbotLog
from ..models.audit_logs import AuditLog
from ..models.invoice import Invoice
from ..models.entities import Entity
from ..services.inventory_service import process_delivery_confirmation
from ..services.invoice_service import InvoiceService
from ..services.maps_service import geocode_address
from ..utils.response_helper import success_response, error_response
from ..utils.audit_logger import (
    log_action,
    DELIVERY_MARKED_DELIVERED_BY_ADMIN,
    ENTITIES_GEOCODED,
)

admin_orders_bp = Blueprint("admin_orders", __name__)


def _jwt_user_id():
    return int(get_jwt_identity())


def _item_name(order):
    if order.item_type == "medicine":
        item = db.session.get(Medicine, order.item_id)
    else:
        item = db.session.get(Kit, order.item_id)
    if not item:
        return f"{order.item_type.title()} #{order.item_id}"
    return item.name if order.item_type == "medicine" else item.kit_name


def _payload(delivery):
    order = db.session.get(Order, delivery.order_id)
    seller = db.session.get(User, delivery.seller_id)
    buyer = db.session.get(User, delivery.buyer_id)
    data = delivery.to_dict()
    if order:
        data["order"] = order.to_dict()
        data["item_name"] = _item_name(order)
        data["quantity"] = order.quantity
    data["seller_name"] = seller.name if seller else None
    data["buyer_name"] = buyer.name if buyer else None
    data["timeline"] = {
        "pending_at": data["created_at"],
        "dispatched_at": data["dispatched_at"],
        "out_for_delivery_at": data["out_for_delivery_at"],
        "delivered_at": data["delivered_at"],
    }
    return data


def _entity_payload(user_id):
    entity = db.session.query(Entity).filter_by(user_id=user_id).first()
    user = db.session.get(User, user_id)
    return {
        "id": user_id,
        "name": user.name if user else None,
        "entity_type": entity.entity_type if entity else None,
        "city": entity.city if entity else None,
        "state": entity.state if entity else None,
    }


def _purchase_request_id_for_order(order):
    from ..models.purchase_request import PurchaseRequest

    purchase_request = (
        db.session.query(PurchaseRequest)
        .filter(
            PurchaseRequest.buyer_id == order.buyer_id,
            PurchaseRequest.item_type == order.item_type,
            PurchaseRequest.item_id == order.item_id,
            PurchaseRequest.quantity_requested == order.quantity,
            PurchaseRequest.status == "approved",
            PurchaseRequest.created_at <= order.created_at,
        )
        .order_by(PurchaseRequest.created_at.desc())
        .first()
    )
    return purchase_request.id if purchase_request else None


def _serialize_order(order):
    buyer = db.session.get(User, order.buyer_id)
    seller = db.session.get(User, order.seller_id)
    delivery = Delivery.query.filter_by(order_id=order.id).first()
    invoice = db.session.query(Invoice).filter_by(order_id=order.id).first()
    unit_price = (float(order.total_amount or 0) / order.quantity) if order.quantity else 0.0

    payload = order.to_dict()
    payload.update(
        {
            "buyer_name": buyer.name if buyer else None,
            "seller_name": seller.name if seller else None,
            "item_name": _item_name(order),
            "item_price": unit_price,
            "logistics_charge": 0.0,
            "invoice_number": invoice.invoice_number if invoice else None,
            "invoice": invoice.to_dict() if invoice else None,
            "buyer_entity": _entity_payload(order.buyer_id),
            "seller_entity": _entity_payload(order.seller_id),
            "purchase_request_id": _purchase_request_id_for_order(order),
            "delivery": delivery.to_dict() if delivery else None,
        }
    )
    return payload


@admin_orders_bp.route("/orders", methods=["GET"])
@role_required("admin")
def admin_list_orders():
    page = request.args.get("page", 1, type=int)
    per_page = request.args.get("per_page", 15, type=int)
    payment_status = (request.args.get("payment_status") or "").strip()
    delivery_status = (request.args.get("delivery_status") or "").strip()

    query = Order.query
    if payment_status:
        query = query.filter(Order.payment_status == payment_status)
    if delivery_status:
        query = query.filter(Order.delivery_status == delivery_status)

    paginated = query.order_by(Order.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return success_response(
        data={
            "orders": [_serialize_order(order) for order in paginated.items],
            "page": paginated.page,
            "per_page": paginated.per_page,
            "total": paginated.total,
            "pages": paginated.pages,
        }
    )


@admin_orders_bp.route("/orders/<int:order_id>", methods=["GET"])
@role_required("admin")
def admin_order_detail(order_id):
    order = db.session.get(Order, order_id)
    if not order:
        return error_response("Order not found", "ORDER_NOT_FOUND", 404)
    return success_response(data=_serialize_order(order))


@admin_orders_bp.route("/orders/<int:order_id>/mark-paid", methods=["POST"])
@role_required("admin")
def admin_mark_order_paid(order_id):
    order = db.session.get(Order, order_id)
    if not order:
        return error_response("Order not found", "ORDER_NOT_FOUND", 404)
    if order.payment_method != "cod":
        return error_response("Only COD orders can be marked paid", "INVALID_PAYMENT_METHOD", 400)

    try:
        order.payment_status = "paid"
        invoice = InvoiceService().generate_invoice_pdf(order.id)
        return success_response(data={"order": _serialize_order(order), "invoice": invoice.to_dict()}, message="Order marked as paid")
    except Exception as exc:
        db.session.rollback()
        return error_response(f"Failed to mark order as paid: {str(exc)}", "TRANSACTION_FAILED", 500)


@admin_orders_bp.route("/orders/<int:order_id>/delivery-status", methods=["POST"])
@role_required("admin")
def admin_update_order_delivery_status(order_id):
    order = db.session.get(Order, order_id)
    if not order:
        return error_response("Order not found", "ORDER_NOT_FOUND", 404)

    delivery = Delivery.query.filter_by(order_id=order.id).first()
    if not delivery:
        return error_response("Delivery not found", "DELIVERY_NOT_FOUND", 404)

    status = (request.get_json(silent=True) or {}).get("status")
    if status not in {"pending", "dispatched", "out_for_delivery", "delivered"}:
        return error_response("Invalid delivery status", "INVALID_DELIVERY_STATUS", 400)

    try:
        now = datetime.utcnow()
        delivery.status = status
        order.delivery_status = status
        if status == "dispatched" and not delivery.dispatched_at:
            delivery.dispatched_at = now
        if status == "out_for_delivery" and not delivery.out_for_delivery_at:
            delivery.out_for_delivery_at = now
        if status == "delivered":
            delivery.delivered_at = now
            ok, code = process_delivery_confirmation(order.id, actor_id=_jwt_user_id())
            if not ok:
                db.session.rollback()
                return error_response("Inventory update failed", code, 400)

        db.session.commit()
        return success_response(data=_serialize_order(order), message="Delivery status updated")
    except Exception as exc:
        db.session.rollback()
        return error_response(f"Failed to update delivery status: {str(exc)}", "TRANSACTION_FAILED", 500)


@admin_orders_bp.route("/deliveries", methods=["GET"])
@role_required("admin")
def admin_deliveries():
    page = request.args.get("page", 1, type=int)
    per_page = 20
    status = request.args.get("status")
    delivery_option = request.args.get("delivery_option")
    seller_id = request.args.get("seller_id", type=int)
    buyer_id = request.args.get("buyer_id", type=int)
    start_date = request.args.get("start_date")
    end_date = request.args.get("end_date")

    query = Delivery.query
    if status:
        query = query.filter(Delivery.status == status)
    if delivery_option:
        query = query.filter(Delivery.delivery_option == delivery_option)
    if seller_id:
        query = query.filter(Delivery.seller_id == seller_id)
    if buyer_id:
        query = query.filter(Delivery.buyer_id == buyer_id)
    if start_date:
        query = query.filter(Delivery.created_at >= datetime.fromisoformat(start_date))
    if end_date:
        query = query.filter(Delivery.created_at <= datetime.fromisoformat(end_date))

    paginated = query.order_by(Delivery.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)
    return success_response(
        data={
            "items": [_payload(item) for item in paginated.items],
            "page": paginated.page,
            "per_page": paginated.per_page,
            "total": paginated.total,
            "pages": paginated.pages,
        }
    )


@admin_orders_bp.route("/deliveries/<int:delivery_id>", methods=["GET"])
@role_required("admin")
def admin_delivery_detail(delivery_id):
    delivery = db.session.get(Delivery, delivery_id)
    if not delivery:
        return error_response("Delivery not found", "DELIVERY_NOT_FOUND", 404)
    return success_response(data=_payload(delivery))


@admin_orders_bp.route("/deliveries/<int:delivery_id>/mark-delivered", methods=["POST"])
@role_required("admin")
def admin_mark_delivered(delivery_id):
    admin_id = _jwt_user_id()
    delivery = db.session.get(Delivery, delivery_id)
    if not delivery:
        return error_response("Delivery not found", "DELIVERY_NOT_FOUND", 404)

    if delivery.status not in ["dispatched", "out_for_delivery"]:
        return error_response("Delivery state cannot be overridden", "INVALID_DELIVERY_STATE", 400)

    data = request.get_json() or {}
    override_reason = (data.get("override_reason") or "").strip()
    if not override_reason:
        return error_response("override_reason is required", "OVERRIDE_REASON_REQUIRED", 400)

    order = db.session.get(Order, delivery.order_id)
    try:
        delivery.status = "delivered"
        delivery.delivered_at = datetime.utcnow()
        delivery.buyer_confirmed = False
        delivery.buyer_confirmed_at = None
        order.delivery_status = "delivered"
        order.buyer_notified_delivered = False
        ok, code = process_delivery_confirmation(order.id, actor_id=admin_id)
        if not ok:
            db.session.rollback()
            return error_response("Inventory update failed", code, 400)

        db.session.commit()
        log_action(
            admin_id,
            DELIVERY_MARKED_DELIVERED_BY_ADMIN,
            "delivery",
            delivery.id,
            {"order_id": order.id, "override_reason": override_reason},
        )
    except Exception as exc:
        db.session.rollback()
        return error_response(f"Override failed: {str(exc)}", "TRANSACTION_FAILED", 500)

    return success_response(data=_payload(delivery), message="Delivery marked as delivered")


@admin_orders_bp.route("/chatbot-logs", methods=["GET"])
@role_required("admin")
def get_chatbot_logs():
    page = request.args.get("page", 1, type=int)
    per_page = 20

    is_emergency = request.args.get("is_emergency")
    matched_intent = (request.args.get("matched_intent") or "").strip()
    start_date = (request.args.get("start_date") or "").strip()
    end_date = (request.args.get("end_date") or "").strip()

    query = ChatbotLog.query

    if is_emergency in {"true", "false"}:
        query = query.filter(ChatbotLog.is_emergency == (is_emergency == "true"))
    if matched_intent:
        query = query.filter(ChatbotLog.matched_intent == matched_intent)
    if start_date:
        try:
            query = query.filter(ChatbotLog.created_at >= datetime.fromisoformat(start_date))
        except ValueError:
            return error_response("Invalid start_date format", "INVALID_START_DATE", 400)
    if end_date:
        try:
            query = query.filter(ChatbotLog.created_at <= datetime.fromisoformat(end_date))
        except ValueError:
            return error_response("Invalid end_date format", "INVALID_END_DATE", 400)

    paginated = query.order_by(ChatbotLog.created_at.desc()).paginate(page=page, per_page=per_page, error_out=False)

    rows = []
    for log in paginated.items:
        user = db.session.get(User, log.user_id) if log.user_id else None
        payload = log.to_dict()
        payload["user_name"] = user.name if user else "Guest"
        rows.append(payload)

    return success_response(
        data={
            "items": rows,
            "page": paginated.page,
            "per_page": paginated.per_page,
            "total": paginated.total,
            "pages": paginated.pages,
        }
    )


@admin_orders_bp.route("/audit-logs", methods=["GET"])
@role_required("admin")
def get_audit_logs():
    page = request.args.get("page", 1, type=int)
    per_page = 50
    actor_id = request.args.get("actor_id", type=int)
    action = (request.args.get("action") or "").strip()
    target_type = (request.args.get("target_type") or "").strip()
    target_id = request.args.get("target_id", type=int)
    date_from = (request.args.get("date_from") or "").strip()
    date_to = (request.args.get("date_to") or "").strip()
    is_system = (request.args.get("is_system") or "").strip().lower()

    query = AuditLog.query
    if actor_id is not None:
        query = query.filter(AuditLog.actor_id == actor_id)
    if action:
        query = query.filter(AuditLog.action == action)
    if target_type:
        query = query.filter(AuditLog.target_type == target_type)
    if target_id is not None:
        query = query.filter(AuditLog.target_id == target_id)
    if is_system == "true":
        query = query.filter((AuditLog.actor_id == 0) | (AuditLog.actor_id.is_(None)))
    if date_from:
        try:
            query = query.filter(AuditLog.timestamp >= datetime.fromisoformat(date_from + "T00:00:00"))
        except ValueError:
            return error_response("Invalid date_from format", "INVALID_DATE_FROM", 400)
    if date_to:
        try:
            query = query.filter(AuditLog.timestamp <= datetime.fromisoformat(date_to + "T23:59:59"))
        except ValueError:
            return error_response("Invalid date_to format", "INVALID_DATE_TO", 400)

    paginated = query.order_by(AuditLog.timestamp.desc()).paginate(page=page, per_page=per_page, error_out=False)
    rows = []
    for log in paginated.items:
        actor = db.session.get(User, log.actor_id) if log.actor_id else None
        payload = log.to_dict()
        payload["actor_name"] = actor.name if actor else "System"
        payload["metadata"] = payload.get("metadata") or {}
        rows.append(payload)

    return success_response(
        data={
            "items": rows,
            "page": paginated.page,
            "per_page": paginated.per_page,
            "total": paginated.total,
            "pages": paginated.pages,
        }
    )


@admin_orders_bp.route("/audit-logs/actions", methods=["GET"])
@role_required("admin")
def get_audit_log_actions():
    rows = db.session.query(AuditLog.action).distinct().order_by(AuditLog.action.asc()).all()
    return success_response(data={"actions": [r[0] for r in rows if r[0]]})


@admin_orders_bp.route("/audit-logs/stats", methods=["GET"])
@role_required("admin")
def get_audit_log_stats():
    now = datetime.utcnow()
    today_start = now.replace(hour=0, minute=0, second=0, microsecond=0)
    week_start = (now - timedelta(days=6)).replace(hour=0, minute=0, second=0, microsecond=0)

    total_logs = db.session.query(func.count(AuditLog.id)).scalar() or 0
    logs_today = db.session.query(func.count(AuditLog.id)).filter(AuditLog.timestamp >= today_start).scalar() or 0
    logs_this_week = db.session.query(func.count(AuditLog.id)).filter(AuditLog.timestamp >= week_start).scalar() or 0
    system_events_today = (
        db.session.query(func.count(AuditLog.id))
        .filter(AuditLog.timestamp >= today_start)
        .filter((AuditLog.actor_id == 0) | (AuditLog.actor_id.is_(None)))
        .scalar()
        or 0
    )
    top_action_rows = (
        db.session.query(AuditLog.action, func.count(AuditLog.id).label("count"))
        .group_by(AuditLog.action)
        .order_by(func.count(AuditLog.id).desc())
        .limit(5)
        .all()
    )
    emergency_chatbot_today = (
        db.session.query(func.count(ChatbotLog.id))
        .filter(ChatbotLog.is_emergency.is_(True), ChatbotLog.created_at >= today_start)
        .scalar()
        or 0
    )

    return success_response(
        data={
            "total_logs": total_logs,
            "logs_today": logs_today,
            "logs_this_week": logs_this_week,
            "top_actions": [{"action": r[0], "count": r[1]} for r in top_action_rows],
            "system_events_today": system_events_today,
            "emergency_chatbot_today": emergency_chatbot_today,
        }
    )


@admin_orders_bp.route("/geocode-all-entities", methods=["POST"])
@role_required("admin")
def geocode_all_entities():
    admin_id = _jwt_user_id()
    payload = request.get_json(silent=True) or {}
    entity_id = payload.get("entity_id") if isinstance(payload, dict) else None
    try:
        entity_id = int(entity_id) if entity_id is not None else None
    except (TypeError, ValueError):
        return error_response("Invalid entity_id", "INVALID_ENTITY_ID", 400)

    query = Entity.query.filter((Entity.lat.is_(None)) | (Entity.lng.is_(None)))
    if entity_id:
        query = query.filter(Entity.id == int(entity_id))

    entities = query.all()
    total = len(entities)
    geocoded = 0
    failed = 0

    for entity in entities:
        coordinates = geocode_address(entity.address, entity.city, entity.state, entity.pincode)
        if not coordinates:
            failed += 1
            continue
        entity.lat = coordinates["lat"]
        entity.lng = coordinates["lng"]
        geocoded += 1

    try:
        db.session.commit()
        log_action(
            admin_id,
            ENTITIES_GEOCODED,
            "entity" if entity_id else "entities",
            int(entity_id) if entity_id else None,
            {"total": total, "geocoded": geocoded, "failed": failed},
        )
    except Exception as exc:
        db.session.rollback()
        return error_response(f"Failed to geocode entities: {str(exc)}", "TRANSACTION_FAILED", 500)

    return success_response(
        data={"total": total, "geocoded": geocoded, "failed": failed},
        message="Entity geocoding run completed",
    )
