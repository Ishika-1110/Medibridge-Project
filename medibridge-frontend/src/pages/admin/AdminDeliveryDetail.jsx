import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../../api/axios';
import DeliveryStatusStepper from '../../components/DeliveryStatusStepper';

const AdminDeliveryDetail = () => {
  const { id } = useParams();
  const [delivery, setDelivery] = useState(null);

  const fetchData = async () => {
    const { data } = await api.get(`/admin/deliveries/${id}`);
    setDelivery(data.data);
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const markDelivered = async () => {
    const reason = window.prompt('Enter override reason');
    if (!reason) return;
    await api.post(`/admin/deliveries/${id}/mark-delivered`, { override_reason: reason });
    fetchData();
  };

  if (!delivery) return <div className="flex-1 p-8">Loading...</div>;

  return (
    <div className="flex-1 p-8 bg-gray-50">
      <div className="max-w-5xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">Delivery #{delivery.id}</h1>
        <div className="bg-white p-6 rounded-lg border">
          <DeliveryStatusStepper order={delivery.order} delivery={delivery} />
        </div>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-lg border">
            <h2 className="font-bold mb-2">Buyer</h2>
            <p>{delivery.buyer_name}</p>
          </div>
          <div className="bg-white p-6 rounded-lg border">
            <h2 className="font-bold mb-2">Seller</h2>
            <p>{delivery.seller_name}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-lg border">
          <p><span className="font-semibold">Item:</span> {delivery.item_name}</p>
          <p><span className="font-semibold">Quantity:</span> {delivery.quantity}</p>
          <p><span className="font-semibold">Tracking:</span> {delivery.tracking_number || '-'}</p>
        </div>
        {delivery.status !== 'delivered' && (
          <button className="btn-primary" onClick={markDelivered}>
            Mark as Delivered
          </button>
        )}
      </div>
    </div>
  );
};

export default AdminDeliveryDetail;
