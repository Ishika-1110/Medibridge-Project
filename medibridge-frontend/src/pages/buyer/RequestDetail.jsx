import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { buyerApi } from '../../api/buyer';
import RequestStatusBadge from '../../components/RequestStatusBadge';
import AllocationChecklist from '../../components/AllocationChecklist';
import toast from 'react-hot-toast';

const RequestDetail = () => {
    const { id } = useParams();
    const [req, setReq] = useState(null);
    const [loading, setLoading] = useState(true);
    const [cancelling, setCancelling] = useState(false);

    const fetchRequest = async () => {
        try {
            const { data } = await buyerApi.getRequestById(id);
            setReq(data.data);
        } catch {
            toast.error('Failed to load request details.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchRequest(); }, [id]);

    const handleCancel = async () => {
        if (!window.confirm('Cancel this request? Reserved stock will be restored.')) return;
        setCancelling(true);
        try {
            await buyerApi.cancelRequest(id);
            toast.success('Request cancelled.');
            fetchRequest();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Cancel failed.');
        } finally {
            setCancelling(false);
        }
    };

    if (loading) return <div className="p-32 text-center animate-pulse text-gray-400 font-bold uppercase tracking-widest">Loading request...</div>;
    if (!req) return <div className="p-32 text-center"><h2 className="text-2xl font-bold">Request not found.</h2><Link to="/dashboard/buyer/requests" className="text-primary-600 font-bold mt-4 block">← Back</Link></div>;

    const notes = req.allocation_notes;

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-3xl mx-auto space-y-6">
                <div className="flex items-center space-x-2 text-sm font-bold text-gray-500 uppercase tracking-widest">
                    <Link to="/dashboard/buyer/requests" className="hover:text-primary-600">&larr; My Requests</Link>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    {/* Header */}
                    <div className="p-8 border-b border-gray-100">
                        <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
                            <div>
                                <h1 className="text-2xl font-extrabold text-gray-900">{req.item_name}</h1>
                                <p className="text-gray-500 font-medium text-sm mt-1">Request #{req.id}</p>
                            </div>
                            <RequestStatusBadge status={req.status} />
                        </div>
                    </div>

                    {/* Details grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-0 divide-x divide-y divide-gray-100 border-b border-gray-100">
                        {[
                            { label: 'Item Type', value: req.item_type, cls: 'capitalize' },
                            { label: 'Qty Requested', value: req.quantity_requested, cls: 'font-black text-primary-700' },
                            { label: 'Allocation', value: req.allocation_passed ? '✓ Passed' : '✗ Failed', cls: req.allocation_passed ? 'text-emerald-700 font-bold' : 'text-red-600 font-bold' },
                            { label: 'Date', value: new Date(req.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) },
                        ].map(({ label, value, cls }) => (
                            <div key={label} className="p-5">
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">{label}</p>
                                <p className={`text-sm font-bold text-gray-900 ${cls || ''}`}>{value}</p>
                            </div>
                        ))}
                    </div>

                    {/* Rejection reason */}
                    {req.status === 'rejected' && req.rejection_reason && (
                        <div className="p-6 bg-red-50 border-b border-red-100">
                            <p className="text-[10px] font-black uppercase tracking-widest text-red-500 mb-1">Rejection Reason</p>
                            <p className="text-sm text-red-800 font-medium">{req.rejection_reason}</p>
                        </div>
                    )}

                    {/* Allocation checklist */}
                    {notes && (
                        <div className="p-6 border-b border-gray-100">
                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3">Allocation Check Results</p>
                            <AllocationChecklist allocationNotes={notes} />
                        </div>
                    )}

                    {/* Actions */}
                    <div className="p-6 flex gap-3">
                        {req.status === 'approved' && (
                            <button
                                onClick={handleCancel}
                                disabled={cancelling}
                                className="px-6 py-2.5 rounded-lg border-2 border-red-200 text-red-600 font-bold text-sm hover:bg-red-50 transition disabled:opacity-70 disabled:cursor-wait"
                            >
                                {cancelling ? 'Cancelling...' : 'Cancel Request'}
                            </button>
                        )}
                        <Link to="/dashboard/buyer/requests" className="px-6 py-2.5 rounded-lg border border-gray-200 text-gray-600 font-bold text-sm hover:bg-gray-50 transition">
                            Back to My Requests
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default RequestDetail;
