import React, { lazy, Suspense, useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { buyerApi } from '../../api/buyer';
import { inventoryApi } from '../../api/inventory';
import { kitInventoryApi } from '../../api/kitInventory';
import { ordersApi } from '../../api/orders';
import { mapsApi } from '../../api/maps';
import { useAuth } from '../../context/AuthContext';
import PaymentSummaryCard from '../../components/PaymentSummaryCard';
import RazorpayCheckout from '../../components/RazorpayCheckout';
import toast from 'react-hot-toast';

const SellerDistanceMap = lazy(() => import('../../components/maps/SellerDistanceMap'));
const NearestSellerCard = lazy(() => import('../../components/NearestSellerCard'));

const CheckoutPage = () => {
    const { pr_id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [pr, setPr] = useState(null);
    const [itemDetails, setItemDetails] = useState(null);
    const [buyerLocation, setBuyerLocation] = useState(null);
    const [nearestSellers, setNearestSellers] = useState([]);
    const [selectedSeller, setSelectedSeller] = useState(null);
    
    // Selection states
    const [paymentMethod, setPaymentMethod] = useState('online');
    const [deliveryOption, setDeliveryOption] = useState('courier');
    
    // Pricing logic (mirrors backend for preview)
    const [pricing, setPricing] = useState({
        unitPrice: 0,
        logisticsCharge: 50,
        totalAmount: 0
    });

    // Razorpay state
    const [showRazorpay, setShowRazorpay] = useState(false);
    const [razorpayData, setRazorpayData] = useState(null);
    const [orderId, setOrderId] = useState(null);

    const fetchData = async () => {
        try {
            setLoading(true);
            const [prRes, locationRes] = await Promise.all([
                buyerApi.getRequestById(pr_id),
                mapsApi.getBuyerLocation().catch(() => ({ data: { data: null } })),
            ]);
            const prData = prRes.data.data;
            const coords = locationRes.data?.data || null;
            setBuyerLocation(coords);
            setPr(prData);

            if (prData.status !== 'approved') {
                toast.error('This request is not approved for payment.');
                navigate('/dashboard/buyer/requests');
                return;
            }

            // Fetch item details
            let item;
            let unitPrice = 0;
            if (prData.item_type === 'medicine') {
                const params = coords?.lat != null && coords?.lng != null ? { buyer_lat: coords.lat, buyer_lng: coords.lng } : undefined;
                const res = await inventoryApi.getMedicineDetail(prData.item_id, params);
                item = { 
                    name: res.data.data.medicine.name,
                    id: res.data.data.medicine.id
                };
                unitPrice = res.data.data.inventory.listed_price;
            } else {
                const params = coords?.lat != null && coords?.lng != null ? { buyer_lat: coords.lat, buyer_lng: coords.lng } : undefined;
                const res = await kitInventoryApi.getKitDetail(prData.item_id, params);
                item = { 
                    name: res.data.data.kit_name,
                    id: res.data.data.kit_id
                };
                unitPrice = res.data.data.listed_price;
            }
            setItemDetails(item);
            if (coords?.lat != null && coords?.lng != null) {
                const sellerRes = await mapsApi.getNearestSellers({
                    item_type: prData.item_type,
                    item_id: prData.item_id,
                    buyer_lat: coords.lat,
                    buyer_lng: coords.lng,
                });
                const sellers = sellerRes.data.data?.sellers || [];
                setNearestSellers(sellers);
                setSelectedSeller(sellers[0] || null);
            }
            calculatePricing(unitPrice, prData.quantity_requested, deliveryOption);
        } catch (err) {
            toast.error('Failed to load checkout details.');
            navigate('/dashboard/buyer/requests');
        } finally {
            setLoading(false);
        }
    };

    const calculatePricing = (price, qty, delivery) => {
        const subtotal = price * qty;
        let logistics = 0;
        if (delivery === 'courier') {
            logistics = subtotal >= 500 ? 0 : 50;
        }
        setPricing({
            unitPrice: price,
            logisticsCharge: logistics,
            totalAmount: subtotal + logistics
        });
    };

    useEffect(() => {
        fetchData();
    }, [pr_id]);

    useEffect(() => {
        if (itemDetails && pr) {
            calculatePricing(pricing.unitPrice, pr.quantity_requested, deliveryOption);
        }
    }, [deliveryOption]);

    const handleProceed = async () => {
        setSubmitting(true);
        try {
            const res = await ordersApi.initiateOrder({
                purchase_request_id: parseInt(pr_id),
                payment_method: paymentMethod,
                delivery_option: deliveryOption,
                selected_seller_id: selectedSeller?.seller_id,
            });
            
            const order = res.data.data.order || res.data.data;
            setOrderId(order.id);

            if (paymentMethod === 'online') {
                setRazorpayData({
                    order_id: order.id,
                    razorpay_order_id: order.razorpay_order_id,
                    razorpay_key_id: order.razorpay_key_id,
                    amount: order.total_amount
                });
                setShowRazorpay(true);
            } else {
                // COD direct success
                toast.success('Order placed successfully (COD)');
                navigate(`/orders/${order.id}?payment=success`);
            }
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to initiate order.');
        } finally {
            setSubmitting(false);
        }
    };

    const handlePaymentSuccess = async (response) => {
        setShowRazorpay(false);
        try {
            await ordersApi.verifyPayment({
                order_id: orderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
            });
            toast.success('Payment verified! Order completed.');
            navigate(`/orders/${orderId}?payment=success`);
        } catch (err) {
            toast.error('Payment verification failed.');
            navigate(`/orders/${orderId}?payment=failed`);
        }
    };

    if (loading) return <div className="p-32 text-center text-gray-500 font-bold uppercase tracking-widest animate-pulse">Initializing Secure Checkout...</div>;

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center space-x-2 text-sm font-bold text-gray-500 uppercase tracking-widest mb-6">
                    <Link to="/dashboard/buyer/requests" className="hover:text-primary-600">&larr; Back to Requests</Link>
                    <span className="text-gray-300">/</span>
                    <span className="text-gray-900">Checkout</span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left: Product Recap */}
                    <div className="lg:col-span-2 space-y-6">
                        <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200">
                            <h2 className="text-2xl font-black text-gray-900 mb-6">Complete Your Purchase</h2>
                            
                            <div className="flex items-start space-x-4 p-4 bg-emerald-50 border border-emerald-100 rounded-lg mb-8">
                                <div className="p-2 bg-emerald-100 rounded-full">
                                    <svg className="w-6 h-6 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                                </div>
                                <div>
                                    <p className="text-emerald-900 font-bold">Approved Allocation</p>
                                    <p className="text-emerald-700 text-sm">Your request for {pr.quantity_requested} units of {itemDetails.name} has been vetted and approved for fulfillment.</p>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <h3 className="text-sm font-black text-gray-400 uppercase tracking-widest">Order Details</h3>
                                <div className="grid grid-cols-2 gap-6">
                                    <div>
                                        <label className="text-[10px] uppercase font-bold text-gray-400">Item Type</label>
                                        <p className="font-bold text-gray-900 capitalize">{pr.item_type}</p>
                                    </div>
                                    <div>
                                        <label className="text-[10px] uppercase font-bold text-gray-400">Request ID</label>
                                        <p className="font-mono text-gray-900">#PRQ-{pr.id.toString().padStart(5, '0')}</p>
                                    </div>
                                    {pr.buyer_notes && (
                                        <div className="col-span-2">
                                            <label className="text-[10px] uppercase font-bold text-gray-400">Your Notes</label>
                                            <p className="text-sm text-gray-600 italic">"{pr.buyer_notes}"</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200 space-y-6">
                            <div>
                                <h2 className="text-2xl font-black text-gray-900">Choose Seller</h2>
                                <p className="mt-1 text-sm text-gray-500">Nearest seller is pre-selected. You can override it before payment.</p>
                            </div>
                            <Suspense fallback={<div className="h-80 animate-pulse rounded-[28px] bg-gray-100" />}>
                                <SellerDistanceMap sellers={nearestSellers} buyerLocation={buyerLocation} selectedSellerId={selectedSeller?.seller_id} itemType={pr.item_type} />
                            </Suspense>
                            <div className="grid gap-4">
                                <Suspense fallback={<div className="h-24 animate-pulse rounded-[24px] bg-gray-100" />}>
                                    {nearestSellers.map((seller) => (
                                        <NearestSellerCard
                                            key={`${seller.seller_id}-${seller.item_id}`}
                                            seller={seller}
                                            selected={selectedSeller?.seller_id === seller.seller_id}
                                            onSelect={setSelectedSeller}
                                        />
                                    ))}
                                </Suspense>
                            </div>
                            {selectedSeller && (
                                <div className="rounded-[24px] bg-primary/5 p-4 text-sm font-medium text-primary">
                                    Estimated distance: {selectedSeller.distance_km ?? 'Unavailable'} km
                                </div>
                            )}
                        </div>

                        {/* Security Badge */}
                        <div className="flex items-center justify-center space-x-8 opacity-50 grayscale hover:grayscale-0 transition-all">
                            <img src="https://upload.wikimedia.org/wikipedia/commons/b/b5/Razorpay_logo.svg" alt="Razorpay" className="h-6" />
                            <div className="h-8 w-px bg-gray-300"></div>
                            <div className="flex items-center space-x-2">
                                <svg className="w-5 h-5 text-emerald-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M2.166 4.9L10 1.554l7.834 3.346c.562.241.9.8.9 1.412v3.988c0 5.364-3.713 10.222-8.734 11.494L10 22l-.013-.003C4.967 20.732 1.254 15.874 1.254 10.51l.012-3.988c0-.612.338-1.171.899-1.412zM10 3.06L3.254 5.942v4.57c0 4.417 3.012 8.411 6.746 9.471 3.734-1.06 6.746-5.054 6.746-9.47v-4.57L10 3.061z" clipRule="evenodd" /></svg>
                                <span className="text-xs font-bold text-gray-600 uppercase tracking-tighter">256-Bit SSL Secured</span>
                            </div>
                        </div>
                    </div>

                    {/* Right: Payment Card */}
                    <div className="lg:col-span-1">
                        <div className="sticky top-6 space-y-6">
                            <PaymentSummaryCard 
                                item={itemDetails}
                                quantity={pr.quantity_requested}
                                unitPrice={pricing.unitPrice}
                                logisticsCharge={pricing.logisticsCharge}
                                totalAmount={pricing.totalAmount}
                                paymentMethod={paymentMethod}
                                setPaymentMethod={setPaymentMethod}
                                deliveryOption={deliveryOption}
                                setDeliveryOption={setDeliveryOption}
                            />
                            {selectedSeller && (
                                <div className="rounded-[24px] border border-gray-200 bg-white p-4 text-sm">
                                    <p className="font-bold text-gray-900">{selectedSeller.seller_name}</p>
                                    <p className="mt-1 text-gray-500">{selectedSeller.city}, {selectedSeller.state}</p>
                                    <p className="mt-3 font-medium text-primary">Estimated distance: {selectedSeller.distance_km ?? 'Unavailable'} km</p>
                                </div>
                            )}
                            
                            <button
                                onClick={handleProceed}
                                disabled={submitting}
                                className={`w-full btn-primary justify-center py-4 text-lg shadow-xl shadow-primary-100 ${submitting ? 'opacity-75 cursor-wait' : ''}`}
                            >
                                {submitting ? 'Processing...' : paymentMethod === 'online' ? 'Pay Now & Confirm' : 'Confirm Order (COD)'}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {showRazorpay && (
                <RazorpayCheckout 
                    orderId={razorpayData.order_id}
                    razorpayOrderId={razorpayData.razorpay_order_id}
                    amount={razorpayData.amount}
                    razorpayKeyId={razorpayData.razorpay_key_id}
                    buyerName={user?.name}
                    buyerEmail={user?.email}
                    onSuccess={handlePaymentSuccess}
                    onFailure={(err) => {
                        setShowRazorpay(false);
                        if (err !== 'PAYMENT_DISMISSED') {
                            toast.error('Payment failed or cancelled.');
                        }
                    }}
                />
            )}
        </div>
    );
};

export default CheckoutPage;
