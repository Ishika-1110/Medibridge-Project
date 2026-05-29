from datetime import datetime
from sqlalchemy import String, Enum, DateTime, ForeignKey, Numeric, Text, Boolean, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .. import db


class Kit(db.Model):
    __tablename__ = 'kits'

    id: Mapped[int] = mapped_column(primary_key=True)
    seller_id: Mapped[int] = mapped_column(ForeignKey('users.id'), index=True, nullable=False)

    kit_type: Mapped[str] = mapped_column(
        Enum('fever_kit', 'diabetes_kit', 'first_aid_kit', 'bp_care_kit',
             'wound_care_kit', 'general_kit', 'other', name='kit_type_enum'),
        nullable=False
    )
    kit_name: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=True)

    num_kits: Mapped[int] = mapped_column(Integer, nullable=False)
    price_per_kit: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)

    is_sealed_confirmed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    verification_status: Mapped[str] = mapped_column(
        Enum('pending', 'approved', 'rejected', name='kit_verification_status'),
        default='pending',
        nullable=False
    )
    rejection_reason: Mapped[str] = mapped_column(Text, nullable=True)
    is_expired_flagged: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False
    )

    # Relationships
    seller = relationship('User', backref=db.backref('kits', lazy=True))
    items = relationship('KitItem', backref='kit', cascade='all, delete-orphan', lazy=True)
    kit_inventory = relationship('KitInventory', backref='kit', uselist=False, cascade='all, delete-orphan')

    def to_dict(self, include_items=False):
        d = {
            'id': self.id,
            'seller_id': self.seller_id,
            'kit_type': self.kit_type,
            'kit_name': self.kit_name,
            'description': self.description,
            'num_kits': self.num_kits,
            'price_per_kit': float(self.price_per_kit) if self.price_per_kit else None,
            'is_sealed_confirmed': self.is_sealed_confirmed,
            'verification_status': self.verification_status,
            'rejection_reason': self.rejection_reason,
            'is_expired_flagged': self.is_expired_flagged,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat(),
            'num_medicines': len(self.items),
        }
        if include_items:
            d['items'] = [item.to_dict() for item in self.items]
        return d
