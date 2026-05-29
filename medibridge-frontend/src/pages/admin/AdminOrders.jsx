import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ordersApi } from '../../api/orders';
import OrderStatusBadge from '../../components/OrderStatusBadge';
import Pagination from '../../components/Pagination';
import toast from 'react-hot-toast';

const AdminOrders = () => {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    
    // Filters
    const [filterStatus, setFilterStatus] = useState('');
    const [filterDelivery, setFilterDelivery] = useState('');

    const fetchOrders = async (p = 1) => {
        setLoading(true);
        try {
            const params = { page: p, per_page: 15 };
            if (filterStatus) params.payment_status = filterStatus;
            if (filterDelivery) params.delivery_status = filterDelivery;
            
            const res = await ordersApi.adminGetOrders(params);
            setOrders(res.data.data.orders);
            setTotalPages(res.data.data.pages);
            setPage(p);
        } catch (err) {
            toast.error('Failed to load global orders.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchOrders(1);
    }, [filterStatus, filterDelivery]);

    const handleMarkAsPaid = async (orderId) => {
        if (!window.confirm('Mark this COD order as Paid? This will trigger invoice generation.')) return;
        try {
            await ordersApi.adminMarkasPaid(orderId);
            toast.success('Order marked as Paid.');
            fetchOrders(page);
        } catch (err) {
            toast.error('Failed to update status.');
        }
    };


    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                    <div>
                        <h1 className="text-3xl font-black text-gray-900 tracking-tight">Global Order Monitoring</h1>
                        <p className="text-gray-500 font-medium mt-1">Vetting and auditing marketplace procurement transactions.</p>
                    </div>
                    
                    <div className="flex flex-wrap gap-3">
                        <select 
                            value={filterStatus} 
                            onChange={e => setFilterStatus(e.target.value)} 
                            className="bg-white border border-gray-300 text-xs font-bold rounded-lg p-2.5 shadow-sm uppercase tracking-widest"
                        >
                            <option value="">All Payments</option>
                            <option value="paid">Paid</option>
                            <option value="pending">Pending</option>
                            <option value="failed">Failed</option>
                        </select>
                        <select 
                            value={filterDelivery} 
                            onChange={e => setFilterDelivery(e.target.value)} 
                            className="bg-white border border-gray-300 text-xs font-bold rounded-lg p-2.5 shadow-sm uppercase tracking-widest"
                        >
                            <option value="">All Delivery</option>
                            <option value="pending">Pending</option>
                            <option value="dispatched">Dispatched</option>
                            <option value="out_for_delivery">Out for Delivery</option>
                            <option value="delivered">Delivered</option>
                        </select>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
                    {loading ? (
                        <div className="p-32 text-center animate-pulse text-gray-400 font-bold uppercase tracking-widest">Loading Order Logs...</div>
                    ) : orders.length === 0 ? (
                        <div className="p-32 text-center">
                            <p className="text-gray-500 font-bold text-lg">No transactions recorded yet.</p>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50 border-b border-gray-200">
                                        <tr>
                                            {['ID & Invoice', 'Buyer', 'Seller', 'Item & Type', 'Amount', 'Payment', 'Delivery', 'Actions'].map(h => (
                                                <th key={h} className="px-6 py-5 text-left text-[10px] font-black text-gray-400 uppercase tracking-widest">{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-100">
                                        {orders.map(order => (
                                            <tr key={order.id} className="hover:bg-primary-50/30 transition-colors">
                                                <td className="px-6 py-5 whitespace-nowrap">
                                                    <p className="font-mono text-xs font-bold text-gray-900">#ORD-{order.id}</p>
                                                    <p className="text-[10px] font-bold text-primary-600 mt-1 uppercase tracking-tighter">{order.invoice_number || 'No Invoice'}</p>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <p className="text-sm font-bold text-gray-900">{order.buyer_name}</p>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <p className="text-sm font-bold text-gray-700">{order.seller_name}</p>
                                                </td>
                                                <td className="px-6 py-5 whitespace-nowrap">
                                                    <p className="text-sm font-extrabold text-gray-900">{order.item_name}</p>
                                                    <p className="text-[10px] uppercase font-black text-gray-400">{order.item_type} • {order.quantity} units</p>
                                                </td>
                                                <td className="px-6 py-5 whitespace-nowrap">
                                                    <p className="text-sm font-black text-primary-700 italic">₹{order.total_amount.toFixed(2)}</p>
                                                </td>
                                                <td className="px-6 py-5 whitespace-nowrap">
                                                    <OrderStatusBadge type="payment" status={order.payment_status} />
                                                </td>
                                                <td className="px-6 py-5 whitespace-nowrap">
                                                    <OrderStatusBadge type="delivery" status={order.delivery_status} />
                                                </td>
                                                <td className="px-6 py-5 whitespace-nowrap">
                                                    <div className="flex items-center gap-2">
                                                        <Link 
                                                            to={`/admin/orders/${order.id}`}
                                                            className="text-[10px] font-black text-primary-600 bg-primary-50 px-3 py-1.5 rounded uppercase tracking-widest hover:bg-primary-100 transition"
                                                        >
                                                            Audit
                                                        </Link>
                                                        {order.payment_method === 'cod' && order.payment_status === 'pending' && (
                                                            <button 
                                                                onClick={() => handleMarkAsPaid(order.id)}
                                                                className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded uppercase tracking-widest hover:bg-emerald-100 transition"
                                                            >
                                                                Paid
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <div className="p-5 bg-gray-50 border-t border-gray-100">
                                <Pagination currentPage={page} totalPages={totalPages} onPageChange={fetchOrders} />
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminOrders;
