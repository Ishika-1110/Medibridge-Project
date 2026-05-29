import React, { useState, useEffect } from 'react';
import { adminApi } from '../../api/admin';
import StatusBadge from '../../components/StatusBadge';
import KitTypeBadge from '../../components/KitTypeBadge';
import KitItemsTable from '../../components/KitItemsTable';
import RejectModal from '../../components/RejectModal';
import Pagination from '../../components/Pagination';
import toast from 'react-hot-toast';

const AdminKits = () => {
    const [activeTab, setActiveTab] = useState('pending');
    const [kits, setKits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [expandedKit, setExpandedKit] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedKit, setSelectedKit] = useState(null);

    const fetchData = async (p = 1) => {
        setLoading(true);
        try {
            const { data } = activeTab === 'pending'
                ? await adminApi.getPendingKits({ page: p, per_page: 20 })
                : await adminApi.getAllKits({ page: p, per_page: 20 });
            setKits(data.data.kits || []);
            setTotalPages(data.data.total_pages || 1);
            setPage(p);
        } catch {
            toast.error('Failed to fetch kits.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchData(1); }, [activeTab]);

    const handleApprove = async (id) => {
        if (!window.confirm('Approve this kit? It will immediately enter Kit Inventory.')) return;
        try {
            await adminApi.approveKit(id);
            toast.success('Kit approved and added to inventory!');
            fetchData(page);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Approval failed.');
        }
    };

    const handleRejectConfirm = async (reason) => {
        try {
            await adminApi.rejectKit(selectedKit.id, reason);
            toast.success('Kit rejected.');
            setIsModalOpen(false);
            fetchData(page);
        } catch (err) {
            toast.error(err.response?.data?.message || 'Rejection failed.');
        }
    };

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-7xl mx-auto space-y-8">
                <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6">
                    <div>
                        <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Kit Verification</h1>
                        <p className="text-gray-500 mt-2 font-medium">Review bundled medicine kits before they enter buyer inventory.</p>
                    </div>
                    <div className="flex bg-white p-1 rounded-lg shadow-sm border border-gray-200">
                        {['pending', 'all'].map(tab => (
                            <button key={tab} onClick={() => setActiveTab(tab)}
                                className={`px-6 py-2 text-sm font-bold rounded-md transition capitalize tracking-wide ${activeTab === tab ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}>
                                {tab} Kits
                            </button>
                        ))}
                    </div>
                </header>

                {loading ? (
                    <div className="text-center py-24 animate-pulse text-gray-400 font-bold uppercase tracking-widest">Loading...</div>
                ) : kits.length === 0 ? (
                    <div className="text-center py-32 bg-white rounded-xl border-2 border-dashed border-gray-300">
                        <h3 className="text-xl font-bold text-gray-400">No kits found</h3>
                        <p className="text-gray-400 italic font-medium mt-1">The queue is clear.</p>
                    </div>
                ) : (
                    <div className="space-y-5">
                        {kits.map(kit => (
                            <div key={kit.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                                <div className="p-6">
                                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                                        <div className="flex-1">
                                            <div className="flex flex-wrap items-center gap-2 mb-2">
                                                <KitTypeBadge kitType={kit.kit_type} />
                                                <StatusBadge status={kit.verification_status} />
                                                {kit.is_expired_flagged && <span className="text-[10px] bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded uppercase">Expired</span>}
                                            </div>
                                            <h3 className="text-2xl font-extrabold text-gray-900">{kit.kit_name}</h3>
                                            {kit.description && <p className="text-gray-500 text-sm mt-1">{kit.description}</p>}
                                        </div>
                                        <div className="flex flex-col items-end gap-1 shrink-0">
                                            <p className="text-3xl font-black text-primary-700">₹{kit.price_per_kit}</p>
                                            <p className="text-xs text-gray-500 font-bold">{kit.num_kits} kits offered</p>
                                        </div>
                                    </div>

                                    <div className="mt-4 bg-slate-50 rounded-lg p-3 border border-slate-100 text-sm">
                                        <p className="font-black text-slate-500 uppercase text-[10px] tracking-widest mb-1">Seller</p>
                                        <p className="font-bold text-slate-800">{kit.seller_info?.name}</p>
                                        <p className="text-slate-500 capitalize text-xs">{kit.seller_info?.entity_type} · {kit.seller_info?.city}, {kit.seller_info?.state}</p>
                                    </div>

                                    <button
                                        onClick={() => setExpandedKit(expandedKit === kit.id ? null : kit.id)}
                                        className="mt-4 text-xs font-bold text-primary-600 hover:text-primary-800 transition flex items-center gap-1"
                                    >
                                        {expandedKit === kit.id ? '▲ Hide' : '▼ Show'} {kit.num_medicines} medicine(s)
                                    </button>

                                    {expandedKit === kit.id && (
                                        <div className="mt-4">
                                            <KitItemsTable items={kit.items || []} />
                                        </div>
                                    )}
                                </div>

                                {kit.verification_status === 'pending' && (
                                    <div className="px-6 py-4 bg-white border-t border-gray-100 flex gap-3">
                                        <button onClick={() => handleApprove(kit.id)} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white py-2.5 rounded-lg text-sm font-bold transition flex justify-center items-center gap-2">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                                            Approve Kit
                                        </button>
                                        <button onClick={() => { setSelectedKit(kit); setIsModalOpen(true); }} className="flex-1 bg-white border-2 border-rose-200 text-rose-600 hover:bg-rose-50 rounded-lg py-2.5 text-sm font-bold transition flex justify-center items-center gap-2">
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                                            Reject
                                        </button>
                                    </div>
                                )}
                                {kit.verification_status === 'rejected' && kit.rejection_reason && (
                                    <div className="px-6 py-3 bg-rose-50 border-t border-rose-100 text-xs text-rose-600">
                                        <strong>Reason:</strong> {kit.rejection_reason}
                                    </div>
                                )}
                            </div>
                        ))}
                        <Pagination currentPage={page} totalPages={totalPages} onPageChange={fetchData} />
                    </div>
                )}
            </div>

            <RejectModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onConfirm={handleRejectConfirm} entityName={selectedKit?.kit_name} />
        </div>
    );
};

export default AdminKits;
