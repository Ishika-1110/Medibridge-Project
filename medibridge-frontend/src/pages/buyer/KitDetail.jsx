import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { kitInventoryApi } from '../../api/kitInventory';
import { buyerApi } from '../../api/buyer';
import { mapsApi } from '../../api/maps';
import KitTypeBadge from '../../components/KitTypeBadge';
import KitItemsTable from '../../components/KitItemsTable';
import QuantitySelector from '../../components/QuantitySelector';
import AllocationSummary from '../../components/AllocationSummary';
import AllocationResultModal from '../../components/AllocationResultModal';
import TrustLevelBadge from '../../components/TrustLevelBadge';

const SellerDistanceMap = lazy(() => import('../../components/maps/SellerDistanceMap'));
const NearestSellerCard = lazy(() => import('../../components/NearestSellerCard'));

const KitDetail = () => {
    const { id } = useParams();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [quantity, setQuantity] = useState(1);
    const [buyerNotes, setBuyerNotes] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [modalResult, setModalResult] = useState(null);
    const [modalOpen, setModalOpen] = useState(false);
    const [buyerLocation, setBuyerLocation] = useState(null);
    const [nearestSellers, setNearestSellers] = useState([]);

    const fetchDetail = async () => {
        try {
            const locationRes = await mapsApi.getBuyerLocation().catch(() => ({ data: { data: null } }));
            const coords = locationRes.data?.data || null;
            setBuyerLocation(coords);
            const params = coords?.lat != null && coords?.lng != null ? { buyer_lat: coords.lat, buyer_lng: coords.lng } : undefined;
            const res = await kitInventoryApi.getKitDetail(id, params);
            setData(res.data.data);
            if (coords?.lat != null && coords?.lng != null) {
                const sellersRes = await mapsApi.getNearestSellers({
                    item_type: 'kit',
                    item_id: res.data.data.kit_id,
                    buyer_lat: coords.lat,
                    buyer_lng: coords.lng,
                });
                setNearestSellers(sellersRes.data.data?.sellers || res.data.data.nearest_sellers || []);
            } else {
                setNearestSellers(res.data.data.nearest_sellers || []);
            }
        } catch {
            toast.error('Failed to load kit details.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchDetail(); }, [id]);

    const handleSubmitRequest = async () => {
        if (!data) return;
        setSubmitting(true);
        try {
            const res = await buyerApi.createRequest({
                item_type: 'kit',
                item_id: data.kit_id,
                quantity_requested: quantity,
                buyer_notes: buyerNotes.trim()
            });
            const result = res.data.data;
            setModalResult(result);
            setModalOpen(true);
            if (result.status === 'approved') {
                await fetchDetail(); // refresh stock & stats
                setBuyerNotes('');
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to submit request.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="p-32 text-center animate-pulse text-gray-400 font-bold uppercase tracking-widest">Loading kit details...</div>;
    if (!data) return (
        <div className="p-32 text-center">
            <h2 className="text-2xl font-bold text-gray-800">Kit not found</h2>
            <Link to="/dashboard/buyer/kits" className="text-primary-600 font-bold mt-4 block">← Back to Kit Inventory</Link>
        </div>
    );

    const isOutOfStock = data.available_kits === 0;

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-4xl mx-auto space-y-6">
                <Link to="/dashboard/buyer/kits" className="text-sm font-bold text-gray-500 uppercase tracking-widest hover:text-primary-600">
                    &larr; Back to Kit Inventory
                </Link>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="grid grid-cols-1 md:grid-cols-3">
                        {/* Info */}
                        <div className="col-span-2 p-8 border-b md:border-b-0 md:border-r border-gray-100">
                            <KitTypeBadge kitType={data.kit_type} />
                            <h1 className="text-4xl font-extrabold text-gray-900 mt-3 leading-tight">{data.kit_name}</h1>
                            {data.description && <p className="text-gray-500 mt-2 text-lg">{data.description}</p>}

                            <div className="mt-8">
                                <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-3 border-b border-gray-100 pb-2">
                                    Medicines in this Kit
                                </h3>
                                <KitItemsTable items={data.items || []} />
                            </div>

                            <div className="mt-6 bg-emerald-50 border border-emerald-100 rounded-lg p-4 flex items-start">
                                <svg className="w-5 h-5 text-emerald-600 mr-2 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <div>
                                    <p className="text-emerald-900 font-bold text-sm">Admin Verified Kit</p>
                                    <p className="text-emerald-700 text-xs mt-1">All medicines are confirmed sealed, unexpired, and from a licensed seller.</p>
                                </div>
                            </div>
                        </div>

                        {/* Purchase Sidebar */}
                        <div className="col-span-1 bg-gray-50 p-6 flex flex-col justify-between overflow-y-auto max-h-[800px]">
                            <div className="space-y-5">
                                <div>
                                    <p className="text-[10px] uppercase font-black tracking-widest text-gray-400 mb-1">Price per Kit</p>
                                    <p className="text-4xl font-black text-primary-700">₹{data.listed_price}</p>
                                </div>
                                <div className="bg-white rounded border border-gray-200 p-4 shadow-sm">
                                    <p className="text-[10px] uppercase font-black tracking-widest text-gray-400 mb-1">Available Stock</p>
                                    <p className="text-2xl font-bold text-gray-900">{data.available_kits} <span className="text-sm text-gray-500">kits</span></p>
                                </div>

                                {/* NEW: Allocation Summary */}
                                <AllocationSummary item={data} rule={data.allocation_rule} usage={data.usage_stats} />

                                <div>
                                    <p className="text-[10px] uppercase font-black tracking-widest text-gray-400 mb-2">Supplied From</p>
                                    <Link 
                                        to={`/inventory/sellers/${data.seller?.id}/ratings`}
                                        className="group block p-3 bg-white border border-gray-100 rounded-xl hover:border-primary-200 hover:shadow-sm transition-all"
                                    >
                                        <p className="text-sm font-bold text-gray-900 group-hover:text-primary-600 mb-0.5 transition-colors">{data.seller?.name}</p>
                                        <p className="text-xs font-medium text-gray-600 capitalize mb-2">{data.seller?.entity_type} · {data.seller?.city}, {data.seller?.state}</p>
                                        
                                        {data.seller_trust_score && (
                                            <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-50">
                                                <TrustLevelBadge level={data.seller_trust_score.trust_level} />
                                                <div className="flex items-center text-xs font-bold text-gray-700">
                                                    <svg className="w-3.5 h-3.5 text-yellow-400 mr-1" fill="currentColor" viewBox="0 0 20 20">
                                                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                                                    </svg>
                                                    {Number(data.seller_trust_score.average_score).toFixed(1)}
                                                </div>
                                            </div>
                                        )}
                                    </Link>
                                </div>
                            </div>

                            <div className="mt-8 pt-6 border-t border-gray-200 space-y-4">
                                {isOutOfStock ? (
                                    <div className="text-center py-3 bg-gray-100 rounded-lg">
                                        <p className="text-gray-600 text-sm font-bold">Out of Stock</p>
                                    </div>
                                ) : (
                                    <>
                                        <QuantitySelector
                                            value={quantity}
                                            onChange={setQuantity}
                                            min={1}
                                            max={data.available_kits}
                                            label="Number of Kits"
                                            availableStock={data.available_kits}
                                        />

                                        {/* NEW: Buyer Notes */}
                                        <div className="space-y-1">
                                            <label className="text-[10px] uppercase font-black tracking-widest text-gray-400">Buyer Notes (Optional)</label>
                                            <textarea
                                                className="w-full p-2 text-xs border border-gray-300 rounded-md bg-white focus:ring-primary-500 focus:border-primary-500"
                                                rows={2}
                                                maxLength={250}
                                                placeholder="Specific kit requirements..."
                                                value={buyerNotes}
                                                onChange={(e) => setBuyerNotes(e.target.value)}
                                            />
                                        </div>

                                        <button
                                            onClick={handleSubmitRequest}
                                            disabled={submitting}
                                            className={`w-full btn-primary justify-center py-3.5 text-base ${submitting ? 'opacity-75 cursor-wait' : ''}`}
                                        >
                                            {submitting ? 'Checking Allocation...' : 'Request to Purchase'}
                                        </button>
                                        <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest text-center">
                                            Subject to fair allocation checks
                                        </p>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                <div className="rounded-[32px] border border-gray-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center justify-between gap-4">
                        <div>
                            <h2 className="text-2xl font-display font-bold text-gray-900">Nearest Available Sellers</h2>
                            <p className="mt-1 text-sm text-gray-500">Compare distance, stock, and pricing for this kit.</p>
                        </div>
                        {buyerLocation?.lat == null && (
                            <Link to="/dashboard/buyer/location" className="rounded-full bg-orange-50 px-4 py-2 text-xs font-bold text-orange-700">
                                Update your location
                            </Link>
                        )}
                    </div>

                    <div className="mt-6">
                        <Suspense fallback={<div className="h-80 animate-pulse rounded-[28px] bg-gray-100" />}>
                            <SellerDistanceMap sellers={nearestSellers} buyerLocation={buyerLocation} itemType="kit" />
                        </Suspense>
                    </div>

                    <div className="mt-6 grid gap-4">
                        <Suspense fallback={<div className="h-24 animate-pulse rounded-[24px] bg-gray-100" />}>
                            {nearestSellers.map((nearestSeller) => (
                                <NearestSellerCard key={`${nearestSeller.seller_id}-${nearestSeller.item_id}`} seller={nearestSeller} />
                            ))}
                        </Suspense>
                    </div>
                </div>
            </div>

            <AllocationResultModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                result={modalResult}
                itemName={data?.kit_name}
            />
        </div>
    );
};

export default KitDetail;
