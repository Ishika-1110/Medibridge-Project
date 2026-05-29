import React from 'react';

const fmt = (value) => (value ? new Date(value).toLocaleString() : null);

const DeliveryStatusStepper = ({ delivery, order }) => {
  const steps = [
    { key: 'order', label: 'Order Placed', done: true, ts: order?.created_at },
    { key: 'payment', label: 'Payment Done', done: order?.payment_status === 'paid', ts: order?.updated_at || order?.created_at },
    {
      key: 'dispatched',
      label: 'Dispatched',
      done: !!delivery?.dispatched_at,
      ts: delivery?.dispatched_at,
      extra: delivery?.tracking_number || delivery?.courier_name ? `Tracking: ${delivery?.tracking_number || '-'} | Courier: ${delivery?.courier_name || '-'}` : null,
    },
    { key: 'out', label: 'Out for Delivery', done: !!delivery?.out_for_delivery_at, ts: delivery?.out_for_delivery_at },
    {
      key: 'delivered',
      label: 'Delivered',
      done: !!delivery?.delivered_at,
      ts: delivery?.delivered_at,
      extra: delivery?.delivered_at ? (delivery?.buyer_confirmed ? 'Confirmed by buyer' : 'Confirmed by admin') : null,
    },
  ];

  const activeIndex = Math.max(steps.findIndex((s) => !s.done), 0);

  return (
    <div className="space-y-4">
      {steps.map((step, idx) => (
        <div key={step.key} className="flex gap-4">
          <div className="flex flex-col items-center">
            <div className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center ${step.done ? 'bg-green-600 text-white' : idx === activeIndex ? 'bg-primary-600 text-white' : 'bg-gray-200 text-gray-500'}`}>
              {idx + 1}
            </div>
            {idx < steps.length - 1 && <div className="w-px h-10 bg-gray-300 mt-1" />}
          </div>
          <div className="pb-6">
            <p className="font-semibold text-gray-900">{step.label}</p>
            {step.done && step.ts && <p className="text-sm text-gray-500">{fmt(step.ts)}</p>}
            {step.extra && <p className="text-xs text-gray-600 mt-1">{step.extra}</p>}
          </div>
        </div>
      ))}
    </div>
  );
};

export default DeliveryStatusStepper;
