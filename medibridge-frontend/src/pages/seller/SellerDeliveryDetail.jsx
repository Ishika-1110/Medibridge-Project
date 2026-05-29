import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../../api/axios';
import DeliveryStatusStepper from '../../components/DeliveryStatusStepper';
import DeliveryActionButtons from '../../components/DeliveryActionButtons';

const SellerDeliveryDetail = () => {
  const { id } = useParams();
  const [delivery, setDelivery] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/seller/deliveries/${id}`);
      setDelivery(data.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [id]);

  if (loading) return <div className="flex-1 p-8">Loading...</div>;
  if (!delivery) return <div className="flex-1 p-8">Delivery not found.</div>;

  return (
    <div className="flex-1 p-8 bg-gray-50">
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Delivery #{delivery.id}</h1>
        <div className="bg-white p-6 rounded-lg border">
          <DeliveryStatusStepper delivery={delivery} order={delivery.order} />
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-lg border">
            <h2 className="font-bold mb-3">Buyer Info</h2>
            <p>{delivery.buyer_name}</p>
          </div>
          <div className="bg-white p-6 rounded-lg border">
            <h2 className="font-bold mb-3">Item Details</h2>
            <p>{delivery.item_name}</p>
            <p>Qty: {delivery.quantity}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border space-y-2">
          <p><span className="font-semibold">Tracking:</span> {delivery.tracking_number || '-'}</p>
          <p><span className="font-semibold">Courier:</span> {delivery.courier_name || '-'}</p>
        </div>
        <div className="bg-white p-6 rounded-lg border">
          <DeliveryActionButtons delivery={delivery} onUpdate={fetchDetail} />
        </div>
      </div>
    </div>
  );
};

export default SellerDeliveryDetail;
