import React from 'react';

const ReturnEligibilityBanner = ({ order }) => {
  if (!order) return null;
  const delivery = order.delivery || order?.order?.delivery || null;
  const deliveredAt = delivery?.delivered_at ? new Date(delivery.delivered_at) : null;
  const hasReturn = Boolean(order.return_request_id || order.has_return_request);

  let eligible = true;
  let message = '';

  if (order.delivery_status !== 'delivered') {
    eligible = false;
    message = 'This order is not delivered yet, so return cannot be raised.';
  } else if (hasReturn) {
    eligible = false;
    message = 'A return request already exists for this order.';
  } else if (!deliveredAt) {
    eligible = false;
    message = 'Delivery confirmation time is unavailable.';
  } else {
    const windowClose = new Date(deliveredAt.getTime() + (7 * 24 * 60 * 60 * 1000));
    if (windowClose < new Date()) {
      eligible = false;
      message = 'Return window has expired. Returns are allowed only within 7 days of delivery.';
    } else {
      message = `This order is eligible for return. Return window closes on ${windowClose.toLocaleDateString('en-IN')}.`;
    }
  }

  return (
    <div className={`rounded-lg border px-4 py-3 text-sm ${eligible ? 'bg-green-50 border-green-200 text-green-800' : 'bg-gray-50 border-gray-200 text-gray-700'}`}>
      {message}
    </div>
  );
};

export default ReturnEligibilityBanner;
