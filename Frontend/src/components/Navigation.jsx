import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAppContext } from '../AppContext';
import { useAdminContext } from '../ProtectedRoute/AdminContext';
import { Store, LayoutDashboard, LogOut, User, ShoppingCart, Heart, Building } from 'lucide-react';

const Navigation = () => {
  const { currentUser, logout, cart, wishlist } = useAppContext();
  const { adminUser, adminLogout } = useAdminContext();
  const navigate = useNavigate();
  const location = useLocation();

  const isCustomerLoggedIn = !!currentUser;
  const isStaffLoggedIn = !!adminUser;
  const isLoggedIn = isCustomerLoggedIn || isStaffLoggedIn;

  const handleCustomerLogout = () => {
    logout();
    navigate('/customer/login');
  };

  const handleStaffLogout = () => {
    adminLogout();
    navigate('/admin/login');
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

              {isStaffLoggedIn && adminUser?.role === 'admin' && (
                <Link
                  to="/admin/dashboard"
                  className={`flex items-center px-3 py-2 rounded-lg transition-colors ${
                    isActive('/admin/dashboard') ? 'bg-blue-100 text-blue-600' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4 mr-2" />
                  Admin Dashboard
                </Link>
              )}

              {isStaffLoggedIn && adminUser?.role === 'marketing' && (
                <Link
                  to="/marketing/dashboard"
                  className={`flex items-center px-3 py-2 rounded-lg transition-colors ${
                    isActive('/marketing/dashboard') ? 'bg-emerald-100 text-emerald-600' : 'text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4 mr-2" />
                  Marketing
                </Link>
              )}

              {isCustomerLoggedIn && currentUser?.role === 'customer' && (
                <>
                  <Link
                    to="/customer/dashboard"
                    className={`flex items-center px-3 py-2 rounded-lg transition-colors ${
                      isActive('/customer/dashboard') ? 'bg-pink-100 text-pink-600' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <User className="h-4 w-4 mr-2" />
                    Dashboard
                  </Link>

                  <Link
                    to="/cart"
                    className={`flex items-center px-3 py-2 rounded-lg transition-colors relative ${
                      isActive('/cart') ? 'bg-pink-100 text-pink-600' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Cart
                    {cart.length > 0 && (
                      <span className="absolute -top-1 -right-1 bg-pink-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                        {cart.length}
                      </span>
                    )}
                  </Link>

                  <Link
                    to="/wishlist"
                    className={`flex items-center px-3 py-2 rounded-lg transition-colors relative ${
                      isActive('/wishlist') ? 'bg-pink-100 text-pink-600' : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <Heart className="h-4 w-4 mr-2" />
                    Wishlist
                    {wishlist.length > 0 && (
                      <span className="absolute -top-1 -right-1 bg-pink-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                        {wishlist.length}
                      </span>
                    )}
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {isLoggedIn ? (
              <>
                <div className="flex items-center">
                  <div className="flex items-center text-sm text-gray-600">
                    <User className="h-4 w-4 mr-2" />
                    <div>
                      <span className="font-medium">
                        {isCustomerLoggedIn 
                          ? currentUser.name || currentUser.username
                          : adminUser.full_name || adminUser.username
                        }
                      </span>
                      <div className="flex items-center text-xs">
                        {isStaffLoggedIn && adminUser?.role === 'marketing' && adminUser.company && (
                          <>
                            <Building className="h-3 w-3 mr-1" />
                            <span className="text-gray-500">
                              {typeof adminUser.company === 'object' ? adminUser.company.name : adminUser.company}
                            </span>
                          </>
                        )}
                        {isStaffLoggedIn && (
                          <span className={`ml-2 px-1.5 py-0.5 rounded-full text-xs ${
                            adminUser.role === 'admin' 
                              ? 'bg-blue-100 text-blue-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}>
                            {adminUser.role}
                          </span>
                        )}
                        {isCustomerLoggedIn && (
                          <span className="ml-2 px-1.5 py-0.5 rounded-full bg-pink-100 text-pink-800 text-xs">
                            Customer
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <button
                    onClick={isCustomerLoggedIn ? handleCustomerLogout : handleStaffLogout}
                    className="ml-4 flex items-center px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="flex space-x-2">
                <Link
                  to="/customer/login"
                  className="flex items-center px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
                >
                  <User className="h-4 w-4 mr-2" />
                  Customer Login
                </Link>
                
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
