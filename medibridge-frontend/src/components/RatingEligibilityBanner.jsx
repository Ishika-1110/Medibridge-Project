import React from 'react';
import { useNavigate } from 'react-router-dom';

const RatingEligibilityBanner = ({ orderId, eligibleData }) => {
    const navigate = useNavigate();
    
    // If not eligible OR we don't have eligible data, don't show the banner at all
    if (!eligibleData || !eligibleData.eligible) return null;

    const { days_remaining_to_rate } = eligibleData;

    return (
        <div className="bg-gradient-to-r from-teal-50 to-indigo-50 dark:from-teal-900/40 dark:to-indigo-900/40 border border-teal-200 dark:border-teal-800 rounded-2xl p-5 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
            <div>
                <h4 className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <svg className="w-5 h-5 text-teal-600 dark:text-teal-400" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                    </svg>
                    Rate Your Experience
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
                    Help others by sharing your feedback. You have {days_remaining_to_rate} days left to rate this order.
                </p>
            </div>
            
            <button
                onClick={() => navigate(`/buyer/rate-order/${orderId}`)}
                className="shrink-0 px-6 py-2.5 bg-gradient-to-r from-teal-500 to-indigo-600 hover:from-teal-600 hover:to-indigo-700 text-white font-medium rounded-xl shadow-md transition-all focus:ring-2 focus:ring-teal-500 focus:outline-none"
            >
                Write Review
            </button>
        </div>
    );
};

export default RatingEligibilityBanner;
