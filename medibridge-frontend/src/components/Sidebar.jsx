import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  LayoutDashboard, 
  Package, 
  ClipboardList, 
  Truck, 
  ShieldCheck,
  Settings,
  XCircle,
  Stethoscope,
  Activity,
  FileText,
  FileBarChart,
  FileBarChart2,
  ShieldAlert,
  Map
} from 'lucide-react';

const Sidebar = () => {
  const { user, isPending, isApproved } = useAuth();

  const getMenuItems = () => {
    if (!user) return [];

    if (user.role === 'admin') {
      return [
        { id: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { id: '/admin/entities', label: 'Entities', icon: ShieldCheck },
        { id: '/admin/medicines', label: 'Medicines', icon: Package },
        { id: '/admin/requests', label: 'Requests', icon: ClipboardList },
        { id: '/admin/deliveries', label: 'Deliveries', icon: Truck },
        { id: '/admin/orders', label: 'Orders', icon: FileText },
        { id: '/admin/map', label: 'Live Map', icon: Map },
        { id: '/admin/reports', label: 'Platform Health', icon: ShieldAlert },
      ];
    } else if (user.role === 'seller') {
      return [
        { id: '/dashboard/seller', label: 'Overview', icon: LayoutDashboard },
        { id: '/dashboard/seller/medicines', label: 'My Listings', icon: Package },
        { id: '/dashboard/seller/kits', label: 'My Kits', icon: Stethoscope },
        { id: '/dashboard/seller/deliveries', label: 'Deliveries', icon: Truck },
        { id: '/dashboard/seller/map', label: 'Partner Map', icon: Map },
        { id: '/dashboard/seller/location', label: 'Location', icon: Settings },
        { id: '/dashboard/seller/returns', label: 'Returns', icon: XCircle },
        { id: '/dashboard/seller/reports', label: 'Reports', icon: FileBarChart2 },
      ];
    } else if (user.role === 'buyer') {
      return [
        { id: '/dashboard/buyer', label: 'Inventory', icon: LayoutDashboard },
        { id: '/marketplace', label: 'Marketplace', icon: Package },
        { id: '/dashboard/buyer/requests', label: 'My Requests', icon: ClipboardList },
        { id: '/dashboard/buyer/orders', label: 'My Orders', icon: FileText },
        { id: '/dashboard/buyer/map', label: 'Seller Map', icon: Map },
        { id: '/dashboard/buyer/location', label: 'Location', icon: Settings },
        { id: '/dashboard/buyer/returns', label: 'Returns', icon: XCircle },
        { id: '/dashboard/buyer/reports', label: 'Reports', icon: FileBarChart },
      ];
    }
    return [];
  };

  const menuItems = getMenuItems();

  return (
    <div className="w-64 bg-primary text-white h-screen fixed left-0 top-0 flex flex-col z-50">
      <div className="p-6 flex items-center gap-3">
        <div className="w-10 h-10 bg-accent rounded-lg flex items-center justify-center font-bold text-xl">M</div>
        <span className="text-xl font-display font-bold tracking-tight">MediBridge</span>
      </div>
      
      <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto">
        {menuItems.map((item) => (
          <NavLink
            key={item.id}
            to={item.id}
            className={({ isActive }) => `w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
              isActive 
                ? 'bg-white/10 text-white border-l-4 border-accent' 
                : 'text-white/60 hover:bg-white/5 hover:text-white border-l-4 border-transparent'
            }`}
          >
            <item.icon size={20} />
            <span className="font-medium">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      {user && (
        <div className="p-6 border-t border-white/10">
          <div className="bg-white/5 rounded-2xl p-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-xs text-white font-bold uppercase">
                {user.name ? user.name.charAt(0) : 'U'}
              </div>
              <div className="truncate flex-1">
                <p className="text-sm font-bold truncate">{user.name || 'Guest User'}</p>
                <p className="text-xs text-white/40 uppercase">{user.role}</p>
              </div>
            </div>
            
            {user.role !== 'admin' && (
              <>
                <div className="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                  <div className={`h-full ${isApproved ? 'bg-green-500' : isPending ? 'bg-accent' : 'bg-red-500'}`} 
                       style={{ width: isApproved ? '100%' : isPending ? '50%' : '100%' }}></div>
                </div>
                <p className="text-[10px] mt-2 text-white/40 font-mono">
                  {isApproved ? 'Verified Facility' : isPending ? 'Pending Verification' : 'Rejected'}
                </p>
              </>
            )}
            {user.role === 'admin' && (
              <p className="text-[10px] mt-2 text-white/40 font-mono text-center bg-white/10 rounded py-1">System Administrator</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Sidebar;
