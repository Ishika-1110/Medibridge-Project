from datetime import datetime
from sqlalchemy import DateTime, Enum, ForeignKey, Integer, Numeric, String, Text, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .. import db


class ReturnRequest(db.Model):
    __tablename__ = "return_requests"

    id: Mapped[int] = mapped_column(primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"), unique=True, index=True, nullable=False)
    buyer_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    seller_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    reason: Mapped[str] = mapped_column(
        Enum(
            "damaged",
            "wrong_medicine",
            "expired_on_delivery",
            "quantity_mismatch",
            "other",
            name="return_reason_enum",
        ),
        nullable=False,
    )
    reason_detail: Mapped[str] = mapped_column(Text, nullable=True)
    status: Mapped[str] = mapped_column(
        Enum("pending", "accepted", "rejected", "disputed", "resolved", name="return_status_enum"),
        nullable=False,
        default="pending",
    )
    raised_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    seller_response: Mapped[str] = mapped_column(Text, nullable=True)
    seller_responded_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    admin_note: Mapped[str] = mapped_column(Text, nullable=True)
    admin_resolved_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    refund_applicable: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    order = relationship("Order", foreign_keys=[order_id])
    buyer = relationship("User", foreign_keys=[buyer_id])
    seller = relationship("User", foreign_keys=[seller_id])
    refund = relationship("Refund", back_populates="return_request", uselist=False, cascade="all, delete-orphan")

    def to_dict(self):
        return {
            "id": self.id,
            "order_id": self.order_id,
            "buyer_id": self.buyer_id,
            "seller_id": self.seller_id,
            "reason": self.reason,
            "reason_detail": self.reason_detail,
            "status": self.status,
            "raised_at": self.raised_at.isoformat() if self.raised_at else None,
            "seller_response": self.seller_response,
            "seller_responded_at": self.seller_responded_at.isoformat() if self.seller_responded_at else None,
            "admin_note": self.admin_note,
            "admin_resolved_at": self.admin_resolved_at.isoformat() if self.admin_resolved_at else None,
            "refund_applicable": self.refund_applicable,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class Refund(db.Model):
    __tablename__ = "refunds"

    id: Mapped[int] = mapped_column(primary_key=True)
    return_request_id: Mapped[int] = mapped_column(
        ForeignKey("return_requests.id"), unique=True, index=True, nullable=False
    )
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id"), index=True, nullable=False)
    buyer_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    refund_method: Mapped[str] = mapped_column(
        Enum("razorpay", "credit_note", name="refund_method_enum"), nullable=False
    )
    refund_amount: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    razorpay_refund_id: Mapped[str] = mapped_column(String(100), nullable=True)
    credit_note_number: Mapped[str] = mapped_column(String(50), nullable=True)
    status: Mapped[str] = mapped_column(
        Enum("pending", "processed", "failed", name="refund_status_enum"),
        nullable=False,
        default="pending",
    )
    processed_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    failure_reason: Mapped[str] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    return_request = relationship("ReturnRequest", back_populates="refund", foreign_keys=[return_request_id])
    order = relationship("Order", foreign_keys=[order_id])
    buyer = relationship("User", foreign_keys=[buyer_id])

    def to_dict(self):
        return {
            "id": self.id,
            "return_request_id": self.return_request_id,
            "order_id": self.order_id,
            "buyer_id": self.buyer_id,
            "refund_method": self.refund_method,
            "refund_amount": float(self.refund_amount) if self.refund_amount is not None else None,
            "razorpay_refund_id": self.razorpay_refund_id,
            "credit_note_number": self.credit_note_number,
            "status": self.status,
            "processed_at": self.processed_at.isoformat() if self.processed_at else None,
            "failure_reason": self.failure_reason,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
