import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../api/axios';
import StarRating from '../../components/StarRating';

const RateOrder = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [order, setOrder] = useState(null);
    const [eligibleData, setEligibleData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    
    // Form state
    const [score, setScore] = useState(0);
    const [review, setReview] = useState('');
    const [error, setError] = useState(null);

    useEffect(() => {
        const fetchEligibility = async () => {
            try {
                const res = await api.get('/buyer/ratings/eligible-orders', { params: { order_id: id } });
                const eligibleList = res.data?.data?.eligible_orders || [];
                const thisOrderEligible = eligibleList.find(o => Number(o.order.id) === Number(id));
                
                if (thisOrderEligible) {
                    setOrder(thisOrderEligible.order);
                    setEligibleData(thisOrderEligible);
                } else {
                    setError("This order is not eligible for rating, or you have already rated it.");
                }
            } catch (err) {
                setError(err.response?.data?.message || err.message);
            } finally {
                setLoading(false);
            }
        };
        fetchEligibility();
    }, [id]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        
        if (score === 0) {
            setError("Please select a star rating.");
            return;
        }

        try {
            setSubmitting(true);
            await api.post('/buyer/ratings', {
                order_id: Number(id),
                score,
                review
            });
            // Redirect to ratings history on success
            navigate('/buyer/ratings', { state: { message: "Rating submitted successfully!" } });
        } catch (err) {
            setError(err.response?.data?.message || "Failed to submit rating.");
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="p-8 flex justify-center"><div className="animate-spin h-8 w-8 border-4 border-indigo-500 border-t-transparent rounded-full"></div></div>;

    if (error && !eligibleData) {
        return (
            <div className="max-w-3xl mx-auto p-8">
                <div className="bg-red-50 text-red-700 p-6 rounded-2xl mb-6">
                    <h2 className="text-xl font-bold mb-2">Unavailable</h2>
                    <p>{error}</p>
                </div>
                <button onClick={() => navigate('/buyer/orders')} className="text-indigo-600 font-medium hover:underline">
                    &larr; Back to Orders
                </button>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto p-4 md:p-8">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">Rate Your Seller</h1>
            <p className="text-slate-500 dark:text-slate-400 mb-8">
                Your feedback helps us maintain a trustworthy marketplace.
            </p>

            <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 rounded-3xl p-6 md:p-8 shadow-sm border border-slate-100 dark:border-slate-700/50">
                <div className="mb-6 pb-6 border-b border-slate-100 dark:border-slate-700/50">
                    <h3 className="font-semibold text-slate-700 dark:text-slate-200 mb-1">
                        Order #{order.id}
                    </h3>
                    <p className="text-slate-500 dark:text-slate-400 mb-1 text-sm">
                        Seller: <span className="font-medium">{eligibleData.seller_name || 'Anonymous Seller'}</span>
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 text-sm">
                        Item: {eligibleData.item_name}
                    </p>
                </div>

                <div className="mb-8">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                        How would you rate your experience? <span className="text-red-500">*</span>
                    </label>
                    <StarRating rating={score} interactive={true} onRate={setScore} className="scale-125 ml-2" />
                </div>

                <div className="mb-8">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                        Write a review (Optional)
                    </label>
                    <textarea
                        value={review}
                        onChange={(e) => setReview(e.target.value)}
                        placeholder="Share details about the dispatch time, item quality, or communication..."
                        className="w-full bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl p-4 focus:ring-2 focus:ring-indigo-500 min-h-[120px] resize-y"
                        maxLength="500"
                    />
                    <div className="flex justify-end mt-1">
                        <span className={`text-xs ${review.length > 450 ? 'text-orange-500' : 'text-slate-400'}`}>
                            {review.length}/500
                        </span>
                    </div>
                </div>

                {error && (
                    <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-xl text-sm">
                        {error}
                    </div>
                )}

                <div className="flex gap-4">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        disabled={submitting}
                        className="flex-1 px-4 py-3 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="flex-1 px-4 py-3 bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-600 hover:to-indigo-700 text-white font-medium rounded-xl shadow-md transition-all flex items-center justify-center"
                    >
                        {submitting ? 'Submitting...' : 'Submit Rating'}
                    </button>
                </div>
            </form>
        </div>
    );
};

export default RateOrder;
