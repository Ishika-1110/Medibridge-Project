import React, { useState } from 'react';
import api from '../api/axios';

const DispatchModal = ({ isOpen, onClose, delivery, onSuccess }) => {
  const [trackingNumber, setTrackingNumber] = useState('');
  const [courierName, setCourierName] = useState('');
  const [dispatchNote, setDispatchNote] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen || !delivery) return null;

  const isSelfPickup = delivery.delivery_option === 'self_pickup';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.post(`/seller/deliveries/${delivery.id}/dispatch`, {
        tracking_number: trackingNumber || null,
        courier_name: courierName || null,
        dispatch_note: dispatchNote || null,
      });
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to dispatch delivery.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-lg">
        <h2 className="text-xl font-bold text-gray-900">{isSelfPickup ? 'Ready for Pickup' : 'Dispatch Delivery'}</h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {!isSelfPickup && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700">Tracking Number</label>
                <input className="input-field mt-1" value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Courier Name</label>
                <input className="input-field mt-1" value={courierName} onChange={(e) => setCourierName(e.target.value)} />
              </div>
            </>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700">{isSelfPickup ? 'Pickup Note' : 'Dispatch Note'}</label>
            <textarea className="input-field mt-1 min-h-24" value={dispatchNote} onChange={(e) => setDispatchNote(e.target.value)} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-3">
            <button type="button" className="px-4 py-2 rounded-md border border-gray-300 text-gray-700" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={loading}>
              {loading ? 'Processing...' : (isSelfPickup ? 'Confirm Ready for Pickup' : 'Confirm Dispatch')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default DispatchModal;
