import React, { useState, useEffect } from 'react';
import api from '../../api/axios';
import TrustScoreCard from '../../components/TrustScoreCard';
import RatingCard from '../../components/RatingCard';
import { Loader2, TrendingUp, Star } from 'lucide-react';
import { motion } from 'motion/react';

const SellerRatings = () => {
    const [trustScore, setTrustScore] = useState(null);
    const [ratings, setRatings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // Filters
    const [filterScore, setFilterScore] = useState('all');

    useEffect(() => {
        const fetchReputation = async () => {
            try {
                setLoading(true);
                const [tsRes, ratingsRes] = await Promise.all([
                    api.get('/seller/ratings/trust-score'),
                    api.get('/seller/ratings', { params: filterScore !== 'all' ? { score: filterScore } : {} })
                ]);
                setTrustScore(tsRes.data.data);
                setRatings(ratingsRes.data.data.ratings || []);
                setError(null);
            } catch (err) {
                setError("Failed to load reputation data.");
            } finally {
                setLoading(false);
            }
        };
        fetchReputation();
    }, [filterScore]);

    if (loading && !trustScore) {
        return <div className="flex-1 p-8 flex justify-center"><Loader2 className="animate-spin text-primary" size={40} /></div>;
    }

    return (
        <div className="flex-1 p-4 md:p-8 bg-slate-50 dark:bg-slate-900 min-h-screen">
            <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
                <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-400 to-indigo-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                        <Star className="w-6 h-6 fill-white" />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold font-display text-slate-900 dark:text-white">Reputation Hub</h1>
                        <p className="text-slate-500 dark:text-slate-400">Monitor your Trust Score and buyer feedback.</p>
                    </div>
                </div>

                {error && (
                    <div className="p-4 bg-red-50 text-red-700 rounded-2xl border border-red-100">{error}</div>
                )}

                <TrustScoreCard trustScore={trustScore} />

                <div className="bg-white dark:bg-slate-800 rounded-[40px] p-8 card-shadow border-none">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 border-b border-gray-100 dark:border-slate-700 pb-4">
                        <h2 className="text-2xl font-display font-bold text-gray-900 dark:text-white">Recent Feedback</h2>
                        
                        <div className="mt-4 sm:mt-0 flex items-center gap-2 bg-slate-50 dark:bg-slate-900 rounded-xl p-1">
                            {['all', 5, 4, 3, 2, 1].map(score => (
                                <button
                                    key={score}
                                    onClick={() => setFilterScore(score.toString())}
                                    className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all ${
                                        filterScore === score.toString()
                                            ? 'bg-white dark:bg-slate-700 text-indigo-600 shadow-sm'
                                            : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                                    }`}
                                >
                                    {score === 'all' ? 'All' : `${score}★`}
                                </button>
                            ))}
                        </div>
                    </div>

                    {loading ? (
                        <div className="flex justify-center py-12"><Loader2 className="animate-spin text-primary" size={32} /></div>
                    ) : ratings.length === 0 ? (
                        <div className="text-center py-16 bg-slate-50 dark:bg-slate-900/50 rounded-3xl">
                            <Star className="mx-auto h-12 w-12 text-slate-300 dark:text-slate-600 mb-3" />
                            <p className="text-slate-500 font-medium">No reviews found for this filter.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {ratings.map(rating => (
                                <RatingCard key={rating.id} rating={rating} />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default SellerRatings;
