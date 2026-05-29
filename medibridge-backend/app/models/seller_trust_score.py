from datetime import datetime
from sqlalchemy import Integer, DateTime, ForeignKey, Enum, Numeric
from sqlalchemy.orm import Mapped, mapped_column, relationship
from .. import db

class SellerTrustScore(db.Model):
    __tablename__ = "seller_trust_scores"

    id: Mapped[int] = mapped_column(primary_key=True)
    seller_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True, nullable=False, index=True)
    total_ratings: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    average_score: Mapped[float] = mapped_column(Numeric(3, 2), nullable=False, default=0.00)
    five_star_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    four_star_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    three_star_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    two_star_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    one_star_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    
    trust_level: Mapped[str] = mapped_column(
        Enum("unrated", "bronze", "silver", "gold", "platinum", name="seller_trust_levels"),
        nullable=False,
        default="unrated",
    )
    last_calculated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, nullable=False)

    seller = relationship("User", foreign_keys=[seller_id])

    def to_dict(self):
        return {
            "id": self.id,
            "seller_id": self.seller_id,
            "total_ratings": self.total_ratings,
            "average_score": float(self.average_score) if self.average_score is not None else 0.00,
            "five_star_count": self.five_star_count,
            "four_star_count": self.four_star_count,
            "three_star_count": self.three_star_count,
            "two_star_count": self.two_star_count,
            "one_star_count": self.one_star_count,
            "trust_level": self.trust_level,
            "last_calculated_at": self.last_calculated_at.isoformat(),
        }
