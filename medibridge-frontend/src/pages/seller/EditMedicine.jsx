import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { sellerApi } from '../../api/seller';
import MedicineFormFields from '../../components/MedicineFormFields';
import toast from 'react-hot-toast';

const EditMedicine = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    
    const [formData, setFormData] = useState({
        name: '',
        generic_name: '',
        batch_number: '',
        category: '',
        manufacturer: '',
        quantity: '',
        mrp: '',
        expiry_date: '',
        description: '',
        is_sealed_confirmed: true // Assume true if they are editing a pending listing
    });

    useEffect(() => {
        const fetchMedicine = async () => {
            try {
                const { data } = await sellerApi.getMedicineById(id);
                const med = data.data;
                
                // Safety check
                if (med.verification_status !== 'pending') {
                    toast.error('Only pending listings can be edited.');
                    navigate('/dashboard/seller/medicines');
                    return;
                }

                setFormData({
                    name: med.name,
                    generic_name: med.generic_name || '',
                    batch_number: med.batch_number,
                    category: med.category,
                    manufacturer: med.manufacturer || '',
                    quantity: med.quantity,
                    mrp: med.mrp,
                    // Convert ISO 8601 string to YYYY-MM-DD for date input
                    expiry_date: med.expiry_date.split('T')[0],
                    description: med.description || '',
                    is_sealed_confirmed: med.is_sealed_confirmed
                });
            } catch (error) {
                toast.error('Failed to load medicine details');
                navigate('/dashboard/seller/medicines');
            } finally {
                setLoading(false);
            }
        };

        fetchMedicine();
    }, [id, navigate]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData({
            ...formData,
            [name]: type === 'checkbox' ? checked : value
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!formData.is_sealed_confirmed) {
            toast.error('You must confirm the medicines are sealed.');
            return;
        }
        
        setSubmitting(true);
        try {
            await sellerApi.updateMedicine(id, formData);
            toast.success('Listing updated successfully!');
            navigate('/dashboard/seller/medicines');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update listing');
            setSubmitting(false);
        }
    };

    if (loading) return <div className="p-20 text-center text-gray-500 animate-pulse font-bold tracking-widest uppercase">Loading listing data...</div>;

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-4xl mx-auto">
                <div className="mb-6 flex items-center space-x-2 text-sm font-bold text-gray-500 uppercase tracking-widest">
                    <Link to="/dashboard/seller" className="hover:text-primary-600">Dashboard</Link>
                    <span>/</span>
                    <Link to="/dashboard/seller/medicines" className="hover:text-primary-600">My Listings</Link>
                </div>
                
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-8 border-b border-gray-100 bg-indigo-50 flex items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-extrabold text-indigo-900 tracking-tight">Edit Listing</h1>
                            <p className="text-indigo-700 mt-2 font-medium">Updating details for batch <span className="font-mono bg-white px-2 py-0.5 rounded">{formData.batch_number}</span></p>
                        </div>
                    </div>
                    
                    <div className="p-8">
                        <form onSubmit={handleSubmit}>
                            <MedicineFormFields formData={formData} handleChange={handleChange} />
                            
                            <div className="mt-10 flex items-center justify-end space-x-4 border-t border-gray-100 pt-6">
                                <Link to="/dashboard/seller/medicines" className="px-6 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-bold hover:bg-gray-50 transition">
                                    Cancel
                                </Link>
                                <button type="submit" disabled={submitting} className={`btn-primary px-10 py-2.5 ${submitting ? 'opacity-75 cursor-wait' : ''}`}>
                                    {submitting ? 'Saving...' : 'Save Changes'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default EditMedicine;
