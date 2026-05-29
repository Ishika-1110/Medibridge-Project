import React, { useState, useEffect } from 'react';
import { kitInventoryApi } from '../../api/kitInventory';
import KitCard from '../../components/KitCard';
import Pagination from '../../components/Pagination';
import toast from 'react-hot-toast';
import { KIT_TYPE_CONFIG } from '../../components/KitTypeBadge';

const KIT_TYPES = Object.entries(KIT_TYPE_CONFIG).map(([value, { label }]) => ({ value, label }));

const BuyerKitInventory = () => {
    const [kits, setKits] = useState([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [filters, setFilters] = useState({
        kit_name: '', kit_type: '', city: '', state: '', min_price: '', max_price: ''
    });
    const [applied, setApplied] = useState({});

    const fetchKits = async (p = 1, overrideFilters = null) => {
        setLoading(true);
        try {
            const params = { page: p, per_page: 20 };
            const f = overrideFilters ?? applied;
            Object.entries(f).forEach(([k, v]) => { if (v !== '') params[k] = v; });
            const { data } = await kitInventoryApi.getKits(params);
            setKits(data.data.kits || []);
            setTotalPages(data.data.total_pages || 1);
            setPage(p);
        } catch {
            toast.error('Failed to load kit inventory.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchKits(1, {}); }, []);

    const handleApply = () => { setApplied({ ...filters }); fetchKits(1, filters); };
    const handleReset = () => {
        const empty = { kit_name: '', kit_type: '', city: '', state: '', min_price: '', max_price: '' };
        setFilters(empty); setApplied({}); fetchKits(1, {});
    };

    return (
        <div className="flex-1 flex overflow-hidden bg-gray-50">
            {/* Sidebar */}
            <div className="hidden lg:block w-72 p-6 border-r border-gray-200 overflow-y-auto">
                <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                    <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4">Filter Kits</h3>
                    <div className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1">Search Kit Name</label>
                            <input type="text" value={filters.kit_name} onChange={e => setFilters(p => ({...p, kit_name: e.target.value}))} className="input-field" placeholder="e.g. Fever Relief..." />
                        </div>
                        <div>
                            <label className="block text-xs font-bold text-gray-700 mb-1">Kit Type</label>
                            <select value={filters.kit_type} onChange={e => setFilters(p => ({...p, kit_type: e.target.value}))} className="input-field">
                                <option value="">All Types</option>
                                {KIT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                            </select>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">City</label>
                                <input type="text" value={filters.city} onChange={e => setFilters(p => ({...p, city: e.target.value}))} className="input-field" placeholder="City" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">State</label>
                                <input type="text" value={filters.state} onChange={e => setFilters(p => ({...p, state: e.target.value}))} className="input-field" placeholder="State" />
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Min ₹</label>
                                <input type="number" value={filters.min_price} onChange={e => setFilters(p => ({...p, min_price: e.target.value}))} className="input-field" placeholder="0" />
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-gray-700 mb-1">Max ₹</label>
                                <input type="number" value={filters.max_price} onChange={e => setFilters(p => ({...p, max_price: e.target.value}))} className="input-field" placeholder="∞" />
                            </div>
                        </div>
                        <div className="pt-3 border-t border-gray-100 flex flex-col gap-2">
                            <button onClick={handleApply} className="btn-primary w-full justify-center text-sm py-2">Apply Filters</button>
                            <button onClick={handleReset} className="text-xs font-bold text-gray-500 hover:text-gray-900 transition text-center">Reset All</button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Main */}
            <div className="flex-1 p-6 sm:p-10 overflow-y-auto">
                <div className="max-w-7xl mx-auto space-y-6">
                    <header className="border-b border-gray-200 pb-6">
                        <h1 className="text-4xl font-extrabold text-gray-900 tracking-tight">Kit Inventory</h1>
                        <p className="text-gray-500 font-medium mt-1">Browse verified medicine kits from approved sellers.</p>
                    </header>

                    {loading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {[...Array(6)].map((_, i) => <div key={i} className="bg-gray-200 animate-pulse h-52 rounded-xl" />)}
                        </div>
                    ) : kits.length === 0 ? (
                        <div className="text-center py-32 bg-white rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center">
                            <h3 className="text-2xl font-bold text-gray-400">No Kits Found</h3>
                            <p className="text-gray-400 italic mt-2 max-w-sm">Try broadening your search.</p>
                            <button onClick={handleReset} className="mt-6 font-bold text-primary-600 hover:text-primary-800">Clear Filters →</button>
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {kits.map(kit => <KitCard key={kit.kit_inventory_id} kit={kit} />)}
                            </div>
                            <Pagination currentPage={page} totalPages={totalPages} onPageChange={fetchKits} />
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default BuyerKitInventory;
