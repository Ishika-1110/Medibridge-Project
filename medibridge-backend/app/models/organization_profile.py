from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .. import db


class ApprovedOrganizationSource(db.Model):
    __tablename__ = "approved_organization_sources"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False, unique=True, index=True)
    normalized_name: Mapped[str] = mapped_column(String(180), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    address: Mapped[str] = mapped_column(String(255), nullable=False)
    locality: Mapped[str] = mapped_column(String(120), nullable=True)
    city: Mapped[str] = mapped_column(String(100), nullable=False, default="Bareilly")
    state: Mapped[str] = mapped_column(String(100), nullable=False, default="Uttar Pradesh")
    pincode: Mapped[str] = mapped_column(String(10), nullable=True)
    lat: Mapped[float] = mapped_column(Numeric(10, 7), nullable=True)
    lng: Mapped[float] = mapped_column(Numeric(10, 7), nullable=True)
    contact_number: Mapped[str] = mapped_column(String(20), nullable=True)
    website: Mapped[str] = mapped_column(String(255), nullable=True)
    source_kind: Mapped[str] = mapped_column(String(50), nullable=False, default="seed_whitelist")
    source_url: Mapped[str] = mapped_column(String(255), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "category": self.category,
            "address": self.address,
            "locality": self.locality,
            "city": self.city,
            "state": self.state,
            "pincode": self.pincode,
            "lat": float(self.lat) if self.lat is not None else None,
            "lng": float(self.lng) if self.lng is not None else None,
            "contact_number": self.contact_number,
            "website": self.website,
            "source_kind": self.source_kind,
            "source_url": self.source_url,
            "is_active": self.is_active,
        }


class OrganizationProfile(db.Model):
    __tablename__ = "organization_profiles"

    id: Mapped[int] = mapped_column(primary_key=True)
    entity_id: Mapped[int] = mapped_column(ForeignKey("entities.id"), nullable=False, unique=True, index=True)
    organization_name: Mapped[str] = mapped_column(String(150), nullable=False)
    normalized_name: Mapped[str] = mapped_column(String(180), nullable=False, index=True)
    organization_category: Mapped[str] = mapped_column(String(50), nullable=False, index=True)
    locality: Mapped[str] = mapped_column(String(120), nullable=True)
    email: Mapped[str] = mapped_column(String(150), nullable=True)
    website: Mapped[str] = mapped_column(String(255), nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=True)
    registration_number: Mapped[str] = mapped_column(String(100), nullable=True)
    proof_document_url: Mapped[str] = mapped_column(String(255), nullable=True)
    verification_status: Mapped[str] = mapped_column(String(20), nullable=False, default="pending", index=True)
    verification_source: Mapped[str] = mapped_column(String(50), nullable=True)
    verification_notes: Mapped[str] = mapped_column(Text, nullable=True)
    review_notes: Mapped[str] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    verified_at: Mapped[datetime] = mapped_column(DateTime, nullable=True)
    matched_source_id: Mapped[int] = mapped_column(ForeignKey("approved_organization_sources.id"), nullable=True)
    matched_source_name: Mapped[str] = mapped_column(String(150), nullable=True)
    is_bareilly_validated: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    validation_score: Mapped[int] = mapped_column(nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    entity = relationship("Entity", backref=db.backref("organization_profile", uselist=False))
    matched_source = relationship("ApprovedOrganizationSource")

    def to_dict(self):
        return {
            "id": self.id,
            "entity_id": self.entity_id,
            "organization_name": self.organization_name,
            "organization_category": self.organization_category,
            "locality": self.locality,
            "email": self.email,
            "website": self.website,
            "description": self.description,
            "registration_number": self.registration_number,
            "proof_document_url": self.proof_document_url,
            "verification_status": self.verification_status,
            "verification_source": self.verification_source,
            "verification_notes": self.verification_notes,
            "review_notes": self.review_notes,
            "is_active": self.is_active,
            "verified_at": self.verified_at.isoformat() if self.verified_at else None,
            "matched_source_id": self.matched_source_id,
            "matched_source_name": self.matched_source_name,
            "is_bareilly_validated": self.is_bareilly_validated,
            "validation_score": self.validation_score,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
