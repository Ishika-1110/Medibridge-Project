import React, { useState, useEffect } from 'react';

const RejectModal = ({
    isOpen,
    onClose,
    onConfirm,
    entityName,
    // Optional overrides for Phase 4 override actions
    title = 'Reject Application',
    promptLabel = 'Reason:',
    confirmLabel = 'Confirm Rejection',
    confirmCls = 'bg-red-600 hover:bg-red-700 text-white',
}) => {
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');

    // Reset form whenever modal opens
    useEffect(() => {
        if (isOpen) { setReason(''); setError(''); }
    }, [isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        if (reason.trim().length < 10) {
            return setError('Please provide at least 10 characters.');
        }
        onConfirm(reason.trim());
        setReason('');
        setError('');
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
                <div className="flex justify-between items-center mb-4 pb-2 border-b">
                    <h3 className="text-xl font-bold text-gray-900">{title}</h3>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {entityName && (
                    <p className="text-gray-600 mb-4 text-sm">
                        Action for <span className="font-bold text-gray-800">{entityName}</span>.
                    </p>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-xs font-bold text-gray-600 mb-1">{promptLabel}</label>
                        {error && <p className="text-red-600 text-xs font-medium mb-1">{error}</p>}
                        <textarea
                            autoFocus
                            required
                            className="w-full h-28 p-3 border border-gray-300 rounded-md focus:ring-primary-500 focus:border-primary-500 text-sm"
                            placeholder="Minimum 10 characters..."
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                        />
                    </div>

                    <div className="flex justify-end space-x-3 pt-2">
                        <button type="button" onClick={onClose} className="px-4 py-2 text-sm font-bold text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200 transition">
                            Cancel
                        </button>
                        <button type="submit" className={`px-5 py-2 text-sm font-bold rounded-md transition ${confirmCls}`}>
                            {confirmLabel}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default RejectModal;
