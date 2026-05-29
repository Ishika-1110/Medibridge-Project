from datetime import datetime
from sqlalchemy import String, Enum, DateTime, ForeignKey, Integer, Boolean, Numeric
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .. import db


class Order(db.Model):
    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(primary_key=True)
    seller_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    buyer_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    item_type: Mapped[str] = mapped_column(
        Enum("medicine", "kit", name="order_item_types"),
        nullable=False,
    )
    item_id: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    payment_status: Mapped[str] = mapped_column(
        Enum("pending", "paid", "failed", "refunded", name="order_payment_status"),
        nullable=False,
        default="paid",
    )
    payment_method: Mapped[str] = mapped_column(
        Enum("online", "cod", name="order_payment_methods"),
        nullable=False,
        default="online",
    )
    total_amount: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False, default=0.00)
    razorpay_payment_id: Mapped[str] = mapped_column(String(100), nullable=True)
    delivery_option: Mapped[str] = mapped_column(
        Enum("courier", "self_pickup", name="order_delivery_options"),
        nullable=False,
        default="courier",
    )
    delivery_status: Mapped[str] = mapped_column(
        Enum(
            "pending",
            "dispatched",
            "out_for_delivery",
            "delivered",
            name="order_delivery_status",
        ),
        nullable=False,
        default="pending",
    )
    seller_notified_dispatch: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    buyer_notified_dispatch: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    buyer_notified_out_for_delivery: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    buyer_notified_delivered: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    seller = relationship("User", foreign_keys=[seller_id])
    buyer = relationship("User", foreign_keys=[buyer_id])

    def to_dict(self):
        return {
            "id": self.id,
            "seller_id": self.seller_id,
            "buyer_id": self.buyer_id,
            "item_type": self.item_type,
            "item_id": self.item_id,
            "quantity": self.quantity,
            "payment_status": self.payment_status,
            "payment_method": self.payment_method,
            "total_amount": float(self.total_amount) if self.total_amount is not None else None,
            "razorpay_payment_id": self.razorpay_payment_id,
            "delivery_option": self.delivery_option,
            "delivery_status": self.delivery_status,
            "seller_notified_dispatch": self.seller_notified_dispatch,
            "buyer_notified_dispatch": self.buyer_notified_dispatch,
            "buyer_notified_out_for_delivery": self.buyer_notified_out_for_delivery,
            "buyer_notified_delivered": self.buyer_notified_delivered,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }
