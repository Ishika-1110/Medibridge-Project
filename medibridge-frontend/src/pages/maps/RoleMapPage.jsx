import React, { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { LocateFixed, MapPinned, RefreshCcw, Route, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react';

import { mapsApi } from '../../api/maps';
import { useAuth } from '../../context/AuthContext';

const EntityNetworkMap = lazy(() => import('../../components/maps/EntityNetworkMap'));

const PAGE_COPY = {
    buyer: {
        heading: 'Bareilly Buyer Support Map',
        description: 'See your location, verified sellers, and trusted Bareilly healthcare/support points only.',
    },
    seller: {
        heading: 'Bareilly Seller Support Network',
        description: 'Connect your location to verified NGOs, hospitals, clinics, and support centers around Bareilly.',
    },
    admin: {
        heading: 'Admin Real-Time Bareilly Map',
        description: 'Monitor pending, under-review, verified, and rejected organization submissions with live status-aware visibility.',
    },
};

const RADIUS_OPTIONS = ['all', '1', '5', '10', '20'];

const RoleMapPage = ({ role = 'buyer' }) => {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [entities, setEntities] = useState([]);
    const [currentEntity, setCurrentEntity] = useState(null);
    const [selectedEntity, setSelectedEntity] = useState(null);
    const [sourceEntity, setSourceEntity] = useState(null);
    const [routeData, setRouteData] = useState(null);
    const [query, setQuery] = useState('');
    const [scope, setScope] = useState(role === 'admin' ? 'organizations' : '');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [statusFilter, setStatusFilter] = useState(role === 'admin' ? 'all' : 'verified');
    const [radiusFilter, setRadiusFilter] = useState('all');

    const loadEntities = async ({ silent = false } = {}) => {
        if (!silent) setLoading(true);
        else setRefreshing(true);
        try {
            const params = role === 'admin'
                ? {
                    scope,
                    ...(statusFilter !== 'all' ? { verification_status: statusFilter } : {}),
                    ...(categoryFilter !== 'all' ? { category: categoryFilter } : {}),
                }
                : undefined;
            const { data } = await mapsApi.getEntities(params);
            const nextCurrent = data.data.current_entity || null;
            const nextEntities = data.data.entities || [];

            setCurrentEntity(nextCurrent);
            setEntities(nextEntities);
            setSelectedEntity((prev) => nextEntities.find((item) => item.user_id === prev?.user_id) || nextEntities[0] || null);
            setSourceEntity((prev) => {
                if (role !== 'admin') return nextCurrent;
                return nextEntities.find((item) => item.user_id === prev?.user_id) || nextEntities[0] || null;
            });
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to load map entities');
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };

    useEffect(() => {
        loadEntities();
    }, [scope, statusFilter, categoryFilter]);

    useEffect(() => {
        const destinationId = selectedEntity?.user_id;
        const sourceUserId = role === 'admin' ? sourceEntity?.user_id : currentEntity?.user_id;
        if (!destinationId || !sourceUserId || sourceUserId === destinationId) {
            setRouteData(null);
            return;
        }

        let cancelled = false;
        mapsApi.getRoute({
            destination_user_id: destinationId,
            ...(role === 'admin' ? { source_user_id: sourceUserId } : {}),
        })
            .then(({ data }) => {
                if (!cancelled) setRouteData(data.data);
            })
            .catch(() => {
                if (!cancelled) setRouteData(null);
            });

        return () => { cancelled = true; };
    }, [selectedEntity?.user_id, sourceEntity?.user_id, role, currentEntity?.user_id]);

    useEffect(() => {
        if (!user) return undefined;
        const stream = new EventSource(mapsApi.streamUrl());
        const reload = () => loadEntities({ silent: true });
        const events = [
            'organization_submitted',
            'organization_under_review',
            'organization_verified',
            'organization_rejected',
            'organization_location_updated',
            'organization_status_changed',
            'entity_approved',
            'location_updated',
        ];
        events.forEach((eventName) => stream.addEventListener(eventName, reload));
        stream.onmessage = reload;
        stream.onerror = () => stream.close();
        return () => stream.close();
    }, [user?.id, scope, statusFilter, categoryFilter]);

    const visibleCategories = useMemo(
        () => Array.from(new Set(entities.map((entity) => entity.organization_category || entity.entity_type).filter(Boolean))),
        [entities]
    );

    const filteredEntities = useMemo(() => {
        const term = query.trim().toLowerCase();
        return entities.filter((entity) => {
            const category = entity.organization_category || entity.entity_type;
            const verificationStatus = entity.verification_status || entity.approval_status;
            const matchesQuery = !term || [
                entity.name,
                entity.organization_name,
                category,
                verificationStatus,
                entity.city,
                entity.state,
                entity.locality,
                entity.address,
            ]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(term));
            const matchesCategory = categoryFilter === 'all' || category === categoryFilter;
            const matchesStatus = role !== 'admin' || statusFilter === 'all' || verificationStatus === statusFilter;
            const matchesRadius = radiusFilter === 'all' || entity.distance_km == null || entity.distance_km <= Number(radiusFilter);
            return matchesQuery && matchesCategory && matchesStatus && matchesRadius;
        });
    }, [entities, query, categoryFilter, statusFilter, radiusFilter, role]);

    if (loading) return <div className="h-64 animate-pulse rounded-[32px] bg-white" />;

    const copy = PAGE_COPY[role];
    const activeSource = role === 'admin' ? sourceEntity : currentEntity;

    return (
        <div className="space-y-6">
            <div className="rounded-[32px] border border-gray-200 bg-white p-8 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <p className="text-[11px] font-black uppercase tracking-[0.28em] text-gray-400">Verified Bareilly Map</p>
                        <h1 className="mt-3 text-3xl font-black text-gray-900">{copy.heading}</h1>
                        <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-500">{copy.description}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        {role === 'admin' && (
                            <select value={scope} onChange={(event) => setScope(event.target.value)} className="rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-700">
                                <option value="organizations">Organizations Only</option>
                                <option value="all">All Buyers & Sellers</option>
                            </select>
                        )}
                        <button type="button" onClick={() => loadEntities({ silent: true })} className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-bold text-gray-700">
                            <RefreshCcw size={16} className={refreshing ? 'animate-spin' : ''} />
                            Refresh
                        </button>
                    </div>
                </div>
            </div>

            <div className="grid gap-6 xl:grid-cols-[1.55fr_0.85fr]">
                <div className="space-y-4">
                    <div className="rounded-[28px] border border-gray-200 bg-white p-4 shadow-sm">
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="relative min-w-[16rem] flex-1">
                                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, locality, category, address" className="w-full rounded-full border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm outline-none" />
                            </div>
                            {query && (
                                <button type="button" onClick={() => setQuery('')} className="rounded-full border border-gray-200 px-4 py-2 text-sm font-bold text-gray-600">
                                    <X size={16} />
                                </button>
                            )}
                        </div>
                        <div className="mt-4 flex flex-wrap items-center gap-2">
                            <div className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-1.5 text-[11px] font-black uppercase tracking-widest text-gray-500">
                                <SlidersHorizontal size={12} />
                                Filters
                            </div>
                            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-700">
                                <option value="all">All categories</option>
                                {visibleCategories.map((item) => <option key={item} value={item}>{item}</option>)}
                            </select>
                            <select value={radiusFilter} onChange={(event) => setRadiusFilter(event.target.value)} className="rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-700">
                                {RADIUS_OPTIONS.map((item) => <option key={item} value={item}>{item === 'all' ? 'All radius' : `${item} km`}</option>)}
                            </select>
                            {role === 'admin' && (
                                <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-full border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-700">
                                    <option value="all">All statuses</option>
                                    <option value="pending">Pending</option>
                                    <option value="under_review">Under Review</option>
                                    <option value="verified">Verified</option>
                                    <option value="rejected">Rejected</option>
                                </select>
                            )}
                        </div>
                    </div>

                    <Suspense fallback={<div className="h-[38rem] animate-pulse rounded-[32px] bg-white" />}>
                        <EntityNetworkMap
                            currentEntity={currentEntity}
                            entities={filteredEntities}
                            selectedEntity={selectedEntity}
                            sourceEntity={activeSource}
                            onSelect={setSelectedEntity}
                            onRouteRequest={setSelectedEntity}
                            routeData={routeData}
                            isAdmin={role === 'admin'}
                        />
                    </Suspense>
                </div>

                <div className="space-y-4">
                    <div className="rounded-[32px] border border-gray-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center gap-2">
                            <LocateFixed size={18} className="text-primary" />
                            <h2 className="text-lg font-bold text-gray-900">{role === 'admin' ? 'Selected Source' : 'Your Bareilly Base Point'}</h2>
                        </div>
                        {role === 'admin' && filteredEntities.length > 0 && (
                            <select value={sourceEntity?.user_id || ''} onChange={(event) => setSourceEntity(filteredEntities.find((item) => item.user_id === Number(event.target.value)) || null)} className="mt-4 w-full rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-medium text-gray-700">
                                {filteredEntities.map((entity) => (
                                    <option key={entity.user_id} value={entity.user_id}>
                                        {(entity.organization_name || entity.name)} - {(entity.organization_category || entity.entity_type)} - {entity.city}
                                    </option>
                                ))}
                            </select>
                        )}
                        {activeSource ? (
                            <div className="mt-4 space-y-2 text-sm">
                                <p className="font-bold text-gray-900">{activeSource.organization_name || activeSource.name}</p>
                                <p className="capitalize text-gray-500">{activeSource.role} - {activeSource.organization_category || activeSource.entity_type}</p>
                                <p className="text-gray-500">{activeSource.address}, {activeSource.locality || activeSource.city}, {activeSource.state}</p>
                                <p className="text-gray-500">Contact: {activeSource.contact_number || 'Unavailable'}</p>
                            </div>
                        ) : (
                            <p className="mt-4 text-sm text-gray-500">No source location is available yet.</p>
                        )}
                    </div>

                    <div className="rounded-[32px] border border-gray-200 bg-white p-5 shadow-sm">
                        <div className="flex items-center gap-2">
                            <Route size={18} className="text-primary" />
                            <h2 className="text-lg font-bold text-gray-900">Route Summary</h2>
                        </div>
                        {selectedEntity ? (
                            <div className="mt-4 space-y-3 text-sm">
                                <div>
                                    <p className="font-bold text-gray-900">{selectedEntity.organization_name || selectedEntity.name}</p>
                                    <p className="capitalize text-gray-500">{selectedEntity.role} - {selectedEntity.organization_category || selectedEntity.entity_type}</p>
                                </div>
                                <p className="text-gray-500">{selectedEntity.address}, {selectedEntity.locality || selectedEntity.city}, {selectedEntity.state}</p>
                                <p className="text-gray-500">Contact: {selectedEntity.contact_number || 'Unavailable'}</p>
                                <div className="grid grid-cols-2 gap-3 rounded-[24px] bg-gray-50 p-4">
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Distance</p>
                                        <p className="font-bold text-gray-900">{routeData?.distance_km ?? selectedEntity.distance_km ?? 'N/A'} km</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Travel Time</p>
                                        <p className="font-bold text-gray-900">{routeData?.duration_minutes != null ? `${routeData.duration_minutes} min` : 'N/A'}</p>
                                    </div>
                                </div>
                                {selectedEntity.verification_status && (
                                    <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-black uppercase tracking-widest text-emerald-700">
                                        <ShieldCheck size={13} />
                                        {selectedEntity.verification_status}
                                    </div>
                                )}
                                <div className="flex gap-2">
                                    <button type="button" onClick={() => setSelectedEntity(selectedEntity)} className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-xs font-bold text-white">
                                        <MapPinned size={14} />
                                        Show Route On Map
                                    </button>
                                    <button type="button" onClick={() => setRouteData(null)} className="rounded-full border border-gray-200 px-4 py-2 text-xs font-bold text-gray-700">
                                        Clear Route
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <p className="mt-4 text-sm text-gray-500">Select a verified location to view route details.</p>
                        )}
                    </div>

                    <div className="rounded-[32px] border border-gray-200 bg-white p-5 shadow-sm">
                        <h2 className="text-lg font-bold text-gray-900">Visible Points</h2>
                        <div className="mt-4 max-h-[30rem] space-y-3 overflow-y-auto">
                            {filteredEntities.length ? filteredEntities.map((entity) => (
                                <div key={`${entity.user_id}-${entity.organization_category || entity.entity_type}`} className={`rounded-[24px] border p-4 transition-all ${selectedEntity?.user_id === entity.user_id ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-primary/30'}`}>
                                    <p className="font-bold text-gray-900">{entity.organization_name || entity.name}</p>
                                    <p className="text-xs capitalize text-gray-500">{entity.role} - {entity.organization_category || entity.entity_type}</p>
                                    <p className="mt-2 text-xs text-gray-500">{entity.address}</p>
                                    <p className="mt-1 text-xs text-gray-500">{entity.locality || entity.city}, {entity.state}</p>
                                    <p className="mt-1 text-xs text-gray-500">Contact: {entity.contact_number || 'Unavailable'}</p>
                                    {entity.distance_km != null && <p className="mt-2 text-xs font-bold text-primary">{entity.distance_km} km away</p>}
                                    {role === 'admin' && (
                                        <p className="mt-1 text-[11px] font-black uppercase tracking-widest text-gray-500">Status: {entity.verification_status || entity.approval_status}</p>
                                    )}
                                    <div className="mt-3 flex gap-2">
                                        <button type="button" onClick={() => setSelectedEntity(entity)} className="rounded-full border border-gray-200 px-3 py-1.5 text-[11px] font-bold text-gray-700">
                                            View
                                        </button>
                                        <button type="button" onClick={() => setSelectedEntity(entity)} className="rounded-full bg-primary px-3 py-1.5 text-[11px] font-bold text-white">
                                            Show Route
                                        </button>
                                    </div>
                                </div>
                            )) : <p className="text-sm text-gray-500">No verified Bareilly points matched this filter.</p>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RoleMapPage;
