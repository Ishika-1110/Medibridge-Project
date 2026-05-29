from datetime import datetime, timedelta
from sqlalchemy import func, case
from flask import Blueprint, request
from .. import db
from ..middleware.decorators import role_required
from ..models.users import User
from ..models.entities import Entity
from ..models.medicine import Medicine
from ..models.inventory import Inventory
from ..models.kit import Kit
from ..models.kit_inventory import KitInventory
from ..models.purchase_request import PurchaseRequest
from ..models.order import Order
from ..models.delivery import Delivery
from ..models.chatbot_log import ChatbotLog
from ..models.invoice import Invoice
from ..models.seller_trust_score import SellerTrustScore
from ..utils.response_helper import success_response

admin_analytics_bp = Blueprint("admin_analytics", __name__)


@admin_analytics_bp.route("/overview", methods=["GET"])
@role_required("admin")
def analytics_overview():
    total_users = db.session.query(func.count(User.id)).scalar() or 0
    total_sellers = db.session.query(func.count(User.id)).filter(User.role == "seller").scalar() or 0
    total_buyers = db.session.query(func.count(User.id)).filter(User.role == "buyer").scalar() or 0
    pending_approvals = db.session.query(func.count(User.id)).filter(User.status == "pending").scalar() or 0

    total_medicines_listed = db.session.query(func.count(Medicine.id)).scalar() or 0
    active_medicines_in_inventory = db.session.query(func.count(Inventory.id)).filter(Inventory.is_active.is_(True)).scalar() or 0
    expired_medicines_flagged = db.session.query(func.count(Medicine.id)).filter(Medicine.is_expired_flagged.is_(True)).scalar() or 0

    total_kits_created = db.session.query(func.count(Kit.id)).scalar() or 0
    active_kits_in_inventory = db.session.query(func.count(KitInventory.id)).filter(KitInventory.is_active.is_(True)).scalar() or 0

    total_purchase_requests = db.session.query(func.count(PurchaseRequest.id)).scalar() or 0
    approved_requests = db.session.query(func.count(PurchaseRequest.id)).filter(PurchaseRequest.status == "approved").scalar() or 0
    rejected_requests = db.session.query(func.count(PurchaseRequest.id)).filter(PurchaseRequest.status == "rejected").scalar() or 0
    hoarding_flagged_requests = (
        db.session.query(func.count(PurchaseRequest.id))
        .filter(PurchaseRequest.rejection_reason.ilike("%hoarding%"))
        .scalar()
        or 0
    )

    total_orders = db.session.query(func.count(Order.id)).scalar() or 0
    paid_orders = db.session.query(func.count(Order.id)).filter(Order.payment_status == "paid").scalar() or 0
    cod_pending_orders = db.session.query(func.count(Order.id)).filter(Order.payment_status == "pending").scalar() or 0

    total_deliveries = db.session.query(func.count(Delivery.id)).scalar() or 0
    delivered_count = db.session.query(func.count(Delivery.id)).filter(Delivery.status == "delivered").scalar() or 0
    pending_dispatch_count = db.session.query(func.count(Delivery.id)).filter(Delivery.status == "pending").scalar() or 0

    total_chatbot_messages = db.session.query(func.count(ChatbotLog.id)).scalar() or 0
    emergency_triggers_total = (
        db.session.query(func.count(ChatbotLog.id)).filter(ChatbotLog.is_emergency.is_(True)).scalar() or 0
    )

    return success_response(
        data={
            "total_users": total_users,
            "total_sellers": total_sellers,
            "total_buyers": total_buyers,
            "pending_approvals": pending_approvals,
            "total_medicines_listed": total_medicines_listed,
            "active_medicines_in_inventory": active_medicines_in_inventory,
            "expired_medicines_flagged": expired_medicines_flagged,
            "total_kits_created": total_kits_created,
            "active_kits_in_inventory": active_kits_in_inventory,
            "total_purchase_requests": total_purchase_requests,
            "approved_requests": approved_requests,
            "rejected_requests": rejected_requests,
            "hoarding_flagged_requests": hoarding_flagged_requests,
            "total_orders": total_orders,
            "paid_orders": paid_orders,
            "cod_pending_orders": cod_pending_orders,
            "total_deliveries": total_deliveries,
            "delivered_count": delivered_count,
            "pending_dispatch_count": pending_dispatch_count,
            "total_chatbot_messages": total_chatbot_messages,
            "emergency_triggers_total": emergency_triggers_total,
        }
    )


@admin_analytics_bp.route("/orders-over-time", methods=["GET"])
@role_required("admin")
def orders_over_time():
    range_map = {"7d": 7, "30d": 30, "90d": 90}
    days = range_map.get(request.args.get("range", "30d"), 30)
    start = datetime.utcnow() - timedelta(days=days - 1)
    start = start.replace(hour=0, minute=0, second=0, microsecond=0)

    order_rows = (
        db.session.query(func.date(Order.created_at).label("d"), func.count(Order.id))
        .filter(Order.created_at >= start)
        .group_by(func.date(Order.created_at))
        .all()
    )
    revenue_rows = (
        db.session.query(func.date(Invoice.generated_at).label("d"), func.sum(Invoice.total_amount))
        .filter(Invoice.generated_at >= start)
        .group_by(func.date(Invoice.generated_at))
        .all()
    )
    order_map = {str(r[0]): int(r[1]) for r in order_rows}
    rev_map = {str(r[0]): float(r[1] or 0) for r in revenue_rows}

    data = []
    for i in range(days):
        d = (start + timedelta(days=i)).date().isoformat()
        data.append({"date": d, "order_count": order_map.get(d, 0), "revenue": round(rev_map.get(d, 0.0), 2)})
    return success_response(data=data)


