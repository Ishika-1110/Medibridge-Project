import sqlalchemy as sa
from .. import db
from ..models.inventory import Inventory
from ..models.kit_inventory import KitInventory

class InventoryRepository:
    def get_available_stock(self, item_id: int, item_type: str) -> int:
        if item_type == 'medicine':
            stmt = sa.select(Inventory).where(Inventory.medicine_id == item_id)
            inv = db.session.scalar(stmt)
            return inv.available_quantity if inv else 0
        elif item_type == 'kit':
            stmt = sa.select(KitInventory).where(KitInventory.kit_id == item_id)
            inv = db.session.scalar(stmt)
            return inv.available_kits if inv else 0
        return 0

    def get_monthly_total(self, buyer_id: int, item_id: int, item_type: str, start_date) -> int:
        """Sum of approved/pending quantities for this buyer/item in the current month."""
        from ..models.purchase_request import PurchaseRequest
        stmt = sa.select(sa.func.sum(PurchaseRequest.quantity_requested)).where(
            PurchaseRequest.buyer_id == buyer_id,
            PurchaseRequest.item_id == item_id,
            PurchaseRequest.item_type == item_type,
            PurchaseRequest.status.in_(['approved', 'pending']),
            PurchaseRequest.created_at >= start_date
        )
        result = db.session.execute(stmt).scalar()
        return result or 0

    def get_buyer_total(self, buyer_id: int, item_id: int, item_type: str) -> int:
        """Sum of approved quantities for this buyer/item (lifetime)."""
        from ..models.purchase_request import PurchaseRequest
        stmt = sa.select(sa.func.sum(PurchaseRequest.quantity_requested)).where(
            PurchaseRequest.buyer_id == buyer_id,
            PurchaseRequest.item_id == item_id,
            PurchaseRequest.item_type == item_type,
            PurchaseRequest.status == 'approved'
        )
        result = db.session.execute(stmt).scalar()
        return result or 0
