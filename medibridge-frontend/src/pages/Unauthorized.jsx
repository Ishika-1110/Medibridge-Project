import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Unauthorized = () => {
  const { user } = useAuth();
  const to = user?.role === 'admin' ? '/admin/dashboard' : '/dashboard';

  return (
    <div className="flex-1 bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-gray-200 rounded-2xl shadow-sm p-8 text-center">
        <h1 className="text-3xl font-extrabold text-gray-900">Access Denied</h1>
        <p className="text-gray-500 mt-3">You don't have permission to view this page.</p>
        <Link to={to} className="inline-block mt-6 btn-primary">
          Go to Dashboard
        </Link>
      </div>
    </div>
  );
};

export default Unauthorized;
