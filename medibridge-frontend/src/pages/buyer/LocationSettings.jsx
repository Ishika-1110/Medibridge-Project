import React, { lazy, Suspense, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { mapsApi } from '../../api/maps';
import { useAuth } from '../../context/AuthContext';

const SellerDistanceMap = lazy(() => import('../../components/maps/SellerDistanceMap'));

const initialForm = { address: '', city: '', state: '', pincode: '', lat: '', lng: '' };

const LocationSettings = ({ mode = 'buyer' }) => {
    const { user } = useAuth();
    const [location, setLocation] = useState(null);
    const [form, setForm] = useState(initialForm);
    const [saving, setSaving] = useState(false);

    const loadLocation = async () => {
        try {
            const { data } = mode === 'buyer'
                ? await mapsApi.getBuyerLocation()
                : await mapsApi.getSellerLocation(user?.id);
            setLocation(data.data);
        } catch {
            setLocation(null);
        }
    };

    useEffect(() => { if (user?.id) loadLocation(); }, [mode, user?.id]);

    const saveCoordinates = async () => {
        setSaving(true);
        try {
            await mapsApi.updateMyLocation({ lat: Number(form.lat), lng: Number(form.lng) });
            toast.success('Coordinates updated successfully');
            setForm((value) => ({ ...value, lat: '', lng: '' }));
            loadLocation();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to update coordinates');
        } finally {
            setSaving(false);
        }
    };

    const geocodeAndSave = async () => {
        setSaving(true);
        try {
            await mapsApi.updateMyLocation({
                address: form.address,
                city: form.city,
                state: form.state,
                pincode: form.pincode,
            });
            toast.success('Location geocoded and saved');
            setForm(initialForm);
            loadLocation();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to geocode address');
        } finally {
            setSaving(false);
        }
    };

    const useBrowserLocation = () => {
        if (!navigator.geolocation) {
            toast.error('Browser geolocation is not supported here');
            return;
        }
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                setSaving(true);
                try {
                    await mapsApi.updateMyLocation({
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                    });
                    toast.success('Current location saved');
                    loadLocation();
                } catch (err) {
                    toast.error(err.response?.data?.message || 'Failed to save browser location');
                } finally {
                    setSaving(false);
                }
            },
            () => toast.error('Unable to read your current location'),
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    return (
        <div className="space-y-6">
            <div className="rounded-[32px] border border-gray-200 bg-white p-8 shadow-sm">
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">{mode} location</p>
                <h1 className="mt-2 text-3xl font-display font-bold text-gray-900">Manage your delivery coordinates</h1>
                <p className="mt-2 max-w-2xl text-sm text-gray-500">Set a precise location so MediBridge can calculate distances, surface nearby sellers, and improve seller selection during checkout.</p>
            </div>

            <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <div className="space-y-6">
                    <div className="rounded-[32px] border border-gray-200 bg-white p-6 shadow-sm">
                        <h2 className="text-xl font-bold text-gray-900">Current location</h2>
                        {location?.lat != null && location?.lng != null ? (
                            <div className="mt-4 space-y-4">
                                <p className="text-sm font-medium text-gray-600">{location.city}, {location.state}</p>
                                <Suspense fallback={<div className="h-64 animate-pulse rounded-[24px] bg-gray-100" />}>
                                    <SellerDistanceMap compact sellers={[]} buyerLocation={location} />
                                </Suspense>
                            </div>
                        ) : (
                            <div className="mt-4 rounded-[24px] bg-orange-50 p-5 text-sm font-medium text-orange-800">
                                No saved coordinates yet. Distances will stay unavailable until a location is set.
                            </div>
                        )}
                    </div>

                    <div className="rounded-[32px] border border-gray-200 bg-white p-6 shadow-sm">
                        <h2 className="text-xl font-bold text-gray-900">Manual coordinates</h2>
                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                            <input className="rounded-2xl border border-gray-200 px-4 py-3" placeholder="Latitude" value={form.lat} onChange={(e) => setForm({ ...form, lat: e.target.value })} />
                            <input className="rounded-2xl border border-gray-200 px-4 py-3" placeholder="Longitude" value={form.lng} onChange={(e) => setForm({ ...form, lng: e.target.value })} />
                        </div>
                        <button type="button" disabled={saving} onClick={saveCoordinates} className="mt-4 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-white">
                            Save Coordinates
                        </button>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="rounded-[32px] border border-gray-200 bg-white p-6 shadow-sm">
                        <h2 className="text-xl font-bold text-gray-900">Address-based geocoding</h2>
                        <div className="mt-4 grid gap-4">
                            <input className="rounded-2xl border border-gray-200 px-4 py-3" placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                            <div className="grid gap-4 md:grid-cols-2">
                                <input className="rounded-2xl border border-gray-200 px-4 py-3" placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                                <input className="rounded-2xl border border-gray-200 px-4 py-3" placeholder="State" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} />
                            </div>
                            <input className="rounded-2xl border border-gray-200 px-4 py-3" placeholder="Pincode" value={form.pincode} onChange={(e) => setForm({ ...form, pincode: e.target.value })} />
                        </div>
                        <button type="button" disabled={saving} onClick={geocodeAndSave} className="mt-4 rounded-full bg-secondary px-5 py-2.5 text-sm font-bold text-white">
                            Geocode & Save
                        </button>
                    </div>

                    <div className="rounded-[32px] border border-gray-200 bg-white p-6 shadow-sm">
                        <h2 className="text-xl font-bold text-gray-900">Browser geolocation</h2>
                        <p className="mt-2 text-sm text-gray-500">Use your device location to save coordinates directly.</p>
                        <button type="button" disabled={saving} onClick={useBrowserLocation} className="mt-4 rounded-full border border-blue-200 bg-blue-50 px-5 py-2.5 text-sm font-bold text-blue-700">
                            Use My Current Location
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LocationSettings;
