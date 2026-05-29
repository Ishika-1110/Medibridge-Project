import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';
import { jwtDecode } from 'jwt-decode';

const AuthContext = createContext();

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(() => {
        try {
            const storedUser = localStorage.getItem('user');
            return storedUser ? JSON.parse(storedUser) : null;
        } catch (e) {
            console.error('Error parsing stored user:', e);
            localStorage.clear();
            return null;
        }
    });
    const [loading, setLoading] = useState(true);

    const login = (userData, tokens) => {
        localStorage.setItem('access_token', tokens.access_token);
        localStorage.setItem('refresh_token', tokens.refresh_token);
        localStorage.setItem('user', JSON.stringify(userData));
        setUser(userData);
    };

    const logout = async () => {
        try {
            await api.post('/auth/logout');
        } catch (error) {
            console.error('Logout failed:', error);
        } finally {
            localStorage.clear();
            setUser(null);
        }
    };

    const updateStatus = (newStatus) => {
        const updatedUser = { ...user, status: newStatus };
        localStorage.setItem('user', JSON.stringify(updatedUser));
        setUser(updatedUser);
    };

    useEffect(() => {
        const checkAuth = async () => {
            const accessToken = localStorage.getItem('access_token');
            if (accessToken) {
                try {
                    const decoded = jwtDecode(accessToken);
                    if (decoded?.exp && decoded.exp * 1000 < Date.now()) {
                        localStorage.clear();
                        setUser(null);
                        if (window.location.pathname !== '/login') {
                            window.location.href = '/login';
                        }
                        setLoading(false);
                        return;
                    }
                    const { data } = await api.get('/auth/me');
                    login(data.data, {
                        access_token: accessToken,
                        refresh_token: localStorage.getItem('refresh_token')
                    });
                } catch (error) {
                    console.error('Initial auth check failed:', error);
                    localStorage.clear();
                    setUser(null);
                }
            }
            setLoading(false);
        };
        checkAuth();
    }, []);

    const value = {
        user,
        loading,
        login,
        logout,
        updateStatus,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'admin',
        isPending: user?.role !== 'admin' && user?.status === 'pending',
        isApproved: user?.role === 'admin' || user?.status === 'approved',
        isRejected: user?.status === 'rejected'
    };

    return (
        <AuthContext.Provider value={value}>
            {loading ? (
                <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center p-6 text-center">
                    <div className="w-16 h-16 border-4 border-primary-100 border-t-primary-600 rounded-full animate-spin mb-6"></div>
                    <h2 className="text-xl font-black text-gray-900 uppercase tracking-tighter">MediBridge Audit</h2>
                    <p className="text-gray-500 font-bold text-sm uppercase tracking-widest mt-2 animate-pulse font-mono">Verifying secure session tokens...</p>
                </div>
            ) : children}
        </AuthContext.Provider>
    );
};
