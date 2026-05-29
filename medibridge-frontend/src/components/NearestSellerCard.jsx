import React from 'react';
import TrustLevelBadge from './TrustLevelBadge';

const NearestSellerCard = ({ seller, selected = false, onSelect, label = 'Choose This Nearby Seller' }) => {
    return (
        <div className={`rounded-[28px] border p-5 transition-all ${selected ? 'border-primary bg-primary/5 shadow-md' : 'border-gray-200 bg-white'}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <p className="text-lg font-bold text-gray-900">{seller.seller_name}</p>
                    <p className="text-sm capitalize text-gray-500">{seller.entity_type} • {seller.city}, {seller.state}</p>
                </div>
                {seller.trust_level && seller.trust_level !== 'unrated' && <TrustLevelBadge level={seller.trust_level} />}
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl bg-gray-50 p-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Distance</p>
                    <p className="font-bold text-gray-900">{seller.distance_km != null ? `${seller.distance_km} km away` : 'Unavailable'}</p>
                </div>
                <div className="rounded-2xl bg-gray-50 p-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Stock</p>
                    <p className="font-bold text-gray-900">{seller.available_quantity}</p>
                </div>
                <div className="rounded-2xl bg-gray-50 p-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Price</p>
                    <p className="font-bold text-gray-900">Rs {seller.listed_price}</p>
                </div>
            </div>
            {onSelect && (
                <button type="button" onClick={() => onSelect(seller)} className="mt-4 inline-flex rounded-full bg-primary px-5 py-2 text-sm font-bold text-white hover:bg-primary/90">
                    {label}
                </button>
            )}
        </div>
    );
};

export default NearestSellerCard;