@admin_analytics_bp.route("/top-medicines", methods=["GET"])
@role_required("admin")
def top_medicines():
    rows = (
        db.session.query(
            Medicine.name.label("medicine_name"),
            func.coalesce(func.sum(Order.quantity), 0).label("total_quantity_sold"),
            func.count(Order.id).label("total_orders"),
        )
        .join(Order, (Order.item_type == "medicine") & (Order.item_id == Medicine.id))
        .group_by(Medicine.id, Medicine.name)
        .order_by(func.sum(Order.quantity).desc())
        .limit(5)
        .all()
    )
    return success_response(
        data=[
            {"medicine_name": r[0], "total_quantity_sold": int(r[1] or 0), "total_orders": int(r[2] or 0)} for r in rows
        ]
    )


@admin_analytics_bp.route("/top-sellers", methods=["GET"])
@role_required("admin")
def top_sellers():
    rows = (
        db.session.query(
            User.name.label("seller_name"),
            Entity.entity_type,
            Entity.city,
            func.count(Order.id).label("total_orders"),
        )
        .join(Order, Order.seller_id == User.id)
        .outerjoin(Entity, Entity.user_id == User.id)
        .filter(User.role == "seller")
        .group_by(User.id, User.name, Entity.entity_type, Entity.city)
        .order_by(func.count(Order.id).desc())
        .limit(5)
        .all()
    )
    return success_response(
        data=[
            {"seller_name": r[0], "entity_type": r[1], "city": r[2], "total_orders": int(r[3] or 0)} for r in rows
        ]
    )


@admin_analytics_bp.route("/allocation-stats", methods=["GET"])
@role_required("admin")
def allocation_stats():
    total_checks_run = db.session.query(func.count(PurchaseRequest.id)).scalar() or 0
    checks_passed = db.session.query(func.count(PurchaseRequest.id)).filter(PurchaseRequest.allocation_passed.is_(True)).scalar() or 0
    checks_failed = total_checks_run - checks_passed

    reason_row = (
        db.session.query(PurchaseRequest.rejection_reason, func.count(PurchaseRequest.id))
        .filter(PurchaseRequest.rejection_reason.isnot(None), PurchaseRequest.rejection_reason != "")
        .group_by(PurchaseRequest.rejection_reason)
        .order_by(func.count(PurchaseRequest.id).desc())
        .first()
    )
    most_common_fail_reason = reason_row[0] if reason_row else ""

    month_start = datetime.utcnow().replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    hoarding_flags_this_month = (
        db.session.query(func.count(PurchaseRequest.id))
        .filter(PurchaseRequest.created_at >= month_start, PurchaseRequest.rejection_reason.ilike("%hoarding%"))
        .scalar()
        or 0
    )

    return success_response(
        data={
            "total_checks_run": int(total_checks_run),
            "checks_passed": int(checks_passed),
            "checks_failed": int(checks_failed),
            "most_common_fail_reason": most_common_fail_reason,
            "hoarding_flags_this_month": int(hoarding_flags_this_month),
        }
    )


@admin_analytics_bp.route("/seller-map-data", methods=["GET"])
@role_required("admin")
def seller_map_data():
    medicine_counts = dict(
        db.session.query(Medicine.seller_id, func.count(Medicine.id))
        .filter(Medicine.verification_status == "approved")
        .group_by(Medicine.seller_id)
        .all()
    )
    kit_counts = dict(
        db.session.query(Kit.seller_id, func.count(Kit.id))
        .filter(Kit.verification_status == "approved")
        .group_by(Kit.seller_id)
        .all()
    )
    trust_by_seller = {
        row.seller_id: row
        for row in db.session.query(SellerTrustScore).all()
    }
    rows = (
        db.session.query(User, Entity)
        .join(Entity, Entity.user_id == User.id)
        .filter(
            User.role == "seller",
            User.status == "approved",
            Entity.approval_status == "approved",
            Entity.lat.isnot(None),
            Entity.lng.isnot(None),
        )
        .all()
    )
    return success_response(
        data=[
            {
                "seller_id": user.id,
                "seller_name": user.name,
                "entity_type": entity.entity_type,
                "city": entity.city,
                "state": entity.state,
                "lat": float(entity.lat),
                "lng": float(entity.lng),
                "total_medicines_active": int(medicine_counts.get(user.id, 0)),
                "total_kits_active": int(kit_counts.get(user.id, 0)),
                "trust_level": trust_by_seller.get(user.id).trust_level if trust_by_seller.get(user.id) else "unrated",
            }
            for user, entity in rows
        ]
    )


@admin_analytics_bp.route("/buyer-map-data", methods=["GET"])
@role_required("admin")
def buyer_map_data():
    order_counts = dict(
        db.session.query(Order.buyer_id, func.count(Order.id))
        .group_by(Order.buyer_id)
        .all()
    )
    rows = (
        db.session.query(User, Entity)
        .join(Entity, Entity.user_id == User.id)
        .filter(
            User.role == "buyer",
            User.status == "approved",
            Entity.approval_status == "approved",
            Entity.lat.isnot(None),
            Entity.lng.isnot(None),
        )
        .all()
    )
    return success_response(
        data=[
            {
                "buyer_id": user.id,
                "buyer_name": user.name,
                "entity_type": entity.entity_type,
                "city": entity.city,
                "state": entity.state,
                "lat": float(entity.lat),
                "lng": float(entity.lng),
                "total_orders": int(order_counts.get(user.id, 0)),
            }
            for user, entity in rows
        ]
    )
