import { useState, useMemo } from 'react';
import { useAppContext } from '../AppContext';
import { Plus, Edit2, Trash2, Bell, DollarSign, ShoppingBag, TrendingUp } from 'lucide-react';
import { ageGroups, seasons } from '../mockData';

const MarketingDashboard = () => {
  const { dresses, sales, notifications, currentUser, addDress, updateDress, deleteDress, markNotificationAsRead } = useAppContext();
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingDress, setEditingDress] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    ageGroup: 'Adults',
    season: 'Summer',
    image: ''
  });

  const companyDresses = dresses.filter(d => d.company === currentUser?.company);
  const companySales = sales.filter(s => s.company === currentUser?.company);
  const companyNotifications = notifications.filter(n => n.company === currentUser?.company);

  const analytics = useMemo(() => {
    const totalRevenue = companySales.reduce((sum, sale) => sum + sale.price, 0);
    const totalSold = companySales.length;
    const avgPrice = totalSold > 0 ? totalRevenue / totalSold : 0;

    return { totalRevenue, totalSold, avgPrice };
  }, [companySales]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (editingDress) {
      updateDress(editingDress.id, {
        ...formData,
        price: parseFloat(formData.price)
      });
      setEditingDress(null);
    } else {
      addDress({
        ...formData,
        price: parseFloat(formData.price),
        company: currentUser.company
      });
    }
    setFormData({ name: '', price: '', ageGroup: 'Adults', season: 'Summer', image: '' });
    setShowAddForm(false);
  };

  const handleEdit = (dress) => {
    setEditingDress(dress);
    setFormData({
      name: dress.name,
      price: dress.price.toString(),
      ageGroup: dress.ageGroup,
      season: dress.season,
      image: dress.image
    });
    setShowAddForm(true);
  };

  const handleDelete = (id) => {
    if (window.confirm('Are you sure you want to delete this dress?')) {
      deleteDress(id);
    }
  };

  const handleCancel = () => {
    setShowAddForm(false);
    setEditingDress(null);
    setFormData({ name: '', price: '', ageGroup: 'Adults', season: 'Summer', image: '' });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white py-8 shadow-lg">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-4xl font-bold mb-2">Marketing Dashboard</h1>
          <p className="text-emerald-100">{currentUser?.company}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Total Revenue</p>
                <p className="text-3xl font-bold text-emerald-600">Rs. {analytics.totalRevenue.toLocaleString()}</p>
              </div>
              <div className="bg-emerald-100 p-3 rounded-full">
                <DollarSign className="h-8 w-8 text-emerald-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Units Sold</p>
                <p className="text-3xl font-bold text-blue-600">{analytics.totalSold}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-full">
                <ShoppingBag className="h-8 w-8 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Avg Price</p>
                <p className="text-3xl font-bold text-purple-600">Rs. {Math.round(analytics.avgPrice).toLocaleString()}</p>
              </div>
              <div className="bg-purple-100 p-3 rounded-full">
                <TrendingUp className="h-8 w-8 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        {companyNotifications.length > 0 && (
          <div className="bg-white rounded-xl shadow-md p-6 mb-8">
            <div className="flex items-center mb-4">
              <Bell className="mr-2 text-orange-500" />
              <h2 className="text-xl font-bold text-gray-800">Admin Recommendations</h2>
            </div>
            <div className="space-y-3">
              {companyNotifications.map(notification => (
                <div
                  key={notification.id}
                  className={`p-4 rounded-lg border-l-4 ${notification.read ? 'bg-gray-50 border-gray-400' : 'bg-orange-50 border-orange-400'}`}
                  onClick={() => markNotificationAsRead(notification.id)}
                >
                  <p className="text-sm text-gray-700">{notification.message}</p>
                  <p className="text-xs text-gray-500 mt-1">{new Date(notification.timestamp).toLocaleString()}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-white rounded-xl shadow-md p-6 mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-800">Product Management</h2>
            <button
              onClick={() => setShowAddForm(!showAddForm)}
              className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-4 py-2 rounded-lg font-semibold hover:from-emerald-600 hover:to-teal-600 transition-all duration-200 flex items-center"
            >
              <Plus className="mr-2 h-4 w-4" />
              Add Dress
            </button>
          </div>

          {showAddForm && (
            <form onSubmit={handleSubmit} className="bg-gray-50 p-6 rounded-lg mb-6">
              <h3 className="text-lg font-semibold mb-4">{editingDress ? 'Edit Dress' : 'Add New Dress'}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Dress Name</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Price (Rs.)</label>
                  <input
                    type="number"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Age Group</label>
                  <select
                    value={formData.ageGroup}
                    onChange={(e) => setFormData({ ...formData, ageGroup: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  >
                    {ageGroups.map(group => (
                      <option key={group} value={group}>{group}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Season</label>
                  <select
                    value={formData.season}
                    onChange={(e) => setFormData({ ...formData, season: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  >
                    {seasons.map(season => (
                      <option key={season} value={season}>{season}</option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Image URL</label>
                  <input
                    type="url"
                    required
                    value={formData.image}
                    onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                    placeholder="https://images.pexels.com/..."
                    className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="flex gap-3 mt-4">
                <button
                  type="submit"
                  className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-6 py-2 rounded-lg font-semibold hover:from-emerald-600 hover:to-teal-600 transition-all duration-200"
                >
                  {editingDress ? 'Update Dress' : 'Add Dress'}
                </button>
                <button
                  type="button"
                  onClick={handleCancel}
                  className="bg-gray-300 text-gray-700 px-6 py-2 rounded-lg font-semibold hover:bg-gray-400 transition-all duration-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Name</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Price</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Age Group</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Season</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {companyDresses.map(dress => (
                  <tr key={dress.id} className="border-t border-gray-200 hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-800">{dress.name}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">Rs. {dress.price}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{dress.ageGroup}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{dress.season}</td>
                    <td className="px-4 py-3 text-sm">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(dress)}
                          className="text-blue-600 hover:text-blue-800 transition-colors"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(dress.id)}
                          className="text-red-600 hover:text-red-800 transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Recent Sales</h2>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Dress</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Age Group</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Season</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Price</th>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-gray-700">Date</th>
                </tr>
              </thead>
              <tbody>
                {companySales.slice(-10).reverse().map(sale => (
                  <tr key={sale.id} className="border-t border-gray-200 hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm text-gray-800">{sale.dressName}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{sale.ageGroup}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{sale.season}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">Rs. {sale.price}</td>
                    <td className="px-4 py-3 text-sm text-gray-800">{new Date(sale.timestamp).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {companySales.length === 0 && (
              <p className="text-center py-8 text-gray-500">No sales yet</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default MarketingDashboard;
