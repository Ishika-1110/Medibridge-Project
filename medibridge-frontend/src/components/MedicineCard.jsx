import React from 'react';
import { Link } from 'react-router-dom';
import ExpirySoonBadge from './ExpirySoonBadge';
import TrustLevelBadge from './TrustLevelBadge';
import { motion } from 'motion/react';
import { MapPin, ArrowRight } from 'lucide-react';

const MedicineCard = ({ item }) => {
    const { inventory, medicine, seller } = item;
    
    // Support two different shapes depending on if it's the flattened API response or deeply nested
    // The inventory GET /medicines returns a flattened shape for the list view
    const medName = medicine?.name || item.name;
    const medGeneric = medicine?.generic_name || item.generic_name;
    const medCategory = medicine?.category || item.category;
    const invQuantity = inventory?.available_quantity || item.available_quantity;
    const invPrice = inventory?.listed_price || item.listed_price;
    const medExpiry = medicine?.expiry_date || item.expiry_date;
    const sellerCity = seller?.city || item.seller?.city;
    const sellerState = seller?.state || item.seller?.state;
    const inventoryId = inventory?.id || item.inventory_id;
    const distanceKm = inventory?.distance_km ?? item.distance_km;
    
    return (
        <motion.div 
            whileHover={{ y: -5 }} 
            className="card-shadow bg-white rounded-[32px] p-6 flex flex-col h-full border border-gray-100 relative group overflow-hidden"
        >
            <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-[100px] -z-10 transition-transform group-hover:scale-110"></div>
            
            <div className="flex justify-between items-start mb-4">
                <span className="inline-block px-3 py-1 rounded-full text-[10px] font-black tracking-widest uppercase bg-gray-100 text-gray-600">
                    {medCategory}
                </span>
                <ExpirySoonBadge expiryDate={medExpiry} />
            </div>
            
            <h3 className="text-xl font-display font-bold text-gray-900 leading-tight line-clamp-2 mt-2">
                {medName}
            </h3>
            {medGeneric && (
                <p className="text-sm text-gray-500 font-medium mt-1 line-clamp-1">{medGeneric}</p>
            )}
            
            <div className="mt-8 grid grid-cols-2 gap-4 flex-grow">
                <div className="bg-gray-50 p-4 rounded-2xl">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1">Stock</p>
                    <p className="text-gray-900 font-display font-bold text-2xl flex items-baseline gap-1">
                        {invQuantity}
                        <span className="text-xs font-semibold text-gray-500">units</span>
                    </p>
                </div>
                <div className="bg-gray-50 p-4 rounded-2xl">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1">Price</p>
                    <p className="text-primary font-display font-bold text-2xl">
                        ₹{invPrice}
                    </p>
                </div>
            </div>
            
            <div className="pt-6 mt-6 border-t border-gray-100 flex items-center justify-between">
                <div className="flex flex-col gap-1.5 overflow-hidden pr-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 truncate">
                        <MapPin size={14} className="text-gray-400 shrink-0" />
                        <span className="truncate">
                            {distanceKm != null ? `${distanceKm} km away • ${sellerCity}, ${sellerState}` : `${sellerCity}, ${sellerState}`}
                        </span>
                    </div>
                    {item.seller_trust_level && item.seller_trust_level !== 'unrated' && (
                        <div className="flex items-center gap-1.5 ml-0.5">
                            <TrustLevelBadge level={item.seller_trust_level} className="scale-90 origin-left border-0 pl-0" />
                            <span className="text-[10px] font-bold text-gray-700 bg-gray-100 px-1.5 py-0.5 rounded">
                                ★ {Number(item.seller_average_score).toFixed(1)}
                            </span>
                        </div>
                    )}
                </div>
                
                <Link 
                    to={`/inventory/medicines/${inventoryId}`}
                    className="shrink-0 flex items-center justify-center w-10 h-10 rounded-xl bg-primary/5 text-primary hover:bg-primary hover:text-white transition-colors"
                    title="View Details"
                >
                    <ArrowRight size={18} />
                </Link>
            </div>
        </motion.div>
    );
};

export default MedicineCard;
