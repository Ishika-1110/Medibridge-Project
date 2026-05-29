from datetime import datetime
from sqlalchemy import String, Enum, DateTime, ForeignKey, Numeric, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .. import db

class Entity(db.Model):
    __tablename__ = 'entities'

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey('users.id'), index=True, unique=True, nullable=False)
    entity_type: Mapped[str] = mapped_column(
        Enum('pharmacy', 'hospital', 'ngo', name='entity_types'), 
        nullable=False
    )
    license_number: Mapped[str] = mapped_column(String(100), nullable=True)
    org_registration_number: Mapped[str] = mapped_column(String(100), nullable=True)
    address: Mapped[str] = mapped_column(String(255), nullable=False)
    city: Mapped[str] = mapped_column(String(100), nullable=False)
    state: Mapped[str] = mapped_column(String(100), nullable=False)
    pincode: Mapped[str] = mapped_column(String(10), nullable=False)
    lat: Mapped[float] = mapped_column(Numeric(10, 7), nullable=True)
    lng: Mapped[float] = mapped_column(Numeric(10, 7), nullable=True)
    contact_number: Mapped[str] = mapped_column(String(20), nullable=False)
    approval_status: Mapped[str] = mapped_column(
        Enum('pending', 'approved', 'rejected', name='approval_status'), 
        default='pending', 
        nullable=False
    )
    rejection_reason: Mapped[str] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, 
        default=datetime.utcnow, 
        nullable=False
    )

    user = relationship('User', backref=db.backref('entity', uselist=False))

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'entity_type': self.entity_type,
            'license_number': self.license_number,
            'org_registration_number': self.org_registration_number,
            'address': self.address,
            'city': self.city,
            'state': self.state,
            'pincode': self.pincode,
            'lat': float(self.lat) if self.lat else None,
            'lng': float(self.lng) if self.lng else None,
            'contact_number': self.contact_number,
            'approval_status': self.approval_status,
            'rejection_reason': self.rejection_reason,
            'created_at': self.created_at.isoformat()
        }
