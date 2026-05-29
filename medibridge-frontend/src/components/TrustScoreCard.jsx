import React from 'react';
import StarRating from './StarRating';
import TrustLevelBadge from './TrustLevelBadge';

const TrustScoreCard = ({ trustScore }) => {
    if (!trustScore) return null;

    const {
        total_ratings = 0,
        average_score = 0,
        five_star_count = 0,
        four_star_count = 0,
        three_star_count = 0,
        two_star_count = 0,
        one_star_count = 0,
        trust_level = 'unrated',
    } = trustScore;

    const calculatePercentage = (count) => {
        if (total_ratings === 0) return 0;
        return (count / total_ratings) * 100;
    };

    const ratingBars = [
        { stars: 5, count: five_star_count, percent: calculatePercentage(five_star_count) },
        { stars: 4, count: four_star_count, percent: calculatePercentage(four_star_count) },
        { stars: 3, count: three_star_count, percent: calculatePercentage(three_star_count) },
        { stars: 2, count: two_star_count, percent: calculatePercentage(two_star_count) },
        { stars: 1, count: one_star_count, percent: calculatePercentage(one_star_count) },
    ];

    return (
        <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md rounded-3xl p-6 md:p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:shadow-[0_8px_30px_rgb(0,0,0,0.2)] border border-slate-100 dark:border-slate-700/50 mb-8">
            <h3 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-teal-600 to-indigo-600 dark:from-teal-400 dark:to-indigo-400 mb-6">
                Seller Trust Score
            </h3>
            
            <div className="flex flex-col md:flex-row items-center gap-8">
                {/* Left side: Overall Score */}
                <div className="flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-900/50 rounded-2xl w-full md:w-1/3">
                    <div className="text-5xl font-black text-slate-800 dark:text-white mb-2">
                        {average_score.toFixed(1)}
                    </div>
                    <StarRating rating={Math.round(average_score)} className="mb-3" />
                    <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
                        Based on {total_ratings} {total_ratings === 1 ? 'rating' : 'ratings'}
                    </p>
                    <TrustLevelBadge level={trust_level} />
                </div>

                {/* Right side: Rating Bars */}
                <div className="w-full md:w-2/3 flex flex-col gap-3">
                    {ratingBars.map((bar) => (
                        <div key={bar.stars} className="flex items-center gap-4 text-sm">
                            <div className="w-12 text-slate-600 dark:text-slate-300 font-medium whitespace-nowrap">
                                {bar.stars} star
                            </div>
                            <div className="flex-1 h-3 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                                <div 
                                    className="h-full bg-gradient-to-r from-teal-400 to-indigo-500 rounded-full"
                                    style={{ width: `${bar.percent}%` }}
                                ></div>
                            </div>
                            <div className="w-8 text-right text-slate-500 dark:text-slate-400">
                                {bar.count}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default TrustScoreCard;
