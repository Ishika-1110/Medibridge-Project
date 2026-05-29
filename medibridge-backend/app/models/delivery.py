from datetime import datetime
from sqlalchemy import String, Enum, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .. import db


class Delivery(db.Model):
    __tablename__ = "deliveries"

    id: Mapped[int] = mapped_column(primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"), unique=True, index=True, nullable=False)
    seller_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    buyer_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    delivery_option: Mapped[str] = mapped_column(
        Enum("courier", "self_pickup", name="delivery_options"),
        nullable=False,
    )
    status: Mapped[str] = mapped_column(
        Enum("pending", "dispatched", "out_for_delivery", "delivered", name="delivery_status"),
        nullable=False,
        default="pending",
    )
    tracking_number: Mapped[str] = mapped_column(String(100), nullable=True)
    courier_name: Mapped[str] = mapped_column(String(100), nullable=True)
    dispatch_note: Mapped[str] = mapped_column(Text, nullable=True)
    dispatched_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    out_for_delivery_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    delivered_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    buyer_confirmed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    buyer_confirmed_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    order = relationship("Order", foreign_keys=[order_id])
    seller = relationship("User", foreign_keys=[seller_id])
    buyer = relationship("User", foreign_keys=[buyer_id])

    def to_dict(self):
        return {
            "id": self.id,
            "order_id": self.order_id,
            "seller_id": self.seller_id,
            "buyer_id": self.buyer_id,
            "delivery_option": self.delivery_option,
            "status": self.status,
            "tracking_number": self.tracking_number,
            "courier_name": self.courier_name,
            "dispatch_note": self.dispatch_note,
            "dispatched_at": self.dispatched_at.isoformat() if self.dispatched_at else None,
            "out_for_delivery_at": self.out_for_delivery_at.isoformat() if self.out_for_delivery_at else None,
            "delivered_at": self.delivered_at.isoformat() if self.delivered_at else None,
            "buyer_confirmed": self.buyer_confirmed,
            "buyer_confirmed_at": self.buyer_confirmed_at.isoformat() if self.buyer_confirmed_at else None,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }
