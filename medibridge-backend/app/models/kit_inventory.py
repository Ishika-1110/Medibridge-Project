from datetime import datetime
from sqlalchemy import Boolean, DateTime, ForeignKey, Numeric, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .. import db


class KitInventory(db.Model):
    __tablename__ = 'kit_inventory'

    id: Mapped[int] = mapped_column(primary_key=True)
    kit_id: Mapped[int] = mapped_column(ForeignKey('kits.id'), unique=True, index=True, nullable=False)
    available_kits: Mapped[int] = mapped_column(Integer, nullable=False)
    listed_price: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    added_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    def to_dict(self):
        return {
            'id': self.id,
            'kit_id': self.kit_id,
            'available_kits': self.available_kits,
            'listed_price': float(self.listed_price) if self.listed_price else None,
            'is_active': self.is_active,
            'added_at': self.added_at.isoformat(),
        }
