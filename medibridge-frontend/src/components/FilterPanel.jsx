import React from 'react';

const CATEGORIES = ['tablet', 'syrup', 'injection', 'ointment', 'capsule', 'drops', 'inhaler', 'other'];

const FilterPanel = ({ filters, setFilters, onApply, onReset }) => {
    const handleChange = (e) => {
        const { name, value } = e.target;
        setFilters(prev => ({ ...prev, [name]: value }));
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 sticky top-24">
            <h3 className="text-sm font-black text-gray-900 uppercase tracking-widest mb-4">Filters</h3>
            
            <div className="space-y-5">
                {/* Search */}
                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Search Keyword</label>
                    <input
                        type="text"
                        name="name"
                        value={filters.name || ''}
                        onChange={handleChange}
                        placeholder="e.g. Paracetamol"
                        className="input-field"
                    />
                </div>

                {/* Category */}
                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Category</label>
                    <select
                        name="category"
                        value={filters.category || ''}
                        onChange={handleChange}
                        className="input-field capitalize"
                    >
                        <option value="">All Categories</option>
                        {CATEGORIES.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                        ))}
                    </select>
                </div>

                {/* Expiry Range */}
                <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1">Expiry From</label>
                    <input
                        type="date"
                        name="expiry_from"
                        value={filters.expiry_from || ''}
                        onChange={handleChange}
                        className="input-field"
                    />
                </div>
                
                {/* Location */}
                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">City</label>
                        <input
                            type="text"
                            name="city"
                            value={filters.city || ''}
                            onChange={handleChange}
                            className="input-field"
                            placeholder="City"
                        />
                    </div>
                    <div>
                        <label className="block text-xs font-bold text-gray-700 mb-1">State</label>
                        <input
                            type="text"
                            name="state"
                            value={filters.state || ''}
                            onChange={handleChange}
                            className="input-field"
                            placeholder="State"
                        />
                    </div>
                </div>

                {/* Actions */}
                <div className="pt-4 border-t border-gray-100 flex flex-col gap-2">
                    <button onClick={onApply} className="btn-primary w-full justify-center text-sm py-2">
                        Apply Filters
                    </button>
                    <button onClick={onReset} className="text-xs font-bold text-gray-500 hover:text-gray-900 transition py-1 text-center w-full">
                        Reset All
                    </button>
                </div>
            </div>
        </div>
    );
};

export default FilterPanel;
