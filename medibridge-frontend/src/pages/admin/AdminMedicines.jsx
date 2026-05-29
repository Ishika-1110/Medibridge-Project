import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/admin';
import StatusBadge from '../../components/StatusBadge';
import RejectModal from '../../components/RejectModal';
import ExpirySoonBadge from '../../components/ExpirySoonBadge';
import toast from 'react-hot-toast';

const AdminMedicines = () => {
    const [activeTab, setActiveTab] = useState('pending');
    const [medicines, setMedicines] = useState([]);
    const [loading, setLoading] = useState(true);
    
    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedMedicine, setSelectedMedicine] = useState(null);

    const fetchData = async () => {
        setLoading(true);
        try {
            if (activeTab === 'pending') {
                const { data } = await adminApi.getPendingMedicines();
                setMedicines(data.data);
            } else if (activeTab === 'all') {
                const { data } = await adminApi.getAllMedicines();
                setMedicines(data.data);
            }
        } catch (err) {
            toast.error('Failed to fetch data');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [activeTab]);

    const handleApprove = async (id) => {
        if (!window.confirm('Are you sure you want to approve this listing? It will immediately enter central inventory.')) return;
        try {
            await adminApi.approveMedicine(id);
            toast.success('Medicine approved and moved to Inventory!');
            fetchData();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Approval failed');
        }
    };

    const handleRejectClick = (item) => {
        setSelectedMedicine(item);
        setIsModalOpen(true);
    };

    const handleRejectConfirm = async (reason) => {
        try {
            await adminApi.rejectMedicine(selectedMedicine.id, reason);
            toast.success('Medicine successfully rejected.');
            setIsModalOpen(false);
            fetchData();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Rejection failed');
        }
    };

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-7xl mx-auto space-y-8">
                <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6">
                    <div>
                        <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Medicine Verification</h1>
                        <p className="text-gray-500 mt-2 font-medium">Approve surplus supplies before they map to inventory.</p>
                    </div>
                    <div className="flex bg-white p-1 rounded-lg shadow-sm border border-gray-200 w-full sm:w-auto">
                        {['pending', 'all'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={`flex-1 sm:flex-none px-6 py-2 text-sm font-bold rounded-md transition capitalize tracking-wide ${activeTab === tab ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                            >
                                {tab} Medicines
                            </button>
                        ))}
                    </div>
                </header>

                <main className="min-h-[500px]">
                    {loading ? (
                        <div className="text-center py-20 text-gray-500 animate-pulse font-bold tracking-widest uppercase">Fetching Records...</div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {medicines.length === 0 ? (
                                <div className="col-span-2 text-center py-32 bg-white rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center">
                                    <h3 className="text-xl font-bold text-gray-400">Queue is Clear</h3>
                                    <p className="text-gray-400 font-medium italic">No medicines found in this category.</p>
                                </div>
                            ) : (
                                medicines.map((med) => (
                                    <div key={med.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden card-shadow">
                                        <div className="p-6 border-b border-gray-50">
                                            <div className="flex justify-between items-start mb-4">
                                                <div>
                                                    <span className="inline-block px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase bg-gray-100 text-gray-600 tracking-wider mb-2">
                                                        {med.category}
                                                    </span>
                                                    <h3 className="text-xl font-bold text-gray-900 leading-tight">{med.name}</h3>
                                                    {med.generic_name && (
                                                        <p className="text-sm text-gray-500 font-medium italic mt-1">{med.generic_name}</p>
                                                    )}
                                                </div>
                                                <div className="flex flex-col items-end gap-2">
                                                    <StatusBadge status={med.verification_status} />
                                                    {med.is_expired_flagged && (
                                                        <span className="text-[10px] bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">Expired</span>
                                                    )}
                                                </div>
                                            </div>
                                            
                                            <div className="grid grid-cols-2 gap-4 mt-6">
                                                <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
                                                    <p className="text-[10px] uppercase font-black tracking-wider text-gray-400 mb-1">Stock</p>
                                                    <p className="font-bold text-gray-900">{med.quantity} Units <span className="text-xs text-gray-500">@ ₹{med.mrp}</span></p>
                                                </div>
                                                <div className={`rounded-lg p-3 border ${new Date(med.expiry_date) < new Date() ? 'bg-red-50 border-red-100' : 'bg-gray-50 border-gray-100'}`}>
                                                    <p className="text-[10px] uppercase font-black tracking-wider text-gray-400 mb-1">Expiry</p>
                                                    <p className="font-bold text-gray-900 flex items-center">
                                                        {med.expiry_date}
                                                        <ExpirySoonBadge expiryDate={med.expiry_date} />
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="bg-slate-50 p-4 border-b border-gray-50 text-sm">
                                            <p className="font-bold text-gray-700 uppercase tracking-widest text-[10px] mb-2">Seller Information</p>
                                            <p className="font-bold text-slate-800">{med.seller_info?.name || med.seller_name}</p>
                                            {med.seller_info && (
                                                <p className="text-slate-500 mt-1 capitalize text-xs">
                                                    {med.seller_info.entity_type} • {med.seller_info.city}, {med.seller_info.state}
                                                </p>
                                            )}
                                            {med.seller_info?.license && (
                                                <p className="text-slate-400 font-mono text-xs mt-1 border-t border-slate-200 inline-block pt-1">
                                                    LIC: {med.seller_info.license}
                                                </p>
                                            )}
                                        </div>

                                        {med.verification_status === 'pending' && (
                                            <div className="p-4 bg-white flex space-x-3">
                                                <button 
                                                    onClick={() => handleApprove(med.id)}
                                                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white transition py-2.5 rounded-lg text-sm font-bold shadow-sm flex justify-center items-center"
                                                >
                                                    <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                                    Approve batch
                                                </button>
                                                <button 
                                                    onClick={() => handleRejectClick(med)}
                                                    className="flex-1 bg-white border-2 border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg py-2.5 text-sm font-bold transition flex justify-center items-center"
                                                >
                                                    <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                                    Reject
                                                </button>
                                            </div>
                                        )}

                                        {med.verification_status === 'rejected' && med.rejection_reason && (
                                            <div className="p-4 bg-rose-50 border-t border-rose-100 text-xs">
                                                <span className="font-bold text-rose-800">Rejection Reason:</span> 
                                                <p className="text-rose-600 mt-1">{med.rejection_reason}</p>
                                            </div>
                                        )}
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </main>
            </div>

            <RejectModal 
                isOpen={isModalOpen} 
                onClose={() => setIsModalOpen(false)} 
                onConfirm={handleRejectConfirm}
                entityName={selectedMedicine?.name}
            />
        </div>
    );
};

export default AdminMedicines;
