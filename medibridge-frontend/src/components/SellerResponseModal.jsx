import React, { useEffect, useState } from 'react';
import { sellerApi } from '../api/seller';
import toast from 'react-hot-toast';

const SellerResponseModal = ({ isOpen, onClose, type, returnId, onSuccess }) => {
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) setResponse('');
  }, [isOpen]);

  if (!isOpen) return null;

  const isReject = type === 'reject';

  const submit = async () => {
    if (isReject && !response.trim()) {
      toast.error('Seller response is required for rejection');
      return;
    }

    setLoading(true);
    try {
      if (isReject) {
        await sellerApi.rejectReturn(returnId, { seller_response: response.trim() });
      } else {
        await sellerApi.acceptReturn(returnId, { seller_response: response.trim() || undefined });
      }
      toast.success(`Return ${isReject ? 'rejected' : 'accepted'}`);
      onClose();
      onSuccess?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Action failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-md p-5 space-y-3">
        <h3 className="text-lg font-bold">{isReject ? 'Reject Return' : 'Accept Return'}</h3>
        <textarea
          value={response}
          onChange={(e) => setResponse(e.target.value)}
          placeholder="Your response to the buyer"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-24"
        />
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 border rounded-lg font-semibold">Cancel</button>
          <button
            onClick={submit}
            disabled={loading}
            className={`px-4 py-2 rounded-lg font-semibold text-white ${isReject ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}
          >
            {loading ? 'Processing...' : isReject ? 'Reject' : 'Accept'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default SellerResponseModal;
