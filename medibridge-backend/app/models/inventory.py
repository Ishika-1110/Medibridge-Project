from datetime import datetime
from decimal import Decimal
from sqlalchemy import String, DateTime, ForeignKey, Integer, Boolean
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .. import db

from .medicine import Medicine
from .kit import Kit
from .kit_item import KitItem


class Inventory(db.Model):
    __tablename__ = "inventories"

    id: Mapped[int] = mapped_column(primary_key=True)
    medicine_id: Mapped[int] = mapped_column(ForeignKey("medicines.id"), unique=True, index=True, nullable=False)
    seller_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    available_quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    medicine = relationship("Medicine", foreign_keys=[medicine_id])
    seller = relationship("User", foreign_keys=[seller_id])

    def to_dict(self):
        return {
            "id": self.id,
            "medicine_id": self.medicine_id,
            "seller_id": self.seller_id,
            "available_quantity": self.available_quantity,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }


class KitStockpile(db.Model):
    """Extra kit stock row used by delivery/marketplace helpers (table: kit_inventories)."""

    __tablename__ = "kit_inventories"

    id: Mapped[int] = mapped_column(primary_key=True)
    kit_id: Mapped[int] = mapped_column(ForeignKey("kits.id"), unique=True, index=True, nullable=False)
    seller_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    available_kits: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    kit = relationship("Kit", foreign_keys=[kit_id])
    seller = relationship("User", foreign_keys=[seller_id])

    def to_dict(self):
        return {
            "id": self.id,
            "kit_id": self.kit_id,
            "seller_id": self.seller_id,
            "available_kits": self.available_kits,
            "is_active": self.is_active,
            "created_at": self.created_at.isoformat(),
            "updated_at": self.updated_at.isoformat(),
        }
