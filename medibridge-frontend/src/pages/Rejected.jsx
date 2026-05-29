import React from 'react';
import { useAuth } from '../context/AuthContext';

const Rejected = () => {
    const { user } = useAuth();

    return (
        <div className="flex-1 flex items-center justify-center p-4 bg-gray-50 text-center">
            <div className="max-w-md w-full p-8 bg-white rounded-xl shadow-lg border border-red-100 space-y-6">
                <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto">
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                </div>
                <h2 className="text-2xl font-bold text-gray-900">Application Rejected</h2>
                <div className="p-4 bg-red-50 rounded-lg text-sm text-red-800 border border-red-100 italic">
                    {user?.rejection_reason || "Your application did not meet our verification criteria."}
                </div>
                <p className="text-gray-600 text-sm">
                    If you believe this was an error, please reach out with updated documents to our support team.
                </p>
                <div className="pt-4 border-t">
                    <a 
                        href="mailto:support@medibridge.com" 
                        className="btn-primary w-full bg-gray-800 hover:bg-black text-center"
                    >
                        Contact Support
                    </a>
                </div>
            </div>
        </div>
    );
};

export default Rejected;
