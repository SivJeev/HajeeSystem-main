import { useState, useEffect } from 'react';
import { useAppContext } from '../AppContext';
import { User, Mail, Phone, MapPin, Save, Edit2, Package, CreditCard, Truck } from 'lucide-react';

const CustomerDashboard = () => {
    const { currentUser, updateCustomerProfile } = useAppContext();
    const [activeTab, setActiveTab] = useState('profile');
    const [isEditing, setIsEditing] = useState(false);
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState({ text: '', type: '' });

    const [profileData, setProfileData] = useState({
        name: '',
        email: '',
        phone: '',
        address: '',
        city: '',
        postal_code: ''
    });

    useEffect(() => {
        if (currentUser) {
            setProfileData({
                name: currentUser.name || '',
                email: currentUser.email || currentUser.username || '',
                phone: currentUser.phone || '',
                address: currentUser.address || '',
                city: currentUser.city || '',
                postal_code: currentUser.postal_code || ''
            });
            loadOrders();
        }
    }, [currentUser]);

    const getAllLocalStorageItems = () => {
        const items = {};
        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            items[key] = localStorage.getItem(key);
        }
        return items;
    };

    const loadOrders = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');

            const response = await fetch(`http://localhost:5000/api/orders/customer/${currentUser.id}`, {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            });

            const data = await response.json();

            if (data.success) {
                setOrders(data.orders || []);
            } else {
                console.error('API Error:', data.message);
                showMessage(data.message || 'Failed to load orders', 'error');
            }
        } catch (error) {
            console.error('Fetch Error:', error);
            showMessage('Network error loading orders', 'error');
        } finally {
            setLoading(false);
        }
    };

    const showMessage = (text, type = 'success') => {
        setMessage({ text, type });
        setTimeout(() => setMessage({ text: '', type: '' }), 3000);
    };

    const handleProfileUpdate = async (e) => {
        e.preventDefault();
        setLoading(true);

        try {
            const result = await updateCustomerProfile(profileData);
            if (result.success) {
                showMessage('Profile updated successfully!', 'success');
                setIsEditing(false);
            } else {
                showMessage(result.message || 'Failed to update profile', 'error');
            }
        } catch (error) {
            showMessage('An error occurred', 'error');
        } finally {
            setLoading(false);
        }
    };

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case 'pending':
                return 'bg-yellow-100 text-yellow-800';
            case 'processing':
                return 'bg-blue-100 text-blue-800';
            case 'shipped':
                return 'bg-purple-100 text-purple-800';
            case 'delivered':
                return 'bg-green-100 text-green-800';
            case 'cancelled':
                return 'bg-red-100 text-red-800';
            default:
                return 'bg-gray-100 text-gray-800';
        }
    };

    if (!currentUser || currentUser.role !== 'customer') {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center p-8 bg-white rounded-xl shadow-lg max-w-md">
                    <h1 className="text-2xl font-bold text-red-600 mb-4">Access Denied</h1>
                    <p className="text-gray-600">Please login as a customer to access this page.</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="bg-gradient-to-r from-pink-500 to-rose-500 text-white py-8 shadow-lg">
                <div className="max-w-7xl mx-auto px-4">
                    <h1 className="text-4xl font-bold mb-2">My Dashboard</h1>
                    <p className="text-pink-100">Welcome back, {currentUser.name || currentUser.email}</p>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-4 py-8">
                {message.text && (
                    <div className={`mb-6 ${message.type === 'success' ? 'bg-green-100 border-green-400 text-green-700' :
                        'bg-red-100 border-red-400 text-red-700'
                        } border px-4 py-3 rounded-lg`}>
                        {message.text}
                    </div>
                )}

                <div className="bg-white rounded-xl shadow-md mb-6">
                    <div className="border-b border-gray-200">
                        <nav className="flex -mb-px">
                            <button
                                onClick={() => setActiveTab('profile')}
                                className={`px-6 py-4 text-sm font-medium ${activeTab === 'profile'
                                    ? 'border-b-2 border-pink-500 text-pink-600'
                                    : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                <User className="inline-block mr-2 h-4 w-4" />
                                Profile
                            </button>
                            <button
                                onClick={() => setActiveTab('orders')}
                                className={`px-6 py-4 text-sm font-medium ${activeTab === 'orders'
                                    ? 'border-b-2 border-pink-500 text-pink-600'
                                    : 'text-gray-500 hover:text-gray-700'
                                    }`}
                            >
                                <Package className="inline-block mr-2 h-4 w-4" />
                                My Orders
                            </button>
                        </nav>
                    </div>

                    <div className="p-6">
                        {activeTab === 'profile' && (
                            <div>
                                <div className="flex justify-between items-center mb-6">
                                    <h2 className="text-2xl font-bold text-gray-800">Profile Information</h2>
                                    {!isEditing && (
                                        <button
                                            onClick={() => setIsEditing(true)}
                                            className="flex items-center px-4 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors"
                                        >
                                            <Edit2 className="h-4 w-4 mr-2" />
                                            Edit Profile
                                        </button>
                                    )}
                                </div>

                                <form onSubmit={handleProfileUpdate}>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                <User className="inline h-4 w-4 mr-1" />
                                                Full Name
                                            </label>
                                            <input
                                                type="text"
                                                value={profileData.name}
                                                onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                                                disabled={!isEditing}
                                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-pink-500 focus:border-transparent disabled:bg-gray-100"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                <Mail className="inline h-4 w-4 mr-1" />
                                                Email
                                            </label>
                                            <input
                                                type="email"
                                                value={profileData.email}
                                                onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                                                disabled={!isEditing}
                                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-pink-500 focus:border-transparent disabled:bg-gray-100"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                <Phone className="inline h-4 w-4 mr-1" />
                                                Phone Number
                                            </label>
                                            <input
                                                type="tel"
                                                value={profileData.phone}
                                                onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                                                disabled={!isEditing}
                                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-pink-500 focus:border-transparent disabled:bg-gray-100"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                <MapPin className="inline h-4 w-4 mr-1" />
                                                City
                                            </label>
                                            <input
                                                type="text"
                                                value={profileData.city}
                                                onChange={(e) => setProfileData({ ...profileData, city: e.target.value })}
                                                disabled={!isEditing}
                                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-pink-500 focus:border-transparent disabled:bg-gray-100"
                                            />
                                        </div>

                                        <div className="md:col-span-2">
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                <MapPin className="inline h-4 w-4 mr-1" />
                                                Address
                                            </label>
                                            <textarea
                                                value={profileData.address}
                                                onChange={(e) => setProfileData({ ...profileData, address: e.target.value })}
                                                disabled={!isEditing}
                                                rows="3"
                                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-pink-500 focus:border-transparent disabled:bg-gray-100"
                                            />
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 mb-2">
                                                Postal Code
                                            </label>
                                            <input
                                                type="text"
                                                value={profileData.postal_code}
                                                onChange={(e) => setProfileData({ ...profileData, postal_code: e.target.value })}
                                                disabled={!isEditing}
                                                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-pink-500 focus:border-transparent disabled:bg-gray-100"
                                            />
                                        </div>
                                    </div>

                                    {isEditing && (
                                        <div className="flex gap-3 mt-6">
                                            <button
                                                type="submit"
                                                disabled={loading}
                                                className="flex items-center px-6 py-2 bg-pink-500 text-white rounded-lg hover:bg-pink-600 transition-colors disabled:opacity-50"
                                            >
                                                <Save className="h-4 w-4 mr-2" />
                                                {loading ? 'Saving...' : 'Save Changes'}
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setIsEditing(false)}
                                                className="px-6 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    )}
                                </form>
                            </div>
                        )}

                        {activeTab === 'orders' && (
                            <div>
                                <h2 className="text-2xl font-bold text-gray-800 mb-6">My Orders</h2>

                                {loading ? (
                                    <div className="flex justify-center py-12">
                                        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-pink-500"></div>
                                    </div>
                                ) : orders.length === 0 ? (
                                    <div className="text-center py-12">
                                        <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                                        <p className="text-gray-500 text-lg">No orders yet</p>
                                        <p className="text-gray-400 text-sm mt-2">Start shopping to see your orders here</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {orders.map((order) => (
                                            <div key={order.id} className="border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                                                <div className="flex justify-between items-start mb-4">
                                                    <div>
                                                        <h3 className="text-lg font-semibold text-gray-800">Order #{order.order_number || order.id}</h3>
                                                        <p className="text-sm text-gray-500">
                                                            {new Date(order.created_at).toLocaleDateString('en-US', {
                                                                year: 'numeric',
                                                                month: 'long',
                                                                day: 'numeric'
                                                            })}
                                                        </p>
                                                    </div>
                                                    <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                                                        {order.status}
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                                                    <div className="flex items-start">
                                                        <CreditCard className="h-5 w-5 text-gray-400 mr-2 mt-1" />
                                                        <div>
                                                            <p className="text-sm font-medium text-gray-700">Payment</p>
                                                            <p className="text-sm text-gray-600">{order.payment_method || 'Cash on Delivery'}</p>
                                                            <p className="text-sm text-gray-600">
                                                                Status: <span className="font-medium">{order.payment_status || 'Pending'}</span>
                                                            </p>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-start">
                                                        <Truck className="h-5 w-5 text-gray-400 mr-2 mt-1" />
                                                        <div>
                                                            <p className="text-sm font-medium text-gray-700">Delivery</p>
                                                            <p className="text-sm text-gray-600">{order.shipping_address || 'Address not provided'}</p>
                                                            <p className="text-sm text-gray-600">{order.city || ''}</p>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-start">
                                                        <Package className="h-5 w-5 text-gray-400 mr-2 mt-1" />
                                                        <div>
                                                            <p className="text-sm font-medium text-gray-700">Order Details</p>
                                                            <p className="text-sm text-gray-600">{order.items?.length || 0} items</p>
                                                            <p className="text-lg font-bold text-pink-600">Rs. {parseFloat(order.total_amount).toLocaleString()}</p>
                                                        </div>
                                                    </div>
                                                </div>

                                                {order.items && order.items.length > 0 && (
                                                    <div className="border-t border-gray-200 pt-4">
                                                        <p className="text-sm font-medium text-gray-700 mb-2">Items:</p>
                                                        <div className="space-y-2">
                                                            {order.items.map((item, index) => (
                                                                <div key={index} className="flex justify-between text-sm">
                                                                    <span className="text-gray-600">{item.dress_name} x {item.quantity}</span>
                                                                    <span className="text-gray-800 font-medium">Rs. {parseFloat(item.price * item.quantity).toLocaleString()}</span>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CustomerDashboard;