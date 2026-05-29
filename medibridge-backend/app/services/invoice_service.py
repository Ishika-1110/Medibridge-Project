import os
import json
from datetime import datetime
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from flask import current_app
from ..models.order import Order
from ..models.users import User
from ..models.entities import Entity
from ..models.invoice import Invoice
from .. import db

class InvoiceService:
    def __init__(self, output_dir=None):
        if output_dir:
            self.output_dir = output_dir
        else:
            self.output_dir = os.path.join(current_app.root_path, 'static', 'invoices')
            
        if not os.path.exists(self.output_dir):
            os.makedirs(self.output_dir, exist_ok=True)

    def generate_invoice_number(self):
        """Generates MED-YYYYMMDD-XXXXX invoice number."""
        today = datetime.utcnow()
        date_str = today.strftime('%Y%m%d')
        
        # Count invoices generated today
        count = db.session.query(Invoice).filter(
            Invoice.invoice_number.like(f'MED-{date_str}-%')
        ).count()
        
        return f"MED-{date_str}-{(count + 1):05d}"

    def generate_invoice_pdf(self, order_id):
        """Generates a professional PDF invoice for an order."""
        order = db.session.get(Order, order_id)
        if not order:
            raise Exception("Order not found.")

        # Fetch Buyer & Seller Entity Details
        buyer = db.session.get(User, order.buyer_id)
        seller = db.session.get(User, order.seller_id)
        
        buyer_entity = db.session.query(Entity).filter_by(user_id=order.buyer_id).first()
        seller_entity = db.session.query(Entity).filter_by(user_id=order.seller_id).first()
        item_unit_price = (float(order.total_amount or 0) / order.quantity) if order.quantity else 0.0
        logistics_charge = 0.0

        # Item Details Snapshot (Since we want consistent invoices if medicine name changes)
        # We fetch the item name from medicine/kit table for the snapshot
        if order.item_type == 'medicine':
            from ..models.medicine import Medicine
            item = db.session.get(Medicine, order.item_id)
            item_name = item.name if item else f"Medicine #{order.item_id}"
        else:
            from ..models.kit import Kit
            item = db.session.get(Kit, order.item_id)
            item_name = item.kit_name if item else f"Kit #{order.item_id}"

        inv_num = self.generate_invoice_number()
        filename = f"INV_{inv_num}.pdf"
        filepath = os.path.join(self.output_dir, filename)

        doc = SimpleDocTemplate(filepath, pagesize=A4)
        styles = getSampleStyleSheet()
        elements = []

        # --- Header ---
        title_style = ParagraphStyle(
            'TitleStyle',
            parent=styles['Heading1'],
            fontSize=24,
            textColor=colors.HexColor('#0d9488'), # Primary Teal
            alignment=1, # Center
            spaceAfter=20
        )
        elements.append(Paragraph("MediBridge Invoice", title_style))
        elements.append(Paragraph(f"Invoice #: {inv_num}", styles['Normal']))
        elements.append(Paragraph(f"Date: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')}", styles['Normal']))
        elements.append(Spacer(1, 20))

        # --- Buyer & Seller Info ---
        info_data = [
            [Paragraph("<b>BILL TO (Buyer)</b>", styles['Normal']), Paragraph("<b>SUPPLIED BY (Seller)</b>", styles['Normal'])],
            [
                Paragraph(f"{buyer.name if buyer else 'Buyer'}<br/>{buyer_entity.city if buyer_entity else ''}, {buyer_entity.state if buyer_entity else ''}", styles['Normal']),
                Paragraph(f"{seller.name if seller else 'Seller'}<br/>{seller_entity.city if seller_entity else ''}, {seller_entity.state if seller_entity else ''}", styles['Normal'])
            ]
        ]
        info_table = Table(info_data, colWidths=[250, 250])
        info_table.setStyle(TableStyle([
            ('VALIGN', (0,0), (-1,-1), 'TOP'),
            ('BOTTOMPADDING', (0,0), (-1,-1), 10),
        ]))
        elements.append(info_table)
        elements.append(Spacer(1, 30))

        # --- Items Table ---
        items_header = [["Item Description", "Type", "Quantity", "Unit Price", "Total Price"]]
        item_row = [
            item_name,
            order.item_type.capitalize(),
            str(order.quantity),
            f"INR {item_unit_price:.2f}",
            f"INR {(order.quantity * item_unit_price):.2f}"
        ]
        items_data = items_header + [item_row]
        
        items_table = Table(items_data, colWidths=[180, 70, 70, 90, 90])
        items_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f3f4f6')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.black),
            ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 12),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        elements.append(items_table)
        elements.append(Spacer(1, 20))

        # --- Totals ---
        totals_data = [
            ["", "", "", "Subtotal:", f"INR {(order.quantity * item_unit_price):.2f}"],
            ["", "", "", "Logistics:", f"INR {logistics_charge:.2f}"],
            ["", "", "", "<b>Grand Total:</b>", f"<b>INR {order.total_amount:.2f}</b>"]
        ]
        totals_table = Table(totals_data, colWidths=[180, 70, 70, 90, 90])
        totals_table.setStyle(TableStyle([
            ('ALIGN', (3, 0), (3, -1), 'RIGHT'),
            ('ALIGN', (4, 0), (4, -1), 'RIGHT'),
        ]))
        elements.append(totals_table)
        elements.append(Spacer(1, 40))

        # --- Payment Status ---
        elements.append(Paragraph(f"<b>Payment Method:</b> {order.payment_method.upper()}", styles['Normal']))
        elements.append(Paragraph(f"<b>Payment Status:</b> {order.payment_status.upper()}", styles['Normal']))
        elements.append(Spacer(1, 40))

        # --- Footer ---
        footer_style = ParagraphStyle('FooterStyle', parent=styles['Normal'], fontSize=8, textColor=colors.grey, alignment=1)
        elements.append(Paragraph("This is a system generated invoice. No signature required.", footer_style))
        elements.append(Paragraph("MediBridge - Centralized Medicine Redistribution Marketplace", footer_style))

        # Build PDF
        doc.build(elements)

        # Update DB record or create new one
        invoice = db.session.query(Invoice).filter_by(order_id=order_id).first()
        if not invoice:
            invoice = Invoice(
                order_id=order_id,
                invoice_number=inv_num,
                buyer_id=order.buyer_id,
                seller_id=order.seller_id,
                item_details_json=json.dumps({"name": item_name, "id": order.item_id, "type": order.item_type}),
                quantity=order.quantity,
                item_unit_price=item_unit_price,
                logistics_charge=logistics_charge,
                total_amount=order.total_amount,
                payment_method=order.payment_method,
                payment_status=order.payment_status,
                pdf_path=filename
            )
            db.session.add(invoice)
        else:
            invoice.item_unit_price = item_unit_price
            invoice.logistics_charge = logistics_charge
            invoice.total_amount = order.total_amount
            invoice.payment_status = order.payment_status
            invoice.pdf_path = filename

        db.session.commit()
        return invoice
