import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import api from '../../api/axios';
import RatingCard from '../../components/RatingCard';
import TrustLevelBadge from '../../components/TrustLevelBadge';

const MyRatings = () => {
    const location = useLocation();
    const [activeTab, setActiveTab] = useState('pending'); // 'pending' or 'submitted'
    
    // Tab Data
    const [submitted, setSubmitted] = useState({ items: [], loading: true, error: null });
    const [pending, setPending] = useState({ items: [], loading: true, error: null });
    
    // Success message from redirection
    const [message, setMessage] = useState(location.state?.message || '');

    useEffect(() => {
        if (message) {
            const timer = setTimeout(() => setMessage(''), 5000);
            return () => clearTimeout(timer);
        }
    }, [message]);

    const fetchSubmitted = async () => {
        try {
            const res = await api.get('/buyer/ratings');
            setSubmitted({ items: res.data.data.ratings, loading: false, error: null });
        } catch (err) {
            setSubmitted(prev => ({ ...prev, loading: false, error: "Failed to load submitted ratings" }));
        }
    };

    const fetchPending = async () => {
        try {
            const res = await api.get('/buyer/ratings/eligible-orders');
            setPending({ items: res.data.data.eligible_orders, loading: false, error: null });
        } catch (err) {
            setPending(prev => ({ ...prev, loading: false, error: "Failed to load pending ratings" }));
        }
    };

    useEffect(() => {
        if (activeTab === 'submitted') fetchSubmitted();
        else fetchPending();
    }, [activeTab]);

    return (
        <div className="flex-1 p-4 md:p-8 bg-slate-50 dark:bg-slate-900 min-h-screen">
            <div className="max-w-5xl mx-auto space-y-8">
                <div className="flex justify-between items-center">
                    <h1 className="text-3xl font-bold text-slate-900 dark:text-white">My Ratings</h1>
                </div>

                {message && (
                    <div className="p-4 bg-teal-50 dark:bg-teal-900/20 text-teal-700 dark:text-teal-400 border border-teal-200 dark:border-teal-800 rounded-2xl shadow-sm">
                        {message}
                    </div>
                )}

                <div className="bg-white/70 dark:bg-slate-800/70 p-1.5 rounded-xl border border-slate-200 dark:border-slate-700 inline-flex shadow-sm">
                    <button
                        onClick={() => setActiveTab('pending')}
                        className={`px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
                            activeTab === 'pending'
                                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        Pending Reviews
                    </button>
                    <button
                        onClick={() => setActiveTab('submitted')}
                        className={`px-6 py-2.5 rounded-lg text-sm font-medium transition-all ${
                            activeTab === 'submitted'
                                ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-sm'
                                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                    >
                        Submitted History
                    </button>
                </div>

                {/* Tab Content */}
                {activeTab === 'pending' && (
                    <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-6 shadow-sm">
                        {pending.loading ? (
                            <div className="text-center py-12 text-slate-500">Loading...</div>
                        ) : pending.error ? (
                            <div className="text-center py-12 text-red-500">{pending.error}</div>
                        ) : pending.items.length === 0 ? (
                            <div className="text-center py-12">
                                <p className="text-slate-500 dark:text-slate-400">You have no pending ratings to submit.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                {pending.items.map(item => (
                                    <div key={item.order.id} className="bg-slate-50 dark:bg-slate-900/50 rounded-2xl p-5 border border-slate-100 dark:border-slate-800 flex flex-col justify-between hover:shadow-md transition-shadow">
                                        <div className="mb-4">
                                            <div className="flex justify-between items-start mb-2">
                                                <h3 className="font-semibold text-slate-800 dark:text-slate-200">
                                                    Order #{item.order.id}
                                                </h3>
                                                <span className="text-xs font-medium px-2 py-1 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 rounded-md">
                                                    {item.days_remaining_to_rate} days left
                                                </span>
                                            </div>
                                            <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">
                                                <span className="font-medium text-slate-700 dark:text-slate-300">Item:</span> {item.item_name}
                                            </p>
                                            <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                                                <span className="font-medium text-slate-700 dark:text-slate-300">Seller:</span> {item.seller_name}
                                            </p>
                                        </div>
                                        <Link
                                            to={`/buyer/rate-order/${item.order.id}`}
                                            className="w-full text-center px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl transition-colors shadow-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                        >
                                            Rate Now
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {activeTab === 'submitted' && (
                    <div className="space-y-6">
                        {submitted.loading ? (
                            <div className="text-center py-12 text-slate-500">Loading history...</div>
                        ) : submitted.error ? (
                            <div className="text-center py-12 text-red-500">{submitted.error}</div>
                        ) : submitted.items.length === 0 ? (
                            <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl p-12 text-center">
                                <p className="text-slate-500 dark:text-slate-400">You haven't submitted any ratings yet.</p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 gap-4">
                                {submitted.items.map(rating => (
                                    <div key={rating.id} className="relative">
                                        <RatingCard rating={rating} showSeller={true} />
                                        <div className="absolute top-4 right-4 flex flex-col items-end">
                                            <span className="text-xs text-slate-500 dark:text-slate-400 mb-1">Seller Trust Status</span>
                                            <TrustLevelBadge level={rating.current_trust_level} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default MyRatings;
