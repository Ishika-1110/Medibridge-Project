import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import ChatbotWidget from './components/ChatbotWidget';
import { Toaster } from 'react-hot-toast';

// Core Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import Rejected from './pages/Rejected';
import Unauthorized from './pages/Unauthorized';
import AdminDashboard from './pages/AdminDashboard';
import SellerDashboard from './pages/seller/SellerDashboard';
import SellerReturns from './pages/seller/SellerReturns';
import SellerDeliveries from './pages/seller/SellerDeliveries';
import SellerDeliveryDetail from './pages/seller/SellerDeliveryDetail';
import MyOrders from './pages/buyer/MyOrders';
import OrderDetail from './pages/buyer/OrderDetail';
import RaiseReturn from './pages/buyer/RaiseReturn';
import MyReturns from './pages/buyer/MyReturns';
import ReturnDetail from './pages/buyer/ReturnDetail';
import Marketplace from './pages/buyer/Marketplace';
import AdminDeliveries from './pages/admin/AdminDeliveries';
import AdminDeliveryDetail from './pages/admin/AdminDeliveryDetail';
import SellerInventory from './pages/seller/SellerInventory';

// Phase 2 — Medicines
import NewMedicineListing from './pages/seller/NewMedicineListing';
import MyListings from './pages/seller/MyListings';
import EditMedicine from './pages/seller/EditMedicine';
import BuyerDashboard from './pages/buyer/BuyerDashboard';
import MedicineDetail from './pages/buyer/MedicineDetail';
import BuyerLocationSettings from './pages/buyer/LocationSettings';
import BuyerMapPage from './pages/buyer/BuyerMapPage';
import AdminMedicines from './pages/admin/AdminMedicines';

// Phase 3 — Kits
import NewKitCreation from './pages/seller/NewKitCreation';
import MyKits from './pages/seller/MyKits';
import EditKit from './pages/seller/EditKit';
import AdminKits from './pages/admin/AdminKits';
import BuyerKitInventory from './pages/buyer/BuyerKitInventory';
import KitDetail from './pages/buyer/KitDetail';

// Phase 4 — Purchase Requests & Allocation
import MyRequests from './pages/buyer/MyRequests';
import RequestDetail from './pages/buyer/RequestDetail';
import AdminRequests from './pages/admin/AdminRequests';
import AdminRequestDetail from './pages/admin/AdminRequestDetail';
import AllocationRules from './pages/admin/AllocationRules';
import AdminEntities from './pages/admin/AdminEntities';

// Phase 5 — Payments & Orders
import CheckoutPage from './pages/buyer/CheckoutPage';
import AdminOrders from './pages/admin/AdminOrders';
import AdminOrderDetail from './pages/admin/AdminOrderDetail';
import AdminChatbotLogs from './pages/admin/AdminChatbotLogs';
import AdminAuditLogs from './pages/admin/AdminAuditLogs';
import AdminReturns from './pages/admin/AdminReturns';
import AdminRefunds from './pages/admin/AdminRefunds';

// Phase 10 — Reports
import SellerReports from './pages/seller/SellerReports';
import BuyerReports from './pages/buyer/BuyerReports';
import AdminReports from './pages/admin/AdminReports';

// Phase 11 - Ratings
import RateOrder from './pages/buyer/RateOrder';
import MyRatings from './pages/buyer/MyRatings';
import SellerRatings from './pages/seller/SellerRatings';
import SellerRatingsPublic from './pages/buyer/SellerRatingsPublic';
import SellerLocationSettings from './pages/seller/LocationSettings';
import SellerMapPage from './pages/seller/SellerMapPage';
import AdminRatings from './pages/admin/AdminRatings';
import AdminLiveMapPage from './pages/admin/AdminLiveMapPage';

