import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { buyerApi } from '../../api/buyer';
import ReturnStatusBadge from '../../components/ReturnStatusBadge';
import RefundStatusCard from '../../components/RefundStatusCard';

const ReturnDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [ret, setRet] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await buyerApi.getReturnById(id);
      setRet(data?.data || null);
    } catch {
      toast.error('Failed to load return detail');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const canDispute = useMemo(() => {
    if (!ret || ret.status !== 'rejected' || !ret.seller_responded_at) return false;
    return new Date(ret.seller_responded_at).getTime() + (3 * 24 * 60 * 60 * 1000) >= Date.now();
  }, [ret]);

  const dispute = async () => {
    if (!window.confirm('Raise dispute for this return request?')) return;
    try {
      await buyerApi.disputeReturn(id);
      toast.success('Return marked as disputed');
      load();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not dispute return');
    }
  };

  if (loading) return <div className="flex-1 p-8">Loading...</div>;
  if (!ret) return <div className="flex-1 p-8">Return request not found.</div>;

  return (
    <div className="flex-1 p-8 bg-gray-50">
      <div className="max-w-4xl mx-auto space-y-4">
        <h1 className="text-3xl font-bold">Return #{ret.id}</h1>

        <section className="bg-white border rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Return Request Info</h2>
            <ReturnStatusBadge status={ret.status} />
          </div>
          <p><span className="font-semibold">Reason:</span> {ret.reason.replace('_', ' ')}</p>
          {ret.reason_detail && <p><span className="font-semibold">Detail:</span> {ret.reason_detail}</p>}
          <p><span className="font-semibold">Raised At:</span> {new Date(ret.raised_at).toLocaleString('en-IN')}</p>
        </section>

        <section className="bg-white border rounded-xl p-4 space-y-1">
          <h2 className="font-bold">Order Summary</h2>
          <p><span className="font-semibold">Order ID:</span> #{ret.order_id}</p>
          <p><span className="font-semibold">Item:</span> {ret.item_name}</p>
          <p><span className="font-semibold">Quantity:</span> {ret.order?.quantity}</p>
          <p><span className="font-semibold">Total Paid:</span> ₹{Number(ret.order?.total_amount || 0).toFixed(2)}</p>
        </section>

        {ret.seller_response && (
          <section className="bg-white border rounded-xl p-4">
            <h2 className="font-bold">Seller Response</h2>
            <p className="mt-1">{ret.seller_response}</p>
            {ret.seller_responded_at && (
              <p className="text-sm text-gray-500 mt-1">{new Date(ret.seller_responded_at).toLocaleString('en-IN')}</p>
            )}
          </section>
        )}

        {ret.admin_note && (
          <section className="bg-white border rounded-xl p-4">
            <h2 className="font-bold">Admin Note</h2>
            <p className="mt-1">{ret.admin_note}</p>
            {ret.admin_resolved_at && (
              <p className="text-sm text-gray-500 mt-1">{new Date(ret.admin_resolved_at).toLocaleString('en-IN')}</p>
            )}
          </section>
        )}

        <RefundStatusCard refund={ret.refund} />

        <div className="flex items-center gap-2">
          <button className="px-4 py-2 rounded-lg border font-semibold" onClick={() => navigate('/dashboard/buyer/returns')}>Back</button>
          {canDispute && (
            <button className="px-4 py-2 rounded-lg bg-orange-600 text-white font-semibold" onClick={dispute}>Dispute</button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ReturnDetail;
