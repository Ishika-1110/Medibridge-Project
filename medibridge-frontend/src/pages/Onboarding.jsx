import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Home, LogOut, MapPin, ShieldCheck } from 'lucide-react';

import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

const CATEGORY_OPTIONS = [
    { value: 'pharmacy', label: 'Pharmacy' },
    { value: 'hospital', label: 'Hospital' },
    { value: 'ngo', label: 'NGO' },
    { value: 'clinic', label: 'Clinic' },
    { value: 'medical support center', label: 'Medical Support Center' },
];

const LOCALITIES = [
    'Civil Lines',
    'Izzatnagar',
    'Rampur Garden',
    'Pilibhit Bypass Road',
    'Prem Nagar',
    'Subhash Nagar',
    'Rajendra Nagar',
    'Model Town',
    'Deen Dayal Puram',
    'Delapeer',
    'Cantt',
    'Rampur Road',
];

const STATUS_COPY = {
    pending: {
        title: 'Registration Pending',
        tone: 'bg-amber-50 border-amber-200 text-amber-800',
        description: 'Your Bareilly registration was received and is waiting for credibility checks.',
    },
    under_review: {
        title: 'Under Review',
        tone: 'bg-sky-50 border-sky-200 text-sky-800',
        description: 'A possible Bareilly match was found, but admin review is still required before map visibility.',
    },
    verified: {
        title: 'Verified',
        tone: 'bg-emerald-50 border-emerald-200 text-emerald-800',
        description: 'Your organization is verified and eligible for public map visibility.',
    },
    rejected: {
        title: 'Rejected',
        tone: 'bg-rose-50 border-rose-200 text-rose-800',
        description: 'The submission could not be validated for Bareilly or was rejected during review.',
    },
};

