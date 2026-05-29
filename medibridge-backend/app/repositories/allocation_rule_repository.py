import sqlalchemy as sa
from .. import db
from ..models.allocation_rule import AllocationRule

class AllocationRuleRepository:
    def get_rule_for_item(self, item_type: str) -> AllocationRule:
        # Check specific rule first (medicine or kit)
        stmt = sa.select(AllocationRule).where(
            AllocationRule.item_type == item_type,
            AllocationRule.is_active == True
        ).order_by(AllocationRule.created_at.desc()).limit(1)
        rule = db.session.scalar(stmt)
        
        if not rule:
            # Fallback to 'all' type rule
            stmt = sa.select(AllocationRule).where(
                AllocationRule.item_type == 'all',
                AllocationRule.is_active == True
            ).order_by(AllocationRule.created_at.desc()).limit(1)
            rule = db.session.scalar(stmt)
        
        return rule
