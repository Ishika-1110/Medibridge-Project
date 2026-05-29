import React, { useEffect, useState } from 'react';
import { adminApi } from '../api/admin';
import toast from 'react-hot-toast';

const ResolveReturnModal = ({ isOpen, onClose, returnId, returnData, onSuccess }) => {
  const [resolution, setResolution] = useState('approve_return');
  const [adminNote, setAdminNote] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setResolution('approve_return');
      setAdminNote('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const submit = async () => {
    if (!adminNote.trim()) {
      toast.error('Admin note is required');
      return;
    }
    setLoading(true);
    try {
      await adminApi.resolveReturn(returnId, { resolution, admin_note: adminNote.trim() });
      toast.success('Return resolved');
      onClose();
      onSuccess?.();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Resolution failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl w-full max-w-lg p-5 space-y-4">
        <h3 className="text-lg font-bold">Resolve Disputed Return</h3>

        {returnData && (
          <div className="text-sm bg-gray-50 border rounded-lg p-3 space-y-1">
            <p><span className="font-semibold">Reason:</span> {returnData.reason}</p>
            {returnData.reason_detail && <p><span className="font-semibold">Buyer Claim:</span> {returnData.reason_detail}</p>}
            {returnData.seller_response && <p><span className="font-semibold">Seller Response:</span> {returnData.seller_response}</p>}
          </div>
        )}

        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="radio" checked={resolution === 'approve_return'} onChange={() => setResolution('approve_return')} />
            Approve Return (issue refund)
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" checked={resolution === 'deny_return'} onChange={() => setResolution('deny_return')} />
            Deny Return (no refund)
          </label>
        </div>

        <textarea
          value={adminNote}
          onChange={(e) => setAdminNote(e.target.value)}
          placeholder="Admin note (required)"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 min-h-24"
        />

        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2 border rounded-lg font-semibold">Cancel</button>
          <button onClick={submit} disabled={loading} className="px-4 py-2 rounded-lg font-semibold text-white bg-primary-600 hover:bg-primary-700">
            {loading ? 'Resolving...' : 'Confirm Resolution'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResolveReturnModal;