const Onboarding = () => {
    const navigate = useNavigate();
    const { logout, updateStatus, user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [statusPayload, setStatusPayload] = useState(null);
    const [formData, setFormData] = useState({
        entity_type: user?.role === 'seller' ? 'pharmacy' : 'ngo',
        organization_category: user?.role === 'seller' ? 'pharmacy' : 'ngo',
        organization_name: user?.name || '',
        organization_email: user?.email || '',
        locality: '',
        license_number: '',
        org_registration_number: '',
        registration_number: '',
        address: '',
        city: 'Bareilly',
        state: 'Uttar Pradesh',
        pincode: '',
        contact_number: '',
        website: '',
        description: '',
    });

    const fetchStatus = async () => {
        try {
            const { data } = await api.get('/onboarding/status');
            setStatusPayload(data.data);
            if (data.data.approval_status === 'approved') {
                updateStatus('approved');
                navigate('/dashboard');
            }
        } catch (err) {
            console.error('Failed to fetch onboarding status', err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStatus();
    }, []);

    const verificationStatus = statusPayload?.organization_profile?.verification_status || statusPayload?.approval_status;
    const statusCard = STATUS_COPY[verificationStatus];

    const isLicenseRequired = useMemo(
        () => ['pharmacy', 'hospital', 'clinic'].includes(formData.organization_category),
        [formData.organization_category]
    );

    const handleChange = (event) => {
        const { name, value } = event.target;
        const next = { ...formData, [name]: value };
        if (name === 'organization_category') {
            if (value === 'pharmacy') next.entity_type = 'pharmacy';
            else if (value === 'ngo' || value === 'medical support center') next.entity_type = 'ngo';
            else next.entity_type = 'hospital';
        }
        setFormData(next);
    };

    const handleLogout = async () => {
        await logout();
        navigate('/');
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const { data } = await api.post('/onboarding/submit', formData);
            setStatusPayload({
                approval_status: data.data.approval_status,
                organization_profile: {
                    verification_status: data.data.verification_status,
                    verification_notes: data.data.verification_notes,
                    matched_source_name: data.data.matched_source_name,
                    is_bareilly_validated: data.data.is_bareilly_validated,
                },
            });
        } catch (err) {
            setError(err.response?.data?.message || 'Registration failed. Please review the details and try again.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) {
        return <div className="flex-1 flex items-center justify-center text-sm text-gray-500">Loading registration status...</div>;
    }

    if (verificationStatus) {
        return (
            <div className="flex-1 bg-[#f6f7fb] p-6 sm:p-10 overflow-y-auto">
                <div className="mx-auto max-w-3xl space-y-6">
                    <div className="flex items-center justify-between">
                        <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600">
                            <ArrowLeft size={16} /> Back
                        </button>
                        <div className="flex items-center gap-4">
                            <button onClick={() => navigate('/')} className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600">
                                <Home size={16} /> Home
                            </button>
                            <button onClick={handleLogout} className="inline-flex items-center gap-2 text-sm font-semibold text-rose-600">
                                <LogOut size={16} /> Logout
                            </button>
                        </div>
                    </div>

                    <div className={`rounded-[28px] border p-8 shadow-sm ${statusCard?.tone || 'bg-white border-gray-200 text-gray-900'}`}>
                        <div className="flex items-start gap-4">
                            <ShieldCheck className="mt-1" size={28} />
                            <div className="space-y-3">
                                <h1 className="text-3xl font-black">{statusCard?.title || 'Registration Submitted'}</h1>
                                <p className="text-sm leading-6">{statusCard?.description}</p>
                                {statusPayload?.organization_profile?.verification_notes && (
                                    <p className="rounded-2xl bg-white/60 px-4 py-3 text-sm">
                                        {statusPayload.organization_profile.verification_notes}
                                    </p>
                                )}
                                {statusPayload?.organization_profile?.matched_source_name && (
                                    <p className="text-sm font-semibold">
                                        Trusted Bareilly match: {statusPayload.organization_profile.matched_source_name}
                                    </p>
                                )}
                            </div>
                        </div>
                    </div>

                    <button onClick={fetchStatus} className="rounded-full bg-primary px-5 py-3 text-sm font-bold text-white">
                        Refresh Verification Status
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex-1 bg-[#f6f7fb] p-6 sm:p-10 overflow-y-auto">
            <div className="mx-auto max-w-4xl space-y-6">
                <div className="flex items-center justify-between">
                    <button onClick={() => navigate(-1)} className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600">
                        <ArrowLeft size={16} /> Back
                    </button>
                    <div className="flex items-center gap-4">
                        <button onClick={() => navigate('/')} className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600">
                            <Home size={16} /> Home
                        </button>
                        <button onClick={handleLogout} className="inline-flex items-center gap-2 text-sm font-semibold text-rose-600">
                            <LogOut size={16} /> Logout
                        </button>
                    </div>
                </div>

                <div className="rounded-[32px] border border-sky-200 bg-gradient-to-r from-sky-50 to-indigo-50 p-8 shadow-sm">
                    <p className="text-[11px] font-black uppercase tracking-[0.28em] text-sky-700">Bareilly Verification Gate</p>
                    <h1 className="mt-3 text-3xl font-black text-gray-900">Register a Real Bareilly Healthcare or Support Organization</h1>
                    <p className="mt-3 max-w-3xl text-sm leading-6 text-gray-600">
                        Only real organizations based in Bareilly, Uttar Pradesh are eligible for public visibility. We validate locality, coordinates, and trusted organization matches before anything appears on the live map.
                    </p>
                </div>

                <div className="rounded-[28px] border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
                    <div className="flex items-start gap-3">
                        <AlertCircle className="mt-0.5" size={18} />
                        <div>
                            <p className="font-bold">Trust rule</p>
                            <p className="mt-1">Pending, under-review, suspicious, or outside-Bareilly registrations are never shown publicly on the map.</p>
                        </div>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="rounded-[32px] border border-gray-200 bg-white p-8 shadow-sm">
                    {error && <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

                    <div className="grid gap-6 md:grid-cols-2">
                        <label className="space-y-2">
                            <span className="text-sm font-bold text-gray-700">Organization Name</span>
                            <input name="organization_name" value={formData.organization_name} onChange={handleChange} required className="input-field" />
                        </label>
                        <label className="space-y-2">
                            <span className="text-sm font-bold text-gray-700">Organization Category</span>
                            <select name="organization_category" value={formData.organization_category} onChange={handleChange} className="input-field" required>
                                {CATEGORY_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                            </select>
                        </label>
                        <label className="space-y-2">
                            <span className="text-sm font-bold text-gray-700">Contact Email</span>
                            <input name="organization_email" type="email" value={formData.organization_email} onChange={handleChange} className="input-field" required />
                        </label>
                        <label className="space-y-2">
                            <span className="text-sm font-bold text-gray-700">Contact Number</span>
                            <input name="contact_number" value={formData.contact_number} onChange={handleChange} required className="input-field" />
                        </label>
                        <label className="space-y-2 md:col-span-2">
                            <span className="text-sm font-bold text-gray-700">Address</span>
                            <input name="address" value={formData.address} onChange={handleChange} required className="input-field" placeholder="Street, landmark, or institution address in Bareilly" />
                        </label>
                        <label className="space-y-2">
                            <span className="text-sm font-bold text-gray-700">Bareilly Locality</span>
                            <select name="locality" value={formData.locality} onChange={handleChange} className="input-field" required>
                                <option value="">Select locality</option>
                                {LOCALITIES.map((item) => <option key={item} value={item}>{item}</option>)}
                            </select>
                        </label>
                        <label className="space-y-2">
                            <span className="text-sm font-bold text-gray-700">Pincode</span>
                            <input name="pincode" value={formData.pincode} onChange={handleChange} required className="input-field" placeholder="243001" />
                        </label>
                        <label className="space-y-2">
                            <span className="text-sm font-bold text-gray-700">City</span>
                            <input name="city" value={formData.city} onChange={handleChange} required className="input-field bg-gray-50" />
                        </label>
                        <label className="space-y-2">
                            <span className="text-sm font-bold text-gray-700">State</span>
                            <input name="state" value={formData.state} onChange={handleChange} required className="input-field bg-gray-50" />
                        </label>
                        <label className="space-y-2">
                            <span className="text-sm font-bold text-gray-700">Website</span>
                            <input name="website" value={formData.website} onChange={handleChange} className="input-field" placeholder="Optional official website" />
                        </label>
                        <label className="space-y-2">
                            <span className="text-sm font-bold text-gray-700">Registration / License Number</span>
                            <input
                                name={isLicenseRequired ? 'license_number' : 'org_registration_number'}
                                value={isLicenseRequired ? formData.license_number : formData.org_registration_number}
                                onChange={handleChange}
                                required
                                className="input-field"
                                placeholder={isLicenseRequired ? 'Drug license / hospital license' : 'Trust / NGO registration number'}
                            />
                        </label>
                        <label className="space-y-2 md:col-span-2">
                            <span className="text-sm font-bold text-gray-700">Short Description</span>
                            <textarea name="description" value={formData.description} onChange={handleChange} rows={4} className="input-field" placeholder="Services, credibility details, and role in the Bareilly healthcare/support network" />
                        </label>
                    </div>

                    <div className="mt-6 rounded-[24px] bg-gray-50 p-4 text-sm text-gray-600">
                        <div className="flex items-center gap-2 font-bold text-gray-800">
                            <MapPin size={16} /> Verification behavior
                        </div>
                        <p className="mt-2">We geocode your registered address, validate Bareilly relevance, compare your name against a trusted local baseline, and send uncertain cases to admin review.</p>
                    </div>

                    <div className="mt-8">
                        <button type="submit" disabled={submitting} className="w-full rounded-full bg-primary px-5 py-3 text-sm font-black text-white disabled:opacity-60">
                            {submitting ? 'Submitting Bareilly registration...' : 'Submit for Bareilly Verification'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default Onboarding;
