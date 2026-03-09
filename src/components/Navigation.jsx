import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAppContext } from '../AppContext';
import { Store, LayoutDashboard, LogOut, User } from 'lucide-react';

const Navigation = () => {
  const { currentUser, logout } = useAppContext();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-white shadow-lg">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-8">
            <Link to="/" className="text-xl font-bold text-gray-800 hover:text-pink-600 transition-colors">
              Dress Marketplace
            </Link>

            <div className="flex space-x-4">
              <Link
                to="/"
                className={`flex items-center px-3 py-2 rounded-lg transition-colors ${
                  isActive('/') ? 'bg-pink-100 text-pink-600' : 'text-gray-600 hover:bg-gray-100'
                }`}
              >
                <Store className="h-4 w-4 mr-2" />
                Store
              </Link>

              {currentUser?.role === 'admin' && (
                <Link
                  to="/admin"
                  className={`flex items-center px-3 py-2 rounded-lg transition-colors ${
                    isActive('/admin') ? 'bg-blue-100 text-blue-600' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4 mr-2" />
                  Admin
                </Link>
              )}

              {currentUser?.role === 'marketing' && (
                <Link
                  to="/marketing"
                  className={`flex items-center px-3 py-2 rounded-lg transition-colors ${
                    isActive('/marketing') ? 'bg-emerald-100 text-emerald-600' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4 mr-2" />
                  Dashboard
                </Link>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {currentUser ? (
              <>
                <div className="flex items-center text-sm text-gray-600">
                  <User className="h-4 w-4 mr-2" />
                  <span className="font-medium">{currentUser.username}</span>
                  {currentUser.company && (
                    <span className="ml-2 text-gray-400">({currentUser.company})</span>
                  )}
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                <User className="h-4 w-4 mr-2" />
                Login
              </Link>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
