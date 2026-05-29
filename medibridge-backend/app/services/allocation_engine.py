import json
from datetime import datetime
from typing import Dict, Any, Tuple, Optional
from ..models.purchase_request import PurchaseRequest
from ..repositories.inventory_repository import InventoryRepository
from ..repositories.allocation_rule_repository import AllocationRuleRepository
from ..repositories.stock_movement_repository import StockMovementRepository
from ..repositories.purchase_request_repository import PurchaseRequestRepository
from ..models.medicine import Medicine
from ..models.kit import Kit
from .. import db

class AllocationEngine:
    def __init__(self):
        self.inventory_repo = InventoryRepository()
        self.rule_repo = AllocationRuleRepository()
        self.movement_repo = StockMovementRepository()
        self.request_repo = PurchaseRequestRepository()

    def get_month_start(self, dt: datetime):
        """Calendar month start for limit calculation."""
        return dt.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

    def run_all_allocation_checks(
        self,
        item_id: int,
        item_type: str,
        quantity_requested: int,
        buyer_id: int,
        today: datetime = None
    ) -> Tuple[str, bool, Dict[str, Any]]:
        """
        Run all 6 allocation checks as requested.
        Returns (status, passed, allocation_notes)
        """
        if not today:
            today = datetime.utcnow()
        
        month_start = self.get_month_start(today)
        rule = self.rule_repo.get_rule_for_item(item_type)
        
        allocation_results = {
            'item_type': item_type,
            'passed': True,
            'total_requested': quantity_requested,
            'checks': {
                'item_exists': {'passed': False, 'message': '', 'type': 'info'},
                'quantity_available': {'passed': False, 'message': '', 'type': 'info'},
                'max_per_request': {'passed': False, 'message': '', 'type': 'error'},
                'max_per_month': {'passed': False, 'message': '', 'type': 'error'},
                'max_total_buyer': {'passed': False, 'message': '', 'type': 'error'},
                'hoarding_flag': {'passed': False, 'message': '', 'type': 'flag'}
            }
        }

        # Check 1: Item existence
        item_obj = None
        if item_type == 'medicine':
            item_obj = db.session.get(Medicine, item_id)
        else:
            item_obj = db.session.get(Kit, item_id)
        
        if item_obj:
            allocation_results['checks']['item_exists']['passed'] = True
        else:
            allocation_results['checks']['item_exists']['message'] = f"Item {item_id} ({item_type}) does not exist"
            allocation_results['passed'] = False

        # Check 2: Stock availability
        available_stock = self.inventory_repo.get_available_stock(item_id, item_type)
        if available_stock >= quantity_requested:
            allocation_results['checks']['quantity_available']['passed'] = True
        else:
            allocation_results['checks']['quantity_available']['message'] = f"Only {available_stock} available, {quantity_requested} requested"
            allocation_results['passed'] = False

        # If rule doesn't exist, we skip rule checks (should we?)
        if not rule:
            allocation_results['checks']['max_per_request']['passed'] = True
            allocation_results['checks']['max_per_month']['passed'] = True
        else:
            # Check 3: Max per request
            if quantity_requested <= rule.max_quantity_per_request:
                allocation_results['checks']['max_per_request']['passed'] = True
            else:
                allocation_results['checks']['max_per_request']['message'] = f"Max allowed per request: {rule.max_quantity_per_request}"
                allocation_results['passed'] = False

            # Check 4: Max per month
            current_month_total = self.inventory_repo.get_monthly_total(buyer_id, item_id, item_type, month_start)
            if (current_month_total + quantity_requested) <= rule.max_quantity_per_month:
                allocation_results['checks']['max_per_month']['passed'] = True
            else:
                allocation_results['checks']['max_per_month']['message'] = f"Monthly limit reached. Month total: {current_month_total}, Requested: {quantity_requested}, Limit: {rule.max_quantity_per_month}"
                allocation_results['passed'] = False

            # Check 5: Max total (Lifetime)
            if rule.lifetime_cap:
                lifetime_total = self.inventory_repo.get_buyer_total(buyer_id, item_id, item_type)
                if (lifetime_total + quantity_requested) <= rule.lifetime_cap:
                    allocation_results['checks']['max_total_buyer']['passed'] = True
                else:
                    allocation_results['checks']['max_total_buyer']['message'] = f"Lifetime cap reached. Lifetime: {lifetime_total}, Requested: {quantity_requested}, Limit: {rule.lifetime_cap}"
                    allocation_results['passed'] = False
            else:
                allocation_results['checks']['max_total_buyer']['passed'] = True

            # Check 6: Hoarding flag (never blocks)
            if rule.hoarding_threshold:
                if (current_month_total + quantity_requested) >= rule.hoarding_threshold:
                    allocation_results['checks']['hoarding_flag']['passed'] = False
                    allocation_results['checks']['hoarding_flag']['message'] = f"Potential hoarding detected (Threshold: {rule.hoarding_threshold})"
                    allocation_results['hoarding_flagged'] = True
                else:
                    allocation_results['checks']['hoarding_flag']['passed'] = True
            else:
                allocation_results['checks']['hoarding_flag']['passed'] = True

        status = 'approved' if allocation_results['passed'] else 'rejected'
        
        # If passed, reserve stock
        if allocation_results['passed']:
            self.movement_repo.update_stock(item_type, item_id, -quantity_requested)
            self.movement_repo.record_allocation(
                item_type=item_type,
                item_id=item_id,
                buyer_id=buyer_id,
                allocated=quantity_requested,
                allocated_to='purchase_request',
                allocation_note=f"Stock reserved for purchase request"
            )

        return status, allocation_results['passed'], allocation_results
