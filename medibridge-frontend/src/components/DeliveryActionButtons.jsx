import React, { useState } from 'react';
import api from '../api/axios';
import DispatchModal from './DispatchModal';

const DeliveryActionButtons = ({ delivery, onUpdate }) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!delivery) return null;

  const markOutForDelivery = async () => {
    if (!window.confirm('Mark this delivery as out for delivery?')) return;
    setLoading(true);
    try {
      await api.post(`/seller/deliveries/${delivery.id}/out-for-delivery`);
      onUpdate?.();
    } catch (err) {
      alert(err?.response?.data?.message || 'Failed to update status.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {delivery.status === 'pending' && (
        <button className="btn-primary" onClick={() => setOpen(true)}>
          Mark as Dispatched
        </button>
      )}
      {delivery.status === 'dispatched' && (
        <button className="btn-primary" disabled={loading} onClick={markOutForDelivery}>
          {loading ? 'Updating...' : 'Mark Out for Delivery'}
        </button>
      )}
      {delivery.status === 'out_for_delivery' && (
        <button className="px-4 py-2 bg-gray-100 text-gray-500 rounded-md border border-gray-200" disabled>
          Awaiting buyer confirmation
        </button>
      )}
      {delivery.status === 'delivered' && (
        <span className="px-3 py-1 text-sm font-bold rounded-full bg-green-100 text-green-700">Delivered</span>
      )}
      <DispatchModal isOpen={open} onClose={() => setOpen(false)} deliveryId={delivery.id} onSuccess={onUpdate} />
    </>
  );
};

export default DeliveryActionButtons;
