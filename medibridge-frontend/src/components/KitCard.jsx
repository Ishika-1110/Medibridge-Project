import React from 'react';
import { Link } from 'react-router-dom';
import KitTypeBadge from './KitTypeBadge';
import TrustLevelBadge from './TrustLevelBadge';
import { motion } from 'motion/react';
import { MapPin, ArrowRight } from 'lucide-react';

const KitCard = ({ kit }) => {
    const {
        kit_inventory_id,
        kit_name,
        kit_type,
        listed_price,
        available_kits,
        num_medicines,
        seller,
        description,
        distance_km,
    } = kit;

    return (
        <motion.div 
            whileHover={{ y: -5 }} 
            className="card-shadow bg-white rounded-[32px] p-6 flex flex-col h-full border border-gray-100 relative group overflow-hidden"
        >
            <div className="absolute top-0 right-0 w-32 h-32 bg-secondary/5 rounded-bl-[100px] -z-10 transition-transform group-hover:scale-110"></div>
            
            <div className="flex justify-between items-start mb-4">
                <KitTypeBadge kitType={kit_type} />
                <span className="text-[10px] font-black tracking-widest uppercase text-gray-500 bg-gray-100 px-3 py-1 rounded-full">
                    {available_kits} kits left
                </span>
            </div>

            <h3 className="text-xl font-display font-bold text-gray-900 mt-2 leading-tight line-clamp-2">
                {kit_name}
            </h3>
            {description && (
                <p className="text-sm text-gray-500 mt-1 line-clamp-2">{description}</p>
            )}

            <div className="mt-8 grid grid-cols-2 gap-4 flex-grow">
                <div className="bg-gray-50 p-4 rounded-2xl">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1">Price / Kit</p>
                    <p className="text-primary font-display font-bold text-2xl flex items-baseline gap-1">
                        <span className="text-lg">₹</span>{listed_price}
                    </p>
                </div>
                <div className="bg-gray-50 p-4 rounded-2xl">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1">Medicines</p>
                    <p className="text-gray-900 font-display font-bold text-2xl flex items-baseline gap-1">
                        {num_medicines}
                        <span className="text-xs font-semibold text-gray-500">items</span>
                    </p>
                </div>
            </div>

            <div className="pt-6 mt-6 border-t border-gray-100 flex items-center justify-between">
                <div className="flex flex-col gap-1.5 overflow-hidden pr-4">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 truncate">
                        <MapPin size={14} className="text-gray-400 shrink-0" />
                        <span className="truncate">
                            {distance_km != null ? `${distance_km} km away • ${seller?.city}, ${seller?.state}` : `${seller?.city}, ${seller?.state}`}
                        </span>
                    </div>
                    {kit.seller_trust_score && kit.seller_trust_score.trust_level !== 'unrated' && (
                        <div className="flex items-center gap-1.5 ml-0.5">
                            <TrustLevelBadge level={kit.seller_trust_score.trust_level} className="scale-90 origin-left border-0 pl-0" />
                            <span className="text-[10px] font-bold text-gray-700 bg-gray-100 px-1.5 py-0.5 rounded">
                                ★ {Number(kit.seller_trust_score.average_score).toFixed(1)}
                            </span>
                        </div>
                    )}
                </div>
                <Link
                    to={`/inventory/kits/${kit_inventory_id}`}
                    className="shrink-0 flex items-center justify-center w-10 h-10 rounded-xl bg-primary/5 text-primary hover:bg-primary hover:text-white transition-colors"
                    title="View Details"
                >
                    <ArrowRight size={18} />
                </Link>
            </div>
        </motion.div>
    );
};

export default KitCard;
