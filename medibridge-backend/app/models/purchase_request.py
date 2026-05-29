import json
from datetime import datetime
from sqlalchemy import String, Enum, DateTime, ForeignKey, Integer, Text, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .. import db


class PurchaseRequest(db.Model):
    __tablename__ = 'purchase_requests'

    id: Mapped[int] = mapped_column(primary_key=True)
    buyer_id: Mapped[int] = mapped_column(ForeignKey('users.id'), index=True, nullable=False)

    item_type: Mapped[str] = mapped_column(
        Enum('medicine', 'kit', name='purchase_item_type_enum'),
        nullable=False
    )
    item_id: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    quantity_requested: Mapped[int] = mapped_column(Integer, nullable=False)

    status: Mapped[str] = mapped_column(
        Enum('pending', 'approved', 'rejected', 'cancelled', name='purchase_request_status_enum'),
        default='pending',
        nullable=False,
        index=True
    )

    buyer_notes: Mapped[str] = mapped_column(Text, nullable=True)
    allocation_timestamp: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    allocation_passed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    rejection_reason: Mapped[str] = mapped_column(Text, nullable=True)
    # Stores JSON string of all allocation check results
    allocation_notes: Mapped[str] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    buyer = relationship('User', backref=db.backref('purchase_requests', lazy=True))

    def to_dict(self, include_notes=False):
        d = {
            'id': self.id,
            'buyer_id': self.buyer_id,
            'item_type': self.item_type,
            'item_id': self.item_id,
            'quantity_requested': self.quantity_requested,
            'status': self.status,
            'buyer_notes': self.buyer_notes,
            'allocation_timestamp': self.allocation_timestamp.isoformat() if self.allocation_timestamp else None,
            'allocation_passed': self.allocation_passed,
            'rejection_reason': self.rejection_reason,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat(),
        }
        if include_notes and self.allocation_notes:
            try:
                d['allocation_notes'] = json.loads(self.allocation_notes)
            except (json.JSONDecodeError, TypeError):
                d['allocation_notes'] = self.allocation_notes
        return d