// Route helpers
const SellerRoute = ({ children }) => (
  <ProtectedRoute allowedRoles={['seller']} requiredStatus="approved">{children}</ProtectedRoute>
);
const BuyerRoute = ({ children }) => (
  <ProtectedRoute allowedRoles={['buyer']} requiredStatus="approved">{children}</ProtectedRoute>
);
const AdminRoute = ({ children }) => (
  <ProtectedRoute allowedRoles={['admin']}>{children}</ProtectedRoute>
);
const BuyerOrAdminRoute = ({ children }) => (
  <ProtectedRoute allowedRoles={['buyer', 'admin']} requiredStatus="approved">{children}</ProtectedRoute>
);

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="flex flex-col min-h-screen">
          <Toaster position="top-right" />
          <Routes>
            {/* ── Public ── */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />

            {/* ── Status-Gated ── */}
            <Route path="/onboarding" element={<ProtectedRoute requiredStatus="pending"><Onboarding /></ProtectedRoute>} />
            <Route path="/rejected" element={<ProtectedRoute><Rejected /></ProtectedRoute>} />
            <Route path="/unauthorized" element={<ProtectedRoute><Unauthorized /></ProtectedRoute>} />
            {/* ── Layout Routes ── */}
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<ProtectedRoute allowedRoles={['seller', 'buyer']} requiredStatus="approved"><Dashboard /></ProtectedRoute>} />

              {/* ── Seller ── */}
              <Route path="/dashboard/seller" element={<SellerRoute><SellerDashboard /></SellerRoute>} />
              <Route path="/dashboard/seller/medicines" element={<SellerRoute><MyListings /></SellerRoute>} />
              <Route path="/dashboard/seller/medicines/new" element={<SellerRoute><NewMedicineListing /></SellerRoute>} />
              <Route path="/dashboard/seller/medicines/:id/edit" element={<SellerRoute><EditMedicine /></SellerRoute>} />
              <Route path="/dashboard/seller/kits" element={<SellerRoute><MyKits /></SellerRoute>} />
              <Route path="/dashboard/seller/kits/new" element={<SellerRoute><NewKitCreation /></SellerRoute>} />
              <Route path="/dashboard/seller/kits/:id/edit" element={<SellerRoute><EditKit /></SellerRoute>} />
              <Route path="/dashboard/seller/inventory" element={<SellerRoute><SellerInventory /></SellerRoute>} />
              <Route path="/dashboard/seller/deliveries" element={<SellerRoute><SellerDeliveries /></SellerRoute>} />
              <Route path="/dashboard/seller/deliveries/:id" element={<SellerRoute><SellerDeliveryDetail /></SellerRoute>} />
              <Route path="/dashboard/seller/returns" element={<SellerRoute><SellerReturns /></SellerRoute>} />
              <Route path="/dashboard/seller/reports" element={<SellerRoute><SellerReports /></SellerRoute>} />
              <Route path="/dashboard/seller/ratings" element={<SellerRoute><SellerRatings /></SellerRoute>} />
              <Route path="/dashboard/seller/location" element={<SellerRoute><SellerLocationSettings /></SellerRoute>} />
              <Route path="/dashboard/seller/map" element={<SellerRoute><SellerMapPage /></SellerRoute>} />

              {/* ── Buyer ── */}
              <Route path="/dashboard/buyer" element={<BuyerRoute><BuyerDashboard /></BuyerRoute>} />
              <Route path="/dashboard/buyer/kits" element={<BuyerRoute><BuyerKitInventory /></BuyerRoute>} />
              <Route path="/inventory/medicines/:id" element={<BuyerOrAdminRoute><MedicineDetail /></BuyerOrAdminRoute>} />
              <Route path="/inventory/kits/:id" element={<BuyerOrAdminRoute><KitDetail /></BuyerOrAdminRoute>} />
              <Route path="/inventory/sellers/:sellerId/ratings" element={<BuyerOrAdminRoute><SellerRatingsPublic /></BuyerOrAdminRoute>} />
              <Route path="/marketplace" element={<BuyerRoute><Marketplace /></BuyerRoute>} />
              {/* Phase 4 Buyer */}
              <Route path="/dashboard/buyer/requests" element={<BuyerRoute><MyRequests /></BuyerRoute>} />
              <Route path="/dashboard/buyer/requests/:id" element={<BuyerRoute><RequestDetail /></BuyerRoute>} />
              {/* Phase 5 Buyer */}
              <Route path="/checkout/:pr_id" element={<BuyerRoute><CheckoutPage /></BuyerRoute>} />
              <Route path="/dashboard/buyer/orders" element={<BuyerRoute><MyOrders /></BuyerRoute>} />
              <Route path="/dashboard/buyer/location" element={<BuyerRoute><BuyerLocationSettings /></BuyerRoute>} />
              <Route path="/dashboard/buyer/map" element={<BuyerRoute><BuyerMapPage /></BuyerRoute>} />
              <Route path="/orders" element={<BuyerRoute><MyOrders /></BuyerRoute>} />
              <Route path="/orders/:id" element={<BuyerOrAdminRoute><OrderDetail /></BuyerOrAdminRoute>} />
              <Route path="/returns/new/:order_id" element={<BuyerRoute><RaiseReturn /></BuyerRoute>} />
              <Route path="/dashboard/buyer/returns" element={<BuyerRoute><MyReturns /></BuyerRoute>} />
              <Route path="/returns/:id" element={<BuyerRoute><ReturnDetail /></BuyerRoute>} />
              <Route path="/dashboard/buyer/reports" element={<BuyerRoute><BuyerReports /></BuyerRoute>} />
              <Route path="/dashboard/buyer/ratings" element={<BuyerRoute><MyRatings /></BuyerRoute>} />
              <Route path="/buyer/ratings" element={<BuyerRoute><MyRatings /></BuyerRoute>} />
              <Route path="/buyer/rate-order/:id" element={<BuyerRoute><RateOrder /></BuyerRoute>} />

              {/* ── Admin ── */}
              <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
              <Route path="/admin/entities" element={<AdminRoute><AdminEntities /></AdminRoute>} />
              <Route path="/admin/medicines" element={<AdminRoute><AdminMedicines /></AdminRoute>} />
              <Route path="/admin/kits" element={<AdminRoute><AdminKits /></AdminRoute>} />
              <Route path="/admin/deliveries" element={<AdminRoute><AdminDeliveries /></AdminRoute>} />
              <Route path="/admin/deliveries/:id" element={<AdminRoute><AdminDeliveryDetail /></AdminRoute>} />
              {/* Phase 4 Admin */}
              <Route path="/admin/requests" element={<AdminRoute><AdminRequests /></AdminRoute>} />
              <Route path="/admin/requests/:id" element={<AdminRoute><AdminRequestDetail /></AdminRoute>} />
              <Route path="/admin/allocation-rules" element={<AdminRoute><AllocationRules /></AdminRoute>} />
              {/* Phase 5 Admin */}
              <Route path="/admin/orders" element={<AdminRoute><AdminOrders /></AdminRoute>} />
              <Route path="/admin/orders/:id" element={<AdminRoute><AdminOrderDetail /></AdminRoute>} />
              {/* Phase 7 Admin */}
              <Route path="/admin/chatbot-logs" element={<AdminRoute><AdminChatbotLogs /></AdminRoute>} />
              {/* Phase 8 Admin */}
              <Route path="/admin/audit-logs" element={<AdminRoute><AdminAuditLogs /></AdminRoute>} />
              {/* Phase 9 Admin */}
              <Route path="/admin/returns" element={<AdminRoute><AdminReturns /></AdminRoute>} />
              <Route path="/admin/refunds" element={<AdminRoute><AdminRefunds /></AdminRoute>} />
              <Route path="/admin/reports" element={<AdminRoute><AdminReports /></AdminRoute>} />
              <Route path="/admin/ratings" element={<AdminRoute><AdminRatings /></AdminRoute>} />
              <Route path="/admin/map" element={<AdminRoute><AdminLiveMapPage /></AdminRoute>} />
            </Route>

            {/* ── Catch-all ── */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ChatbotWidget />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
