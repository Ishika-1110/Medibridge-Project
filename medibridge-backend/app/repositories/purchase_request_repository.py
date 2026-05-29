import sqlalchemy as sa
from .. import db
from ..models.purchase_request import PurchaseRequest

class PurchaseRequestRepository:
    def get_by_id(self, request_id: int) -> PurchaseRequest:
        return db.session.get(PurchaseRequest, request_id)

    def get_by_buyer(self, buyer_id: int, status: str = None) -> list[PurchaseRequest]:
        stmt = sa.select(PurchaseRequest).where(PurchaseRequest.buyer_id == buyer_id)
        if status:
            stmt = stmt.where(PurchaseRequest.status == status)
        return list(db.session.scalars(stmt.order_by(PurchaseRequest.created_at.desc())).all())

    def save(self, purchase_request: PurchaseRequest):
        db.session.add(purchase_request)
        db.session.flush() # Ensure ID is populated if new
