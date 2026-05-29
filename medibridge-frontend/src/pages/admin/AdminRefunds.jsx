import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin';

const badgeClass = (status) =>
  status === 'processed'
    ? 'bg-green-100 text-green-700 border-green-200'
    : status === 'failed'
      ? 'bg-red-100 text-red-700 border-red-200'
      : 'bg-yellow-100 text-yellow-700 border-yellow-200';

const AdminRefunds = () => {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  const [refundMethod, setRefundMethod] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const load = async (p = 1) => {
    setLoading(true);
    try {
      const { data } = await adminApi.getRefunds({
        page: p,
        status: status || undefined,
        refund_method: refundMethod || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      });
      const payload = data?.data || {};
      setItems(payload.items || []);
      setPage(payload.page || 1);
      setPages(payload.pages || 1);
    } catch {
      toast.error('Failed to load refunds');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(1);
  }, [status, refundMethod, dateFrom, dateTo]);

  const summary = useMemo(() => {
    const out = { total: items.length, razorpay: 0, creditNote: 0, failed: 0 };
    items.forEach((i) => {
      if (i.refund_method === 'razorpay') out.razorpay += 1;
      if (i.refund_method === 'credit_note') out.creditNote += 1;
      if (i.status === 'failed') out.failed += 1;
    });
    return out;
  }, [items]);

  return (
    <div className="flex-1 p-8 bg-gray-50">
      <div className="max-w-7xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Admin Refunds</h1>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Total Refunds</p><p className="font-bold text-xl">{summary.total}</p></div>
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Razorpay</p><p className="font-bold text-xl">{summary.razorpay}</p></div>
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Credit Notes</p><p className="font-bold text-xl">{summary.creditNote}</p></div>
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Failed</p><p className="font-bold text-xl text-red-700">{summary.failed}</p></div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="border rounded px-3 py-2 text-sm">
            <option value="">All status</option>
            <option value="pending">pending</option>
            <option value="processed">processed</option>
            <option value="failed">failed</option>
          </select>
          <select value={refundMethod} onChange={(e) => setRefundMethod(e.target.value)} className="border rounded px-3 py-2 text-sm">
            <option value="">All methods</option>
            <option value="razorpay">razorpay</option>
            <option value="credit_note">credit_note</option>
          </select>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="border rounded px-3 py-2 text-sm" />
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="border rounded px-3 py-2 text-sm" />
        </div>

        <div className="bg-white border rounded-lg overflow-x-auto">
          {loading ? (
            <div className="p-6">Loading...</div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="p-3 text-left">Refund ID</th>
                  <th className="p-3 text-left">Order ID</th>
                  <th className="p-3 text-left">Buyer</th>
                  <th className="p-3 text-left">Method</th>
                  <th className="p-3 text-left">Amount</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Processed At</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id} className={`border-t ${item.status === 'failed' ? 'bg-red-50' : ''}`}>
                    <td className="p-3">#{item.id}</td>
                    <td className="p-3">#{item.order_id}</td>
                    <td className="p-3">{item.buyer_name}</td>
                    <td className="p-3">{item.refund_method}</td>
                    <td className="p-3">₹{Number(item.refund_amount || 0).toFixed(2)}</td>
                    <td className="p-3">
                      <span className={`text-xs font-bold uppercase px-2 py-0.5 rounded-full border ${badgeClass(item.status)}`}>{item.status}</span>
                    </td>
                    <td className="p-3">{item.processed_at ? new Date(item.processed_at).toLocaleString('en-IN') : '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="flex items-center justify-end gap-2">
          <button disabled={page <= 1} onClick={() => load(page - 1)} className="px-3 py-1 border rounded disabled:opacity-40">Prev</button>
          <span className="text-sm">Page {page} / {pages}</span>
          <button disabled={page >= pages} onClick={() => load(page + 1)} className="px-3 py-1 border rounded disabled:opacity-40">Next</button>
        </div>
      </div>
    </div>
  );
};

export default AdminRefunds;
