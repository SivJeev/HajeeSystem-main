import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAdminContext } from '../ProtectedRoute/AdminContext';
import { Lock, User, Eye, EyeOff, AlertCircle, Building } from 'lucide-react';

const AdminLogin = () => {
  const { adminLogin } = useAdminContext();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [formData, setFormData] = useState({
    username: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const from = location.state?.from || '/admin/dashboard';

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    if (!formData.username || !formData.password) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }

    try {
     
      const result = await adminLogin(formData.username, formData.password);
     

      if (result.success) {
        
        const redirectTo = result.redirect || from;
        navigate(redirectTo, { replace: true });
      } else {
        setError(result.message || 'Login failed');
        console.error('Login failed:', result.message);
      }
    } catch (err) {
      setError('Network error. Please try again.');
      console.error('Login error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDemoLogin = (username, password) => {
    setFormData({
      username,
      password
    });
    setRememberMe(true);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-purple-900 to-blue-900 flex items-center justify-center p-4">
      <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl overflow-hidden w-full max-w-md border border-white/20">
        <div className="bg-gradient-to-r from-purple-600/80 to-blue-600/80 p-8 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-white/20 rounded-full mb-4">
            <Building className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Staff Portal</h1>
          <p className="text-purple-100">Marketing & Admin Dashboard</p>
        </div>

        <div className="p-8">
          
          <div className="mb-6">
            <p className="text-sm text-white/80 mb-3 text-center">Demo Accounts:</p>
            <div className="flex flex-wrap gap-2 justify-center">
              <button
                onClick={() => handleDemoLogin('admin', 'admin123')}
                className="px-3 py-1.5 bg-purple-500/20 text-purple-200 text-sm rounded-lg hover:bg-purple-500/30 transition-colors border border-purple-500/30"
              >
                Admin
              </button>
              <button
                onClick={() => handleDemoLogin('aurora_marketing', 'aurora123')}
                className="px-3 py-1.5 bg-pink-500/20 text-pink-200 text-sm rounded-lg hover:bg-pink-500/30 transition-colors border border-pink-500/30"
              >
                Aurora
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-500/20 border border-red-500/30 rounded-lg flex items-start">
              <AlertCircle className="h-5 w-5 text-red-300 mr-3 mt-0.5 flex-shrink-0" />
              <span className="text-red-100 text-sm">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-white/90 mb-2">
                <User className="inline h-4 w-4 mr-1 text-white/70" />
                Username *
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-white/50" />
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                  className="w-full bg-white/10 border border-white/30 rounded-lg pl-10 pr-4 py-3 text-white placeholder-white/50 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  placeholder="Enter username"
                  disabled={loading}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-white/90 mb-2">
                <Lock className="inline h-4 w-4 mr-1 text-white/70" />
                Password *
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-white/50" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                  className="w-full bg-white/10 border border-white/30 rounded-lg pl-10 pr-12 py-3 text-white placeholder-white/50 focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                  placeholder="Enter password"
                  disabled={loading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-white/50 hover:text-white/70"
                  disabled={loading}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 rounded-lg font-semibold hover:from-purple-700 hover:to-blue-700 transition-all duration-200 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
            >
              {loading ? (
                <>
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-white/70 text-sm">
              Customer?{' '}
              <a 
                href="/customer/login" 
                className="text-purple-300 hover:text-purple-200 font-semibold transition-colors"
              >
                Go to customer login
              </a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLogin;