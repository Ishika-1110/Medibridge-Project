import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import DispatchModal from '../../components/DispatchModal';

const SellerDeliveries = () => {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [optionFilter, setOptionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [dispatchDelivery, setDispatchDelivery] = useState(null);

  const fetchDeliveries = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/seller/deliveries', { params: { page, status: statusFilter || undefined } });
      const list = data?.data?.items || [];
      const filtered = optionFilter ? list.filter((d) => d.delivery_option === optionFilter) : list;
      setItems(filtered);
      setPages(data?.data?.pages || 1);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeliveries();
  }, [page, statusFilter, optionFilter]);

  const summary = useMemo(() => ({
    pending: items.filter((i) => i.status === 'pending').length,
    dispatched: items.filter((i) => i.status === 'dispatched').length,
    out_for_delivery: items.filter((i) => i.status === 'out_for_delivery').length,
    delivered: items.filter((i) => i.status === 'delivered').length,
  }), [items]);

  const markOut = async (id) => {
    if (!window.confirm('Mark as out for delivery?')) return;
    await api.post(`/seller/deliveries/${id}/out-for-delivery`);
    fetchDeliveries();
  };

  return (
    <div className="flex-1 p-8 bg-gray-50">
      <div className="max-w-7xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Seller Deliveries</h1>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded border">Pending Dispatch: {summary.pending}</div>
          <div className="bg-white p-4 rounded border">Dispatched: {summary.dispatched}</div>
          <div className="bg-white p-4 rounded border">Out for Delivery: {summary.out_for_delivery}</div>
          <div className="bg-white p-4 rounded border">Delivered: {summary.delivered}</div>
        </div>
        <div className="flex gap-3">
          <select className="input-field max-w-xs" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="dispatched">Dispatched</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
          </select>
          <select className="input-field max-w-xs" value={optionFilter} onChange={(e) => setOptionFilter(e.target.value)}>
            <option value="">All Options</option>
            <option value="courier">Courier</option>
            <option value="self_pickup">Self Pickup</option>
          </select>
        </div>
        <div className="bg-white rounded-lg border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-3">Order ID</th>
                <th className="text-left p-3">Buyer Name</th>
                <th className="text-left p-3">Item</th>
                <th className="text-left p-3">Qty</th>
                <th className="text-left p-3">Option</th>
                <th className="text-left p-3">Status</th>
                <th className="text-left p-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {!loading && items.map((delivery) => (
                <tr key={delivery.id} className="border-t">
                  <td className="p-3">#{delivery.order_id}</td>
                  <td className="p-3">{delivery.buyer_name}</td>
                  <td className="p-3">{delivery.item_name}</td>
                  <td className="p-3">{delivery.quantity}</td>
                  <td className="p-3">{delivery.delivery_option}</td>
                  <td className="p-3">{delivery.status}</td>
                  <td className="p-3 space-x-2">
                    {delivery.status === 'pending' && <button className="btn-primary" onClick={() => setDispatchDelivery(delivery)}>{delivery.delivery_option === 'self_pickup' ? 'Mark Ready for Pickup' : 'Dispatch'}</button>}
                    {delivery.status === 'dispatched' && <button className="btn-primary" onClick={() => markOut(delivery.id)}>Mark Out for Delivery</button>}
                    {delivery.status === 'out_for_delivery' && <button className="px-3 py-2 rounded border text-gray-500" disabled>Awaiting Confirmation</button>}
                    {delivery.status === 'delivered' && <Link className="text-primary-600 font-medium" to={`/dashboard/seller/deliveries/${delivery.id}`}>View Details</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex gap-2">
          <button className="px-3 py-2 rounded border" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</button>
          <span className="px-3 py-2 text-sm">Page {page} of {pages}</span>
          <button className="px-3 py-2 rounded border" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      </div>
      <DispatchModal isOpen={!!dispatchDelivery} onClose={() => setDispatchDelivery(null)} delivery={dispatchDelivery} onSuccess={fetchDeliveries} />
    </div>
  );
};

export default SellerDeliveries;
