import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';

const AdminDeliveries = () => {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [status, setStatus] = useState('');
  const [deliveryOption, setDeliveryOption] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchData = async () => {
    const { data } = await api.get('/admin/deliveries', {
      params: {
        page,
        status: status || undefined,
        delivery_option: deliveryOption || undefined,
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      },
    });
    setItems(data?.data?.items || []);
    setPages(data?.data?.pages || 1);
  };

  useEffect(() => {
    fetchData();
  }, [page, status, deliveryOption, startDate, endDate]);

  const summary = useMemo(() => ({
    total: items.length,
    pending: items.filter((i) => i.status === 'pending').length,
    transit: items.filter((i) => ['dispatched', 'out_for_delivery'].includes(i.status)).length,
    delivered: items.filter((i) => i.status === 'delivered').length,
  }), [items]);

  const markDelivered = async (delivery) => {
    const reason = window.prompt('Enter override reason');
    if (!reason) return;
    await api.post(`/admin/deliveries/${delivery.id}/mark-delivered`, { override_reason: reason });
    fetchData();
  };

  return (
    <div className="flex-1 p-8 bg-gray-50">
      <div className="max-w-7xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Admin Deliveries</h1>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded border">Total: {summary.total}</div>
          <div className="bg-white p-4 rounded border">Pending: {summary.pending}</div>
          <div className="bg-white p-4 rounded border">In Transit: {summary.transit}</div>
          <div className="bg-white p-4 rounded border">Delivered: {summary.delivered}</div>
        </div>
        <div className="grid md:grid-cols-4 gap-3">
          <select className="input-field" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All Status</option>
            <option value="pending">Pending</option>
            <option value="dispatched">Dispatched</option>
            <option value="out_for_delivery">Out for Delivery</option>
            <option value="delivered">Delivered</option>
          </select>
          <select className="input-field" value={deliveryOption} onChange={(e) => setDeliveryOption(e.target.value)}>
            <option value="">All Options</option>
            <option value="courier">Courier</option>
            <option value="self_pickup">Self Pickup</option>
          </select>
          <input type="date" className="input-field" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          <input type="date" className="input-field" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </div>
        <div className="bg-white rounded-lg border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 text-left">Delivery ID</th>
                <th className="p-3 text-left">Buyer</th>
                <th className="p-3 text-left">Seller</th>
                <th className="p-3 text-left">Item</th>
                <th className="p-3 text-left">Option</th>
                <th className="p-3 text-left">Status</th>
                <th className="p-3 text-left">Tracking</th>
                <th className="p-3 text-left">Date</th>
                <th className="p-3 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.id} className="border-t">
                  <td className="p-3">#{d.id}</td>
                  <td className="p-3">{d.buyer_name}</td>
                  <td className="p-3">{d.seller_name}</td>
                  <td className="p-3">{d.item_name}</td>
                  <td className="p-3">{d.delivery_option}</td>
                  <td className="p-3">{d.status}</td>
                  <td className="p-3">{d.tracking_number || '-'}</td>
                  <td className="p-3">{new Date(d.created_at).toLocaleDateString()}</td>
                  <td className="p-3 space-x-2">
                    <Link className="text-primary-600 font-semibold" to={`/admin/deliveries/${d.id}`}>View Details</Link>
                    {['out_for_delivery', 'dispatched'].includes(d.status) && (
                      <button className="btn-primary" onClick={() => markDelivered(d)}>Mark Delivered</button>
                    )}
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
    </div>
  );
};

export default AdminDeliveries;
