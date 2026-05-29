import sqlalchemy as sa
from .. import db
from ..models.inventory import Inventory
from ..models.kit_inventory import KitInventory

class StockMovementRepository:
    def record_allocation(self, item_type: str, item_id: int, buyer_id: int, allocated: int, allocated_to: str, allocation_note: str):
        # In a real system, this would log to a stock_movements table.
        # For now, we'll use AuditLog as our primary record of allocation events.
        from ..models.audit_logs import AuditLog
        log = AuditLog(
            actor_id=buyer_id,
            action='STOCK_RESERVED',
            target_type=item_type,
            target_id=item_id,
            metadata_json={
                'allocated': allocated,
                'allocated_to': allocated_to,
                'note': allocation_note
            }
        )
        db.session.add(log)
        db.session.flush()

    def update_stock(self, item_type: str, item_id: int, change: int):
        """Update available stock in central inventory."""
        if item_type == 'medicine':
            inv = db.session.scalar(sa.select(Inventory).where(Inventory.medicine_id == item_id))
            if inv:
                inv.available_quantity += change
                inv.is_active = inv.available_quantity > 0
        elif item_type == 'kit':
            inv = db.session.scalar(sa.select(KitInventory).where(KitInventory.kit_id == item_id))
            if inv:
                inv.available_kits += change
                inv.is_active = inv.available_kits > 0
        db.session.flush()
