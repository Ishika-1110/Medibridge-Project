from datetime import date
from ..models.order import Order
from ..models.inventory import Inventory, KitStockpile
from ..models.medicine import Medicine
from ..models.kit import Kit
from ..models.kit_item import KitItem
from ..models.audit_logs import AuditLog
from .. import db


def _append_audit(actor_id, action, target_type=None, target_id=None, metadata=None):
    db.session.add(
        AuditLog(
            actor_id=actor_id,
            action=action,
            target_type=target_type,
            target_id=target_id,
            metadata_json=metadata or {},
        )
    )


def process_delivery_confirmation(order_id, actor_id=None):
    """
    Idempotent inventory processing after delivery confirmation.
    Safe to call repeatedly for the same order.
    """
    order = db.session.get(Order, order_id)
    if not order:
        return False, "ORDER_NOT_FOUND"

    audit_actor = actor_id or order.buyer_id or order.seller_id
    if order.item_type == "medicine":
        inventory = Inventory.query.filter_by(medicine_id=order.item_id).first()
        medicine = db.session.get(Medicine, order.item_id)
        if not inventory or not medicine:
            return False, "MEDICINE_INVENTORY_NOT_FOUND"

        changed = False
        if inventory.available_quantity <= 0 and inventory.is_active:
            inventory.is_active = False
            changed = True
            _append_audit(
                audit_actor,
                "INVENTORY_DEPLETED",
                "inventory",
                inventory.id,
                {"order_id": order.id, "item_type": "medicine"},
            )

        if medicine.expiry_date < date.today():
            if inventory.is_active:
                inventory.is_active = False
                changed = True
            if not medicine.is_expired_flagged:
                medicine.is_expired_flagged = True
                changed = True
            _append_audit(
                audit_actor,
                "MEDICINE_EXPIRED_ON_CONFIRMATION",
                "medicine",
                medicine.id,
                {"order_id": order.id},
            )

        return True, "UPDATED" if changed else "NO_CHANGE"

    if order.item_type == "kit":
        kit_stock = KitStockpile.query.filter_by(kit_id=order.item_id).first()
        kit = db.session.get(Kit, order.item_id)
        if not kit_stock or not kit:
            return False, "KIT_INVENTORY_NOT_FOUND"

        changed = False
        if kit_stock.available_kits <= 0 and kit_stock.is_active:
            kit_stock.is_active = False
            changed = True
            _append_audit(
                audit_actor,
                "KIT_INVENTORY_DEPLETED",
                "kit_stockpile",
                kit_stock.id,
                {"order_id": order.id},
            )

        expired_kit_medicine_exists = (
            db.session.query(KitItem)
            .join(Medicine, KitItem.medicine_id == Medicine.id)
            .filter(KitItem.kit_id == kit.id, Medicine.expiry_date < date.today())
            .first()
            is not None
        )
        if expired_kit_medicine_exists:
            if kit_stock.is_active:
                kit_stock.is_active = False
                changed = True
            if not kit.is_expired_flagged:
                kit.is_expired_flagged = True
                changed = True
            _append_audit(
                audit_actor,
                "KIT_EXPIRED_ON_CONFIRMATION",
                "kit",
                kit.id,
                {"order_id": order.id},
            )

        return True, "UPDATED" if changed else "NO_CHANGE"

    return False, "UNSUPPORTED_ITEM_TYPE"
