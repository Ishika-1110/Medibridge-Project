import datetime
import os
import uuid
from collections import defaultdict

from flask import current_app
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy import func

from .. import db
from ..models import Entity, Inventory, Kit, KitInventory, Medicine, Order, Refund, ReturnRequest, User


def get_report_filename(report_type, entity_id, format, date_from, date_to):
    unique = str(uuid.uuid4())[:8]
    return f"{report_type}_{entity_id}_{date_from}_{date_to}_{unique}.{format}"


def get_static_reports_dir():
    dir_path = os.path.join(current_app.root_path, "static", "reports")
    os.makedirs(dir_path, exist_ok=True)
    return dir_path


def format_currency(value):
    return f"INR {float(value or 0):,.2f}"


def format_date(value):
    if isinstance(value, str):
        return value[:10]
    return value.strftime("%Y-%m-%d") if value else ""


def get_item_details(order):
    if order.item_type == "medicine":
        med = db.session.get(Medicine, order.item_id)
        return med.name if med else f"Medicine #{order.item_id}", float(med.mrp if med else 0)

    kit = db.session.get(Kit, order.item_id)
    return kit.kit_name if kit else f"Kit #{order.item_id}", float(kit.price_per_kit if kit else 0)


def get_refund_amount(order_id):
    refunds = db.session.execute(
        db.select(func.sum(Refund.refund_amount)).where(Refund.order_id == order_id, Refund.status == "processed")
    ).scalar()
    return float(refunds or 0.0)


def _entity_summary(user):
    entity = user.entity if user else None
    return {
        "name": user.name if user else "Unknown",
        "entity_type": entity.entity_type if entity else "Unknown",
        "city": entity.city if entity else "",
        "state": entity.state if entity else "",
    }


def _build_pdf(filepath, title, subtitle, tables_data_list):
    doc = SimpleDocTemplate(filepath, pagesize=letter, rightMargin=30, leftMargin=30, topMargin=40, bottomMargin=30)
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("TitleStyle", parent=styles["Heading1"], alignment=1, spaceAfter=20)
    subtitle_style = ParagraphStyle("SubtitleStyle", parent=styles["Normal"], alignment=1, spaceAfter=30)

    elements = [
        Paragraph("<b>MediBridge</b>", title_style),
        Paragraph(title, title_style),
        Paragraph(subtitle, subtitle_style),
    ]

    for table_title, table_data in tables_data_list:
        if table_title:
            elements.append(Paragraph(f"<b>{table_title}</b>", styles["Heading3"]))
            elements.append(Spacer(1, 10))

        if table_data:
            table = Table(table_data)
            table.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#2563eb")),
                        ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
                        ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                        ("BOTTOMPADDING", (0, 0), (-1, 0), 12),
                        ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#f8fafc")),
                        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                    ]
                )
            )
            elements.append(table)
            elements.append(Spacer(1, 20))

    doc.build(elements)


def _auto_fit_columns(ws):
    for col in ws.columns:
        width = max(len(str(cell.value or "")) for cell in col) + 2
        ws.column_dimensions[col[0].column_letter].width = width


def _write_excel_sheet(wb, sheet_name, data, is_summary=False):
    ws = wb.create_sheet(title=sheet_name)
    header_fill = PatternFill(start_color="2563EB", end_color="2563EB", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True)

    for row_index, row in enumerate(data, 1):
        for col_index, value in enumerate(row, 1):
            cell = ws.cell(row=row_index, column=col_index, value=value)
            if row_index == 1 and not is_summary:
                cell.fill = header_fill
                cell.font = header_font
            if is_summary and col_index == 1:
                cell.font = Font(bold=True)

    if not is_summary:
        ws.freeze_panes = "A2"
    _auto_fit_columns(ws)


