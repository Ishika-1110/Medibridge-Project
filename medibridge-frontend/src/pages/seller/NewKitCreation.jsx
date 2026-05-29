import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { sellerApi } from '../../api/seller';
import MedicineSelector from '../../components/MedicineSelector';
import { KIT_TYPE_CONFIG } from '../../components/KitTypeBadge';
import toast from 'react-hot-toast';

const KIT_TYPES = Object.entries(KIT_TYPE_CONFIG).map(([value, { label }]) => ({ value, label }));

const NewKitCreation = () => {
    const navigate = useNavigate();
    const [submitting, setSubmitting] = useState(false);
    const [eligibleMedicines, setEligibleMedicines] = useState([]);
    const [loadingMeds, setLoadingMeds] = useState(true);

    const [formData, setFormData] = useState({
        kit_type: 'general_kit',
        kit_name: '',
        description: '',
        num_kits: '',
        price_per_kit: '',
        is_sealed_confirmed: false,
    });
    const [items, setItems] = useState([{ medicine_id: '', quantity_per_kit: 1 }]);

    useEffect(() => {
        sellerApi.getEligibleMedicines()
            .then(({ data }) => setEligibleMedicines(data.data || []))
            .catch(() => toast.error('Failed to load your eligible medicines.'))
            .finally(() => setLoadingMeds(false));
    }, []);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.is_sealed_confirmed) {
            toast.error('You must confirm that all kits are sealed and valid.');
            return;
        }
        if (items.some(i => !i.medicine_id)) {
            toast.error('Please select a medicine for every row, or remove empty rows.');
            return;
        }

        setSubmitting(true);
        try {
            await sellerApi.createKit({
                ...formData,
                num_kits: parseInt(formData.num_kits),
                price_per_kit: parseFloat(formData.price_per_kit),
                items: items.map(i => ({
                    medicine_id: parseInt(i.medicine_id),
                    quantity_per_kit: parseInt(i.quantity_per_kit)
                }))
            });
            toast.success('Kit created successfully and is now live.', { duration: 5000 });
            navigate('/dashboard/seller/kits');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to create kit.');
            setSubmitting(false);
        }
    };

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-4xl mx-auto">
                <div className="mb-6 flex items-center space-x-2 text-sm font-bold text-gray-500 uppercase tracking-widest">
                    <Link to="/dashboard/seller" className="hover:text-primary-600">Dashboard</Link>
                    <span>/</span>
                    <Link to="/dashboard/seller/kits" className="hover:text-primary-600">My Kits</Link>
                </div>

                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-8 border-b border-gray-100 bg-gray-50">
                        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Create New Kit</h1>
                        <p className="text-gray-500 mt-2 font-medium">Bundle your approved medicines into a verified kit for buyers.</p>
                    </div>

                    <form onSubmit={handleSubmit} className="p-8 space-y-8">
                        {/* Basic Info */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-bold text-gray-700">Kit Type <span className="text-red-500">*</span></label>
                                <select name="kit_type" value={formData.kit_type} onChange={handleChange} className="input-field mt-1" required>
                                    {KIT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700">Kit Name <span className="text-red-500">*</span></label>
                                <input type="text" name="kit_name" value={formData.kit_name} onChange={handleChange} className="input-field mt-1" required placeholder="e.g. Complete Fever Relief Pack" />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-bold text-gray-700">Description</label>
                            <textarea name="description" value={formData.description} onChange={handleChange} rows="3" className="input-field mt-1" placeholder="Briefly describe what this kit is for..." />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-100">
                            <div>
                                <label className="block text-sm font-bold text-gray-700">Number of Kits <span className="text-red-500">*</span></label>
                                <input type="number" name="num_kits" value={formData.num_kits} onChange={handleChange} min="1" className="input-field mt-1" required placeholder="e.g. 50" />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700">Price Per Kit (₹) <span className="text-red-500">*</span></label>
                                <div className="relative mt-1">
                                    <span className="absolute inset-y-0 left-3 flex items-center text-gray-500">₹</span>
                                    <input type="number" name="price_per_kit" value={formData.price_per_kit} onChange={handleChange} min="0.01" step="0.01" className="input-field pl-7" required placeholder="0.00" />
                                </div>
                            </div>
                        </div>

                        {/* Medicine Selector */}
                        <div className="pt-4 border-t border-gray-100">
                            {loadingMeds ? (
                                <div className="animate-pulse text-gray-400 font-medium">Loading your eligible medicines...</div>
                            ) : eligibleMedicines.length === 0 ? (
                                <div className="p-6 bg-amber-50 rounded-lg border border-amber-200 text-center">
                                    <p className="font-bold text-amber-900">No eligible medicines found.</p>
                                    <p className="text-amber-700 text-sm mt-1">You need at least one approved, non-expired medicine in inventory to create a kit.</p>
                                    <Link to="/dashboard/seller/medicines" className="mt-3 inline-block text-sm font-bold text-primary-600 hover:underline">Go to My Listings →</Link>
                                </div>
                            ) : (
                                <MedicineSelector
                                    items={items}
                                    setItems={setItems}
                                    eligibleMedicines={eligibleMedicines}
                                    numKits={parseInt(formData.num_kits) || 0}
                                />
                            )}
                        </div>

                        {/* Seal Confirmation */}
                        <div className="bg-amber-50 rounded-lg p-4 border border-amber-200">
                            <div className="flex items-start">
                                <input id="is_sealed_confirmed" name="is_sealed_confirmed" type="checkbox" checked={formData.is_sealed_confirmed} onChange={handleChange} required className="w-5 h-5 mt-0.5 text-primary-600 border-gray-300 rounded" />
                                <div className="ml-3">
                                    <label htmlFor="is_sealed_confirmed" className="font-bold text-amber-900 text-sm leading-tight">I confirm all medicines in this kit are factory-sealed and unused.</label>
                                    <p className="text-amber-700 text-xs mt-1">Submitting tampered or expired medicines is a violation of MediBridge policy and Indian law.</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-end space-x-4 border-t border-gray-100 pt-6">
                            <Link to="/dashboard/seller/kits" className="px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition">Cancel</Link>
                            <button type="submit" disabled={submitting || eligibleMedicines.length === 0} className={`btn-primary px-10 py-2.5 ${submitting ? 'opacity-75 cursor-wait' : ''}`}>
                                {submitting ? 'Submitting...' : 'Publish Kit'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default NewKitCreation;
