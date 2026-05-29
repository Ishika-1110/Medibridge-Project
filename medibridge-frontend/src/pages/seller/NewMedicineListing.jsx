import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { sellerApi } from '../../api/seller';
import MedicineFormFields from '../../components/MedicineFormFields';
import toast from 'react-hot-toast';

const NewMedicineListing = () => {
    const navigate = useNavigate();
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
        is_sealed_confirmed: false
    });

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
            const payload = {
                ...formData,
                quantity: Number(formData.quantity),
                mrp: Number(formData.mrp),
                is_sealed_confirmed: !!formData.is_sealed_confirmed,
            };
            await sellerApi.createMedicine(payload);
            toast.success('Your medicine was listed successfully and is now live.', { duration: 5000 });
            navigate('/dashboard/seller/medicines');
        } catch (error) {
            const msg =
                error.response?.data?.message ||
                error.response?.data?.error ||
                (typeof error.response?.data === 'string' ? error.response.data : null) ||
                error.message ||
                'Failed to submit listing';
            toast.error(msg);
            setSubmitting(false);
        }
    };

    return (
        <div className="flex-1 bg-gray-50 p-6 sm:p-10 overflow-y-auto">
            <div className="max-w-4xl mx-auto">
                <div className="mb-6 flex items-center space-x-2 text-sm font-bold text-gray-500 uppercase tracking-widest">
                    <Link to="/dashboard/seller" className="hover:text-primary-600">Dashboard</Link>
                    <span>/</span>
                    <Link to="/dashboard/seller/medicines" className="hover:text-primary-600">My Listings</Link>
                </div>
                
                <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                    <div className="p-8 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
                        <div>
                            <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">Add New Listing</h1>
                            <p className="text-gray-500 mt-2 font-medium">Please provide accurate details for verification.</p>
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
                                    {submitting ? 'Submitting...' : 'Publish Listing'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default NewMedicineListing;