def generate_seller_sales_report(seller_id, date_from, date_to, format):
    start_dt = datetime.datetime.strptime(date_from, "%Y-%m-%d")
    end_dt = datetime.datetime.strptime(date_to, "%Y-%m-%d").replace(hour=23, minute=59, second=59)

    seller = db.session.get(User, seller_id)
    orders = db.session.scalars(
        db.select(Order).where(
            Order.seller_id == seller_id,
            Order.created_at >= start_dt,
            Order.created_at <= end_dt,
            Order.payment_status == "paid",
        )
    ).all()

    total_orders = len(orders)
    total_revenue = 0.0
    total_refunds = 0.0
    total_meds_sold = 0
    total_kits_sold = 0
    top_items = defaultdict(lambda: {"qty": 0, "rev": 0.0})
    monthly_data = defaultdict(lambda: {"orders": 0, "rev": 0.0})
    orders_list = []

    for order in orders:
        item_name, item_price = get_item_details(order)
        refund_amount = get_refund_amount(order.id)
        total_amount = float(order.total_amount or 0)

        total_revenue += total_amount
        total_refunds += refund_amount
        if order.item_type == "medicine":
            total_meds_sold += order.quantity
        else:
            total_kits_sold += order.quantity

        top_items[item_name]["qty"] += order.quantity
        top_items[item_name]["rev"] += total_amount

        month_key = order.created_at.strftime("%Y-%m")
        monthly_data[month_key]["orders"] += 1
        monthly_data[month_key]["rev"] += total_amount

        orders_list.append(
            {
                "order_id": order.id,
                "item_type": order.item_type,
                "item_name": item_name,
                "quantity": order.quantity,
                "item_price": item_price,
                "total_amount": total_amount,
                "payment_method": order.payment_method,
                "delivery_status": order.delivery_status,
                "created_at": order.created_at.isoformat(),
                "refund_amount": refund_amount,
            }
        )

    top_ranked = sorted(
        [{"medicine_name": key, "total_qty_sold": value["qty"], "total_revenue": value["rev"]} for key, value in top_items.items()],
        key=lambda row: row["total_revenue"],
        reverse=True,
    )[:5]
    monthly_breakdown = sorted(
        [{"month": key, "order_count": value["orders"], "revenue": value["rev"]} for key, value in monthly_data.items()],
        key=lambda row: row["month"],
    )

    report_data = {
        "seller": _entity_summary(seller),
        "period": {"date_from": date_from, "date_to": date_to},
        "summary": {
            "total_orders": total_orders,
            "total_medicines_sold": total_meds_sold,
            "total_kits_sold": total_kits_sold,
            "total_revenue": total_revenue,
            "total_logistics_collected": 0.0,
            "total_refunds_issued": total_refunds,
            "net_revenue": total_revenue - total_refunds,
        },
        "orders": orders_list,
        "top_medicines": top_ranked,
        "monthly_breakdown": monthly_breakdown if len(monthly_breakdown) > 1 else [],
    }

    filename = get_report_filename("seller_sales", seller_id, format, date_from, date_to)
    filepath = os.path.join(get_static_reports_dir(), filename)

    if format == "pdf":
        summary_table = [
            ["Metric", "Value"],
            ["Total Orders", str(total_orders)],
            ["Medicines Sold", str(total_meds_sold)],
            ["Kits Sold", str(total_kits_sold)],
            ["Total Revenue", format_currency(total_revenue)],
            ["Total Refunds", format_currency(total_refunds)],
            ["Net Revenue", format_currency(total_revenue - total_refunds)],
        ]
        orders_table = [["Order ID", "Item", "Type", "Qty", "Price", "Total", "Status", "Date"]]
        for order in orders_list:
            orders_table.append(
                [
                    str(order["order_id"]),
                    order["item_name"][:20],
                    order["item_type"],
                    str(order["quantity"]),
                    format_currency(order["item_price"]),
                    format_currency(order["total_amount"]),
                    order["delivery_status"],
                    format_date(order["created_at"]),
                ]
            )

        tables = [("Summary", summary_table), ("Orders", orders_table)]
        if monthly_breakdown:
            monthly_table = [["Month", "Orders", "Revenue"]]
            for row in monthly_breakdown:
                monthly_table.append([row["month"], str(row["order_count"]), format_currency(row["revenue"])])
            tables.append(("Monthly Breakdown", monthly_table))

        subtitle = f"Seller: {report_data['seller']['name']} ({report_data['seller']['city']}) | Period: {date_from} to {date_to}"
        _build_pdf(filepath, "Sales Report", subtitle, tables)
    elif format == "excel":
        wb = Workbook()
        wb.active.title = "Summary"
        _write_excel_sheet(
            wb,
            "Summary",
            [
                ["Seller Name", report_data["seller"]["name"]],
                ["Period", f"{date_from} to {date_to}"],
                ["Total Orders", total_orders],
                ["Total Revenue", total_revenue],
                ["Net Revenue", total_revenue - total_refunds],
            ],
            is_summary=True,
        )
        if "Sheet" in wb.sheetnames:
            del wb["Sheet"]

        orders_sheet = [["Order ID", "Item", "Type", "Qty", "Price", "Total", "Payment Method", "Status", "Date", "Refund"]]
        for order in orders_list:
            orders_sheet.append(
                [
                    order["order_id"],
                    order["item_name"],
                    order["item_type"],
                    order["quantity"],
                    order["item_price"],
                    order["total_amount"],
                    order["payment_method"],
                    order["delivery_status"],
                    format_date(order["created_at"]),
                    order["refund_amount"],
                ]
            )
        _write_excel_sheet(wb, "All Orders", orders_sheet)

        top_sheet = [["Medicine Name", "Qty Sold", "Revenue"]]
        for row in top_ranked:
            top_sheet.append([row["medicine_name"], row["total_qty_sold"], row["total_revenue"]])
        _write_excel_sheet(wb, "Top Medicines", top_sheet)
        wb.save(filepath)

    return filepath, report_data


