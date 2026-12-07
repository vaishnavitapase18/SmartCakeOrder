import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';

// Auth Pages
import LandingPage from './pages/LandingPage';
import AdminLogin from './pages/AdminLogin';
import CustomerLogin from './pages/CustomerLogin';
import CustomerRegister from './pages/CustomerRegister';
import RegisterWithToken from './pages/RegisterWithToken';

// Admin Pages
import AdminDashboard from './pages/admin/Dashboard';
import AdminCustomers from './pages/admin/Customers';
import AdminCustomerDetail from './pages/admin/CustomerDetail';
import AdminOrders from './pages/admin/Orders';
import AdminOrderDetail from './pages/admin/OrderDetail';
import AdminCakes from './pages/admin/Cakes';
import AdminPromotions from './pages/admin/Promotions';
import AdminReminders from './pages/admin/Reminders';
import AdminReports from './pages/admin/Reports';
import AdminTemplates from './pages/admin/Templates';

// Customer Pages
import CustomerDashboard from './pages/customer/Dashboard';
import CustomerProfile from './pages/customer/Profile';
import CustomerOccasions from './pages/customer/Occasions';
import CustomerCakes from './pages/customer/CakeBrowse';
import CustomerCakeDetail from './pages/customer/CakeDetail';
import CustomerCart from './pages/customer/Cart';
import CustomerOrders from './pages/customer/Orders';
import CustomerOrderDetail from './pages/customer/OrderDetail';
import CustomerOffers from './pages/customer/Offers';
import ReminderResponse from './pages/ReminderResponse';

// Protected Route Wrappers
function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user || (user.role !== 'admin' && user.role !== 'super_admin')) return <Navigate to="/admin/login" replace />;
  return children;
}

function CustomerRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner />;
  if (!user || user.role !== 'customer') return <Navigate to="/customer/login" replace />;
  return children;
}

function LoadingSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-orange-50">
      <div className="text-center">
        <div className="text-6xl mb-4">🎂</div>
        <div className="w-8 h-8 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
      </div>
    </div>
  );
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/admin/login" element={user?.role === 'admin' || user?.role === 'super_admin' ? <Navigate to="/admin/dashboard" /> : <AdminLogin />} />
      <Route path="/customer/login" element={user?.role === 'customer' ? <Navigate to="/customer/dashboard" /> : <CustomerLogin />} />
      <Route path="/customer/register" element={<CustomerRegister />} />
      <Route path="/register/:token" element={<RegisterWithToken />} />
      <Route path="/reminder-response" element={<ReminderResponse />} />

      {/* Admin Routes */}
      <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
      <Route path="/admin/customers" element={<AdminRoute><AdminCustomers /></AdminRoute>} />
      <Route path="/admin/customers/:id" element={<AdminRoute><AdminCustomerDetail /></AdminRoute>} />
      <Route path="/admin/orders" element={<AdminRoute><AdminOrders /></AdminRoute>} />
      <Route path="/admin/orders/:id" element={<AdminRoute><AdminOrderDetail /></AdminRoute>} />
      <Route path="/admin/cakes" element={<AdminRoute><AdminCakes /></AdminRoute>} />
      <Route path="/admin/promotions" element={<AdminRoute><AdminPromotions /></AdminRoute>} />
      <Route path="/admin/reminders" element={<AdminRoute><AdminReminders /></AdminRoute>} />
      <Route path="/admin/reports" element={<AdminRoute><AdminReports /></AdminRoute>} />
      <Route path="/admin/templates" element={<AdminRoute><AdminTemplates /></AdminRoute>} />

      {/* Customer Routes */}
      <Route path="/customer/dashboard" element={<CustomerRoute><CustomerDashboard /></CustomerRoute>} />
      <Route path="/customer/profile" element={<CustomerRoute><CustomerProfile /></CustomerRoute>} />
      <Route path="/customer/occasions" element={<CustomerRoute><CustomerOccasions /></CustomerRoute>} />
      <Route path="/customer/cakes" element={<CustomerRoute><CustomerCakes /></CustomerRoute>} />
      <Route path="/customer/cakes/:id" element={<CustomerRoute><CustomerCakeDetail /></CustomerRoute>} />
      <Route path="/customer/cart" element={<CustomerRoute><CustomerCart /></CustomerRoute>} />
      <Route path="/customer/orders" element={<CustomerRoute><CustomerOrders /></CustomerRoute>} />
      <Route path="/customer/orders/:id" element={<CustomerRoute><CustomerOrderDetail /></CustomerRoute>} />
      <Route path="/customer/offers" element={<CustomerRoute><CustomerOffers /></CustomerRoute>} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <Router>
        <Toaster position="top-right" toastOptions={{ duration: 3000, style: { fontFamily: 'Inter, sans-serif' } }} />
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}
