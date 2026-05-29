from datetime import datetime
from sqlalchemy import String, Enum, DateTime, Integer, Boolean, Text
from sqlalchemy.orm import Mapped, mapped_column
from .. import db


class AllocationRule(db.Model):
    __tablename__ = 'allocation_rules'

    id: Mapped[int] = mapped_column(primary_key=True)

    item_type: Mapped[str] = mapped_column(
        Enum('medicine', 'kit', 'all', name='allocation_rule_item_type_enum'),
        nullable=False
    )

    max_quantity_per_request: Mapped[int] = mapped_column(Integer, nullable=False)
    max_quantity_per_month: Mapped[int] = mapped_column(Integer, nullable=False)
    # Nullable — not all rules need a lifetime cap
    max_quantity_per_buyer_total: Mapped[int] = mapped_column(Integer, nullable=True)

    lifetime_cap: Mapped[int] = mapped_column(Integer, nullable=True)
    hoarding_threshold: Mapped[int] = mapped_column(Integer, nullable=True)

    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    note: Mapped[str] = mapped_column(Text, nullable=True)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    def to_dict(self):
        return {
            'id': self.id,
            'item_type': self.item_type,
            'max_quantity_per_request': self.max_quantity_per_request,
            'max_quantity_per_month': self.max_quantity_per_month,
            'max_quantity_per_buyer_total': self.max_quantity_per_buyer_total,
            'lifetime_cap': self.lifetime_cap,
            'hoarding_threshold': self.hoarding_threshold,
            'is_active': self.is_active,
            'note': self.note,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat(),
        }