def generate_buyer_purchase_report(buyer_id, date_from, date_to, format):
    start_dt = datetime.datetime.strptime(date_from, "%Y-%m-%d")
    end_dt = datetime.datetime.strptime(date_to, "%Y-%m-%d").replace(hour=23, minute=59, second=59)

    buyer = db.session.get(User, buyer_id)
    orders = db.session.scalars(
        db.select(Order).where(
            Order.buyer_id == buyer_id,
            Order.created_at >= start_dt,
            Order.created_at <= end_dt,
        )
    ).all()
    returns = db.session.scalars(
        db.select(ReturnRequest)
        .join(Order, Order.id == ReturnRequest.order_id)
        .where(
            Order.buyer_id == buyer_id,
            ReturnRequest.created_at >= start_dt,
            ReturnRequest.created_at <= end_dt,
        )
    ).all()

    total_orders = len(orders)
    total_spent = 0.0
    total_refunds = 0.0
    total_meds = 0
    total_kits = 0
    pending_deliveries = 0
    completed_deliveries = 0
    category_data = defaultdict(lambda: {"qty": 0, "spent": 0.0})
    orders_list = []

    for order in orders:
        item_name, item_price = get_item_details(order)
        refund_amount = get_refund_amount(order.id)
        total_amount = float(order.total_amount or 0)

        total_spent += total_amount
        total_refunds += refund_amount
        if order.delivery_status == "delivered":
            completed_deliveries += 1
        else:
            pending_deliveries += 1
        if order.item_type == "medicine":
            total_meds += order.quantity
        else:
            total_kits += order.quantity

        category_data[order.item_type]["qty"] += order.quantity
        category_data[order.item_type]["spent"] += total_amount

        orders_list.append(
            {
                "order_id": order.id,
                "item_type": order.item_type,
                "item_name": item_name,
                "quantity": order.quantity,
                "item_price": item_price,
                "total_amount": total_amount,
                "payment_method": order.payment_method,
                "payment_status": order.payment_status,
                "delivery_status": order.delivery_status,
                "invoice_number": f"INV-{order.id}",
                "created_at": order.created_at.isoformat(),
                "refund_amount": refund_amount,
            }
        )

    accepted_returns = sum(1 for row in returns if row.status in {"accepted", "resolved"})
    rejected_returns = sum(1 for row in returns if row.status == "rejected")

    report_data = {
        "buyer": _entity_summary(buyer),
        "period": {"date_from": date_from, "date_to": date_to},
        "summary": {
            "total_orders": total_orders,
            "total_medicines_purchased": total_meds,
            "total_kits_purchased": total_kits,
            "total_spent": total_spent,
            "total_refunds_received": total_refunds,
            "net_spent": total_spent - total_refunds,
            "pending_deliveries": pending_deliveries,
            "completed_deliveries": completed_deliveries,
        },
        "orders": orders_list,
        "purchase_breakdown_by_category": [
            {"category": key, "total_qty": value["qty"], "total_spent": value["spent"]} for key, value in category_data.items()
        ],
        "return_summary": {
            "total_returns": len(returns),
            "accepted": accepted_returns,
            "rejected": rejected_returns,
            "refunds_processed": accepted_returns,
            "total_refunded": total_refunds,
        },
    }

    filename = get_report_filename("buyer_purchases", buyer_id, format, date_from, date_to)
    filepath = os.path.join(get_static_reports_dir(), filename)

    if format == "pdf":
        summary_table = [
            ["Metric", "Value"],
            ["Total Orders", str(total_orders)],
            ["Total Spent", format_currency(total_spent)],
            ["Net Spent", format_currency(total_spent - total_refunds)],
            ["Pending Deliveries", str(pending_deliveries)],
        ]
        orders_table = [["Order ID", "Item", "Type", "Qty", "Total", "Payment", "Delivery", "Date"]]
        for order in orders_list:
            orders_table.append(
                [
                    str(order["order_id"]),
                    order["item_name"][:20],
                    order["item_type"],
                    str(order["quantity"]),
                    format_currency(order["total_amount"]),
                    order["payment_method"],
                    order["delivery_status"],
                    format_date(order["created_at"]),
                ]
            )

        returns_table = [
            ["Metric", "Value"],
            ["Total Returns", str(len(returns))],
            ["Accepted", str(accepted_returns)],
            ["Total Refunded", format_currency(total_refunds)],
        ]
        subtitle = f"Buyer: {report_data['buyer']['name']} ({report_data['buyer']['city']}) | Period: {date_from} to {date_to}"
        _build_pdf(filepath, "Purchase History Report", subtitle, [("Summary", summary_table), ("Orders", orders_table), ("Returns", returns_table)])
    elif format == "excel":
        wb = Workbook()
        wb.active.title = "Summary"
        _write_excel_sheet(
            wb,
            "Summary",
            [
                ["Buyer Name", report_data["buyer"]["name"]],
                ["Period", f"{date_from} to {date_to}"],
                ["Total Spent", total_spent],
                ["Net Spent", total_spent - total_refunds],
                ["Total Orders", total_orders],
                ["Total Returns", len(returns)],
            ],
            is_summary=True,
        )
        if "Sheet" in wb.sheetnames:
            del wb["Sheet"]

        orders_sheet = [["Order ID", "Item", "Type", "Qty", "Price", "Total", "Payment Method", "Status", "Date", "Refund Recv"]]
        for order in orders_list:
            orders_sheet.append(
                [
                    order["order_id"],
                    order["item_name"],
                    order["item_type"],
                    order["quantity"],
                    order["item_price"],
                    order["total_amount"],
                    order["payment_method"],
                    order["delivery_status"],
                    format_date(order["created_at"]),
                    order["refund_amount"],
                ]
            )
        _write_excel_sheet(wb, "All Orders", orders_sheet)
        _write_excel_sheet(wb, "Returns Summary", [["Total Returns", "Accepted", "Rejected", "Total Refunded"], [len(returns), accepted_returns, rejected_returns, total_refunds]])
        wb.save(filepath)

    return filepath, report_data


