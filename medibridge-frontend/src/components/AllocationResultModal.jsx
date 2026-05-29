import React from 'react';
import AllocationChecklist from './AllocationChecklist';
import { Link } from 'react-router-dom';

const AllocationResultModal = ({ isOpen, onClose, result, itemName }) => {
    if (!isOpen || !result) return null;

    const approved = result.status === 'approved';
    const notes = result.allocation_notes;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

            {/* Modal */}
            <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden animate-scale-in">
                {/* Header band */}
                <div className={`px-8 py-6 ${approved ? 'bg-emerald-50 border-b border-emerald-100' : 'bg-red-50 border-b border-red-100'}`}>
                    <div className="flex items-center gap-4">
                        <div className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 ${approved ? 'bg-emerald-500' : 'bg-red-500'}`}>
                            {approved ? (
                                <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                </svg>
                            ) : (
                                <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            )}
                        </div>
                        <div>
                            <h2 className={`text-xl font-extrabold ${approved ? 'text-emerald-900' : 'text-red-900'}`}>
                                {approved ? 'Request Approved!' : 'Request Not Approved'}
                            </h2>
                            <p className={`text-sm font-medium mt-0.5 ${approved ? 'text-emerald-700' : 'text-red-700'}`}>
                                {itemName} · {result.quantity_requested} {result.item_type === 'kit' ? 'kits' : 'units'}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Body */}
                <div className="p-6 overflow-y-auto flex-1 space-y-4">
                    {approved && (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 text-sm text-emerald-800 font-medium">
                            Your purchase request has been confirmed and stock has been reserved. Proceed below.
                        </div>
                    )}
                    {!approved && result.rejection_reason && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                            <p className="text-xs font-black text-red-700 uppercase tracking-widest mb-1">Reason</p>
                            <p className="text-sm text-red-800 font-medium">{result.rejection_reason}</p>
                        </div>
                    )}

                    {/* Allocation checks breakdown */}
                    {notes && (
                        <div>
                            <p className="text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Allocation Check Results</p>
                            <AllocationChecklist allocationNotes={notes} />
                        </div>
                    )}

                    <div className="text-xs text-gray-400 font-medium">
                        Request ID: #{result.id} · {new Date(result.created_at).toLocaleString()}
                    </div>
                </div>

                {/* Footer */}
                <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
                    {approved ? (
                        <>
                            <Link
                                to={`/dashboard/buyer/requests/${result.id}`}
                                onClick={onClose}
                                className="flex-1 btn-primary justify-center text-sm py-2.5"
                            >
                                View Request Details
                            </Link>
                            <button
                                onClick={onClose}
                                className="px-5 py-2.5 rounded-lg border border-gray-200 text-gray-600 text-sm font-bold hover:bg-gray-50 transition"
                            >
                                Close
                            </button>
                        </>
                    ) : (
                        <>
                            <Link
                                to="/dashboard/buyer/requests"
                                onClick={onClose}
                                className="flex-1 text-center px-5 py-2.5 rounded-lg border border-gray-200 text-gray-700 text-sm font-bold hover:bg-gray-50 transition"
                            >
                                My Requests
                            </Link>
                            <button
                                onClick={onClose}
                                className="flex-1 py-2.5 rounded-lg bg-gray-800 text-white text-sm font-bold hover:bg-gray-900 transition"
                            >
                                Close
                            </button>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default AllocationResultModal;
