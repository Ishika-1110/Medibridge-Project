import React from 'react';

const CATEGORIES = ['tablet', 'syrup', 'injection', 'ointment', 'capsule', 'drops', 'inhaler', 'other'];

const MedicineFormFields = ({ formData, handleChange }) => {
    return (
        <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                    <label className="block text-xs font-semibold tracking-clinical-label uppercase text-on-surface-variant mb-1">Medicine Name <span className="text-red-500">*</span></label>
                    <input type="text" name="name" required value={formData.name} onChange={handleChange} className="clinical-input" placeholder="e.g. Paracetamol 500mg" />
                </div>
                <div>
                    <label className="block text-xs font-semibold tracking-clinical-label uppercase text-on-surface-variant mb-1">Generic Name</label>
                    <input type="text" name="generic_name" value={formData.generic_name} onChange={handleChange} className="clinical-input" placeholder="e.g. Acetaminophen" />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                    <label className="block text-xs font-semibold tracking-clinical-label uppercase text-on-surface-variant mb-1">Batch Number <span className="text-red-500">*</span></label>
                    <input type="text" name="batch_number" required value={formData.batch_number} onChange={handleChange} className="clinical-input" placeholder="e.g. BATCH-001" />
                </div>
                <div>
                    <label className="block text-xs font-semibold tracking-clinical-label uppercase text-on-surface-variant mb-1">Category <span className="text-red-500">*</span></label>
                    <select name="category" required value={formData.category} onChange={handleChange} className="clinical-input capitalize">
                        <option value="">Select Category</option>
                        {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                </div>
                <div>
                    <label className="block text-xs font-semibold tracking-clinical-label uppercase text-on-surface-variant mb-1">Manufacturer</label>
                    <input type="text" name="manufacturer" value={formData.manufacturer} onChange={handleChange} className="clinical-input" placeholder="e.g. Cipla Ltd." />
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
                <div>
                    <label className="block text-xs font-semibold tracking-clinical-label uppercase text-on-surface-variant mb-1">Available Quantity <span className="text-red-500">*</span></label>
                    <input type="number" name="quantity" required min="1" value={formData.quantity} onChange={handleChange} className="clinical-input" placeholder="Units" />
                </div>
                <div>
                    <label className="block text-xs font-semibold tracking-clinical-label uppercase text-on-surface-variant mb-1">MRP (per unit in ₹) <span className="text-red-500">*</span></label>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                            <span className="text-on-surface-variant sm:text-sm font-bold">₹</span>
                        </div>
                        <input type="number" name="mrp" required min="0.1" step="0.01" value={formData.mrp} onChange={handleChange} className="clinical-input pl-8" placeholder="0.00" />
                    </div>
                </div>
                <div>
                    <label className="block text-xs font-semibold tracking-clinical-label uppercase text-on-surface-variant mb-1">Expiry Date <span className="text-red-500">*</span></label>
                    <input type="date" name="expiry_date" required min={new Date(Date.now() + 86400000).toISOString().split('T')[0]} value={formData.expiry_date} onChange={handleChange} className="clinical-input" />
                </div>
            </div>

            <div>
                <label className="block text-xs font-semibold tracking-clinical-label uppercase text-on-surface-variant mb-1">Description</label>
                <textarea name="description" rows="3" value={formData.description} onChange={handleChange} className="clinical-input" placeholder="Optional details about the medicine..." />
            </div>

            <div className="bg-surface-container-high rounded-xl p-5 mt-8">
                <div className="flex items-start">
                    <div className="flex items-center h-5 mt-0.5">
                        <input id="is_sealed_confirmed" name="is_sealed_confirmed" type="checkbox" required checked={formData.is_sealed_confirmed} onChange={handleChange} className="w-5 h-5 text-primary bg-surface border-none rounded focus:ring-primary-fixed" />
                    </div>
                    <div className="ml-4 text-sm mt-0.5">
                        <label htmlFor="is_sealed_confirmed" className="font-bold text-on-surface leading-tight text-base">I solemnly confirm these medicines are fully sealed and unused.</label>
                        <p className="text-on-surface-variant mt-2 font-medium">Listing unsealed or tainted surplus supplies is a strict violation of MediBridge policy and Indian law.</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MedicineFormFields;
