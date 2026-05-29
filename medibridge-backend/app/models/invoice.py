from datetime import datetime
from sqlalchemy import Integer, String, ForeignKey, Numeric, Text, DateTime
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .. import db

class Invoice(db.Model):
    __tablename__ = 'invoices'

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey('orders.id'), unique=True, nullable=False)
    invoice_number: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    
    buyer_id: Mapped[int] = mapped_column(ForeignKey('users.id'), nullable=False)
    seller_id: Mapped[int] = mapped_column(ForeignKey('users.id'), nullable=False)
    
    # Store item snapshot as JSON
    item_details_json: Mapped[str] = mapped_column(Text, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    item_unit_price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    logistics_charge: Mapped[float] = mapped_column(Numeric(10, 2), default=0.00, nullable=False)
    total_amount: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    
    payment_method: Mapped[str] = mapped_column(String(20), nullable=False)
    payment_status: Mapped[str] = mapped_column(String(20), nullable=False)
    
    generated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    pdf_path: Mapped[str] = mapped_column(String(255), nullable=True)

    # Relationships
    order = relationship('Order', backref='invoice', uselist=False)

    def to_dict(self):
        return {
            'id': self.id,
            'order_id': self.order_id,
            'invoice_number': self.invoice_number,
            'buyer_id': self.buyer_id,
            'seller_id': self.seller_id,
            'item_details': self.item_details_json,
            'quantity': self.quantity,
            'item_unit_price': float(self.item_unit_price),
            'logistics_charge': float(self.logistics_charge),
            'total_amount': float(self.total_amount),
            'payment_method': self.payment_method,
            'payment_status': self.payment_status,
            'generated_at': self.generated_at.isoformat(),
            'pdf_path': self.pdf_path
        }
