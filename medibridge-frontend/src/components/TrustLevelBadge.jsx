import React from 'react';

const TrustLevelBadge = ({ level, className = '' }) => {
    const levelConfig = {
        unrated: { label: 'Unrated', colors: 'bg-gray-100 text-gray-800 border-gray-200' },
        bronze: { label: 'Bronze Seller', colors: 'bg-orange-100 text-orange-800 border-orange-200' },
        silver: { label: 'Silver Seller', colors: 'bg-slate-100 text-slate-800 border-slate-300' },
        gold: { label: 'Gold Seller', colors: 'bg-yellow-100 text-yellow-800 border-yellow-300' },
        platinum: { label: 'Platinum Seller', colors: 'bg-indigo-100 text-indigo-800 border-indigo-300' }
    };

    const config = levelConfig[level?.toLowerCase()] || levelConfig.unrated;

    return (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${config.colors} ${className}`}>
            {config.label}
        </span>
    );
};

export default TrustLevelBadge;