def generate_admin_platform_report(date_from, date_to, format):
    start_dt = datetime.datetime.strptime(date_from, "%Y-%m-%d")
    end_dt = datetime.datetime.strptime(date_to, "%Y-%m-%d").replace(hour=23, minute=59, second=59)

    new_users = db.session.scalar(db.select(func.count(User.id)).where(User.created_at >= start_dt, User.created_at <= end_dt)) or 0
    approved_entities = db.session.scalar(db.select(func.count(User.id)).where(User.status == "approved")) or 0
    rejected_entities = db.session.scalar(db.select(func.count(User.id)).where(User.status == "rejected")) or 0
    active_sellers = db.session.scalar(db.select(func.count(User.id)).where(User.status == "approved", User.role == "seller")) or 0
    active_buyers = db.session.scalar(db.select(func.count(User.id)).where(User.status == "approved", User.role == "buyer")) or 0

    medicines_listed = db.session.scalar(db.select(func.count(Medicine.id))) or 0
    medicines_active = db.session.scalar(
        db.select(func.count(Inventory.id)).where(Inventory.available_quantity > 0, Inventory.is_active.is_(True))
    ) or 0
    medicines_expired = db.session.scalar(db.select(func.count(Medicine.id)).where(Medicine.expiry_date < datetime.date.today())) or 0
    kits_created = db.session.scalar(db.select(func.count(Kit.id))) or 0
    kits_active = db.session.scalar(
        db.select(func.count(KitInventory.id)).where(KitInventory.available_kits > 0, KitInventory.is_active.is_(True))
    ) or 0

    orders = db.session.scalars(
        db.select(Order).where(Order.created_at >= start_dt, Order.created_at <= end_dt)
    ).all()
    returns = db.session.scalars(
        db.select(ReturnRequest).where(ReturnRequest.created_at >= start_dt, ReturnRequest.created_at <= end_dt)
    ).all()

    total_revenue = sum(float(order.total_amount or 0) for order in orders)
    paid_orders = sum(1 for order in orders if order.payment_status == "paid")
    failed_payments = sum(1 for order in orders if order.payment_status == "failed")
    cod_orders = sum(1 for order in orders if order.payment_method == "cod")
    online_orders = sum(1 for order in orders if order.payment_method == "online")
    delivered = sum(1 for order in orders if order.delivery_status == "delivered")
    in_transit = sum(1 for order in orders if order.delivery_status in {"dispatched", "out_for_delivery"})
    pending_dispatch = sum(1 for order in orders if order.delivery_status == "pending")

    daily_totals = defaultdict(lambda: {"count": 0, "revenue": 0.0})
    for order in orders:
        day = format_date(order.created_at)
        daily_totals[day]["count"] += 1
        daily_totals[day]["revenue"] += float(order.total_amount or 0)
    daily_orders = sorted(
        [{"date": key, "order_count": value["count"], "revenue": value["revenue"]} for key, value in daily_totals.items()],
        key=lambda row: row["date"],
    )

    report_data = {
        "period": {"date_from": date_from, "date_to": date_to},
        "generated_at": datetime.datetime.utcnow().isoformat(),
        "user_summary": {
            "new_registrations": new_users,
            "approved_entities": approved_entities,
            "rejected_entities": rejected_entities,
            "active_sellers": active_sellers,
            "active_buyers": active_buyers,
        },
        "inventory_summary": {
            "medicines_listed": medicines_listed,
            "medicines_active": medicines_active,
            "medicines_expired_flagged": medicines_expired,
            "kits_created": kits_created,
            "kits_active": kits_active,
            "kits_expired_flagged": 0,
        },
        "order_summary": {
            "total_orders": len(orders),
            "paid_orders": paid_orders,
            "cod_orders": cod_orders,
            "online_orders": online_orders,
            "total_revenue": total_revenue,
            "total_logistics_revenue": 0.0,
            "failed_payments": failed_payments,
        },
        "delivery_summary": {
            "total_deliveries": len(orders),
            "delivered": delivered,
            "in_transit": in_transit,
            "pending_dispatch": pending_dispatch,
        },
        "return_summary": {
            "total_returns": len(returns),
            "accepted": sum(1 for row in returns if row.status == "accepted"),
            "rejected": sum(1 for row in returns if row.status == "rejected"),
            "disputed": sum(1 for row in returns if row.status == "disputed"),
            "resolved": sum(1 for row in returns if row.status == "resolved"),
            "total_refunded": sum(get_refund_amount(row.order_id) for row in returns),
        },
        "allocation_summary": {"total_requests": 0, "approved": 0, "rejected": 0, "hoarding_flags": 0},
        "chatbot_summary": {"total_messages": 0, "emergency_triggers": 0, "unique_sessions": 0},
        "top_sellers": [],
        "top_buyers": [],
        "top_medicines": [],
        "daily_orders": daily_orders,
    }

    filename = get_report_filename("admin_platform", "admin", format, date_from, date_to)
    filepath = os.path.join(get_static_reports_dir(), filename)

    if format == "pdf":
        _build_pdf(
            filepath,
            "Platform Health Report",
            f"Confidential - Admin Only | Period: {date_from} to {date_to}",
            [
                ("User Summary", [["Metric", "Count"], ["New Registrations", str(new_users)], ["Active Sellers", str(active_sellers)], ["Active Buyers", str(active_buyers)]]),
                ("Order Summary", [["Metric", "Value"], ["Total Orders", str(len(orders))], ["Total Revenue", format_currency(total_revenue)], ["Paid Orders", str(paid_orders)]]),
            ],
        )
    elif format == "excel":
        wb = Workbook()
        wb.active.title = "Overview"
        _write_excel_sheet(
            wb,
            "Overview",
            [
                ["Platform Overview"],
                ["Total Revenue", total_revenue],
                ["Total Orders", len(orders)],
                ["Active Sellers", active_sellers],
                ["Active Buyers", active_buyers],
            ],
            is_summary=True,
        )
        if "Sheet" in wb.sheetnames:
            del wb["Sheet"]
        daily_sheet = [["Date", "Order Count", "Revenue"]]
        for row in daily_orders:
            daily_sheet.append([row["date"], row["order_count"], row["revenue"]])
        _write_excel_sheet(wb, "Daily Orders", daily_sheet)
        wb.save(filepath)

    return filepath, report_data
