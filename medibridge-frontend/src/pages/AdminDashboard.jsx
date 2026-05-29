import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../api/admin';
import toast from 'react-hot-toast';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { motion } from 'motion/react';
import { Users, Building2, Package, Activity, AlertCircle, TrendingUp, CheckCircle, Truck, ShoppingBag, ShieldAlert, ClipboardList } from 'lucide-react';

const PlatformOverviewMap = lazy(() => import('../components/maps/PlatformOverviewMap'));

const StatCard = ({ label, value, icon: Icon, warn, danger, color = "text-primary bg-primary/10", to }) => {
    let finalColor = color;
    if (danger) finalColor = "text-red-600 bg-red-100";
    else if (warn) finalColor = "text-orange-600 bg-orange-100";

    const content = (
        <motion.div whileHover={{ y: -5 }} className="card-shadow bg-white rounded-[32px] p-6 flex flex-col gap-4 border-none h-full transition-all hover:shadow-lg">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${finalColor}`}>
                {Icon && <Icon size={24} />}
            </div>
            <div>
                <p className="text-sm text-gray-500 font-medium mb-1 font-display">{label}</p>
                <p className="text-3xl font-display font-bold text-gray-900">{value ?? 0}</p>
            </div>
        </motion.div>
    );

    return to ? <Link to={to} className="block h-full cursor-pointer">{content}</Link> : content;
};

const ActionCard = ({ label, to }) => (
    <Link to={to} className="block group">
        <motion.div whileHover={{ scale: 1.02 }} className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm transition-all hover:border-primary/30 hover:shadow-md">
            <p className="font-bold text-gray-900 group-hover:text-primary transition-colors">{label}</p>
        </motion.div>
    </Link>
);

const AdminDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('30d');
  const [overview, setOverview] = useState({});
  const [ordersOverTime, setOrdersOverTime] = useState([]);
  const [topMedicines, setTopMedicines] = useState([]);
  const [topSellers, setTopSellers] = useState([]);
  const [allocationStats, setAllocationStats] = useState({});
  const [sellerMapData, setSellerMapData] = useState([]);
  const [buyerMapData, setBuyerMapData] = useState([]);

  const fetchCore = async (selectedRange = range) => {
    setLoading(true);
    try {
      const [o, ord, meds, sellers, alloc] = await Promise.all([
        adminApi.getAnalyticsOverview(),
        adminApi.getOrdersOverTime(selectedRange),
        adminApi.getTopMedicines(),
        adminApi.getTopSellers(),
        adminApi.getAllocationStats(),
      ]);
      setOverview(o.data.data || {});
      setOrdersOverTime(ord.data.data || []);
      setTopMedicines(meds.data.data || []);
      setTopSellers(sellers.data.data || []);
      setAllocationStats(alloc.data.data || {});
      const [sellerMapRes, buyerMapRes] = await Promise.all([
        adminApi.getSellerMapData(),
        adminApi.getBuyerMapData(),
      ]);
      setSellerMapData(sellerMapRes.data.data || []);
      setBuyerMapData(buyerMapRes.data.data || []);
    } catch {
      toast.error('Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCore('30d');
  }, []);

  const onRange = async (r) => {
    setRange(r);
    fetchCore(r);
  };

  if (loading) {
    return <div className="flex-1 flex justify-center items-center h-full p-10"><div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-primary"></div></div>;
  }

  return (
    <div className="space-y-10 animate-in fade-in duration-500 pb-10">
        
        {/* Users Section */}
        <section>
          <h2 className="text-lg font-display font-bold text-gray-900 mb-4 px-2">Users & Partners</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <StatCard label="Total Users" value={overview.total_users} icon={Users} color="text-blue-600 bg-blue-100" to="/admin/entities" />
            <StatCard label="Total Sellers" value={overview.total_sellers} icon={Building2} to="/admin/entities" />
            <StatCard label="Total Buyers" value={overview.total_buyers} icon={Building2} color="text-teal-600 bg-teal-100" to="/admin/entities" />
            <StatCard label="Pending Approvals" value={overview.pending_approvals} warn={(overview.pending_approvals || 0) > 0} icon={AlertCircle} to="/admin/entities" />
          </div>
        </section>

        {/* Inventory Section */}
        <section>
          <h2 className="text-lg font-display font-bold text-gray-900 mb-4 px-2">Global Inventory</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <StatCard label="Active Medicines" value={overview.active_medicines_in_inventory} icon={Package} to="/admin/medicines" />
            <StatCard label="Active Kits" value={overview.active_kits_in_inventory} icon={Activity} color="text-teal-600 bg-teal-100" to="/admin/kits" />
            <StatCard label="Expired Flagged" value={overview.expired_medicines_flagged} danger={(overview.expired_medicines_flagged || 0) > 0} icon={ShieldAlert} to="/admin/medicines" />
            <StatCard label="Total Listed" value={(overview.total_medicines_listed || 0) + (overview.total_kits_created || 0)} icon={TrendingUp} color="text-green-600 bg-green-100" to="/admin/medicines" />
          </div>
        </section>

        {/* Orders Section */}
        <section>
          <h2 className="text-lg font-display font-bold text-gray-900 mb-4 px-2">Operations</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <StatCard label="Total Orders" value={overview.total_orders} icon={ShoppingBag} to="/admin/orders" />
            <StatCard label="Paid Orders" value={overview.paid_orders} icon={CheckCircle} color="text-green-600 bg-green-100" to="/admin/orders" />
            <StatCard label="COD Pending" value={overview.cod_pending_orders} warn={(overview.cod_pending_orders || 0) > 0} icon={AlertCircle} to="/admin/orders" />
            <StatCard label="Total Requests" value={overview.total_purchase_requests} icon={ClipboardList} to="/admin/requests" />
          </div>
        </section>

        {/* Deliveries */}
        <section>
          <h2 className="text-lg font-display font-bold text-gray-900 mb-4 px-2">Deliveries & Support</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <StatCard label="Total Deliveries" value={overview.total_deliveries} icon={Truck} color="text-blue-600 bg-blue-100" to="/admin/deliveries" />
            <StatCard label="Delivered" value={overview.delivered_count} icon={CheckCircle} color="text-green-600 bg-green-100" to="/admin/deliveries" />
            <StatCard label="Pending Dispatch" value={overview.pending_dispatch_count} warn={(overview.pending_dispatch_count || 0) > 0} icon={AlertCircle} to="/admin/deliveries" />
            <StatCard label="Emergency Triggers" value={overview.emergency_triggers_total} danger={(overview.emergency_triggers_total || 0) > 0} icon={ShieldAlert} to="/admin/deliveries" />
          </div>
        </section>

        <section className="bg-white rounded-[40px] p-8 card-shadow border border-gray-100 ml-2">
          <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
            <div>
              <h2 className="text-2xl font-display font-bold text-gray-900">Facility Location Map</h2>
              <p className="text-gray-500 mt-1">OpenStreetMap view of pharmacies, NGOs, hospitals, and connected buyers.</p>
            </div>
            <Link to="/admin/map" className="rounded-full bg-primary px-4 py-2 text-sm font-bold text-white">
              Open Full Map
            </Link>
          </div>
          <Suspense fallback={<div className="h-[32rem] animate-pulse rounded-[32px] bg-gray-100" />}>
            <PlatformOverviewMap sellers={sellerMapData} buyers={buyerMapData} mode="both" />
          </Suspense>
        </section>

        {/* Charts & Graphs */}
        <section className="bg-white rounded-[40px] p-8 card-shadow border border-gray-100 ml-2">
          <div className="flex justify-between items-center mb-8 border-b border-gray-100 pb-4">
            <h2 className="text-2xl font-display font-bold text-gray-900">Orders Over Time</h2>
            <div className="flex bg-gray-50 p-1 rounded-full border border-gray-200">
              {['7d', '30d', '90d'].map((r) => (
                <button 
                    key={r} 
                    onClick={() => onRange(r)} 
                    className={`px-6 py-2 rounded-full text-xs font-bold transition-all ${range === r ? 'bg-primary text-white shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
                >
                    {r.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <div className="h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={ordersOverTime}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#9ca3af', fontSize: 12}} dx={-10} />
                <Tooltip contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 10px 25px rgba(0,0,0,0.1)'}} />
                <Legend iconType="circle" wrapperStyle={{paddingTop: '20px'}} />
                <Line type="monotone" dataKey="order_count" stroke="#004D40" strokeWidth={4} dot={false} activeDot={{r: 8, strokeWidth: 0}} />
                <Line type="monotone" dataKey="revenue" stroke="#FF6F00" strokeWidth={4} dot={false} activeDot={{r: 8, strokeWidth: 0}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Tables */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-8 ml-2">
          <div className="bg-white rounded-[40px] p-8 card-shadow border border-gray-100 flex flex-col h-full">
            <h3 className="text-xl font-display font-bold text-gray-900 mb-6 border-b border-gray-100 pb-4">Top Medicines</h3>
            <div className="overflow-x-auto flex-1">
                <table className="w-full text-left">
                <thead className="bg-gray-50">
                    <tr><th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-widest rounded-tl-lg">Name</th><th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Qty Sold</th><th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-widest rounded-tr-lg">Orders</th></tr>
                </thead>
                <tbody>
                    {topMedicines.map((m) => (
                    <tr key={m.medicine_name} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                        <td className="p-4 font-bold text-gray-900">{m.medicine_name}</td>
                        <td className="p-4">{m.total_quantity_sold}</td>
                        <td className="p-4">
                            <span className="bg-primary/10 text-primary font-bold px-3 py-1 rounded-full text-xs">{m.total_orders}</span>
                        </td>
                    </tr>
                    ))}
                </tbody>
                </table>
            </div>
          </div>
          
          <div className="bg-white rounded-[40px] p-8 card-shadow border border-gray-100 flex flex-col h-full">
            <h3 className="text-xl font-display font-bold text-gray-900 mb-6 border-b border-gray-100 pb-4">Top Sellers</h3>
            <div className="overflow-x-auto flex-1">
                <table className="w-full text-left">
                <thead className="bg-gray-50">
                    <tr><th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-widest rounded-tl-lg">Seller</th><th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-widest">Type</th><th className="p-4 text-xs font-bold text-gray-400 uppercase tracking-widest rounded-tr-lg">Orders</th></tr>
                </thead>
                <tbody>
                    {topSellers.map((s) => (
                    <tr key={`${s.seller_name}-${s.city}`} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                        <td className="p-4 font-bold text-gray-900 truncate max-w-[150px]">{s.seller_name}</td>
                        <td className="p-4"><span className="text-[10px] uppercase tracking-widest font-black text-gray-500 bg-gray-100 px-2 py-1 rounded-md">{s.entity_type}</span></td>
                        <td className="p-4 text-primary font-bold">{s.total_orders}</td>
                    </tr>
                    ))}
                </tbody>
                </table>
            </div>
          </div>
        </section>

        {/* Management Links */}
        <section className="bg-gray-100 rounded-[40px] p-8 border border-gray-200 ml-2 mt-8">
            <h2 className="text-xl font-display font-bold text-gray-900 mb-6">Management Modules</h2>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
                ['/admin/entities', 'Entities'],
                ['/admin/requests', 'Purchase Reqs'],
                ['/admin/orders', 'Global Orders'],
                ['/admin/deliveries', 'Logistics'],
                ['/admin/returns', 'Returns Dept'],
                ['/admin/refunds', 'Refund Processing'],
                ['/admin/allocation-rules', 'AI Allocation'],
                ['/admin/chatbot-logs', 'Bot Telemetry'],
                ['/admin/audit-logs', 'Security Audit'],
                ['/admin/ratings', 'Seller Ratings'],
                ['/admin/reports', 'Platform Reports'],
                ['/admin/map', 'Map Overview'],
            ].map(([to, label]) => (
                <ActionCard key={to} to={to} label={label} />
            ))}
            </div>
        </section>
    </div>
  );
};

export default AdminDashboard;
