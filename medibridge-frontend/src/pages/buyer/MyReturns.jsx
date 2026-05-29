import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { buyerApi } from '../../api/buyer';
import ReturnStatusBadge from '../../components/ReturnStatusBadge';

const MyReturns = () => {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = async (p = 1, s = status) => {
    setLoading(true);
    try {
      const { data } = await buyerApi.getReturns({ page: p, status: s || undefined });
      const payload = data?.data || {};
      setItems(payload.items || []);
      setPage(payload.page || 1);
      setPages(payload.pages || 1);
    } catch {
      toast.error('Failed to load returns');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1, status);
  }, [status]);

  const summary = useMemo(() => {
    const out = { total: items.length, accepted: 0, rejected: 0, disputed: 0, resolved: 0 };
    items.forEach((i) => { if (out[i.status] !== undefined) out[i.status] += 1; });
    return out;
  }, [items]);

  const canDispute = (item) => {
    if (item.status !== 'rejected' || !item.seller_responded_at) return false;
    return new Date(item.seller_responded_at).getTime() + (3 * 24 * 60 * 60 * 1000) >= Date.now();
  };

  const dispute = async (id) => {
    if (!window.confirm('Raise dispute for this rejected return?')) return;
    try {
      await buyerApi.disputeReturn(id);
      toast.success('Return marked as disputed');
      load(page, status);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Could not dispute return');
    }
  };

  return (
    <div className="flex-1 p-8 bg-gray-50">
      <div className="max-w-7xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">My Returns</h1>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Total</p><p className="font-bold text-xl">{summary.total}</p></div>
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Accepted</p><p className="font-bold text-xl">{summary.accepted}</p></div>
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Rejected</p><p className="font-bold text-xl">{summary.rejected}</p></div>
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Disputed</p><p className="font-bold text-xl">{summary.disputed}</p></div>
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Resolved</p><p className="font-bold text-xl">{summary.resolved}</p></div>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-sm font-semibold">Status</label>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="border rounded-lg px-3 py-2">
            <option value="">All</option>
            <option value="pending">Pending</option>
            <option value="accepted">Accepted</option>
            <option value="rejected">Rejected</option>
            <option value="disputed">Disputed</option>
            <option value="resolved">Resolved</option>
          </select>
        </div>

        <div className="bg-white border rounded-lg overflow-x-auto">
          {loading ? (
            <div className="p-6">Loading...</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-3 text-left">Order ID</th>
                  <th className="p-3 text-left">Item</th>
                  <th className="p-3 text-left">Reason</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Raised At</th>
                  <th className="p-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className="border-t">
                    <td className="p-3">#{item.order_id}</td>
                    <td className="p-3">{item.item_name}</td>
                    <td className="p-3">{item.reason.replace('_', ' ')}</td>
                    <td className="p-3"><ReturnStatusBadge status={item.status} /></td>
                    <td className="p-3">{new Date(item.raised_at).toLocaleString('en-IN')}</td>
                    <td className="p-3 space-x-2">
                      <Link className="text-primary-700 font-semibold" to={`/returns/${item.id}`}>View Details</Link>
                      {canDispute(item) && (
                        <button className="text-orange-700 font-semibold" onClick={() => dispute(item.id)}>Dispute</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex items-center justify-end gap-2">
          <button disabled={page <= 1} onClick={() => load(page - 1, status)} className="px-3 py-1 border rounded disabled:opacity-40">Prev</button>
          <span className="text-sm">Page {page} / {pages}</span>
          <button disabled={page >= pages} onClick={() => load(page + 1, status)} className="px-3 py-1 border rounded disabled:opacity-40">Next</button>
        </div>
      </div>
    </div>
  );
};

export default MyReturns;
