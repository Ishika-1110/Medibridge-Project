import React from 'react';

const badgeClass = (status) =>
  status === 'processed'
    ? 'bg-green-100 text-green-700 border-green-200'
    : status === 'failed'
      ? 'bg-red-100 text-red-700 border-red-200'
      : 'bg-yellow-100 text-yellow-700 border-yellow-200';

const RefundStatusCard = ({ refund }) => {
  if (!refund) return null;

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-gray-900">Refund Details</h3>
        <span className={`text-xs font-bold px-2 py-0.5 rounded-full border uppercase ${badgeClass(refund.status)}`}>
          {refund.status}
        </span>
      </div>
      <p className="text-sm"><span className="font-semibold">Method:</span> {refund.refund_method === 'razorpay' ? 'Razorpay' : 'Credit Note'}</p>
      <p className="text-sm"><span className="font-semibold">Amount:</span> ₹{Number(refund.refund_amount || 0).toFixed(2)}</p>
      {refund.razorpay_refund_id && <p className="text-sm"><span className="font-semibold">Razorpay Refund ID:</span> {refund.razorpay_refund_id}</p>}
      {refund.credit_note_number && <p className="text-sm"><span className="font-semibold">Credit Note:</span> {refund.credit_note_number}</p>}
      {refund.processed_at && <p className="text-sm"><span className="font-semibold">Processed At:</span> {new Date(refund.processed_at).toLocaleString('en-IN')}</p>}
      {refund.failure_reason && <p className="text-sm text-red-700"><span className="font-semibold">Failure:</span> {refund.failure_reason}</p>}
    </div>
  );
};

export default RefundStatusCard;
