import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { buyerApi } from '../../api/buyer';
import ReturnReasonSelector from '../../components/ReturnReasonSelector';
import ReturnEligibilityBanner from '../../components/ReturnEligibilityBanner';

const RaiseReturn = () => {
  const { order_id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState('');
  const [reasonDetail, setReasonDetail] = useState('');
  const [existingReturn, setExistingReturn] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [orderRes, retRes] = await Promise.all([
        api.get(`/orders/${order_id}`),
        buyerApi.getReturns({ page: 1, per_page: 200 }),
      ]);
      const ord = orderRes.data?.data || null;
      const allReturns = retRes.data?.data?.items || [];
      const already = allReturns.find((r) => Number(r.order_id) === Number(order_id)) || null;
      if (ord) ord.has_return_request = Boolean(already);
      setOrder(ord);
      setExistingReturn(already);
    } catch {
      toast.error('Failed to load return context');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [order_id]);

  const canSubmit = useMemo(() => order && order.delivery_status === 'delivered' && !existingReturn, [order, existingReturn]);

  const submit = async (e) => {
    e.preventDefault();
    if (!reason) return toast.error('Please select a return reason');
    if (reason === 'other' && !reasonDetail.trim()) return toast.error('Please provide reason detail');
    try {
      const res = await buyerApi.raiseReturn({
        order_id: Number(order_id),
        reason,
        reason_detail: reason === 'other' ? reasonDetail.trim() : (reasonDetail.trim() || undefined),
      });
      const retId = res.data?.data?.id;
      toast.success('Return request submitted');
      navigate(`/returns/${retId}`);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not submit return');
    }
  };

  if (loading) return <div className="flex-1 p-8">Loading...</div>;
  if (!order) return <div className="flex-1 p-8">Order not found.</div>;

  return (
    <div className="flex-1 p-8 bg-gray-50">
      <div className="max-w-3xl mx-auto space-y-4">
        <h1 className="text-3xl font-bold">Raise Return Request</h1>
        <div className="bg-white border rounded-xl p-4">
          <p><span className="font-semibold">Order:</span> #{order.id}</p>
          <p><span className="font-semibold">Item:</span> {order.item_name}</p>
          <p><span className="font-semibold">Quantity:</span> {order.quantity}</p>
          <p><span className="font-semibold">Total Paid:</span> ₹{Number(order.total_amount || 0).toFixed(2)}</p>
        </div>

        <ReturnEligibilityBanner order={{ ...order, has_return_request: Boolean(existingReturn) }} />
        {existingReturn && (
          <div className="text-sm text-gray-700 bg-gray-100 border border-gray-200 rounded-lg p-3">
            Return already exists for this order. <button className="font-bold text-primary-700" onClick={() => navigate(`/returns/${existingReturn.id}`)}>View return</button>
          </div>
        )}

        <form onSubmit={submit} className="bg-white border rounded-xl p-4 space-y-4">
          <ReturnReasonSelector
            value={reason}
            onChange={setReason}
            detailValue={reasonDetail}
            onDetailChange={setReasonDetail}
          />
          <button disabled={!canSubmit} className="btn-primary disabled:opacity-50">
            Submit Return Request
          </button>
        </form>
      </div>
    </div>
  );
};

export default RaiseReturn;
