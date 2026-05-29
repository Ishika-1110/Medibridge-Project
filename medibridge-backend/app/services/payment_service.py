import razorpay
from flask import current_app
from ..utils.audit_logger import log_action

class PaymentService:
    def __init__(self):
        self.key_id = current_app.config.get('RAZORPAY_KEY_ID')
        self.key_secret = current_app.config.get('RAZORPAY_KEY_SECRET')
        self.client = None
        if self.key_id and self.key_secret:
            self.client = razorpay.Client(auth=(self.key_id, self.key_secret))

    def calculate_logistics_charge(self, item_price, quantity, delivery_option):
        """
        Calculates shipping fees:
        - 0 if self_pickup.
        - 0 if total > LOGISTICS_FREE_ABOVE.
        - LOGISTICS_BASE_CHARGE otherwise.
        """
        if delivery_option == 'self_pickup':
            return 0.0
        
        total_item_value = float(item_price) * int(quantity)
        free_threshold = current_app.config.get('LOGISTICS_FREE_ABOVE', 500.0)
        base_charge = current_app.config.get('LOGISTICS_BASE_CHARGE', 50.0)
        
        if total_item_value >= free_threshold:
            return 0.0
        return base_charge

    def calculate_total(self, item_price, quantity, logistics_charge):
        """Returns grand total."""
        return (float(item_price) * int(quantity)) + float(logistics_charge)

    def create_razorpay_order(self, amount_rupees, order_id):
        """
        Creates a Razorpay order.
        Amount must be in paise (rupees * 100).
        """
        if not self.client:
            raise Exception("Razorpay client not configured. Check RAZORPAY_KEY_ID/SECRET.")

        amount_paise = int(float(amount_rupees) * 100)
        data = {
            "amount": amount_paise,
            "currency": "INR",
            "receipt": f"order_rcpt_{order_id}",
            "notes": {
                "medibridge_order_id": order_id
            }
        }
        try:
            razorpay_order = self.client.order.create(data=data)
            return razorpay_order
        except Exception as e:
            raise Exception(f"Razorpay order creation failed: {str(e)}")

    def verify_signature(self, razorpay_order_id, razorpay_payment_id, razorpay_signature):
        """Verifies the payment signature from the frontend."""
        if not self.client:
            return False
            
        params_dict = {
            'razorpay_order_id': razorpay_order_id,
            'razorpay_payment_id': razorpay_payment_id,
            'razorpay_signature': razorpay_signature
        }
        try:
            self.client.utility.verify_payment_signature(params_dict)
            return True
        except Exception:
            return False
