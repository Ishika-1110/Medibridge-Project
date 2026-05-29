import React from 'react';

const MedicineSelector = ({ items, setItems, eligibleMedicines, numKits }) => {
    const addRow = () => {
        setItems([...items, { medicine_id: '', quantity_per_kit: 1 }]);
    };

    const removeRow = (index) => {
        setItems(items.filter((_, i) => i !== index));
    };

    const updateRow = (index, field, value) => {
        const updated = [...items];
        updated[index] = { ...updated[index], [field]: value };
        setItems(updated);
    };

    const getStockWarning = (medicine_id, qty_per_kit) => {
        if (!medicine_id || !qty_per_kit || !numKits) return null;
        const med = eligibleMedicines.find(m => String(m.id) === String(medicine_id));
        if (!med) return null;
        const required = qty_per_kit * numKits;
        if (required > med.available_quantity) {
            return `Insufficient stock! Need ${required} units, only ${med.available_quantity} available.`;
        }
        return null;
    };

    return (
        <div className="space-y-3">
            <div className="flex items-center justify-between">
                <label className="block text-sm font-bold text-gray-700">Medicine Items <span className="text-red-500">*</span></label>
                <button
                    type="button"
                    onClick={addRow}
                    className="inline-flex items-center text-xs font-bold text-primary-600 hover:text-primary-800 bg-primary-50 hover:bg-primary-100 px-3 py-1.5 rounded-lg transition"
                >
                    <svg className="w-3.5 h-3.5 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 4v16m8-8H4" />
                    </svg>
                    Add Medicine
                </button>
            </div>

            {items.length === 0 && (
                <div className="text-center py-6 border-2 border-dashed border-gray-300 rounded-lg">
                    <p className="text-sm text-gray-400 font-medium">No medicines added yet.</p>
                    <button type="button" onClick={addRow} className="mt-2 text-sm font-bold text-primary-600 hover:underline">
                        + Add your first medicine
                    </button>
                </div>
            )}

            {items.map((item, index) => {
                const selectedMed = eligibleMedicines.find(m => String(m.id) === String(item.medicine_id));
                const warning = getStockWarning(item.medicine_id, item.quantity_per_kit);

                return (
                    <div key={index} className={`p-4 rounded-lg border ${warning ? 'border-amber-300 bg-amber-50' : 'border-gray-200 bg-gray-50'}`}>
                        <div className="flex gap-3 items-start">
                            <div className="flex-1">
                                <select
                                    value={item.medicine_id}
                                    onChange={(e) => updateRow(index, 'medicine_id', e.target.value)}
                                    className="input-field text-sm"
                                    required
                                >
                                    <option value="">Select medicine...</option>
                                    {eligibleMedicines.map(med => (
                                        <option key={med.id} value={med.id}>
                                            {med.name} ({med.category}) — {med.available_quantity} units avail. · Exp: {med.expiry_date}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            <div className="w-28 shrink-0">
                                <input
                                    type="number"
                                    min="1"
                                    value={item.quantity_per_kit}
                                    onChange={(e) => updateRow(index, 'quantity_per_kit', parseInt(e.target.value) || 1)}
                                    className="input-field text-sm text-center font-bold"
                                    placeholder="Qty/kit"
                                    required
                                />
                                <p className="text-[10px] text-gray-400 text-center mt-0.5">per kit</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => removeRow(index)}
                                disabled={items.length === 1}
                                className="shrink-0 mt-1 text-gray-400 hover:text-red-600 disabled:opacity-30 transition"
                                title="Remove"
                            >
                                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        {warning && (
                            <p className="mt-2 text-xs text-amber-700 font-bold flex items-center gap-1">
                                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                                {warning}
                            </p>
                        )}

                        {selectedMed && !warning && (
                            <p className="mt-1.5 text-xs text-gray-500 font-medium">
                                Total needed: <span className="font-bold text-gray-900">{(item.quantity_per_kit || 0) * (numKits || 0)} units</span>
                                {' '}of {selectedMed.available_quantity} available
                            </p>
                        )}
                    </div>
                );
            })}
        </div>
    );
};

export default MedicineSelector;
