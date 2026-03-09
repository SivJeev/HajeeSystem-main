import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './AppContext';
import { AdminProvider } from './ProtectedRoute/AdminContext';
import Navigation from './components/Navigation';
import CustomerStore from './components/CustomerStore';
import CustomerDashboard from './components/CustomerDashboard';
import Cart from './components/CartPage';
import Wishlist from './components/WishlistPage';
import CustomerLogin from './components/LoginPage';
import CustomerRegister from './components/CustomerRegister';
import AdminLogin from './components/Login';
import AdminDashboard from './components/AdminDashboard';
import MarketingDashboard from './components/MarketingDashboard';
import AdminProtectedRoute from './ProtectedRoute/AdminProtected';

function App() {
  return (
    <AdminProvider>
      <AppProvider>
        <Router>
          <Navigation />
          <Routes>
            <Route path="/" element={<CustomerStore />} />
            <Route path="/customer/login" element={<CustomerLogin />} />
            <Route path="/customer/register" element={<CustomerRegister />} />
            <Route path="/customer/dashboard" element={<CustomerDashboard />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/wishlist" element={<Wishlist />} />
            
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route
              path="/admin/dashboard"
              element={
                <AdminProtectedRoute requireAdmin={true}>
                  <AdminDashboard />
                </AdminProtectedRoute>
              }
            />
            <Route
              path="/marketing/dashboard"
              element={
                <AdminProtectedRoute requireMarketing={true}>
                  <MarketingDashboard />
                </AdminProtectedRoute>
              }
            />
            
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Router>
      </AppProvider>
    </AdminProvider>
  );
}

export default App;