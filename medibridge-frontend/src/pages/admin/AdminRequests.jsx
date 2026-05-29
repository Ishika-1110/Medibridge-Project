import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import RequestStatusBadge from '../../components/RequestStatusBadge';
import RejectModal from '../../components/RejectModal';
import Pagination from '../../components/Pagination';
import toast from 'react-hot-toast';

const AdminRequests = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [filterStatus, setFilterStatus] = useState('');
    const [filterType, setFilterType] = useState('');
    const [showFlagged, setShowFlagged] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedReq, setSelectedReq] = useState(null);
    const [overrideMode, setOverrideMode] = useState(''); // 'approve' | 'reject'

    const fetchRequests = async (p = 1) => {
        setLoading(true);
        try {
            const params = { page: p, per_page: 20 };
            if (filterStatus) params.status = filterStatus;
            if (filterType) params.item_type = filterType;
            if (showFlagged) params.flagged = 'true';
            const { data } = await adminApi.getAllRequests(params);
            setRequests(data.data.requests || []);
            setTotalPages(data.data.total_pages || 1);
            setPage(p);
        } catch {
            toast.error('Failed to load requests.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchRequests(1); }, [filterStatus, filterType, showFlagged]);

    const openOverrideModal = (req, mode) => {
        setSelectedReq(req);
        setOverrideMode(mode);
        setIsModalOpen(true);
    };

    const handleOverrideConfirm = async (reason) => {
        try {
            if (overrideMode === 'approve') {
                await adminApi.overrideApprove(selectedReq.id, reason);
                toast.success('Request override-approved.');
            } else {
                await adminApi.overrideReject(selectedReq.id, reason);
                toast.success('Request override-rejected.');
            }
            setIsModalOpen(false);
            fetchRequests(page);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Override failed.');
        }
    };

    const isHoardingFlagged = (req) => {
        const notes = req.allocation_notes;
        if (!notes || typeof notes !== 'object') return false;
        return notes.hoarding_flagged === true;
    };

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-7xl mx-auto space-y-6">
                <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6">
                    <div>
                        <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Purchase Requests</h1>
                        <p className="text-gray-500 mt-2 font-medium">Monitor and override buyer allocation decisions.</p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="bg-white border border-gray-300 text-sm rounded-lg p-2.5 font-bold shadow-sm">
                            <option value="">All Statuses</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                            <option value="cancelled">Cancelled</option>
                        </select>
                        <select value={filterType} onChange={e => setFilterType(e.target.value)} className="bg-white border border-gray-300 text-sm rounded-lg p-2.5 font-bold shadow-sm">
                            <option value="">All Types</option>
                            <option value="medicine">Medicine</option>
                            <option value="kit">Kit</option>
                        </select>
                        <button
                            onClick={() => setShowFlagged(f => !f)}
                            className={`px-4 py-2.5 text-sm font-bold rounded-lg border transition ${showFlagged ? 'bg-amber-100 border-amber-300 text-amber-800' : 'bg-white border-gray-300 text-gray-600 hover:bg-gray-50'}`}
                        >
                            🚩 {showFlagged ? 'Showing Flagged Only' : 'All Requests'}
                        </button>
                    </div>
                </header>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    {loading ? (
                        <div className="p-20 text-center animate-pulse text-gray-400 font-medium">Loading...</div>
                    ) : requests.length === 0 ? (
                        <div className="p-20 text-center">
                            <p className="text-xl font-bold text-gray-400">No requests found</p>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            {['Buyer', 'Item', 'Type', 'Qty', 'Status', 'Allocation', 'Date', 'Actions'].map(h => (
                                                <th key={h} className="px-5 py-4 text-left text-[10px] font-black text-gray-500 uppercase tracking-widest">{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-100">
                                        {requests.map(req => (
                                            <tr key={req.id} className={`hover:bg-gray-50 transition ${isHoardingFlagged(req) ? 'bg-amber-50/50' : ''}`}>
                                                <td className="px-5 py-4">
                                                    <p className="text-sm font-bold text-gray-900 flex items-center gap-1">
                                                        {isHoardingFlagged(req) && <span title="Hoarding flagged">🚩</span>}
                                                        {req.buyer?.name}
                                                    </p>
                                                    <p className="text-xs text-gray-400 capitalize">{req.buyer?.entity_type} · {req.buyer?.city}</p>
                                                </td>
                                                <td className="px-5 py-4 text-sm font-bold text-gray-900 max-w-[160px] truncate">{req.item_name}</td>
                                                <td className="px-5 py-4 whitespace-nowrap">
                                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full uppercase ${req.item_type === 'kit' ? 'bg-teal-100 text-teal-700' : 'bg-blue-100 text-blue-700'}`}>
                                                        {req.item_type}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4 text-sm font-black text-gray-900 whitespace-nowrap">{req.quantity_requested}</td>
                                                <td className="px-5 py-4 whitespace-nowrap"><RequestStatusBadge status={req.status} /></td>
                                                <td className="px-5 py-4 whitespace-nowrap">
                                                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${req.allocation_passed ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                                                        {req.allocation_passed ? 'Passed' : 'Failed'}
                                                    </span>
                                                </td>
                                                <td className="px-5 py-4 text-sm text-gray-500 whitespace-nowrap">{new Date(req.created_at).toLocaleDateString('en-IN')}</td>
                                                <td className="px-5 py-4 whitespace-nowrap">
                                                    <div className="flex items-center gap-2">
                                                        <Link to={`/admin/requests/${req.id}`} className="text-xs font-bold text-primary-600 bg-primary-50 px-3 py-1.5 rounded-md hover:bg-primary-100 transition">
                                                            View
                                                        </Link>
                                                        {req.status === 'rejected' && (
                                                            <button onClick={() => openOverrideModal(req, 'approve')} className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-md hover:bg-emerald-100 transition">
                                                                Approve
                                                            </button>
                                                        )}
                                                        {req.status === 'approved' && (
                                                            <button onClick={() => openOverrideModal(req, 'reject')} className="text-xs font-bold text-red-600 bg-red-50 px-3 py-1.5 rounded-md hover:bg-red-100 transition">
                                                                Reject
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <Pagination currentPage={page} totalPages={totalPages} onPageChange={fetchRequests} />
                        </>
                    )}
                </div>
            </div>

            <RejectModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onConfirm={handleOverrideConfirm}
                entityName={selectedReq?.item_name}
                title={overrideMode === 'approve' ? 'Override Approve' : 'Override Reject'}
                promptLabel={overrideMode === 'approve' ? 'Override reason (required):' : 'Rejection reason (required):'}
                confirmLabel={overrideMode === 'approve' ? 'Confirm Approval' : 'Confirm Rejection'}
                confirmCls={overrideMode === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700 text-white' : 'bg-red-600 hover:bg-red-700 text-white'}
            />
        </div>
    );
};

export default AdminRequests;
