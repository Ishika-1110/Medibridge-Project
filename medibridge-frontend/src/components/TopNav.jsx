import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Search, Bell } from 'lucide-react';

const TopNav = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const getPageTitle = () => {
    const path = location.pathname;
    if (path.includes('admin/dashboard')) return 'Admin Overview';
    if (path.includes('/admin/map')) return 'Live Entity Map';
    if (path.includes('seller/medicines')) return 'My Medicine Listings';
    if (path.includes('/dashboard/seller/map')) return 'Partner Map';
    if (path.includes('/dashboard/buyer/map')) return 'Seller Map';
    if (path.includes('marketplace')) return 'Marketplace & Requests';
    if (path.includes('deliveries')) return 'Logistics';
    if (path.includes('orders')) return 'Order Management';
    if (path.includes('returns')) return 'Return Processing';
    if (path.includes('requests')) return 'Request Fulfillment';
    return 'Dashboard';
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <header className="h-20 bg-white border-b border-gray-100 flex items-center justify-between px-8 sticky top-0 z-40 relative shadow-sm">
      <h1 className="text-2xl font-display font-bold text-primary">{getPageTitle()}</h1>
      
      <div className="flex items-center gap-6">
        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input 
            type="text" 
            placeholder="Global search..." 
            className="bg-gray-50 border-none rounded-full pl-10 pr-4 py-2 w-64 focus:ring-2 focus:ring-primary/20 outline-none text-sm transition-all focus:bg-white focus:shadow-sm"
          />
        </div>
        
        <button className="p-2 text-gray-500 hover:bg-gray-50 rounded-full relative transition-colors">
          <Bell size={20} />
          <span className="absolute top-2 right-2 w-2 h-2 bg-accent rounded-full border-2 border-white animate-pulse"></span>
        </button>
        
        <div className="flex items-center gap-4 pl-6 border-l border-gray-100">
          <div className="text-right hidden sm:block">
            <p className="text-sm font-bold text-gray-900 leading-tight">{user?.name || 'User'}</p>
            <p className="text-xs text-gray-500 capitalize">{user?.role || 'Guest'}</p>
          </div>
          <button 
            onClick={handleLogout} 
            title="Log Out"
            className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center text-primary font-bold hover:bg-primary hover:text-white transition-colors border border-primary/20 group cursor-pointer relative"
          >
            {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
            <div className="absolute inset-0 bg-black/20 rounded-full opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
               <span className="text-[10px] text-white">Exit</span>
            </div>
          </button>
        </div>
      </div>
    </header>
  );
};

export default TopNav;
