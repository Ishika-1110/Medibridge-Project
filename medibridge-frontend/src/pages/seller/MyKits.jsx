import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { sellerApi } from '../../api/seller';
import StatusBadge from '../../components/StatusBadge';
import KitTypeBadge from '../../components/KitTypeBadge';
import Pagination from '../../components/Pagination';
import toast from 'react-hot-toast';

const MyKits = () => {
    const [kits, setKits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('');
    const [filterType, setFilterType] = useState('');
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const fetchKits = async (p = 1) => {
        setLoading(true);
        try {
            const params = { page: p, per_page: 20 };
            if (filterStatus) params.status = filterStatus;
            if (filterType) params.kit_type = filterType;
            const { data } = await sellerApi.getKits(params);
            setKits(data.data.kits || []);
            setTotalPages(data.data.total_pages || 1);
            setPage(p);
        } catch {
            toast.error('Failed to load kits.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchKits(1); }, [filterStatus, filterType]);

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this kit? This cannot be undone.')) return;
        try {
            await sellerApi.deleteKit(id);
            toast.success('Kit deleted.');
            fetchKits(page);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Delete failed.');
        }
    };

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-7xl mx-auto space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                    <div>
                        <div className="flex items-center space-x-2 text-sm text-gray-500 font-bold mb-2 uppercase tracking-widest">
                            <Link to="/dashboard/seller" className="hover:text-primary-600">&larr; Dashboard</Link>
                        </div>
                        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">My Kits</h1>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="bg-white border border-gray-300 text-sm rounded-lg p-2.5 font-bold shadow-sm">
                            <option value="">All Statuses</option>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                        </select>
                        <select value={filterType} onChange={e => setFilterType(e.target.value)} className="bg-white border border-gray-300 text-sm rounded-lg p-2.5 font-bold shadow-sm">
                            <option value="">All Types</option>
                            <option value="fever_kit">Fever Kit</option>
                            <option value="diabetes_kit">Diabetes Kit</option>
                            <option value="first_aid_kit">First Aid Kit</option>
                            <option value="bp_care_kit">BP Care Kit</option>
                            <option value="wound_care_kit">Wound Care Kit</option>
                            <option value="general_kit">General Kit</option>
                            <option value="other">Other</option>
                        </select>
                        <Link to="/dashboard/seller/kits/new" className="btn-primary">+ New Kit</Link>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    {loading ? (
                        <div className="p-20 text-center text-gray-500 animate-pulse font-medium">Loading kits...</div>
                    ) : kits.length === 0 ? (
                        <div className="p-20 text-center flex flex-col items-center">
                            <p className="text-gray-500 font-medium text-lg">No kits found.</p>
                            <Link to="/dashboard/seller/kits/new" className="mt-4 btn-primary">Create Your First Kit</Link>
                        </div>
                    ) : (
                        <>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            {['Kit Name', 'Kit Type', 'No. of Kits', 'Price / Kit', 'Medicines', 'Status', 'Actions'].map(h => (
                                                <th key={h} className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-widest">{h}</th>
                                            ))}
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {kits.map(kit => (
                                            <tr key={kit.id} className="hover:bg-gray-50 transition">
                                                <td className="px-6 py-4">
                                                    <div className="text-sm font-bold text-gray-900">{kit.kit_name}</div>
                                                    {kit.description && <div className="text-xs text-gray-400 mt-0.5 line-clamp-1">{kit.description}</div>}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap"><KitTypeBadge kitType={kit.kit_type} /></td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-900">{kit.num_kits}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-black text-primary-700">₹{kit.price_per_kit}</td>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-700">{kit.num_medicines}</td>
                                                <td className="px-6 py-4 whitespace-nowrap"><StatusBadge status={kit.verification_status} /></td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                    {kit.verification_status === 'pending' ? (
                                                        <div className="flex justify-end gap-2">
                                                            <Link to={`/dashboard/seller/kits/${kit.id}/edit`} className="text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-md font-bold hover:bg-indigo-100 transition">Edit</Link>
                                                            <button onClick={() => handleDelete(kit.id)} className="text-red-600 bg-red-50 px-3 py-1.5 rounded-md font-bold hover:bg-red-100 transition">Delete</button>
                                                        </div>
                                                    ) : kit.verification_status === 'rejected' ? (
                                                        <div className="text-xs text-red-600 max-w-[180px] text-right ml-auto">
                                                            <strong>Reason:</strong> {kit.rejection_reason}
                                                        </div>
                                                    ) : (
                                                        <span className="text-gray-400 text-xs italic">In Inventory</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                            <Pagination currentPage={page} totalPages={totalPages} onPageChange={fetchKits} />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MyKits;
