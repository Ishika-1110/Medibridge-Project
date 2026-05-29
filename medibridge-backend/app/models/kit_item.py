from sqlalchemy import ForeignKey, Integer
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .. import db


class KitItem(db.Model):
    __tablename__ = 'kit_items'

    id: Mapped[int] = mapped_column(primary_key=True)
    kit_id: Mapped[int] = mapped_column(ForeignKey('kits.id'), index=True, nullable=False)
    medicine_id: Mapped[int] = mapped_column(ForeignKey('medicines.id'), index=True, nullable=False)
    quantity_per_kit: Mapped[int] = mapped_column(Integer, nullable=False)

    # Relationship to Medicine for easy access
    medicine = relationship('Medicine', backref=db.backref('kit_items', lazy=True))

    def to_dict(self):
        med = self.medicine
        return {
            'id': self.id,
            'kit_id': self.kit_id,
            'medicine_id': self.medicine_id,
            'quantity_per_kit': self.quantity_per_kit,
            'medicine_name': med.name if med else None,
            'medicine_category': med.category if med else None,
            'medicine_expiry': med.expiry_date.isoformat() if med and med.expiry_date else None,
            'medicine_mrp': float(med.mrp) if med and med.mrp else None,
        }
