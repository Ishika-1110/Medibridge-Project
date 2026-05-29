import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { buyerApi } from '../../api/buyer';
import RequestStatusBadge from '../../components/RequestStatusBadge';
import Pagination from '../../components/Pagination';
import toast from 'react-hot-toast';

const MyRequests = () => {
    const [requests, setRequests] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [filterStatus, setFilterStatus] = useState('');
    const [filterType, setFilterType] = useState('');

    const fetchRequests = async (p = 1) => {
        setLoading(true);
        try {
            const params = { page: p, per_page: 20 };
            if (filterStatus) params.status = filterStatus;
            if (filterType) params.item_type = filterType;
            const { data } = await buyerApi.getRequests(params);
            setRequests(data.data.requests || []);
            setTotalPages(data.data.total_pages || 1);
            setPage(p);
        } catch {
            toast.error('Failed to load purchase requests.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchRequests(1); }, [filterStatus, filterType]);

    const handleCancel = async (id) => {
        if (!window.confirm('Cancel this request? Stock will be restored.')) return;
        try {
            await buyerApi.cancelRequest(id);
            toast.success('Request cancelled and stock restored.');
            fetchRequests(page);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Cancel failed.');
        }
    };

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                    <div>
                        <div className="flex items-center space-x-2 text-sm text-gray-500 font-bold mb-2 uppercase tracking-widest">
                            <Link to="/dashboard/buyer" className="hover:text-primary-600">&larr; Dashboard</Link>
                        </div>
                        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">My Purchase Requests</h1>
                        <p className="text-gray-500 font-medium mt-1">Track the status of all your purchase requests.</p>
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
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    {loading ? (
                        <div className="p-20 text-center animate-pulse text-gray-400 font-medium">Loading requests...</div>
                    ) : requests.length === 0 ? (
                        <div className="p-20 text-center flex flex-col items-center">
                            <p className="text-gray-500 font-medium text-lg mb-2">No purchase requests yet.</p>
                            <Link to="/dashboard/buyer" className="btn-primary text-sm">Browse Inventory →</Link>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            {['Item', 'Type', 'Qty', 'Status', 'Allocation', 'Date', 'Actions'].map(h => (
                                                <th key={h} className="px-5 py-4 text-left text-[10px] font-black text-gray-500 uppercase tracking-widest">{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-100">
                                        {requests.map(req => (
                                            <tr key={req.id} className="hover:bg-gray-50 transition">
                                                <td className="px-5 py-4">
                                                    <p className="text-sm font-bold text-gray-900">{req.item_name}</p>
                                                    <p className="text-xs text-gray-400">#{req.id}</p>
                                                </td>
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
                                                <td className="px-5 py-4 text-sm text-gray-500 whitespace-nowrap font-medium">
                                                    {new Date(req.created_at).toLocaleDateString('en-IN')}
                                                </td>
                                                <td className="px-5 py-4 whitespace-nowrap">
                                                    <div className="flex items-center gap-2">
                                                        <Link
                                                            to={`/dashboard/buyer/requests/${req.id}`}
                                                            className="text-xs font-bold text-gray-600 bg-gray-100 px-3 py-1.5 rounded-md hover:bg-gray-200 transition"
                                                        >
                                                            View
                                                        </Link>
                                                        {req.status === 'approved' && (
                                                            <>
                                                                <Link 
                                                                    to={`/checkout/${req.id}`}
                                                                    className="text-xs font-bold text-white bg-primary-600 px-3 py-1.5 rounded-md hover:bg-primary-700 transition shadow-sm"
                                                                >
                                                                    Pay & Order
                                                                </Link>
                                                                <button
                                                                    onClick={() => handleCancel(req.id)}
                                                                    className="text-xs font-bold text-red-600 bg-red-50 px-3 py-1.5 rounded-md hover:bg-red-100 transition"
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </>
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
        </div>
    );
};

export default MyRequests;
