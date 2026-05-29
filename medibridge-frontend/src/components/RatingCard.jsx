import React from 'react';
import StarRating from './StarRating';

const RatingCard = ({ rating, showSeller = false }) => {
    // Format date nicely
    const dateStr = new Date(rating.created_at).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    });

    const entityLabel = rating?.buyer_entity_type 
        ? rating.buyer_entity_type.charAt(0).toUpperCase() + rating.buyer_entity_type.slice(1).replace('_', ' ')
        : 'Buyer';

    return (
        <div className="bg-white/60 dark:bg-slate-800/60 rounded-2xl p-5 border border-slate-100 dark:border-slate-700/50 shadow-sm transition-all hover:bg-white/80 dark:hover:bg-slate-800/80">
            <div className="flex items-start justify-between mb-3">
                <div>
                    <StarRating rating={rating.score} className="mb-2" />
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                        Anonymous {entityLabel}
                    </p>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                    {dateStr}
                </span>
            </div>

            {rating.item_name && (
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-2 font-medium">
                    Order: <span className="text-indigo-600 dark:text-indigo-400">{rating.item_name}</span>
                </div>
            )}

            {showSeller && rating.seller_name && (
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-2 font-medium">
                    Seller: <span className="text-teal-600 dark:text-teal-400">{rating.seller_name}</span>
                </div>
            )}

            {rating.review ? (
                <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed mt-3">
                    &quot;{rating.review}&quot;
                </p>
            ) : (
                <p className="text-slate-400 dark:text-slate-500 text-sm italic mt-3">
                    No written review provided.
                </p>
            )}
        </div>
    );
};

export default RatingCard;
