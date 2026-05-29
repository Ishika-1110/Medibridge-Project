import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import RequestStatusBadge from '../../components/RequestStatusBadge';
import AllocationChecklist from '../../components/AllocationChecklist';
import RejectModal from '../../components/RejectModal';
import toast from 'react-hot-toast';

const AdminRequestDetail = () => {
    const { id } = useParams();
    const [req, setReq] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [overrideMode, setOverrideMode] = useState('');

    const fetchRequest = async () => {
        try {
            const { data } = await adminApi.getRequestById(id);
            setReq(data.data);
        } catch {
            toast.error('Failed to load request.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchRequest(); }, [id]);

    const handleOverride = async (reason) => {
        try {
            if (overrideMode === 'approve') {
                await adminApi.overrideApprove(id, reason);
                toast.success('Request override-approved.');
            } else {
                await adminApi.overrideReject(id, reason);
                toast.success('Request override-rejected.');
            }
            setIsModalOpen(false);
            fetchRequest();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Override failed.');
        }
    };

    if (loading) return <div className="p-32 text-center animate-pulse text-gray-400 font-bold uppercase tracking-widest">Loading...</div>;
    if (!req) return <div className="p-32 text-center"><Link to="/admin/requests" className="text-primary-600">← Back</Link></div>;

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-4xl mx-auto space-y-6">
                <Link to="/admin/requests" className="text-sm font-bold text-gray-500 uppercase tracking-widest hover:text-primary-600">
                    &larr; All Requests
                </Link>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-8 border-b border-gray-100 flex flex-col sm:flex-row justify-between items-start gap-4">
                        <div>
                            <h1 className="text-2xl font-extrabold text-gray-900">{req.item_name}</h1>
                            <p className="text-gray-400 text-sm font-medium mt-1">Request #{req.id}</p>
                        </div>
                        <RequestStatusBadge status={req.status} />
                    </div>

                    {/* Details grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-y divide-gray-100 border-b border-gray-100">
                        {[
                            { label: 'Item Type', value: req.item_type, cls: 'capitalize' },
                            { label: 'Qty Requested', value: req.quantity_requested, cls: 'font-black text-primary-700 text-lg' },
                            { label: 'Allocation', value: req.allocation_passed ? '✓ Passed' : '✗ Failed', cls: req.allocation_passed ? 'text-emerald-700 font-bold' : 'text-red-600 font-bold' },
                            { label: 'Date', value: new Date(req.created_at).toLocaleString('en-IN') },
                        ].map(({ label, value, cls }) => (
                            <div key={label} className="p-5">
                                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">{label}</p>
                                <p className={`text-sm font-bold text-gray-900 ${cls || ''}`}>{value}</p>
                            </div>
                        ))}
                    </div>

                    {/* Buyer Info */}
                    <div className="p-6 border-b border-gray-100 bg-slate-50">
                        <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Buyer Entity</p>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                            <div><span className="text-gray-500 font-medium">Name:</span> <span className="font-bold text-gray-900 ml-1">{req.buyer?.name}</span></div>
                            <div><span className="text-gray-500 font-medium">Type:</span> <span className="font-bold text-gray-900 capitalize ml-1">{req.buyer?.entity_type}</span></div>
                            <div><span className="text-gray-500 font-medium">Email:</span> <span className="font-bold text-gray-900 ml-1">{req.buyer?.email}</span></div>
                            <div><span className="text-gray-500 font-medium">Location:</span> <span className="font-bold text-gray-900 ml-1">{req.buyer?.city}, {req.buyer?.state}</span></div>
                        </div>
                    </div>

                    {/* Rejection reason */}
                    {req.rejection_reason && (
                        <div className="p-6 bg-red-50 border-b border-red-100">
                            <p className="text-[10px] font-black uppercase tracking-widest text-red-500 mb-1">Rejection Reason</p>
                            <p className="text-sm text-red-800 font-medium">{req.rejection_reason}</p>
                        </div>
                    )}

                    {/* Allocation checklist */}
                    {req.allocation_notes && (
                        <div className="p-6 border-b border-gray-100">
                            <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-3">Allocation Check Results</p>
                            <AllocationChecklist allocationNotes={req.allocation_notes} />
                        </div>
                    )}

                    {/* Override Actions */}
                    <div className="p-6 flex gap-3">
                        {req.status === 'rejected' && (
                            <button onClick={() => { setOverrideMode('approve'); setIsModalOpen(true); }} className="px-6 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition">
                                Override Approve
                            </button>
                        )}
                        {req.status === 'approved' && (
                            <button onClick={() => { setOverrideMode('reject'); setIsModalOpen(true); }} className="px-6 py-2.5 rounded-lg border-2 border-red-300 text-red-600 text-sm font-bold hover:bg-red-50 transition">
                                Override Reject
                            </button>
                        )}
                        <Link to="/admin/requests" className="px-6 py-2.5 rounded-lg border border-gray-200 text-gray-600 text-sm font-bold hover:bg-gray-50 transition">
                            Back
                        </Link>
                    </div>
                </div>
            </div>

            <RejectModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onConfirm={handleOverride}
                entityName={req?.item_name}
                title={overrideMode === 'approve' ? 'Override Approve Request' : 'Override Reject Request'}
                promptLabel={overrideMode === 'approve' ? 'Reason for override approval:' : 'Reason for rejection:'}
                confirmLabel={overrideMode === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
                confirmCls={overrideMode === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-red-600 hover:bg-red-700 text-white'}
            />
        </div>
    );
};

export default AdminRequestDetail;
