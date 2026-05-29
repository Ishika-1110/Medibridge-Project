import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../api/axios';
import { mapsApi } from '../../api/maps';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';
import { motion } from 'motion/react';
import { Activity, Package, ClipboardList, TrendingUp, AlertCircle, ShoppingBag, Truck, CheckCircle, XCircle } from 'lucide-react';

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

const ActionCard = ({ title, desc, to, icon: Icon, color = "bg-primary text-white hover:bg-secondary" }) => (
    <Link to={to} className="block group">
        <motion.div whileHover={{ scale: 1.02 }} className={`p-6 rounded-[24px] ${color} transition-all`}>
            <div className="flex items-center gap-4 mb-3">
                <div className="p-3 bg-white/20 rounded-xl">
                    <Icon size={20} />
                </div>
                <h3 className="font-bold font-display text-lg">{title}</h3>
            </div>
            <p className="text-sm opacity-90">{desc}</p>
        </motion.div>
    </Link>
);

const SellerDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    activeListings: 0,
    activeKits: 0,
    pendingDispatch: 0,
    delivered: 0,
    pendingReturns: 0,
    acceptedReturns: 0,
    rejectedReturns: 0,
  });
  const [locationStatus, setLocationStatus] = useState(null);

  useEffect(() => {
    const load = async () => {
      try {
        const [medsRes, kitsRes, delRes, retRes] = await Promise.all([
          api.get('/seller/medicines/'),
          api.get('/seller/kits/'),
          api.get('/seller/deliveries'),
          api.get('/seller/returns', { params: { page: 1, per_page: 200 } }),
        ]);
        const meds = medsRes.data.data || [];
        const kits = kitsRes.data.data?.kits || [];
        const deliveries = delRes.data.data?.items || [];
        const returns = retRes.data?.data?.items || [];

        setStats({
          activeListings: meds.filter((m) => m.verification_status === 'approved').length,
          activeKits: kits.filter((k) => k.verification_status === 'approved').length,
          pendingDispatch: deliveries.filter((d) => d.status === 'pending').length,
          delivered: deliveries.filter((d) => d.status === 'delivered').length,
          pendingReturns: returns.filter((r) => r.status === 'pending').length,
          acceptedReturns: returns.filter((r) => r.status === 'accepted').length,
          rejectedReturns: returns.filter((r) => r.status === 'rejected').length,
        });
        const locationRes = user?.id ? await mapsApi.getSellerLocation(user.id).catch(() => ({ data: { data: null } })) : { data: { data: null } };
        setLocationStatus(locationRes.data.data || null);
      } catch {
        toast.error('Failed to load seller dashboard stats');
      }
    };
    load();
  }, [user?.id]);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
        <div className={`rounded-[32px] border p-5 shadow-sm ${locationStatus?.lat != null ? 'border-emerald-200 bg-emerald-50' : 'border-orange-200 bg-orange-50'}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-500">Location Status</p>
                    <p className="mt-1 text-lg font-bold text-gray-900">
                        {locationStatus?.lat != null ? `Location set: ${locationStatus.city}, ${locationStatus.state}` : "Location not set — buyers won't see your distance in inventory"}
                    </p>
                </div>
                <Link to="/dashboard/seller/location" className="rounded-full bg-white px-4 py-2 text-sm font-bold text-primary shadow-sm">
                    {locationStatus?.lat != null ? 'Update Location' : 'Set Location'}
                </Link>
            </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <StatCard label="Active Listings" value={stats.activeListings} icon={Package} />
            <StatCard label="Active Kits" value={stats.activeKits} icon={Activity} color="text-teal-600 bg-teal-100" />
            <StatCard label="Pending Dispatch" value={stats.pendingDispatch} icon={Truck} color="text-amber-600 bg-amber-100" />
            <StatCard label="Total Delivered" value={stats.delivered} icon={CheckCircle} color="text-green-600 bg-green-100" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatCard label="Pending Returns" value={stats.pendingReturns} icon={AlertCircle} color="text-orange-600 bg-orange-100" />
            <StatCard label="Accepted Returns" value={stats.acceptedReturns} icon={CheckCircle} color="text-blue-600 bg-blue-100" />
            <StatCard label="Rejected Returns" value={stats.rejectedReturns} icon={XCircle} color="text-red-600 bg-red-100" />
        </div>

        <div className="bg-white rounded-[40px] p-8 card-shadow mt-8">
            <div className="mb-8 border-b border-gray-100 pb-4">
                <h2 className="text-2xl font-display font-bold text-gray-900">Quick Actions</h2>
                <p className="text-gray-500 mt-1">Manage your inventory, track outgoing deliveries, and process returns.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <ActionCard title="My Medicines" desc="View and manage current surplus listings" to="/dashboard/seller/medicines" icon={Package} />
                <ActionCard title="Add Medicine" desc="Create a new medicine listing" to="/dashboard/seller/medicines/new" icon={ClipboardList} color="bg-secondary text-white hover:bg-primary" />
                <ActionCard title="My Kits" desc="Manage active emergency kits" to="/dashboard/seller/kits" icon={Activity} />
                <ActionCard title="Add Kit" desc="Build a new customized emergency kit" to="/dashboard/seller/kits/new" icon={ClipboardList} color="bg-secondary text-white hover:bg-primary" />
                
                <ActionCard title="Inventory Hub" desc="Bulk check and manage entire inventory" to="/dashboard/seller/inventory" icon={TrendingUp} color="bg-gray-100 text-gray-800 hover:bg-gray-200" />
                <ActionCard title="Partner Map" desc="Locate hospitals and NGOs with route previews" to="/dashboard/seller/map" icon={Activity} color="bg-emerald-50 text-emerald-800 hover:bg-emerald-100" />
                <ActionCard title="Deliveries" desc="Track dispatched and pending orders" to="/dashboard/seller/deliveries" icon={Truck} color="bg-gray-100 text-gray-800 hover:bg-gray-200" />
                <ActionCard title="Handle Returns" desc="Process requested returns and disputes" to="/dashboard/seller/returns" icon={AlertCircle} color="bg-gray-100 text-gray-800 hover:bg-gray-200" />
                <ActionCard title="Sales Reports" desc="Export detailed analytics on demand" to="/dashboard/seller/reports" icon={Activity} color="bg-blue-50 text-blue-800 hover:bg-blue-100" />
                <ActionCard title="Seller Reputation" desc="Monitor Trust Score and buyer ratings" to="/dashboard/seller/ratings" icon={CheckCircle} color="bg-yellow-50 text-yellow-800 hover:bg-yellow-100" />
            </div>
        </div>
    </div>
  );
};

export default SellerDashboard;
