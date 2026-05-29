import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { inventoryApi } from '../../api/inventory';
import { kitInventoryApi } from '../../api/kitInventory';
import { buyerApi } from '../../api/buyer';
import { ordersApi } from '../../api/orders';
import { mapsApi } from '../../api/maps';
import FilterPanel from '../../components/FilterPanel';
import MedicineCard from '../../components/MedicineCard';
import KitCard from '../../components/KitCard';
import RequestStatusBadge from '../../components/RequestStatusBadge';
import Pagination from '../../components/Pagination';
import toast from 'react-hot-toast';
import { motion } from 'motion/react';
import { Activity, Package, ClipboardList, TrendingUp, AlertCircle, ShoppingBag, Loader2, ArrowRight } from 'lucide-react';

const TABS = [
    { id: 'medicines', label: 'Medicines', icon: Package },
    { id: 'kits', label: 'Kits', icon: Activity },
    { id: 'requests', label: 'Requests', icon: ClipboardList },
    { id: 'orders', label: 'Orders', icon: ShoppingBag },
];

const StatCard = ({ label, value, icon: Icon, color = "text-primary bg-primary/10" }) => (
    <motion.div whileHover={{ y: -5 }} className="card-shadow bg-white rounded-[32px] p-6 flex items-center gap-6 border-none">
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center ${color}`}>
            {Icon && <Icon size={28} />}
        </div>
        <div>
            <p className="text-sm text-gray-500 font-medium">{label}</p>
            <p className="text-3xl font-display font-bold text-gray-900">{value ?? '—'}</p>
        </div>
    </motion.div>
);

const BuyerDashboard = () => {
    const { user } = useAuth();
    const [activeTab, setActiveTab] = useState('medicines');

    // Medicine state
    const [medicines, setMedicines] = useState([]);
    const [medLoading, setMedLoading] = useState(true);
    const [medPage, setMedPage] = useState(1);
    const [medTotalPages, setMedTotalPages] = useState(1);
    const [medFilters, setMedFilters] = useState({ name: '', category: '', expiry_from: '', city: '', state: '' });

    // Kit state
    const [kits, setKits] = useState([]);
    const [kitLoading, setKitLoading] = useState(false);
    const [kitPage, setKitPage] = useState(1);
    const [kitTotalPages, setKitTotalPages] = useState(1);

    // Requests state
    const [requests, setRequests] = useState([]);
    const [reqLoading, setReqLoading] = useState(false);
    const [reqStats, setReqStats] = useState({ total: 0, approved: 0, rejected: 0, cancelled: 0 });

    // Orders state
    const [orders, setOrders] = useState([]);
    const [ordLoading, setOrdLoading] = useState(false);
    const [ordStats, setOrdStats] = useState({ total: 0, totalAmount: 0 });
    const [quickStats, setQuickStats] = useState({
        activeRequests: 0,
        paidOrders: 0,
        inTransit: 0,
        delivered: 0,
        totalReturns: 0,
        pendingReturns: 0,
        refundsProcessed: 0,
    });
    const [locationStatus, setLocationStatus] = useState(null);

    const fetchMedicines = async (p = 1) => {
        setMedLoading(true);
        try {
            const params = { page: p, per_page: 8 };
            Object.entries(medFilters).forEach(([k, v]) => { if (v) params[k] = v; });
            if (locationStatus?.lat != null && locationStatus?.lng != null) {
                params.buyer_lat = locationStatus.lat;
                params.buyer_lng = locationStatus.lng;
            }
            const { data } = await inventoryApi.getMedicines(params);
            const items = data.data || [];
            setMedicines(Array.isArray(items) ? items : []);
            setMedPage(p);
        } catch { toast.error('Failed to load medicines.'); }
        finally { setMedLoading(false); }
    };

    const fetchKits = async (p = 1) => {
        setKitLoading(true);
        try {
            const params = { page: p, per_page: 8 };
            if (locationStatus?.lat != null && locationStatus?.lng != null) {
                params.buyer_lat = locationStatus.lat;
                params.buyer_lng = locationStatus.lng;
            }
            const { data } = await kitInventoryApi.getKits(params);
            setKits(data.data.kits || []);
            setKitTotalPages(data.data.total_pages || 1);
            setKitPage(p);
        } catch { toast.error('Failed to load kits.'); }
        finally { setKitLoading(false); }
    };

    const fetchRequests = async () => {
        setReqLoading(true);
        try {
            const { data } = await buyerApi.getRequests({ page: 1, per_page: 5 });
            const reqs = data.data.requests || [];
            setRequests(reqs);
            const stats = { total: data.data.total, approved: 0, rejected: 0, cancelled: 0 };
            reqs.forEach(r => { if (stats[r.status] !== undefined) stats[r.status]++; });
            setReqStats(stats);
        } catch { toast.error('Failed to load requests.'); }
        finally { setReqLoading(false); }
    };

    const fetchOrders = async () => {
        setOrdLoading(true);
        try {
            const { data } = await ordersApi.getOrders({ page: 1, per_page: 5 });
            const ords = data.data.items || [];
            setOrders(ords);
            setOrdStats({ total: data.data.total, totalAmount: ords.reduce((acc, o) => acc + (o.payment_status === 'paid' ? o.total_amount : 0), 0) });
        } catch { toast.error('Failed to load orders.'); }
        finally { setOrdLoading(false); }
    };

    useEffect(() => {
        mapsApi.getBuyerLocation().then(({ data }) => setLocationStatus(data.data || null)).catch(() => setLocationStatus(null));
    }, []);
    useEffect(() => { fetchMedicines(1); }, [locationStatus?.lat, locationStatus?.lng]);
    useEffect(() => { if (activeTab === 'kits' && kits.length === 0) fetchKits(1); }, [activeTab]);
    useEffect(() => { if (activeTab === 'requests') fetchRequests(); }, [activeTab]);
    useEffect(() => { if (activeTab === 'orders') fetchOrders(); }, [activeTab]);

    useEffect(() => {
        const loadQuickStats = async () => {
            try {
                const [reqRes, ordRes, retRes] = await Promise.all([
                    buyerApi.getRequests({ page: 1, per_page: 200 }),
                    ordersApi.getOrders({ page: 1, per_page: 200 }),
                    buyerApi.getReturns({ page: 1, per_page: 200 }),
                ]);
                const reqs = reqRes.data.data.requests || [];
                const ords = ordRes.data.data.items || [];
                const rets = retRes.data?.data?.items || [];
                setQuickStats({
                    activeRequests: reqs.filter((r) => ['pending', 'approved'].includes(r.status)).length,
                    paidOrders: ords.filter((o) => o.payment_status === 'paid').length,
                    inTransit: ords.filter((o) => ['dispatched', 'out_for_delivery'].includes(o.delivery_status)).length,
                    delivered: ords.filter((o) => o.delivery_status === 'delivered').length,
                    totalReturns: rets.length,
                    pendingReturns: rets.filter((r) => ['pending', 'disputed'].includes(r.status)).length,
                    refundsProcessed: rets.filter((r) => r.refund?.status === 'processed').length,
                });
            } catch {
                // keep dashboard usable if quick stats fetch fails
            }
        };
        loadQuickStats();
    }, []);

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className={`rounded-[32px] border p-5 shadow-sm ${locationStatus?.lat != null ? 'border-emerald-200 bg-emerald-50' : 'border-orange-200 bg-orange-50'}`}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Location Status</p>
                        <p className="mt-1 text-lg font-bold text-gray-900">
                            {locationStatus?.lat != null ? `Location set: ${locationStatus.city}, ${locationStatus.state}` : "Location not set — distances won't be shown in inventory"}
                        </p>
                    </div>
                    <Link to="/dashboard/buyer/location" className="rounded-full bg-white px-4 py-2 text-sm font-bold text-primary shadow-sm">
                        {locationStatus?.lat != null ? 'Update Location' : 'Set Location'}
                    </Link>
                </div>
            </div>
            {/* Stats Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard label="Active Requests" value={quickStats.activeRequests} icon={Activity} />
                <StatCard label="Paid Orders" value={quickStats.paidOrders} icon={TrendingUp} color="text-green-600 bg-green-100" />
                <StatCard label="In Transit" value={quickStats.inTransit} icon={Package} color="text-blue-600 bg-blue-100" />
                <StatCard label="Pending Returns" value={quickStats.pendingReturns} icon={AlertCircle} color="text-orange-600 bg-orange-100" />
            </div>

            <div className="flex gap-4 mb-6">
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all ${
                            activeTab === tab.id 
                            ? 'bg-primary text-white shadow-lg' 
                            : 'bg-white text-gray-500 hover:bg-gray-50'
                        }`}
                    >
                        <tab.icon size={18} />
                        {tab.label}
                    </button>
                ))}
                
                {/* Reports Link */}
                <div className="ml-auto flex items-center gap-2">
                    <Link
                        to="/dashboard/buyer/reports"
                        className="flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all bg-blue-50 text-blue-600 hover:bg-blue-100 border border-blue-200"
                    >
                        <Activity size={18} />
                        View Reports
                    </Link>
                    <Link
                        to="/dashboard/buyer/map"
                        className="flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                    >
                        <Package size={18} />
                        Seller Map
                    </Link>
                    <Link
                        to="/dashboard/buyer/ratings"
                        className="flex items-center gap-2 px-6 py-3 rounded-full text-sm font-bold transition-all bg-yellow-50 text-yellow-600 hover:bg-yellow-100 border border-yellow-200"
                    >
                        <svg className="w-[18px] h-[18px]" fill="currentColor" viewBox="0 0 20 20">
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                        My Ratings
                    </Link>
                </div>
            </div>

            {/* ── Medicine Tab ── */}
            {activeTab === 'medicines' && (
                <div className="bg-white rounded-[40px] p-8 card-shadow">
                    <div className="mb-8 border-b border-gray-100 pb-4">
                        <h2 className="text-2xl font-display font-bold text-gray-900">Available Medicines</h2>
                        <p className="text-gray-500 mt-1">Browse and request available inventory from verified sellers.</p>
                    </div>

                    {medLoading ? (
                        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={40} /></div>
                    ) : medicines.length === 0 ? (
                        <div className="text-center py-24 bg-gray-50 rounded-[32px]">
                            <h3 className="text-xl font-bold text-gray-400">No Medicines Found</h3>
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                                {medicines.map(item => <MedicineCard key={item.inventory_id} item={item} />)}
                            </div>
                            <div className="mt-8">
                                <Pagination currentPage={medPage} totalPages={medTotalPages} onPageChange={fetchMedicines} />
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* ── Kits Tab ── */}
            {activeTab === 'kits' && (
                <div className="bg-white rounded-[40px] p-8 card-shadow">
                    <div className="mb-8 border-b border-gray-100 pb-4">
                        <h2 className="text-2xl font-display font-bold text-gray-900">Emergency Kits</h2>
                    </div>
                    {kitLoading ? (
                        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={40} /></div>
                    ) : kits.length === 0 ? (
                        <div className="text-center py-24 bg-gray-50 rounded-[32px]">
                            <h3 className="text-xl font-bold text-gray-400">No Kits Available</h3>
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {kits.map(kit => <KitCard key={kit.kit_inventory_id} kit={kit} />)}
                            </div>
                            <div className="mt-8">
                                <Pagination currentPage={kitPage} totalPages={kitTotalPages} onPageChange={fetchKits} />
                            </div>
                        </>
                    )}
                </div>
            )}

            {/* ── Requests Tab ── */}
            {activeTab === 'requests' && (
                <div className="bg-white rounded-[40px] p-8 card-shadow">
                     <div className="flex items-center justify-between mb-8 border-b border-gray-100 pb-4">
                        <h2 className="text-2xl font-display font-bold text-gray-900">Recent Requests</h2>
                        <Link to="/dashboard/buyer/requests" className="text-sm font-bold text-primary hover:text-primary/80 flex items-center gap-1">
                            View All <ArrowRight size={16} />
                        </Link>
                    </div>

                    {reqLoading ? (
                        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={40} /></div>
                    ) : requests.length === 0 ? (
                        <div className="text-center py-24 bg-gray-50 rounded-[32px] flex flex-col items-center">
                            <p className="text-gray-400 font-medium mb-4">No requests yet.</p>
                            <button onClick={() => setActiveTab('medicines')} className="bg-primary text-white px-6 py-2 rounded-full">Browse Medicines</button>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-gray-50">
                                    <tr>
                                        {['Item', 'Type', 'Qty', 'Status', 'Date'].map(h => (
                                            <th key={h} className="p-4 text-xs font-bold text-gray-400 uppercase tracking-widest rounded-t-lg">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {requests.map(req => (
                                        <tr key={req.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                                            <td className="p-4 text-sm font-bold text-gray-900">
                                                <Link to={`/dashboard/buyer/requests/${req.id}`} className="hover:text-primary">{req.item_name}</Link>
                                            </td>
                                            <td className="p-4">
                                                <span className={`text-xs font-bold px-3 py-1 rounded-full uppercase ${req.item_type === 'kit' ? 'bg-teal-100 text-teal-700' : 'bg-blue-100 text-blue-700'}`}>{req.item_type}</span>
                                            </td>
                                            <td className="p-4 text-sm font-bold text-gray-900">{req.quantity_requested}</td>
                                            <td className="p-4"><RequestStatusBadge status={req.status} /></td>
                                            <td className="p-4 text-sm text-gray-500">{new Date(req.created_at).toLocaleDateString('en-IN')}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {/* ── Orders Tab ── */}
            {activeTab === 'orders' && (
                <div className="bg-white rounded-[40px] p-8 card-shadow">
                    <div className="flex items-center justify-between mb-8 border-b border-gray-100 pb-4">
                        <h2 className="text-2xl font-display font-bold text-gray-900">Recent Transactions</h2>
                        <Link to="/dashboard/buyer/orders" className="text-sm font-bold text-primary hover:text-primary/80 flex items-center gap-1">
                            Full History <ArrowRight size={16} />
                        </Link>
                    </div>

                    {ordLoading ? (
                        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary" size={40} /></div>
                    ) : orders.length === 0 ? (
                        <div className="text-center py-24 bg-gray-50 rounded-[32px] flex flex-col items-center">
                            <p className="text-gray-400 font-medium mb-4">No orders yet.</p>
                            <button onClick={() => setActiveTab('requests')} className="bg-primary text-white px-6 py-2 rounded-full">Check Approved Requests</button>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead className="bg-gray-50">
                                    <tr>
                                        {['ID', 'Item', 'Amount', 'Payment', 'Status'].map(h => (
                                            <th key={h} className="p-4 text-xs font-bold text-gray-400 uppercase tracking-widest rounded-t-lg">{h}</th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {orders.map(o => (
                                        <tr key={o.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                                            <td className="p-4 font-mono text-xs text-gray-400">#ORD-{o.id}</td>
                                            <td className="p-4 text-sm font-bold text-gray-900">
                                                <Link to={`/orders/${o.id}`} className="hover:text-primary">{o.item_name}</Link>
                                            </td>
                                            <td className="p-4 text-sm font-bold text-primary">₹{o.total_amount.toFixed(2)}</td>
                                            <td className="p-4">
                                                <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-md ${o.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>{o.payment_status}</span>
                                            </td>
                                            <td className="p-4">
                                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 bg-gray-100 px-2 py-1 rounded-md">{o.delivery_status.replace('_', ' ')}</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default BuyerDashboard;
