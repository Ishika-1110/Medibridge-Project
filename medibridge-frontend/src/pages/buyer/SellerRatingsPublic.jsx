import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import TrustScoreCard from '../../components/TrustScoreCard';
import RatingCard from '../../components/RatingCard';
import { Loader2, ArrowLeft } from 'lucide-react';

const SellerRatingsPublic = () => {
    const { sellerId } = useParams();
    const navigate = useNavigate();
    
    const [trustScore, setTrustScore] = useState(null);
    const [ratings, setRatings] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchPublicData = async () => {
            try {
                setLoading(true);
                const [tsRes, ratingsRes] = await Promise.all([
                    api.get(`/inventory/sellers/${sellerId}/trust-score`),
                    api.get(`/inventory/sellers/${sellerId}/ratings`)
                ]);
                setTrustScore(tsRes.data.data);
                setRatings(ratingsRes.data.data.ratings || []);
                setError(null);
            } catch (err) {
                setError("Failed to load seller reputation.");
            } finally {
                setLoading(false);
            }
        };
        fetchPublicData();
    }, [sellerId]);

    if (loading && !trustScore) {
        return <div className="flex-1 p-8 flex justify-center"><Loader2 className="animate-spin text-primary" size={40} /></div>;
    }

    return (
        <div className="flex-1 p-4 md:p-8 bg-slate-50 dark:bg-slate-900 min-h-screen">
            <div className="max-w-4xl mx-auto space-y-8">
                <button
                    onClick={() => navigate(-1)}
                    className="flex items-center text-slate-500 hover:text-slate-800 transition-colors mb-4"
                >
                    <ArrowLeft size={20} className="mr-2" />
                    Back to previous
                </button>

                <div>
                    <h1 className="text-3xl font-bold font-display text-slate-900 dark:text-white">Seller Profile</h1>
                    <p className="text-slate-500 dark:text-slate-400 mt-1">
                        View comprehensive reputation metrics for this seller.
                    </p>
                </div>

                {error ? (
                    <div className="bg-red-50 text-red-700 p-6 rounded-2xl border border-red-100">{error}</div>
                ) : (
                    <>
                        <TrustScoreCard trustScore={trustScore} />

                        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 card-shadow border-none">
                            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 pb-4 border-b border-slate-100 dark:border-slate-700">
                                Verified Buyer Reviews
                            </h2>

                            {ratings.length === 0 ? (
                                <div className="text-center py-12 text-slate-500 bg-slate-50 dark:bg-slate-900/50 rounded-2xl">
                                    No reviews have been submitted for this seller yet.
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    {ratings.map(rating => (
                                        <RatingCard key={rating.id} rating={rating} />
                                    ))}
                                </div>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div>
    );
};

export default SellerRatingsPublic;
