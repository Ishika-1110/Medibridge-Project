import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import NotificationBell from './NotificationBell';

const Navbar = () => {
    const { user, isAuthenticated, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    return (
        <nav className="glass-nav py-2">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex justify-between h-16">
                    <div className="flex items-center">
                        <Link to="/" className="flex-shrink-0 flex items-center">
                            <span className="text-2xl font-bold text-primary tracking-clinical-display">MediBridge</span>
                        </Link>
                        <div className="hidden sm:ml-8 sm:flex sm:space-x-8">
                            <Link to="/" className="text-on-surface-variant hover:text-primary transition-colors inline-flex items-center px-1 pt-1 text-sm font-semibold">
                                Home
                            </Link>
                            {isAuthenticated && user.role === 'admin' && (
                                <Link to="/admin/dashboard" className="text-on-surface-variant hover:text-primary transition-colors inline-flex items-center px-1 pt-1 text-sm font-semibold">
                                    Admin Dashboard
                                </Link>
                            )}
                            {isAuthenticated && user.role !== 'admin' && (
                                <Link to="/dashboard" className="text-on-surface-variant hover:text-primary transition-colors inline-flex items-center px-1 pt-1 text-sm font-semibold">
                                    Dashboard
                                </Link>
                            )}
                        </div>
                    </div>
                    <div className="flex items-center space-x-6">
                        {isAuthenticated ? (
                            <>
                                {user.role === 'buyer' && user.status === 'approved' && <NotificationBell />}
                                <div className="flex flex-col items-end mr-2">
                                    <span className="text-xs tracking-clinical-label text-on-surface-variant uppercase">{user.role}</span>
                                    <span className="text-sm font-semibold text-on-surface">{user.name}</span>
                                </div>
                                <button
                                    onClick={handleLogout}
                                    className="btn-tertiary"
                                >
                                    Logout
                                </button>
                            </>
                        ) : (
                            <>
                                <Link to="/login" className="text-on-surface-variant hover:text-primary transition-colors px-3 py-2 text-sm font-semibold">
                                    Login
                                </Link>
                                <Link to="/register" className="btn-primary">
                                    Get Started
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </nav>
    );
};

export default Navbar;
