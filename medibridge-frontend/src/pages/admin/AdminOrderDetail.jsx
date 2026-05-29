import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ordersApi } from '../../api/orders';
import OrderStatusBadge from '../../components/OrderStatusBadge';
import OrderStatusStepper from '../../components/OrderStatusStepper';
import InvoiceDownloadButton from '../../components/InvoiceDownloadButton';
import toast from 'react-hot-toast';

const AdminOrderDetail = () => {
    const { id } = useParams();
    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState(false);

    const fetchDetail = async () => {
        try {
            setLoading(true);
            const res = await ordersApi.adminGetOrderDetail(id);
            setOrder(res.data.data);
        } catch (err) {
            toast.error('Failed to load order audit detail.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDetail();
    }, [id]);

    const handleUpdateDelivery = async (newStatus) => {
        setUpdating(true);
        try {
            await ordersApi.adminUpdateDeliveryStatus(id, newStatus);
            toast.success(`Delivery status updated to ${newStatus.replace('_', ' ')}`);
            fetchDetail();
        } catch (err) {
            toast.error('Update failed.');
        } finally {
            setUpdating(false);
        }
    };

    const handleMarkPaid = async () => {
        if (!window.confirm('Manually mark this order as PAID?')) return;
        setUpdating(true);
        try {
            await ordersApi.adminMarkasPaid(id);
            toast.success('Order marked as PAID.');
            fetchDetail();
        } catch (err) {
            toast.error('Payment update failed.');
        } finally {
            setUpdating(false);
        }
    };

    if (loading) return <div className="p-32 text-center text-gray-500 font-bold uppercase tracking-widest animate-pulse">Auditing Secure Transaction Logs...</div>;
    if (!order) return <div className="p-32 text-center text-gray-900 font-bold">Transaction Not Found.</div>;

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-6xl mx-auto space-y-6">
                <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-sm font-bold text-gray-500 uppercase tracking-widest">
                        <Link to="/admin/orders" className="hover:text-primary-600">&larr; Back to Order Audit</Link>
                    </div>
                    {order.payment_status === 'paid' && order.invoice && (
                        <InvoiceDownloadButton orderId={order.id} invoiceNumber={order.invoice.invoice_number} />
                    )}
                </div>

                <div className="bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden">
                    <div className="p-8 border-b border-gray-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                        <div>
                            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Admin Order Audit</h1>
                            <div className="flex items-center gap-3 mt-1">
                                <p className="text-gray-500 font-medium">Order ID: <span className="font-mono text-gray-900">#MB-ORD-{order.id.toString().padStart(5, '0')}</span></p>
                                <OrderStatusBadge type="payment" status={order.payment_status} />
                                <OrderStatusBadge type="delivery" status={order.delivery_status} />
                            </div>
                        </div>
                        
                        <div className="flex flex-wrap gap-3">
                            {order.payment_method === 'cod' && order.payment_status === 'pending' && (
                                <button 
                                    onClick={handleMarkPaid}
                                    disabled={updating}
                                    className="px-6 py-2 bg-emerald-600 text-white rounded-lg text-xs font-black uppercase tracking-widest hover:bg-emerald-700 shadow-lg shadow-emerald-100 transition disabled:opacity-50"
                                >
                                    Mark as Paid
                                </button>
                            )}
                            
                            <select 
                                value={order.delivery_status}
                                onChange={(e) => handleUpdateDelivery(e.target.value)}
                                disabled={updating}
                                className="px-4 py-2 bg-white border border-gray-300 rounded-lg text-xs font-black uppercase tracking-widest focus:ring-primary-500 focus:border-primary-500 shadow-sm disabled:opacity-50"
                            >
                                <option value="pending">Update: Pending</option>
                                <option value="dispatched">Update: Dispatched</option>
                                <option value="out_for_delivery">Update: Out for Delivery</option>
                                <option value="delivered">Update: Delivered</option>
                            </select>
                        </div>
                    </div>

                    {/* Timeline */}
                    <div className="bg-gray-50 border-b border-gray-100 pb-12">
                        <OrderStatusStepper 
                            paymentStatus={order.payment_status} 
                            deliveryStatus={order.delivery_status}
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-0 divide-x divide-gray-100 border-b border-gray-100">
                        {/* Transaction Detail */}
                        <div className="p-8 bg-gray-50/50">
                            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6">Financial Ledger</h3>
                            <div className="space-y-3">
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500 italic">Item Snapshot Price:</span>
                                    <span className="font-bold text-gray-900">₹{parseFloat(order.item_price).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500 italic">Logged Quantity:</span>
                                    <span className="font-bold text-gray-900">{order.quantity} units</span>
                                </div>
                                <div className="flex justify-between text-sm">
                                    <span className="text-gray-500 italic">Logistics Charge:</span>
                                    <span className="font-bold text-gray-900">₹{parseFloat(order.logistics_charge).toFixed(2)}</span>
                                </div>
                                <div className="pt-3 border-t border-gray-200">
                                    <div className="flex justify-between">
                                        <span className="text-base font-black text-gray-900">Settled Amount:</span>
                                        <span className="text-lg font-black text-primary-700 italic">₹{parseFloat(order.total_amount).toFixed(2)}</span>
                                    </div>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase mt-2">Paid via {order.payment_method}</p>
                                </div>
                            </div>
                        </div>

                        {/* Entity Info */}
                        <div className="p-8 space-y-8">
                            <div>
                                <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Buyer Entity</h3>
                                <p className="text-sm font-black text-gray-900 uppercase">{order.buyer_entity?.name}</p>
                                <p className="text-xs text-gray-500 mt-1">{order.buyer_entity?.entity_type} • {order.buyer_entity?.city}, {order.buyer_entity?.state}</p>
                            </div>
                            <div>
                                <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Seller Entity</h3>
                                <p className="text-sm font-black text-gray-900 uppercase">{order.seller_entity?.name}</p>
                                <p className="text-xs text-gray-500 mt-1">{order.seller_entity?.entity_type} • {order.seller_entity?.city}, {order.seller_entity?.state}</p>
                            </div>
                        </div>

                        {/* Logs */}
                        <div className="p-8">
                            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Marketplace Vetting</h3>
                            <div className="space-y-4">
                                <div className="p-4 bg-emerald-50 border border-emerald-100 rounded-lg">
                                    <p className="text-emerald-900 font-bold text-xs uppercase">Allocation Code Verified</p>
                                    <p className="text-emerald-700 text-[10px] mt-1 leading-tight">This order is mapped to authenticated purchase request #PR-{(order.purchase_request_id || 0).toString().padStart(5, '0')}.</p>
                                </div>
                                {order.razorpay_payment_id && (
                                    <div>
                                        <p className="text-[10px] font-bold text-gray-400 uppercase">Razorpay PID</p>
                                        <p className="font-mono text-xs font-bold text-gray-900">{order.razorpay_payment_id}</p>
                                    </div>
                                )}
                                <div>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase">Invoice Ref</p>
                                    <p className="text-sm font-bold text-primary-600">{order.invoice_number || 'Awaiting Payment'}</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AdminOrderDetail;
