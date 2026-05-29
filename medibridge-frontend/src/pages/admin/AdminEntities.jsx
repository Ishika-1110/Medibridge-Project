import React, { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import { CheckCircle2, Clock3, Search, ShieldAlert, XCircle } from 'lucide-react';

import { adminApi } from '../../api/admin';

const STATUS_TABS = ['pending', 'under_review', 'verified', 'rejected', 'all'];
const CATEGORY_FILTERS = ['all', 'ngo', 'pharmacy', 'hospital', 'clinic', 'medical support center'];

const badgeClass = (status) => {
    if (status === 'verified') return 'bg-emerald-100 text-emerald-700';
    if (status === 'under_review') return 'bg-sky-100 text-sky-700';
    if (status === 'rejected') return 'bg-rose-100 text-rose-700';
    return 'bg-amber-100 text-amber-700';
};

const AdminEntities = () => {
    const [organizations, setOrganizations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState('pending');
    const [category, setCategory] = useState('all');
    const [search, setSearch] = useState('');
    const [savingId, setSavingId] = useState(null);

    const loadOrganizations = async () => {
        setLoading(true);
        try {
            const params = {};
            if (tab !== 'all') params.verification_status = tab;
            if (category !== 'all') params.category = category;
            const { data } = await adminApi.getOrganizations(params);
            setOrganizations(data.data || []);
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to load organizations');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadOrganizations();
    }, [tab, category]);

    const filteredOrganizations = useMemo(() => {
        const term = search.trim().toLowerCase();
        if (!term) return organizations;
        return organizations.filter((entity) =>
            [
                entity.user_name,
                entity.user_email,
                entity.address,
                entity.city,
                entity.state,
                entity.organization_profile?.organization_name,
                entity.organization_profile?.organization_category,
                entity.organization_profile?.locality,
            ]
                .filter(Boolean)
                .some((value) => String(value).toLowerCase().includes(term))
        );
    }, [organizations, search]);

    const updateStatus = async (entity, action) => {
        setSavingId(entity.id);
        try {
            if (action === 'verified') {
                await adminApi.verifyOrganization(entity.id, { review_notes: 'Verified by admin from Bareilly organization review dashboard.' });
            } else if (action === 'under_review') {
                await adminApi.reviewOrganization(entity.id, { review_notes: 'Needs manual document/location review.' });
            } else {
                await adminApi.rejectOrganization(entity.id, { review_notes: 'Rejected by admin due to trust or location mismatch.' });
            }
            toast.success(`Organization marked as ${action.replace('_', ' ')}`);
            loadOrganizations();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Status update failed');
        } finally {
            setSavingId(null);
        }
    };

    return (
        <div className="flex-1 bg-[#f6f7fb] p-6 sm:p-10 overflow-y-auto">
            <div className="mx-auto max-w-7xl space-y-6">
                <div className="rounded-[32px] border border-gray-200 bg-white p-8 shadow-sm">
                    <p className="text-[11px] font-black uppercase tracking-[0.28em] text-gray-400">Verification Dashboard</p>
                    <h1 className="mt-3 text-3xl font-black text-gray-900">Bareilly Organization Review</h1>
                    <p className="mt-2 max-w-3xl text-sm text-gray-500">
                        Review only real Bareilly organizations, keep suspicious submissions off the public map, and approve trusted support points into the live network.
                    </p>
                </div>

                <div className="grid gap-4 md:grid-cols-4">
                    {STATUS_TABS.map((item) => (
                        <button
                            key={item}
                            type="button"
                            onClick={() => setTab(item)}
                            className={`rounded-[24px] border p-4 text-left ${tab === item ? 'border-primary bg-primary/5' : 'border-gray-200 bg-white'}`}
                        >
                            <p className="text-xs font-black uppercase tracking-widest text-gray-400">{item.replace('_', ' ')}</p>
                            <p className="mt-2 text-2xl font-black text-gray-900">
                                {item === 'all'
                                    ? organizations.length
                                    : organizations.filter((entity) => entity.organization_profile?.verification_status === item).length}
                            </p>
                        </button>
                    ))}
                </div>

                <div className="rounded-[28px] border border-gray-200 bg-white p-5 shadow-sm">
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="relative min-w-[16rem] flex-1">
                            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                            <input
                                value={search}
                                onChange={(event) => setSearch(event.target.value)}
                                placeholder="Search organization name, locality, address, email"
                                className="w-full rounded-full border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-4 text-sm outline-none"
                            />
                        </div>
                        <select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-full border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700">
                            {CATEGORY_FILTERS.map((item) => <option key={item} value={item}>{item === 'all' ? 'All categories' : item}</option>)}
                        </select>
                    </div>
                </div>

                <div className="rounded-[28px] border border-gray-200 bg-white shadow-sm">
                    {loading ? (
                        <div className="p-8 text-sm text-gray-500">Loading Bareilly organization submissions...</div>
                    ) : filteredOrganizations.length === 0 ? (
                        <div className="p-8 text-sm text-gray-500">No organizations found for this filter.</div>
                    ) : (
                        <div className="divide-y divide-gray-100">
                            {filteredOrganizations.map((entity) => {
                                const profile = entity.organization_profile || {};
                                return (
                                    <div key={entity.id} className="grid gap-5 p-6 lg:grid-cols-[1.5fr_1fr_0.9fr]">
                                        <div className="space-y-3">
                                            <div className="flex flex-wrap items-center gap-3">
                                                <h2 className="text-lg font-black text-gray-900">{profile.organization_name || entity.user_name}</h2>
                                                <span className={`rounded-full px-3 py-1 text-[11px] font-black uppercase tracking-widest ${badgeClass(profile.verification_status)}`}>
                                                    {profile.verification_status || entity.approval_status}
                                                </span>
                                                <span className="rounded-full bg-gray-100 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-gray-600">
                                                    {profile.organization_category || entity.entity_type}
                                                </span>
                                            </div>
                                            <div className="grid gap-2 text-sm text-gray-600">
                                                <p><span className="font-bold text-gray-800">Applicant:</span> {entity.user_name} ({entity.user_email})</p>
                                                <p><span className="font-bold text-gray-800">Address:</span> {entity.address}, {profile.locality || 'Locality N/A'}, {entity.city}, {entity.state} {entity.pincode}</p>
                                                <p><span className="font-bold text-gray-800">Contact:</span> {entity.contact_number || 'N/A'}</p>
                                                <p><span className="font-bold text-gray-800">Website:</span> {profile.website || 'N/A'}</p>
                                                <p><span className="font-bold text-gray-800">Registration:</span> {profile.registration_number || entity.org_registration_number || entity.license_number || 'N/A'}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-3 rounded-[24px] bg-gray-50 p-4 text-sm">
                                            <p className="font-bold text-gray-900">Verification intelligence</p>
                                            <p className="text-gray-600"><span className="font-semibold text-gray-800">Source:</span> {profile.verification_source || 'manual_review'}</p>
                                            <p className="text-gray-600"><span className="font-semibold text-gray-800">Matched source:</span> {profile.matched_source_name || 'No trusted match yet'}</p>
                                            <p className="text-gray-600"><span className="font-semibold text-gray-800">Bareilly validated:</span> {profile.is_bareilly_validated ? 'Yes' : 'No'}</p>
                                            <p className="text-gray-600"><span className="font-semibold text-gray-800">Coordinates:</span> {entity.lat != null && entity.lng != null ? `${entity.lat}, ${entity.lng}` : 'Unavailable'}</p>
                                            <p className="text-gray-600"><span className="font-semibold text-gray-800">Notes:</span> {profile.verification_notes || 'No notes'}</p>
                                        </div>

                                        <div className="space-y-3">
                                            <button
                                                type="button"
                                                disabled={savingId === entity.id}
                                                onClick={() => updateStatus(entity, 'verified')}
                                                className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-600 px-4 py-3 text-sm font-black text-white disabled:opacity-60"
                                            >
                                                <CheckCircle2 size={16} /> Verify & Publish
                                            </button>
                                            <button
                                                type="button"
                                                disabled={savingId === entity.id}
                                                onClick={() => updateStatus(entity, 'under_review')}
                                                className="flex w-full items-center justify-center gap-2 rounded-full bg-sky-600 px-4 py-3 text-sm font-black text-white disabled:opacity-60"
                                            >
                                                <Clock3 size={16} /> Mark Under Review
                                            </button>
                                            <button
                                                type="button"
                                                disabled={savingId === entity.id}
                                                onClick={() => updateStatus(entity, 'rejected')}
                                                className="flex w-full items-center justify-center gap-2 rounded-full bg-rose-600 px-4 py-3 text-sm font-black text-white disabled:opacity-60"
                                            >
                                                <XCircle size={16} /> Reject
                                            </button>
                                            {!profile.is_bareilly_validated && (
                                                <div className="rounded-[22px] border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                                                    <div className="flex items-start gap-2">
                                                        <ShieldAlert size={14} className="mt-0.5" />
                                                        <p>Outside-Bareilly or weak-location submissions should stay hidden until corrected.</p>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AdminEntities;
