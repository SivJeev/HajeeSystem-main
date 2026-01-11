import { useState, useMemo } from 'react';
import { useAppContext } from '../AppContext';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUp, DollarSign, Send, Lightbulb } from 'lucide-react';
import { companies } from '../mockData';

const COLORS = ['#ec4899', '#f43f5e', '#f97316', '#eab308', '#84cc16', '#22c55e'];

const AdminDashboard = () => {
  const { sales, addNotification } = useAppContext();
  const [selectedCompany, setSelectedCompany] = useState('');
  const [recommendation, setRecommendation] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  const analytics = useMemo(() => {
    const totalSales = sales.reduce((sum, sale) => sum + sale.price, 0);
    const totalTransactions = sales.length;

    const salesByCompany = companies.map(company => ({
      name: company,
      sales: sales.filter(s => s.company === company).reduce((sum, s) => sum + s.price, 0),
      count: sales.filter(s => s.company === company).length
    }));

    const salesByAgeGroup = ['Kids', 'Teens', 'Adults'].map(age => ({
      name: age,
      sales: sales.filter(s => s.ageGroup === age).reduce((sum, s) => sum + s.price, 0),
      count: sales.filter(s => s.ageGroup === age).length
    }));

    const salesBySeason = ['Summer', 'Winter', 'Party', 'Casual'].map(season => ({
      name: season,
      sales: sales.filter(s => s.season === season).reduce((sum, s) => sum + s.price, 0),
      count: sales.filter(s => s.season === season).length
    }));

    return {
      totalSales,
      totalTransactions,
      salesByCompany,
      salesByAgeGroup,
      salesBySeason
    };
  }, [sales]);

  const aiInsights = useMemo(() => {
    if (sales.length === 0) {
      return ['No sales data available yet. Start selling to generate insights!'];
    }

    const insights = [];

    const topAge = analytics.salesByAgeGroup.reduce((max, item) =>
      item.count > max.count ? item : max, analytics.salesByAgeGroup[0]);

    const topSeason = analytics.salesBySeason.reduce((max, item) =>
      item.count > max.count ? item : max, analytics.salesBySeason[0]);

    const topCompany = analytics.salesByCompany.reduce((max, item) =>
      item.count > max.count ? item : max, analytics.salesByCompany[0]);

    insights.push(`${topAge.name} age group is driving the most sales with ${topAge.count} purchases.`);
    insights.push(`${topSeason.name} dresses are the most popular this season with ${topSeason.count} sales.`);
    insights.push(`${topCompany.name} is leading in sales with Rs. ${topCompany.sales.toLocaleString()}.`);

    const weakCompanies = analytics.salesByCompany.filter(c => c.count < topCompany.count / 2);
    weakCompanies.forEach(company => {
      insights.push(`${company.name} should promote ${topSeason.name} wear for ${topAge.name} to boost sales.`);
    });

    return insights;
  }, [sales, analytics]);

  const handleSendNotification = () => {
    if (!selectedCompany || !recommendation) {
      alert('Please select a company and enter a recommendation');
      return;
    }

    addNotification({
      company: selectedCompany,
      message: recommendation,
      type: 'recommendation'
    });

    setShowSuccess(true);
    setSelectedCompany('');
    setRecommendation('');
    setTimeout(() => setShowSuccess(false), 3000);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-blue-600 to-cyan-500 text-white py-8 shadow-lg">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-4xl font-bold mb-2">Admin Dashboard</h1>
          <p className="text-blue-100">Comprehensive analytics and insights</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Total Sales</p>
                <p className="text-3xl font-bold text-blue-600">Rs. {analytics.totalSales.toLocaleString()}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-full">
                <DollarSign className="h-8 w-8 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Total Transactions</p>
                <p className="text-3xl font-bold text-green-600">{analytics.totalTransactions}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-full">
                <TrendingUp className="h-8 w-8 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-500 text-sm mb-1">Average Sale</p>
                <p className="text-3xl font-bold text-purple-600">
                  Rs. {analytics.totalTransactions > 0 ? Math.round(analytics.totalSales / analytics.totalTransactions).toLocaleString() : 0}
                </p>
              </div>
              <div className="bg-purple-100 p-3 rounded-full">
                <TrendingUp className="h-8 w-8 text-purple-600" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-4 text-gray-800">Sales by Company</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.salesByCompany}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="sales" fill="#3b82f6" name="Revenue (Rs.)" />
                <Bar dataKey="count" fill="#10b981" name="Transactions" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-4 text-gray-800">Sales by Age Group</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={analytics.salesByAgeGroup}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={(entry) => `${entry.name}: ${entry.count}`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="count"
                >
                  {analytics.salesByAgeGroup.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold mb-4 text-gray-800">Sales by Season</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={analytics.salesBySeason}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="count" fill="#f59e0b" name="Transactions" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <div className="flex items-center mb-4">
              <Lightbulb className="mr-2 text-yellow-500" />
              <h2 className="text-xl font-bold text-gray-800">AI Decision Engine</h2>
            </div>
            <div className="space-y-3">
              {aiInsights.map((insight, index) => (
                <div key={index} className="bg-yellow-50 border-l-4 border-yellow-400 p-3 rounded">
                  <p className="text-sm text-gray-700">{insight}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold mb-4 text-gray-800">Send Recommendation to Marketing Team</h2>
          {showSuccess && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded-lg mb-4">
              Notification sent successfully!
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Select Company</label>
              <select
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="">Choose a company...</option>
                {companies.map(company => (
                  <option key={company} value={company}>{company}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Recommendation</label>
              <input
                type="text"
                value={recommendation}
                onChange={(e) => setRecommendation(e.target.value)}
                placeholder="e.g., Promote Summer dresses for Adults"
                className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <button
            onClick={handleSendNotification}
            className="mt-4 bg-gradient-to-r from-blue-600 to-cyan-500 text-white px-6 py-2 rounded-lg font-semibold hover:from-blue-700 hover:to-cyan-600 transition-all duration-200 flex items-center"
          >
            <Send className="mr-2 h-4 w-4" />
            Send Notification
          </button>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
