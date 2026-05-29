import sqlalchemy as sa
from .. import db
from ..models.audit_logs import AuditLog
from ..models.users import User

class AuditLogRepository:
    def create(self, actor_id: int, action: str, target_type: str = None, target_id: int = None, metadata_json: dict = None):
        log = AuditLog(
            actor_id=actor_id,
            action=action,
            target_type=target_type,
            target_id=target_id,
            metadata_json=metadata_json
        )
        db.session.add(log)
        db.session.flush()

class BuyerRepository:
    def get_by_id(self, buyer_id: int) -> User:
        return db.session.get(User, buyer_id)
