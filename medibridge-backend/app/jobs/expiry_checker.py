import logging
from datetime import datetime
from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.executors.pool import ThreadPoolExecutor
from .. import db
from ..models.inventory import Inventory
from ..models.kit_inventory import KitInventory
from ..models.medicine import Medicine
from ..models.kit import Kit
from ..utils.audit_logger import (
    log_action,
    MEDICINE_EXPIRED_AUTO_FLAGGED,
    KIT_EXPIRED_AUTO_FLAGGED,
    SCHEDULED_JOB_RAN,
)

logger = logging.getLogger(__name__)

scheduler = BackgroundScheduler(
    executors={"default": ThreadPoolExecutor(5)},
    job_defaults={"coalesce": True, "max_instances": 1},
)


def flag_expired_medicines():
    today = datetime.utcnow().date()
    expired = (
        db.session.query(Inventory)
        .join(Medicine, Medicine.id == Inventory.medicine_id)
        .filter(Inventory.is_active.is_(True), Medicine.expiry_date <= today)
        .all()
    )
    count = 0
    for inv in expired:
        med = inv.medicine
        inv.is_active = False
        med.is_expired_flagged = True
        log_action(
            actor_id=None,
            action=MEDICINE_EXPIRED_AUTO_FLAGGED,
            target_type="medicine",
            target_id=med.id,
            metadata={"expiry_date": str(med.expiry_date)},
        )
        count += 1

    db.session.commit()
    logger.info("[SCHEDULER] Flagged %s expired medicines", count)


def flag_expired_kits():
    today = datetime.utcnow().date()
    active_kit_inv = db.session.query(KitInventory).filter(KitInventory.is_active.is_(True)).all()

    count = 0
    for kit_inv in active_kit_inv:
        kit = db.session.get(Kit, kit_inv.kit_id)
        if not kit:
            continue
        any_expired = any(item.medicine and item.medicine.expiry_date <= today for item in kit.items)
        if any_expired:
            kit_inv.is_active = False
            kit.is_expired_flagged = True
            log_action(
                actor_id=None,
                action=KIT_EXPIRED_AUTO_FLAGGED,
                target_type="kit",
                target_id=kit.id,
                metadata={"reason": "medicine_expired"},
            )
            count += 1

    db.session.commit()
    logger.info("[SCHEDULER] Flagged %s expired kits", count)


def log_scheduled_job_ran():
    log_action(
        actor_id=None,
        action=SCHEDULED_JOB_RAN,
        target_type="system",
        target_id=0,
        metadata={
            "jobs": ["flag_expired_medicines", "flag_expired_kits"],
            "ran_at": str(datetime.utcnow()),
        },
    )


def _run_in_app_context(app, fn):
    with app.app_context():
        try:
            fn()
        except Exception as exc:
            db.session.rollback()
            logger.exception("[SCHEDULER] Job %s failed: %s", fn.__name__, str(exc))


def register_scheduler_jobs(app):
    if scheduler.running:
        return

    scheduler.add_job(lambda: _run_in_app_context(app, flag_expired_medicines), "cron", hour=0, minute=0, id="flag_expired_medicines")
    scheduler.add_job(lambda: _run_in_app_context(app, flag_expired_kits), "cron", hour=0, minute=5, id="flag_expired_kits")
    scheduler.add_job(lambda: _run_in_app_context(app, log_scheduled_job_ran), "cron", hour=0, minute=10, id="log_scheduled_job_ran")
    scheduler.start()
    logger.info("[SCHEDULER] Registered jobs and started scheduler")
