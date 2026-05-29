import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { adminApi } from '../../api/admin';

const PlatformOverviewMap = lazy(() => import('../../components/maps/PlatformOverviewMap'));

const AdminMapOverview = () => {
    const [loading, setLoading] = useState(true);
    const [mode, setMode] = useState('both');
    const [sellers, setSellers] = useState([]);
    const [buyers, setBuyers] = useState([]);
    const [allEntities, setAllEntities] = useState([]);

    const load = async () => {
        setLoading(true);
        try {
            const [sellerRes, buyerRes, entityRes] = await Promise.all([
                adminApi.getSellerMapData(),
                adminApi.getBuyerMapData(),
                adminApi.getAllEntities(),
            ]);
            setSellers(sellerRes.data.data || []);
            setBuyers(buyerRes.data.data || []);
            setAllEntities(entityRes.data.data || []);
        } catch {
            toast.error('Failed to load map overview');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { load(); }, []);

    const sellerMissing = useMemo(() => allEntities.filter((entity) => entity.user_role === 'seller' && (entity.lat == null || entity.lng == null)), [allEntities]);
    const buyerMissing = useMemo(() => allEntities.filter((entity) => entity.user_role === 'buyer' && (entity.lat == null || entity.lng == null)), [allEntities]);

    const geocodeEntity = async (entityId) => {
        try {
            await adminApi.geocodeEntities(entityId);
            toast.success('Geocode job completed');
            load();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to geocode entity');
        }
    };

    if (loading) return <div className="h-64 animate-pulse rounded-[32px] bg-white" />;

    return (
        <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-4">
                {[
                    ['Sellers on Map', sellers.length],
                    ['Buyers on Map', buyers.length],
                    ['Sellers Missing Location', sellerMissing.length],
                    ['Buyers Missing Location', buyerMissing.length],
                ].map(([label, value]) => (
                    <div key={label} className="rounded-[28px] border border-gray-200 bg-white p-5 shadow-sm">
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">{label}</p>
                        <p className="mt-2 text-3xl font-display font-bold text-gray-900">{value}</p>
                    </div>
                ))}
            </div>

            <div className="flex gap-3">
                {[
                    ['both', 'Show Both'],
                    ['sellers', 'Show Sellers'],
                    ['buyers', 'Show Buyers'],
                ].map(([value, label]) => (
                    <button key={value} type="button" onClick={() => setMode(value)} className={`rounded-full px-4 py-2 text-sm font-bold ${mode === value ? 'bg-primary text-white' : 'bg-white text-gray-600 border border-gray-200'}`}>
                        {label}
                    </button>
                ))}
            </div>

            <Suspense fallback={<div className="h-[30rem] animate-pulse rounded-[32px] bg-white" />}>
                <PlatformOverviewMap sellers={sellers} buyers={buyers} mode={mode} />
            </Suspense>

            <div className="grid gap-6 lg:grid-cols-2">
                {[['Sellers Missing Location', sellerMissing], ['Buyers Missing Location', buyerMissing]].map(([title, rows]) => (
                    <div key={title} className="rounded-[32px] border border-gray-200 bg-white p-6 shadow-sm">
                        <h2 className="text-xl font-bold text-gray-900">{title}</h2>
                        <div className="mt-4 space-y-3">
                            {rows.length ? rows.map((entity) => (
                                <div key={entity.id} className="flex items-center justify-between rounded-2xl bg-gray-50 px-4 py-3">
                                    <div>
                                        <p className="font-bold text-gray-900">{entity.user_name}</p>
                                        <p className="text-xs text-gray-500">{entity.city}, {entity.state}</p>
                                    </div>
                                    <button type="button" onClick={() => geocodeEntity(entity.id)} className="rounded-full bg-primary px-4 py-2 text-xs font-bold text-white">
                                        Geocode Now
                                    </button>
                                </div>
                            )) : <p className="text-sm text-gray-500">No missing locations in this group.</p>}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default AdminMapOverview;
