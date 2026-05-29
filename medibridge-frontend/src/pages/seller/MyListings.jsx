import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { sellerApi } from '../../api/seller';
import StatusBadge from '../../components/StatusBadge';
import ExpirySoonBadge from '../../components/ExpirySoonBadge';
import toast from 'react-hot-toast';

const MyListings = () => {
    const [medicines, setMedicines] = useState([]);
    const [loading, setLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState('');

    const fetchMedicines = async () => {
        setLoading(true);
        try {
            const params = filterStatus ? { status: filterStatus } : {};
            const { data } = await sellerApi.getMedicines(params);
            setMedicines(data.data);
        } catch (error) {
            toast.error('Failed to load listings');
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMedicines();
    }, [filterStatus]);

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this listing?')) return;
        try {
            await sellerApi.deleteMedicine(id);
            toast.success('Listing deleted successfully');
            fetchMedicines();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Delete failed');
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
                        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">My Listings</h1>
                    </div>
                    <div className="flex items-center space-x-4">
                        <select 
                            value={filterStatus}
                            onChange={(e) => setFilterStatus(e.target.value)}
                            className="bg-white border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-primary-500 focus:border-primary-500 block p-2.5 font-bold shadow-sm"
                        >
                            <option value="">All Statuses</option>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                        </select>
                        <Link to="/dashboard/seller/medicines/new" className="btn-primary">
                            + New Listing
                        </Link>
                    </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    {loading ? (
                        <div className="p-20 text-center text-gray-500 font-medium animate-pulse">Loading listings...</div>
                    ) : medicines.length === 0 ? (
                        <div className="p-20 text-center flex flex-col items-center">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                                <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                            </div>
                            <p className="text-gray-500 font-medium text-lg">No medicines found</p>
                            <p className="text-gray-400 text-sm mt-1 mb-6">You haven't listed any medicines matching this criteria.</p>
                            {!filterStatus && (
                                <Link to="/dashboard/seller/medicines/new" className="btn-primary">Create Your First Listing</Link>
                            )}
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="min-w-full divide-y divide-gray-200">
                                <thead className="bg-gray-50">
                                    <tr>
                                        <th scope="col" className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-widest">Medicine</th>
                                        <th scope="col" className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-widest">Category</th>
                                        <th scope="col" className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-widest">Pricing & Stock</th>
                                        <th scope="col" className="px-6 py-4 text-left text-xs font-black text-gray-500 uppercase tracking-widest">Status</th>
                                        <th scope="col" className="px-6 py-4 text-right text-xs font-black text-gray-500 uppercase tracking-widest">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="bg-white divide-y divide-gray-200">
                                    {medicines.map((med) => (
                                        <tr key={med.id} className="hover:bg-gray-50 transition">
                                            <td className="px-6 py-4">
                                                <div className="text-sm font-bold text-gray-900">{med.name}</div>
                                                <div className="text-xs text-gray-500 mt-0.5">Batch: <span className="font-mono">{med.batch_number}</span></div>
                                                <div className="text-xs text-gray-500 flex items-center mt-1">
                                                    Exp: {med.expiry_date}
                                                    <ExpirySoonBadge expiryDate={med.expiry_date} />
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <span className="capitalize text-sm font-medium text-gray-700 bg-gray-100 px-2 py-1 rounded-md">{med.category}</span>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-black text-primary-700">₹{med.mrp}</div>
                                                <div className="text-xs font-bold text-gray-500 mt-1 uppercase tracking-wider">{med.quantity} Units</div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex flex-col items-start gap-2">
                                                    <StatusBadge status={med.verification_status} />
                                                    {med.is_expired_flagged && (
                                                        <span className="text-[10px] bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">Expired</span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                                {med.verification_status === 'pending' ? (
                                                    <div className="flex justify-end gap-3">
                                                        <Link to={`/dashboard/seller/medicines/${med.id}/edit`} className="text-indigo-600 hover:text-indigo-900 font-bold bg-indigo-50 px-3 py-1.5 rounded-md transition">Edit</Link>
                                                        <button onClick={() => handleDelete(med.id)} className="text-red-600 hover:text-red-900 font-bold bg-red-50 px-3 py-1.5 rounded-md transition">Delete</button>
                                                    </div>
                                                ) : med.verification_status === 'rejected' ? (
                                                    <div className="text-xs text-red-600 max-w-[150px] whitespace-normal text-right ml-auto">
                                                        <strong>Reason:</strong> {med.rejection_reason}
                                                    </div>
                                                ) : (
                                                    <span className="text-gray-400 text-xs italic">Locked in Inventory</span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default MyListings;
