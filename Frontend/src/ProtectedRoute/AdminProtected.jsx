import { Navigate, useLocation } from 'react-router-dom';
import { useAdminContext } from './AdminContext';

const AdminProtectedRoute = ({ children, requireAdmin = false, requireMarketing = false }) => {
  const { adminUser, loading } = useAdminContext();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-blue-900 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white"></div>
      </div>
    );
  }

  if (!adminUser) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />;
  }

  if (!requireAdmin && !requireMarketing) {
    return children;
  }

  if (requireAdmin && adminUser.role !== 'admin') {
    return <Navigate to="/admin/unauthorized" replace />;
  }

  if (requireMarketing && adminUser.role !== 'marketing') {
    return <Navigate to="/admin/unauthorized" replace />;
  }

  return children;
};

export default AdminProtectedRoute;