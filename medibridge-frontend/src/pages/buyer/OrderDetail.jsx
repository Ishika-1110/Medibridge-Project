import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../../api/axios';
import DeliveryStatusStepper from '../../components/DeliveryStatusStepper';
import ReturnEligibilityBanner from '../../components/ReturnEligibilityBanner';
import RatingEligibilityBanner from '../../components/RatingEligibilityBanner';
import { buyerApi } from '../../api/buyer';
import { mapsApi } from '../../api/maps';

const SellerDistanceMap = lazy(() => import('../../components/maps/SellerDistanceMap'));

const OrderDetail = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [delivery, setDelivery] = useState(null);
  const [message, setMessage] = useState('');
  const [hasReturn, setHasReturn] = useState(false);
  const [ratingEligibleData, setRatingEligibleData] = useState(null);
  const [buyerLocation, setBuyerLocation] = useState(null);
  const [sellerLocation, setSellerLocation] = useState(null);

  const fetchData = async () => {
    const [orderRes, deliveryRes, returnsRes, ratingRes] = await Promise.all([
      api.get(`/orders/${id}`),
      api.get('/buyer/deliveries', { params: { order_id: id } }),
      buyerApi.getReturns({ page: 1, per_page: 200 }),
      api.get('/buyer/ratings/eligible-orders', { params: { order_id: id } })
    ]);
    const first = (deliveryRes.data?.data?.items || [])[0] || null;
    const currentOrder = orderRes.data.data;
    setOrder(currentOrder);
    setDelivery(first);
    const existing = (returnsRes.data?.data?.items || []).find((r) => Number(r.order_id) === Number(id));
    setHasReturn(Boolean(existing));
    const [buyerLocationRes, sellerLocationRes] = await Promise.all([
      mapsApi.getBuyerLocation().catch(() => ({ data: { data: null } })),
      mapsApi.getSellerLocation(currentOrder.seller_id).catch(() => ({ data: { data: null } })),
    ]);
    setBuyerLocation(buyerLocationRes.data?.data || null);
    setSellerLocation(sellerLocationRes.data?.data || null);
    
    // Check rating eligibility for this exact order
    const eligibleList = ratingRes.data?.data?.eligible_orders || [];
    const thisOrderEligible = eligibleList.find(o => Number(o.order.id) === Number(id));
    if (thisOrderEligible) {
        setRatingEligibleData({ eligible: true, days_remaining_to_rate: thisOrderEligible.days_remaining_to_rate });
    } else {
        setRatingEligibleData(null);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const canConfirm = delivery && (
    delivery.status === 'out_for_delivery' ||
    (delivery.delivery_option === 'self_pickup' && delivery.status === 'dispatched')
  );

  const confirmReceipt = async () => {
    if (!window.confirm('Have you received your order?')) return;
    await api.post(`/buyer/deliveries/${delivery.id}/confirm`);
    setMessage('Order confirmed! Inventory updated.');
    fetchData();
  };

  if (!order) return <div className="flex-1 p-8">Loading...</div>;

  return (
    <div className="flex-1 p-8 bg-gray-50">
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Order #{order.id}</h1>
        {message && <div className="p-3 bg-green-100 border border-green-200 text-green-700 rounded">{message}</div>}
        <div className="bg-white p-6 rounded-lg border">
          <DeliveryStatusStepper order={order} delivery={delivery} />
        </div>
        <RatingEligibilityBanner orderId={order.id} eligibleData={ratingEligibleData} />
        <ReturnEligibilityBanner order={{ ...order, delivery, has_return_request: hasReturn }} />
        <div className="bg-white p-6 rounded-lg border">
          <p><span className="font-semibold">Item:</span> {order.item_name}</p>
          <p><span className="font-semibold">Tracking:</span> {delivery?.tracking_number || '-'}</p>
          <p><span className="font-semibold">Courier:</span> {delivery?.courier_name || '-'}</p>
        </div>
        <div className="bg-white p-6 rounded-lg border space-y-4">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-gray-400">Seller Location</p>
            <p className="text-lg font-bold text-gray-900">{sellerLocation?.city}, {sellerLocation?.state}</p>
            <p className="text-sm text-gray-500">
              Estimated Distance: {order.seller_distance_km != null ? `${order.seller_distance_km} km` : 'Distance unavailable'}
            </p>
          </div>
          <Suspense fallback={<div className="h-64 animate-pulse rounded-[24px] bg-gray-100" />}>
            <SellerDistanceMap
              compact
              sellers={sellerLocation?.lat != null ? [{
                seller_id: sellerLocation.seller_id,
                seller_name: sellerLocation.seller_name,
                city: sellerLocation.city,
                state: sellerLocation.state,
                lat: sellerLocation.lat,
                lng: sellerLocation.lng,
                distance_km: order.seller_distance_km,
              }] : []}
              buyerLocation={buyerLocation}
              selectedSellerId={sellerLocation?.seller_id}
            />
          </Suspense>
        </div>
        {!hasReturn && order.delivery_status === 'delivered' && (
          <Link to={`/returns/new/${order.id}`} className="btn-primary inline-flex">
            Raise Return Request
          </Link>
        )}
        {canConfirm && (
          <button onClick={confirmReceipt} className="btn-primary">
            Confirm Receipt
          </button>
        )}
      </div>
    </div>
  );
};

export default OrderDetail;
