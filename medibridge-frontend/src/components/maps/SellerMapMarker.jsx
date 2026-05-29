import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';

const SellerMapMarker = ({ seller, style, active = false, type = 'seller', onClick }) => {
    const markerColor = type === 'buyer' ? 'bg-blue-600' : active ? 'bg-emerald-700' : 'bg-emerald-500';

    return (
        <button
            type="button"
            onClick={onClick}
            className={`absolute -translate-x-1/2 -translate-y-1/2 transition-all ${active ? 'scale-125 z-20' : 'z-10'}`}
            style={style}
            title={seller?.seller_name || seller?.name || seller?.city || 'Map marker'}
        >
            <span className={`flex h-8 w-8 items-center justify-center rounded-full border-2 border-white text-white shadow-lg ${markerColor}`}>
                <MapPin size={16} />
            </span>
        </button>
    );
};

export const SellerMarkerInfo = ({ seller, itemType = 'medicine' }) => (
    <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-emerald-800">
                {seller.entity_type || 'facility'}
            </span>
            {seller.distance_km != null && (
                <span className="text-xs font-bold text-gray-600">{seller.distance_km} km away</span>
            )}
        </div>
        <div>
            <p className="text-sm font-bold text-gray-900">{seller.seller_name || seller.name || 'Buyer location'}</p>
            <p className="text-xs text-gray-500">{seller.city}, {seller.state}</p>
        </div>
        {seller.available_quantity != null && (
            <div className="grid grid-cols-2 gap-3 rounded-2xl bg-gray-50 p-3 text-xs">
                <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Stock</p>
                    <p className="font-bold text-gray-900">{seller.available_quantity}</p>
                </div>
                <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-gray-400">Price</p>
                    <p className="font-bold text-gray-900">Rs {seller.listed_price}</p>
                </div>
            </div>
        )}
        {seller.inventory_id && (
            <Link
                to={itemType === 'kit' ? `/inventory/kits/${seller.inventory_id}` : `/inventory/medicines/${seller.inventory_id}`}
                className="inline-flex text-xs font-bold text-primary hover:text-primary/80"
            >
                View in Inventory
            </Link>
        )}
    </div>
);

export default SellerMapMarker;
