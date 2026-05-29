import React from 'react';

/**
 * Displays a summary of the allocation limits and current buyer usage
 * before they submit a purchase request.
 */
const AllocationSummary = ({ item, rule, usage }) => {
    if (!rule) return (
        <div className="p-4 bg-gray-50 rounded-lg border border-gray-200 text-xs font-medium text-gray-500 italic">
            No specific allocation rules found for this item type. Standard verification applies.
        </div>
    );

    const { max_quantity_per_request, max_quantity_per_month, lifetime_cap } = rule;
    const { monthly_total, lifetime_total } = usage;

    return (
        <div className="space-y-4">
            <h4 className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-2">Purchase Eligibility</h4>
            
            <div className="grid grid-cols-1 gap-3">
                {/* Per-Request Limit */}
                <div className="flex justify-between items-center bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
                    <div>
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-tight">Per Request Limit</p>
                        <p className="text-sm font-black text-gray-900">{max_quantity_per_request} units</p>
                    </div>
                    <div className="text-right">
                        <span className="text-[10px] font-bold px-2 py-1 bg-blue-50 text-blue-700 rounded-full border border-blue-100">Restriction</span>
                    </div>
                </div>

                {/* Monthly Usage */}
                <div className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
                    <div className="flex justify-between items-center mb-2">
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-tight">Monthly Allocation (Calendar)</p>
                        <p className="text-xs font-black text-gray-900">{monthly_total} / {max_quantity_per_month}</p>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                        <div 
                            className={`h-1.5 rounded-full transition-all duration-500 ${ (monthly_total / max_quantity_per_month) > 0.8 ? 'bg-amber-500' : 'bg-primary-600' }`}
                            style={{ width: `${Math.min((monthly_total / max_quantity_per_month) * 100, 100)}%` }}
                        />
                    </div>
                </div>

                {/* Lifetime Usage (if applicable) */}
                {lifetime_cap && (
                    <div className="bg-white p-3 rounded-lg border border-gray-100 shadow-sm">
                        <div className="flex justify-between items-center mb-2">
                            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-tight">Lifetime Cap</p>
                            <p className="text-xs font-black text-gray-900">{lifetime_total} / {lifetime_cap}</p>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                            <div 
                                className="h-1.5 bg-indigo-600 rounded-full" 
                                style={{ width: `${Math.min((lifetime_total / lifetime_cap) * 100, 100)}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>

            <p className="text-[10px] text-gray-400 font-medium leading-relaxed italic">
                * These limits are automatically checked by the MediBridge engine. High-volume orders may trigger a manual admin review flag.
            </p>
        </div>
    );
};

export default AllocationSummary;
