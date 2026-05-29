from datetime import datetime
from sqlalchemy import String, Enum, DateTime, ForeignKey, Numeric, Text, Date, Boolean, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .. import db

class Medicine(db.Model):
    __tablename__ = 'medicines'

    id: Mapped[int] = mapped_column(primary_key=True)
    seller_id: Mapped[int] = mapped_column(ForeignKey('users.id'), index=True, nullable=False)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    generic_name: Mapped[str] = mapped_column(String(150), nullable=True)
    batch_number: Mapped[str] = mapped_column(String(100), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    expiry_date: Mapped[datetime.date] = mapped_column(Date, nullable=False)
    mrp: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    
    category: Mapped[str] = mapped_column(
        Enum('tablet', 'syrup', 'injection', 'ointment', 'capsule', 'drops', 'inhaler', 'other', name='medicine_category_enum'),
        nullable=False
    )
    
    manufacturer: Mapped[str] = mapped_column(String(150), nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=True)
    is_sealed_confirmed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    
    verification_status: Mapped[str] = mapped_column(
        Enum('pending', 'approved', 'rejected', name='medicine_verification_status'),
        default='pending',
        nullable=False
    )
    rejection_reason: Mapped[str] = mapped_column(Text, nullable=True)
    is_expired_flagged: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    seller = relationship('User', backref=db.backref('medicines', lazy=True))

    def to_dict(self):
        return {
            'id': self.id,
            'seller_id': self.seller_id,
            'name': self.name,
            'generic_name': self.generic_name,
            'batch_number': self.batch_number,
            'quantity': self.quantity,
            'expiry_date': self.expiry_date.isoformat() if self.expiry_date else None,
            'mrp': float(self.mrp) if self.mrp else None,
            'category': self.category,
            'manufacturer': self.manufacturer,
            'description': self.description,
            'is_sealed_confirmed': self.is_sealed_confirmed,
            'verification_status': self.verification_status,
            'rejection_reason': self.rejection_reason,
            'is_expired_flagged': self.is_expired_flagged,
            'created_at': self.created_at.isoformat(),
            'updated_at': self.updated_at.isoformat()
        }
