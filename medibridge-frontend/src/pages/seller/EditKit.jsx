import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { sellerApi } from '../../api/seller';
import MedicineSelector from '../../components/MedicineSelector';
import { KIT_TYPE_CONFIG } from '../../components/KitTypeBadge';
import toast from 'react-hot-toast';

const KIT_TYPES = Object.entries(KIT_TYPE_CONFIG).map(([value, { label }]) => ({ value, label }));

const EditKit = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [eligibleMedicines, setEligibleMedicines] = useState([]);
    const [items, setItems] = useState([{ medicine_id: '', quantity_per_kit: 1 }]);
    const [formData, setFormData] = useState({
        kit_type: 'general_kit', kit_name: '', description: '',
        num_kits: '', price_per_kit: '', is_sealed_confirmed: true,
    });

    useEffect(() => {
        Promise.all([sellerApi.getKitById(id), sellerApi.getEligibleMedicines()])
            .then(([kitRes, medsRes]) => {
                const kit = kitRes.data.data;
                if (kit.verification_status !== 'pending') {
                    toast.error('Only pending kits can be edited.');
                    navigate('/dashboard/seller/kits');
                    return;
                }
                setFormData({
                    kit_type: kit.kit_type, kit_name: kit.kit_name,
                    description: kit.description || '', num_kits: kit.num_kits,
                    price_per_kit: kit.price_per_kit, is_sealed_confirmed: true,
                });
                setItems(kit.items.map(i => ({
                    medicine_id: String(i.medicine_id),
                    quantity_per_kit: i.quantity_per_kit,
                })));
                setEligibleMedicines(medsRes.data.data || []);
            })
            .catch(() => { toast.error('Failed to load kit.'); navigate('/dashboard/seller/kits'); })
            .finally(() => setLoading(false));
    }, [id, navigate]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (items.some(i => !i.medicine_id)) {
            toast.error('Please select a medicine for every row.');
            return;
        }
        setSubmitting(true);
        try {
            await sellerApi.updateKit(id, {
                ...formData,
                num_kits: parseInt(formData.num_kits),
                price_per_kit: parseFloat(formData.price_per_kit),
                items: items.map(i => ({ medicine_id: parseInt(i.medicine_id), quantity_per_kit: parseInt(i.quantity_per_kit) }))
            });
            toast.success('Kit updated successfully!');
            navigate('/dashboard/seller/kits');
        } catch (err) {
            toast.error(err.response?.data?.message || 'Update failed.');
            setSubmitting(false);
        }
    };

    if (loading) return <div className="p-32 text-center animate-pulse text-gray-400 font-bold uppercase tracking-widest">Loading kit...</div>;

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-4xl mx-auto">
                <div className="mb-6 flex items-center space-x-2 text-sm font-bold text-gray-500 uppercase tracking-widest">
                    <Link to="/dashboard/seller" className="hover:text-primary-600">Dashboard</Link>
                    <span>/</span>
                    <Link to="/dashboard/seller/kits" className="hover:text-primary-600">My Kits</Link>
                </div>
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-8 border-b border-indigo-100 bg-indigo-50">
                        <h1 className="text-3xl font-extrabold text-indigo-900 tracking-tight">Edit Kit</h1>
                        <p className="text-indigo-700 mt-1">Modifying <span className="font-mono bg-white px-2 py-0.5 rounded text-sm">{formData.kit_name}</span></p>
                    </div>
                    <form onSubmit={handleSubmit} className="p-8 space-y-8">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div>
                                <label className="block text-sm font-bold text-gray-700">Kit Type</label>
                                <select name="kit_type" value={formData.kit_type} onChange={handleChange} className="input-field mt-1">
                                    {KIT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700">Kit Name <span className="text-red-500">*</span></label>
                                <input type="text" name="kit_name" value={formData.kit_name} onChange={handleChange} className="input-field mt-1" required />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-bold text-gray-700">Description</label>
                            <textarea name="description" value={formData.description} onChange={handleChange} rows="3" className="input-field mt-1" />
                        </div>
                        <div className="grid grid-cols-2 gap-6 pt-4 border-t border-gray-100">
                            <div>
                                <label className="block text-sm font-bold text-gray-700">Number of Kits <span className="text-red-500">*</span></label>
                                <input type="number" name="num_kits" value={formData.num_kits} onChange={handleChange} min="1" className="input-field mt-1" required />
                            </div>
                            <div>
                                <label className="block text-sm font-bold text-gray-700">Price Per Kit (₹) <span className="text-red-500">*</span></label>
                                <input type="number" name="price_per_kit" value={formData.price_per_kit} onChange={handleChange} min="0.01" step="0.01" className="input-field mt-1" required />
                            </div>
                        </div>
                        <div className="pt-4 border-t border-gray-100">
                            <MedicineSelector items={items} setItems={setItems} eligibleMedicines={eligibleMedicines} numKits={parseInt(formData.num_kits) || 0} />
                        </div>
                        <div className="flex justify-end gap-4 pt-4 border-t border-gray-100">
                            <Link to="/dashboard/seller/kits" className="px-6 py-2.5 border border-gray-300 rounded-lg text-gray-700 font-bold hover:bg-gray-50 transition">Cancel</Link>
                            <button type="submit" disabled={submitting} className={`btn-primary px-10 py-2.5 ${submitting ? 'opacity-75 cursor-wait' : ''}`}>
                                {submitting ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default EditKit;
