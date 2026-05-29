import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import RatingCard from '../../components/RatingCard';
import HideRatingModal from '../../components/HideRatingModal';
import { Loader2, EyeOff, Eye, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import Pagination from '../../components/Pagination';

const AdminRatings = () => {
    const [ratings, setRatings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    
    // Filters
    const [scoreFilter, setScoreFilter] = useState('');
    const [statusFilter, setStatusFilter] = useState('');

    const [modalData, setModalData] = useState(null);

    const fetchRatings = async (p = 1) => {
        setLoading(true);
        try {
            const params = { page: p, per_page: 20 };
            if (scoreFilter) params.score = scoreFilter;
            if (statusFilter) params.status = statusFilter;
            
            const res = await api.get('/admin/ratings', { params });
            setRatings(res.data.data.ratings);
            setTotalPages(res.data.data.total_pages);
            setPage(p);
        } catch (err) {
            toast.error("Failed to load ratings for moderation.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRatings(1);
    }, [scoreFilter, statusFilter]);

    const handleHide = async (id, reason) => {
        try {
            await api.put(`/admin/ratings/${id}/hide`, { moderation_reason: reason });
            toast.success("Rating hidden successfully.");
            setModalData(null);
            fetchRatings(page);
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to hide rating.");
        }
    };

    const handleRestore = async (id) => {
        if (!window.confirm("Restore this rating so it becomes visible again?")) return;
        try {
            await api.put(`/admin/ratings/${id}/restore`);
            toast.success("Rating restored successfully.");
            fetchRatings(page);
        } catch (err) {
            toast.error(err.response?.data?.message || "Failed to restore rating.");
        }
    };

    return (
        <div className="flex-1 p-4 md:p-8 bg-slate-50 dark:bg-slate-900 min-h-screen">
            <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
                
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <h1 className="text-3xl font-bold font-display text-slate-900 dark:text-white">Rating Moderation</h1>
                        <p className="text-slate-500 dark:text-slate-400 mt-1">
                            Monitor and moderate seller reviews to ensure community trust.
                        </p>
                    </div>
                </div>

                {/* Filters */}
                <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-sm border border-slate-100 dark:border-slate-700/50 flex flex-wrap gap-4">
                    <select
                        className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500"
                        value={scoreFilter}
                        onChange={(e) => setScoreFilter(e.target.value)}
                    >
                        <option value="">All Scores</option>
                        <option value="5">5 Stars</option>
                        <option value="4">4 Stars</option>
                        <option value="3">3 Stars</option>
                        <option value="2">2 Stars</option>
                        <option value="1">1 Star</option>
                    </select>

                    <select
                        className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-xl px-4 py-2.5 outline-none focus:ring-2 focus:ring-indigo-500"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="">All Statuses</option>
                        <option value="visible">Visible</option>
                        <option value="hidden">Hidden</option>
                    </select>
                </div>

                {/* Content */}
                <div className="bg-white dark:bg-slate-800 rounded-[40px] p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border-none min-h-[400px]">
                    {loading ? (
                        <div className="flex justify-center items-center h-64">
                            <Loader2 className="animate-spin text-indigo-600" size={40} />
                        </div>
                    ) : ratings.length === 0 ? (
                        <div className="text-center py-20 bg-slate-50 dark:bg-slate-900/50 rounded-3xl">
                            <Search className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600 mb-3" />
                            <h3 className="text-lg font-medium text-slate-900 dark:text-white">No ratings found</h3>
                            <p className="text-slate-500 mt-1">Try adjusting your filters.</p>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
                                {ratings.map(rating => (
                                    <div key={rating.id} className="relative bg-slate-50 dark:bg-slate-900/50 rounded-3xl p-6 border border-slate-100 dark:border-slate-700">
                                        
                                        {rating.status === 'hidden' && (
                                            <div className="flex items-center gap-2 mb-4 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-4 py-2 rounded-xl text-sm font-bold">
                                                <EyeOff size={16} /> Hide Reason: {rating.moderation_reason}
                                            </div>
                                        )}

                                        <RatingCard rating={rating} showSeller={true} />
                                        
                                        <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700 flex justify-end gap-3">
                                            {rating.status === 'visible' ? (
                                                <button 
                                                    onClick={() => setModalData(rating)}
                                                    className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-xl font-medium text-sm transition-colors"
                                                >
                                                    <EyeOff size={16} /> Hide Rating
                                                </button>
                                            ) : (
                                                <button 
                                                    onClick={() => handleRestore(rating.id)}
                                                    className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl font-medium text-sm transition-colors"
                                                >
                                                    <Eye size={16} /> Restore Rating
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            
                            {totalPages > 1 && (
                                <div className="mt-8">
                                    <Pagination currentPage={page} totalPages={totalPages} onPageChange={fetchRatings} />
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {modalData && (
                <HideRatingModal 
                    rating={modalData} 
                    onClose={() => setModalData(null)} 
                    onConfirm={handleHide} 
                />
            )}
        </div>
    );
};

export default AdminRatings;
