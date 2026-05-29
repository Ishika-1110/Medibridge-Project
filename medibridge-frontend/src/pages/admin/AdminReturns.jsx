import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin';
import ReturnStatusBadge from '../../components/ReturnStatusBadge';
import ResolveReturnModal from '../../components/ResolveReturnModal';

const AdminReturns = () => {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  const [reason, setReason] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [tab, setTab] = useState('all');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, returnId: null, data: null });

  const load = async (p = 1) => {
    setLoading(true);
    try {
      const params = { page: p, status: status || undefined, reason: reason || undefined, date_from: dateFrom || undefined, date_to: dateTo || undefined };
      const { data } = await adminApi.getReturns(params);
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
    load(1);
  }, [status, reason, dateFrom, dateTo]);

  const rows = useMemo(() => (tab === 'disputed' ? items.filter((i) => i.status === 'disputed') : items), [items, tab]);

  const summary = useMemo(() => {
    const out = { total: items.length, pending: 0, disputed: 0, resolved: 0, refundsProcessed: 0 };
    items.forEach((i) => {
      if (out[i.status] !== undefined) out[i.status] += 1;
      if (i.refund?.status === 'processed') out.refundsProcessed += 1;
    });
    return out;
  }, [items]);

  return (
    <div className="flex-1 p-8 bg-gray-50">
      <div className="max-w-7xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Admin Returns</h1>

        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Total</p><p className="font-bold text-xl">{summary.total}</p></div>
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Pending</p><p className="font-bold text-xl">{summary.pending}</p></div>
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Disputed</p><p className="font-bold text-xl">{summary.disputed}</p></div>
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Resolved</p><p className="font-bold text-xl">{summary.resolved}</p></div>
          <div className="bg-white border rounded-lg p-3"><p className="text-xs text-gray-500">Refunds Processed</p><p className="font-bold text-xl">{summary.refundsProcessed}</p></div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={() => setTab('all')} className={`px-3 py-1.5 rounded ${tab === 'all' ? 'bg-primary-600 text-white' : 'bg-white border'}`}>All Returns</button>
          <button onClick={() => setTab('disputed')} className={`px-3 py-1.5 rounded ${tab === 'disputed' ? 'bg-primary-600 text-white' : 'bg-white border'}`}>Disputed (needs action)</button>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="border rounded px-3 py-2 text-sm">
            <option value="">All statuses</option>
            <option value="pending">pending</option>
            <option value="accepted">accepted</option>
            <option value="rejected">rejected</option>
            <option value="disputed">disputed</option>
            <option value="resolved">resolved</option>
          </select>
          <select value={reason} onChange={(e) => setReason(e.target.value)} className="border rounded px-3 py-2 text-sm">
            <option value="">All reasons</option>
            <option value="damaged">damaged</option>
            <option value="wrong_medicine">wrong_medicine</option>
            <option value="expired_on_delivery">expired_on_delivery</option>
            <option value="quantity_mismatch">quantity_mismatch</option>
            <option value="other">other</option>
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
                  <th className="p-3 text-left">Return ID</th>
                  <th className="p-3 text-left">Buyer</th>
                  <th className="p-3 text-left">Seller</th>
                  <th className="p-3 text-left">Item</th>
                  <th className="p-3 text-left">Reason</th>
                  <th className="p-3 text-left">Status</th>
                  <th className="p-3 text-left">Raised At</th>
                  <th className="p-3 text-left">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item) => (
                  <tr key={item.id} className="border-t">
                    <td className="p-3">#{item.id}</td>
                    <td className="p-3">{item.buyer_name}</td>
                    <td className="p-3">{item.seller_name}</td>
                    <td className="p-3">{item.item_name}</td>
                    <td className="p-3">{item.reason}</td>
                    <td className="p-3"><ReturnStatusBadge status={item.status} /></td>
                    <td className="p-3">{new Date(item.raised_at).toLocaleString('en-IN')}</td>
                    <td className="p-3">
                      {item.status === 'disputed' ? (
                        <button
                          className="text-primary-700 font-semibold"
                          onClick={() => setModal({ open: true, returnId: item.id, data: item })}
                        >
                          Resolve
                        </button>
                      ) : (
                        <button className="text-gray-600 font-semibold" onClick={() => setModal({ open: true, returnId: item.id, data: item })}>
                          View Details
                        </button>
                      )}
                    </td>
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

      <ResolveReturnModal
        isOpen={modal.open}
        returnId={modal.returnId}
        returnData={modal.data}
        onClose={() => setModal({ open: false, returnId: null, data: null })}
        onSuccess={() => load(page)}
      />
    </div>
  );
};

export default AdminReturns;
