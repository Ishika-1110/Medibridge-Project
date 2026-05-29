import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

const Dashboard = () => {
    const { user } = useAuth();

    return (
        <div className="flex-1 p-8 bg-gray-50">
            <div className="max-w-7xl mx-auto space-y-8">
                <div className="bg-white p-8 rounded-xl shadow-sm border border-gray-200">
                    <div className="flex justify-between items-center border-b pb-6 mb-6">
                        <div className="flex items-center space-x-4">
                            <div className="w-16 h-16 bg-primary-100 text-primary-600 rounded-lg flex items-center justify-center font-bold text-2xl">
                                {user?.name.charAt(0)}
                            </div>
                            <div>
                                <h1 className="text-3xl font-extrabold text-gray-900">Welcome, {user?.name}!</h1>
                                <p className="text-gray-500">Your account is active and verified.</p>
                            </div>
                        </div>
                        <div className="px-3 py-1 bg-green-100 text-green-700 text-sm font-bold rounded-full border border-green-200 uppercase tracking-wide">
                            Verified {user?.role}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-12">
                        <div className="p-8 bg-primary-50 rounded-xl border-2 border-primary-200 flex flex-col items-center text-center space-y-4">
                            <div className="w-12 h-12 bg-primary-600 text-white rounded-full flex items-center justify-center font-bold text-xl">+</div>
                            <h3 className="text-xl font-bold text-primary-900">{user?.role === 'seller' ? 'Medicine & kit listings' : 'Buy Medicines & Kits'}</h3>
                            <p className="text-primary-700">
                              {user?.role === 'seller' ? 'Open your listings: full forms, admin review, then buyer orders.' : 'Browse active catalog and place orders.'}
                            </p>
                            <Link className="btn-primary" to={user?.role === 'seller' ? '/dashboard/seller/medicines' : '/marketplace'}>
                              Open
                            </Link>
                        </div>
                        <div className="p-8 bg-white rounded-xl border-2 border-dashed border-gray-300 flex flex-col items-center text-center space-y-4">
                            <div className="w-12 h-12 bg-gray-100 text-gray-400 rounded-full flex items-center justify-center font-bold text-xl">?</div>
                            <h3 className="text-xl font-bold text-gray-900">Procure Supplies</h3>
                            <p className="text-gray-500">Browse available stock from verified sellers. (Phase 2)</p>
                            <button className="btn-primary bg-gray-100 text-gray-400 hover:bg-gray-100 opacity-50 cursor-not-allowed">Coming Soon</button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
