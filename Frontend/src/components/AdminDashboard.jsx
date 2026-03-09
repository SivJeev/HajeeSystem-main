import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAdminContext } from '../ProtectedRoute/AdminContext';
import jsPDF from 'jspdf';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, LineChart, Line } from 'recharts';
import { TrendingUp, DollarSign, Send, Lightbulb, Building2, Users, BarChart3, Bell, FileText, Download, CheckCircle, XCircle, Plus, Edit2, Trash2, AlertTriangle, RefreshCw, Package, Eye, Sparkles } from 'lucide-react';
import html2canvas from 'html2canvas';

const COLORS = ['#ec4899', '#f43f5e', '#f97316', '#eab308', '#84cc16', '#22c55e', '#3b82f6', '#8b5cf6'];

const AdminDashboard = () => {
  const { adminUser, loading } = useAdminContext();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('analytics');
  const [companies, setCompanies] = useState([]);
  const [users, setUsers] = useState([]);
  const [sales, setSales] = useState([]);
  const [dresses, setDresses] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [error, setError] = useState('');

  const [showCompanyForm, setShowCompanyForm] = useState(false);
  const [showUserForm, setShowUserForm] = useState(false);
  const [showDecisionForm, setShowDecisionForm] = useState(false);
  const [editingCompany, setEditingCompany] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  const [companyFormData, setCompanyFormData] = useState({ name: '', email: '', phone: '', address: '' });
  const [userFormData, setUserFormData] = useState({ username: '', email: '', password: '', full_name: '', role: 'marketing', company: '' });
  const [decisionFormData, setDecisionFormData] = useState({ company: '', title: '', recommendation: '', priority: 'medium', insights: '' });

  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [aiDecisions, setAiDecisions] = useState([]);



  useEffect(() => {
    if (!loading && (!adminUser || adminUser.role !== 'admin')) {
      navigate('/admin/login');
    }
  }, [adminUser, loading, navigate]);

  const loadData = async () => {
    setDataLoading(true);
    setError('');

    try {
      const token = sessionStorage.getItem('adminToken');

      const headers = {
        'Content-Type': 'application/json',
        'Authorization': token ? `Bearer ${token}` : ''
      };

      const companiesRes = await fetch('http://localhost:5000/api/companies', { headers });
      const companiesData = await companiesRes.json();
      if (companiesData.success) {
        setCompanies(companiesData.companies || []);
      }

      const usersRes = await fetch('http://localhost:5000/api/admin/users', { headers });
      const usersData = await usersRes.json();
      if (usersData.success) {
        setUsers(usersData.users || []);
      }

      const salesRes = await fetch('http://localhost:5000/api/sales/admin/recent?limit=1000', { headers });
      const salesData = await salesRes.json();
      if (salesData.success) {

        setSales(salesData.sales || []);
      }

      const dressesRes = await fetch('http://localhost:5000/api/dresses', { headers });
      const dressesData = await dressesRes.json();
      if (dressesData.success) {
        setDresses(dressesData.dresses || []);
      }

      const notificationsRes = await fetch('http://localhost:5000/api/notifications', { headers });
      const notificationsData = await notificationsRes.json();
      if (notificationsData.success) {
        setNotifications(notificationsData.notifications || []);
      }

    } catch (err) {
      setError('Failed to load data. Please try refreshing.');
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    if (adminUser && adminUser.role === 'admin') {
      loadData();
    }
  }, [adminUser]);

  const analytics = useMemo(() => {
    const processedSales = [];

    sales.forEach(sale => {
      if (sale.items && Array.isArray(sale.items)) {
        sale.items.forEach(item => {
          const dress = dresses.find(d => d.id === parseInt(item.productId));

          processedSales.push({
            company_id: dress?.company,
            quantity: parseInt(item.quantity),
            total: parseFloat(item.totalPrice || item.total_price),
            price: parseFloat(item.unitPrice || item.unit_price),
            date: sale.createdAt || sale.created_at,
            category: dress?.category
          });
        });
      }
    });

    const totalRevenue = processedSales.reduce((sum, sale) => sum + (sale.total || 0), 0);
    const totalTransactions = processedSales.length;
    const totalUnits = processedSales.reduce((sum, sale) => sum + (sale.quantity || 0), 0);
    const avgOrderValue = totalTransactions > 0 ? totalRevenue / totalTransactions : 0;

    const salesByCompany = companies.map(company => {
      const companySales = processedSales.filter(s => s.company_id === company.id);
      const revenue = companySales.reduce((sum, s) => sum + (s.total || 0), 0);
      const units = companySales.reduce((sum, s) => sum + (s.quantity || 0), 0);
      const transactions = companySales.length;

      return {
        id: company.id,
        name: company.name,
        revenue,
        units,
        transactions,
        avgOrderValue: transactions > 0 ? revenue / transactions : 0
      };
    }).sort((a, b) => b.revenue - a.revenue);

    const salesByCategory = {};
    processedSales.forEach(sale => {
      if (sale.category) {
        if (!salesByCategory[sale.category]) {
          salesByCategory[sale.category] = { revenue: 0, units: 0, transactions: 0 };
        }
        salesByCategory[sale.category].revenue += sale.total || 0;
        salesByCategory[sale.category].units += sale.quantity || 0;
        salesByCategory[sale.category].transactions += 1;
      }
    });

    const categoryData = Object.entries(salesByCategory).map(([name, data]) => ({
      name,
      ...data
    })).sort((a, b) => b.revenue - a.revenue);


    const last7Days = Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - i));
      return date.toISOString().split('T')[0];
    });

    const dailySales = last7Days.map(date => {
      const daySales = processedSales.filter(s => s.date && s.date.startsWith(date));
      return {
        date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        revenue: daySales.reduce((sum, s) => sum + (s.total || 0), 0),
        transactions: daySales.length
      };
    });

    return {
      totalRevenue,
      totalTransactions,
      totalUnits,
      avgOrderValue,
      salesByCompany,
      categoryData,
      dailySales
    };
  }, [sales, dresses, companies]);

  const aiInsights = useMemo(() => {
    if (analytics.salesByCompany.length === 0) {
      return ['No sales data available yet. Companies need to start selling to generate insights.'];
    }

    const insights = [];
    const topCompany = analytics.salesByCompany[0];
    const weakCompanies = analytics.salesByCompany.filter(c => c.revenue < topCompany.revenue * 0.3);

    if (topCompany && topCompany.revenue > 0) {
      insights.push(`${topCompany.name} is the top performer with Rs. ${topCompany.revenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })} in revenue from ${topCompany.units} units sold.`);
    }

    if (analytics.categoryData.length > 0) {
      const topCategory = analytics.categoryData[0];
      insights.push(`${topCategory.name} category is driving the most sales with ${topCategory.units} units and Rs. ${topCategory.revenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })} revenue.`);
    }

    if (weakCompanies.length > 0) {
      weakCompanies.forEach(company => {
        if (analytics.categoryData[0]) {
          insights.push(`${company.name} has low sales (Rs. ${company.revenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}). Recommend promoting ${analytics.categoryData[0].name} category.`);
        }
      });
    }

    const lowStockDresses = dresses.filter(d => parseInt(d.stock_quantity) < 10 && parseInt(d.stock_quantity) > 0);
    if (lowStockDresses.length > 0) {
      insights.push(`${lowStockDresses.length} products across all companies are running low on stock. Inventory restocking is recommended.`);
    }

    if (analytics.totalRevenue > 0 && analytics.totalTransactions > 0) {
      insights.push(`Average order value is Rs. ${analytics.avgOrderValue.toFixed(2)}. Consider upselling strategies to increase this metric.`);
    }

    return insights;
  }, [analytics, dresses]);

  const handleCompanySubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      const token = sessionStorage.getItem('adminToken');
      const url = editingCompany
        ? `http://localhost:5000/api/companies/${editingCompany.id}`
        : 'http://localhost:5000/api/companies';

      const method = editingCompany ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(companyFormData)
      });

      const data = await response.json();

      if (data.success) {
        alert(editingCompany ? 'Company updated successfully!' : 'Company added successfully!');
        setShowCompanyForm(false);
        setEditingCompany(null);
        setCompanyFormData({ name: '', email: '', phone: '', address: '' });
        loadData();
      } else {
        setFormError(data.message || 'Failed to save company');
      }
    } catch (err) {
      setFormError('An error occurred while saving company');
    } finally {
      setFormLoading(false);
    }
  };

  const createDecision = async () => {
    const response = await fetch('http://localhost:5000/api/ai/generate_decision', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${sessionStorage.getItem('adminToken')}`
      }
    });
    const data = await response.json();
    if (data.success) {
      loadData();
      alert('AI decision generated and Sent successfully!');
    } else {
      alert(data.message || 'Failed to generate AI decision');
    }

  }

  const handleUserSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      const token = sessionStorage.getItem('adminToken');
      const url = editingUser
        ? `http://localhost:5000/api/admin/users/${editingUser.id}`
        : 'http://localhost:5000/api/admin/users';

      const method = editingUser ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(userFormData)
      });

      const data = await response.json();

      if (data.success) {
        alert(editingUser ? 'User updated successfully!' : 'User added successfully!');
        setShowUserForm(false);
        setEditingUser(null);
        setUserFormData({ username: '', email: '', password: '', full_name: '', role: 'marketing', company: '' });
        loadData();
      } else {
        setFormError(data.message || 'Failed to save user');
      }
    } catch (err) {
      setFormError('An error occurred while saving user');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteCompany = async (id) => {
    if (window.confirm('Are you sure you want to delete this company? This will affect associated users and products.')) {
      try {
        const token = sessionStorage.getItem('adminToken');
        const response = await fetch(`http://localhost:5000/api/companies/${id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await response.json();
        if (data.success) {
          alert('Company deleted successfully!');
          loadData();
        } else {
          alert(data.message || 'Failed to delete company');
        }
      } catch (err) {
        alert('Error deleting company');
      }
    }
  };

  const handleDeleteUser = async (id) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        const token = sessionStorage.getItem('adminToken');
        const response = await fetch(`http://localhost:5000/api/admin/users/${id}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const data = await response.json();
        if (data.success) {
          alert('User deleted successfully!');
          loadData();
        } else {
          alert(data.message || 'Failed to delete user');
        }
      } catch (err) {
        alert('Error deleting user');
      }
    }
  };

  const handleSendDecision = async (e) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      const token = sessionStorage.getItem('adminToken');
      const response = await fetch('http://localhost:5000/api/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          company: parseInt(decisionFormData.company),
          title: decisionFormData.title,
          message: decisionFormData.recommendation,
          type: 'ai_decision',
          priority: decisionFormData.priority,
          insights: decisionFormData.insights
        })
      });

      const data = await response.json();

      if (data.success) {
        alert('Decision sent successfully to marketing team!');
        setShowDecisionForm(false);
        setDecisionFormData({ company: '', title: '', recommendation: '', priority: 'medium', insights: '' });
        loadData();
      } else {
        setFormError(data.message || 'Failed to send decision');
      }
    } catch (err) {
      setFormError('An error occurred while sending decision');
    } finally {
      setFormLoading(false);
    }
  };

  const generatePDF = async (notification) => {
    try {
      const pdfContainer = document.createElement('div');
      pdfContainer.style.position = 'absolute';
      pdfContainer.style.left = '-9999px';
      pdfContainer.style.width = '794px';
      pdfContainer.style.padding = '40px';
      pdfContainer.style.backgroundColor = 'white';
      pdfContainer.style.fontFamily = "'Poppins', sans-serif";

      let insightsContent = '';
      if (notification.insights) {
        if (typeof notification.insights === 'string') {
          insightsContent = notification.insights.split('\n');
        } else if (Array.isArray(notification.insights)) {
          insightsContent = notification.insights;
        }
      }

      const company = companies.find(c => c.id === notification.company);
      const formattedDate = new Date(notification.timestamp).toLocaleString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      pdfContainer.innerHTML = `
      <div style="font-family: 'Poppins', sans-serif; color: #1f2937;">
        <!-- Header -->
        <div style="text-align: center; margin-bottom: 40px;">
          <div style="display: flex; align-items: center; justify-content: center; gap: 12px; margin-bottom: 16px;">
            <div style="width: 40px; height: 40px; background: linear-gradient(135deg, #fbbf24, #f97316); border-radius: 10px; display: flex; align-items: center; justify-content: center;">
              <svg style="width: 24px; height: 24px; color: white;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <h1 style="font-size: 32px; font-weight: 700; color: #111827; margin: 0;">AI DECISION REPORT</h1>
          </div>
          <p style="font-size: 16px; color: #6b7280; margin: 0;">Strategic Recommendations & Insights</p>
        </div>

        <!-- Company & Date Info -->
        <div style="background: linear-gradient(135deg, #fef3c7, #ffedd5); border-radius: 16px; padding: 24px; margin-bottom: 32px;">
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px;">
            <div>
              <h3 style="font-size: 14px; font-weight: 600; color: #92400e; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px;">COMPANY</h3>
              <p style="font-size: 24px; font-weight: 700; color: #1f2937; margin: 0;">${company?.name || 'Unknown Company'}</p>
            </div>
            <div>
              <h3 style="font-size: 14px; font-weight: 600; color: #92400e; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 8px;">GENERATED ON</h3>
              <p style="font-size: 18px; font-weight: 600; color: #1f2937; margin: 0;">${formattedDate}</p>
            </div>
          </div>
        </div>

        <!-- Report Title -->
        <div style="border-left: 4px solid #fbbf24; padding-left: 20px; margin-bottom: 32px;">
          <h2 style="font-size: 28px; font-weight: 700; color: #1f2937; margin: 0 0 8px 0;">${notification.title}</h2>
          <p style="font-size: 18px; color: #4b5563; margin: 0;">${notification.message}</p>
        </div>

        <!-- Priority Badge -->
        <div style="margin-bottom: 32px;">
          <span style="display: inline-flex; align-items: center; padding: 8px 20px; border-radius: 20px; font-size: 14px; font-weight: 600; 
            ${notification.priority === 'urgent' ? 'background-color: #fef2f2; color: #991b1b; border: 2px solid #fecaca;' :
          notification.priority === 'high' ? 'background-color: #fffbeb; color: #92400e; border: 2px solid #fde68a;' :
            notification.priority === 'medium' ? 'background-color: #fefce8; color: #854d0e; border: 2px solid #fef08a;' :
              'background-color: #f0fdf4; color: #166534; border: 2px solid #bbf7d0;'}">
            ${notification.priority.toUpperCase()} PRIORITY
          </span>
        </div>

        <!-- Insights Content -->
        <div style="margin-bottom: 40px;">
          <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 24px;">
            <div style="width: 8px; height: 8px; background: linear-gradient(135deg, #fbbf24, #f97316); border-radius: 50%;"></div>
            <h2 style="font-size: 24px; font-weight: 700; color: #1f2937; margin: 0;">STRATEGIC INSIGHTS</h2>
          </div>
          
          <div style="background-color: #f9fafb; border-radius: 16px; padding: 32px;">
            ${insightsContent.length > 0 ?
          insightsContent.map((line, index) => {
            if (line.trim() === '' || line === '='.repeat(60)) return '';

            let lineStyle = 'font-size: 16px; color: #4b5563; margin: 0 0 12px 0; line-height: 1.6;';

            if (line.includes('**')) {

              const cleanLine = line.replace(/\*\*/g, '');
              lineStyle = 'font-size: 20px; font-weight: 700; color: #111827; margin: 20px 0 8px 0;';
              return `<p style="${lineStyle}">${cleanLine}</p>`;

            } else if (line.includes('🏆') || line.includes('📊') || line.includes('👥') ||
              line.includes('📈') || line.includes('🎁') || line.includes('💡') ||
              line.includes('📋') || line.includes('🤖') || line.includes('💼')) {
              lineStyle = 'font-size: 18px; font-weight: 700; color: #111827; margin: 24px 0 12px 0;';
              return `<p style="${lineStyle}">${line}</p>`;
            } else if (line.trim().startsWith('•')) {
              lineStyle = 'font-size: 16px; color: #4b5563; margin: 0 0 8px 20px; padding-left: 8px; line-height: 1.6;';
              return `<p style="${lineStyle}">${line}</p>`;
            } else if (line.trim().startsWith('  •')) {
              lineStyle = 'font-size: 15px; color: #6b7280; margin: 0 0 8px 40px; padding-left: 8px; line-height: 1.6;';
              return `<p style="${lineStyle}">${line}</p>`;
            } else if (line.includes('Forecast:') || line.includes('Growth:') || line.includes('Confidence:')) {
              lineStyle = 'font-size: 15px; color: #374151; margin: 0 0 8px 20px; padding-left: 8px; line-height: 1.6; font-family: monospace;';
              return `<p style="${lineStyle}">${line}</p>`;
            } else {
              return `<p style="${lineStyle}">${line}</p>`;
            }
          }).join('') :
          '<p style="font-size: 16px; color: #6b7280; font-style: italic;">No insights available for this report.</p>'
        }
          </div>
        </div>

        <!-- Key Metrics Grid -->
        <div style="margin-bottom: 40px;">
          <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 24px;">
            <div style="width: 8px; height: 8px; background: linear-gradient(135deg, #fbbf24, #f97316); border-radius: 50%;"></div>
            <h2 style="font-size: 24px; font-weight: 700; color: #1f2937; margin: 0;">KEY METRICS</h2>
          </div>
          
          <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px;">
            ${['High Confidence', 'Strategic Impact', 'Implementation Ease'].map((metric, index) => `
              <div style="background: white; border: 2px solid #fef3c7; border-radius: 12px; padding: 20px; text-align: center;">
                <div style="font-size: 14px; font-weight: 600; color: #92400e; margin-bottom: 8px;">${metric}</div>
                <div style="font-size: 28px; font-weight: 700; color: #1f2937;">${['90%', 'High', 'Medium'][index]}</div>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Footer -->
        <div style="border-top: 2px dashed #e5e7eb; padding-top: 24px; margin-top: 40px; text-align: center;">
          <p style="font-size: 14px; color: #9ca3af; margin: 0 0 8px 0;">
            This is an AI-generated decision report. Review and validate all recommendations before implementation.
          </p>
          <p style="font-size: 12px; color: #d1d5db; margin: 0;">
            Generated by Dress Marketplace AI System • Confidential
          </p>
        </div>
      </div>
    `;

      document.body.appendChild(pdfContainer);

      const canvas = await html2canvas(pdfContainer, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff'
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const imgWidth = 210;
      const pageHeight = 297;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      const filename = `AI_Decision_${company?.name?.replace(/\s+/g, '_') || 'Report'}_${new Date(notification.timestamp).toISOString().split('T')[0]}.pdf`;

      pdf.save(filename);

      document.body.removeChild(pdfContainer);

    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
    }
  };

  if (loading || dataLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!adminUser || adminUser.role !== 'admin') {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center p-8 bg-white rounded-2xl shadow-2xl max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Access Denied</h1>
          <p className="text-gray-600 mb-6">This dashboard is only accessible to admin users.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white py-8 shadow-2xl">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-2">Admin Control Center</h1>
              <p className="text-blue-100 text-sm">Complete system oversight and management</p>
            </div>
            <div className="mt-4 md:mt-0 flex items-center space-x-2">
              <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl">
                <span className="text-sm font-medium">ADMIN</span>
              </div>
              <button
                onClick={loadData}
                disabled={dataLoading}
                className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl hover:bg-white/30 transition-colors flex items-center"
              >
                <RefreshCw className={`h-4 w-4 ${dataLoading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 mt-6 mb-8">
        <div className="flex space-x-1 bg-white rounded-2xl shadow-lg p-1">
          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${activeTab === 'analytics'
              ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-md'
              : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
              }`}
          >
            <BarChart3 className="inline-block mr-2 h-4 w-4" />
            Analytics
          </button>
          <button
            onClick={() => setActiveTab('companies')}
            className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${activeTab === 'companies'
              ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-md'
              : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
              }`}
          >
            <Building2 className="inline-block mr-2 h-4 w-4" />
            Companies ({companies.length})
          </button>
          <button
            onClick={() => setActiveTab('users')}
            className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${activeTab === 'users'
              ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-md'
              : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
              }`}
          >
            <Users className="inline-block mr-2 h-4 w-4" />
            Users ({users.length})
          </button>
          <button
            onClick={() => setActiveTab('decisions')}
            className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${activeTab === 'decisions'
              ? 'bg-gradient-to-r from-blue-500 to-indigo-500 text-white shadow-md'
              : 'text-gray-600 hover:text-blue-600 hover:bg-gray-50'
              }`}
          >
            <Lightbulb className="inline-block mr-2 h-4 w-4" />
            AI Decisions
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pb-8">
        {error && (
          <div className="mb-6 bg-gradient-to-r from-red-50 to-orange-50 border-l-4 border-red-500 p-4 rounded-xl shadow">
            <div className="flex items-center">
              <AlertTriangle className="h-5 w-5 text-red-500 mr-3" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-blue-400">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm mb-1">Total Revenue</p>
                    <p className="text-3xl font-bold text-gray-800">
                      Rs. {analytics.totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">All companies</p>
                  </div>
                  <div className="bg-gradient-to-r from-blue-100 to-indigo-100 p-4 rounded-2xl">
                    <DollarSign className="h-8 w-8 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-green-400">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm mb-1">Total Transactions</p>
                    <p className="text-3xl font-bold text-gray-800">{analytics.totalTransactions}</p>
                    <p className="text-xs text-gray-500 mt-1">Sales count</p>
                  </div>
                  <div className="bg-gradient-to-r from-green-100 to-emerald-100 p-4 rounded-2xl">
                    <TrendingUp className="h-8 w-8 text-green-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-purple-400">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm mb-1">Avg Order Value</p>
                    <p className="text-3xl font-bold text-gray-800">
                      Rs. {analytics.avgOrderValue.toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Per transaction</p>
                  </div>
                  <div className="bg-gradient-to-r from-purple-100 to-violet-100 p-4 rounded-2xl">
                    <TrendingUp className="h-8 w-8 text-purple-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-orange-400">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm mb-1">Total Units</p>
                    <p className="text-3xl font-bold text-gray-800">{analytics.totalUnits}</p>
                    <p className="text-xs text-gray-500 mt-1">Products sold</p>
                  </div>
                  <div className="bg-gradient-to-r from-orange-100 to-amber-100 p-4 rounded-2xl">
                    <Package className="h-8 w-8 text-orange-600" />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
              {/* <div className="bg-white rounded-2xl shadow-lg p-6">
                <h2 className="text-xl font-bold mb-4 text-gray-800">Company Performance</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analytics.salesByCompany.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="revenue" fill="#3b82f6" name="Revenue (Rs.)" />
                    <Bar dataKey="units" fill="#10b981" name="Units Sold" />
                  </BarChart>
                </ResponsiveContainer>
              </div> */}

              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h2 className="text-xl font-bold mb-4 text-gray-800">Sales by Category</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={analytics.categoryData.slice(0, 8)}
                      cx="50%"
                      cy="50%"
                      labelLine={false}
                      label={(entry) => `${entry.name}: ${entry.units}`}
                      outerRadius={100}
                      fill="#8884d8"
                      dataKey="units"
                    >
                      {analytics.categoryData.slice(0, 8).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h2 className="text-xl font-bold mb-4 text-gray-800">7-Day Sales Trend</h2>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={analytics.dailySales}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={2} name="Revenue (Rs.)" />
                    <Line type="monotone" dataKey="transactions" stroke="#10b981" strokeWidth={2} name="Transactions" />
                  </LineChart>
                </ResponsiveContainer>
              </div>

              <div className="bg-gradient-to-br from-yellow-50 to-orange-50 border border-yellow-200 rounded-2xl shadow-lg p-6">
                <div className="flex items-center mb-4">
                  <Lightbulb className="mr-2 h-6 w-6 text-yellow-600" />
                  <h2 className="text-xl font-bold text-gray-800">AI Insights</h2>
                </div>
                <div className="space-y-3 max-h-64 overflow-y-auto">
                  {aiInsights.map((insight, index) => (
                    <div key={index} className="bg-white border-l-4 border-yellow-400 p-3 rounded-lg shadow-sm">
                      <p className="text-sm text-gray-700">{insight}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'companies' && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Company Management</h2>
                <p className="text-sm text-gray-500 mt-1">{companies.length} registered companies</p>
              </div>
              <button
                onClick={() => {
                  setShowCompanyForm(!showCompanyForm);
                  setEditingCompany(null);
                  setCompanyFormData({ name: '', email: '', phone: '', address: '' });
                }}
                className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-6 py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-indigo-600 transition-all duration-200 flex items-center shadow-lg"
              >
                <Plus className="mr-2 h-5 w-5" />
                {showCompanyForm ? 'Cancel' : 'Add Company'}
              </button>
            </div>

            {showCompanyForm && (
              <form onSubmit={handleCompanySubmit} className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-2xl border border-gray-200 mb-8 shadow-sm">
                <h3 className="text-xl font-bold text-gray-800 mb-6">
                  {editingCompany ? 'Edit Company' : 'Add New Company'}
                </h3>

                {formError && (
                  <div className="mb-6 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 text-red-600 p-4 rounded-xl">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Company Name *</label>
                    <input
                      type="text"
                      required
                      value={companyFormData.name}
                      onChange={(e) => setCompanyFormData({ ...companyFormData, name: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      placeholder="Enter company name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                    <input
                      type="email"
                      required
                      value={companyFormData.email}
                      onChange={(e) => setCompanyFormData({ ...companyFormData, email: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      placeholder="company@email.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Phone</label>
                    <input
                      type="tel"
                      value={companyFormData.phone}
                      onChange={(e) => setCompanyFormData({ ...companyFormData, phone: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      placeholder="+1234567890"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Address</label>
                    <input
                      type="text"
                      value={companyFormData.address}
                      onChange={(e) => setCompanyFormData({ ...companyFormData, address: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      placeholder="Company address"
                    />
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-8 py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-indigo-600 transition-all duration-200 shadow-lg disabled:opacity-50"
                  >
                    {formLoading ? 'Saving...' : (editingCompany ? 'Update Company' : 'Add Company')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowCompanyForm(false);
                      setEditingCompany(null);
                      setCompanyFormData({ name: '', email: '', phone: '', address: '' });
                    }}
                    className="border-2 border-gray-300 text-gray-700 px-8 py-3 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-200"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              {companies.length === 0 ? (
                <div className="text-center py-16">
                  <Building2 className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-xl font-bold text-gray-800 mb-2">No companies registered</h3>
                  <p className="text-gray-600 mb-6">Add your first company to get started</p>
                </div>
              ) : (
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">ID</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Company Name</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Email</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Phone</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Revenue</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {companies.map(company => {
                      const companyStats = analytics.salesByCompany.find(c => c.id === company.id);
                      return (
                        <tr key={company.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 text-sm text-gray-900">#{company.id}</td>
                          <td className="px-6 py-4">
                            <div className="font-medium text-gray-900">{company.name}</div>
                            <div className="text-sm text-gray-500">{company.address || 'No address'}</div>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">{company.email}</td>
                          <td className="px-6 py-4 text-sm text-gray-900">{company.phone || 'N/A'}</td>
                          <td className="px-6 py-4">
                            <div className="font-medium text-gray-900">
                              Rs. {companyStats?.revenue.toLocaleString('en-IN', { maximumFractionDigits: 2 }) || '0'}
                            </div>
                            <div className="text-sm text-gray-500">{companyStats?.units || 0} units</div>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => {
                                  setEditingCompany(company);
                                  setCompanyFormData({
                                    name: company.name,
                                    email: company.email,
                                    phone: company.phone || '',
                                    address: company.address || ''
                                  });
                                  setShowCompanyForm(true);
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-all"
                                title="Edit company"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteCompany(company.id)}
                                className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-all"
                                title="Delete company"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {activeTab === 'users' && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">User Management</h2>
                <p className="text-sm text-gray-500 mt-1">{users.length} registered users</p>
              </div>
              <button
                onClick={() => {
                  setShowUserForm(!showUserForm);
                  setEditingUser(null);
                  setUserFormData({ username: '', email: '', password: '', full_name: '', role: 'marketing', company: '' });
                }}
                className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-6 py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-indigo-600 transition-all duration-200 flex items-center shadow-lg"
              >
                <Plus className="mr-2 h-5 w-5" />
                {showUserForm ? 'Cancel' : 'Add User'}
              </button>
            </div>

            {showUserForm && (
              <form onSubmit={handleUserSubmit} className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-2xl border border-gray-200 mb-8 shadow-sm">
                <h3 className="text-xl font-bold text-gray-800 mb-6">
                  {editingUser ? 'Edit User' : 'Add New User'}
                </h3>

                {formError && (
                  <div className="mb-6 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 text-red-600 p-4 rounded-xl">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Username *</label>
                    <input
                      type="text"
                      required
                      value={userFormData.username}
                      onChange={(e) => setUserFormData({ ...userFormData, username: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      placeholder="username"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Email *</label>
                    <input
                      type="email"
                      required
                      value={userFormData.email}
                      onChange={(e) => setUserFormData({ ...userFormData, email: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      placeholder="user@email.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={userFormData.full_name}
                      onChange={(e) => setUserFormData({ ...userFormData, full_name: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      placeholder="Full Name"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Password {!editingUser && '*'}</label>
                    <input
                      type="password"
                      required={!editingUser}
                      value={userFormData.password}
                      onChange={(e) => setUserFormData({ ...userFormData, password: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                      placeholder={editingUser ? 'Leave blank to keep current' : 'Password'}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Role *</label>
                    <select
                      required
                      value={userFormData.role}
                      onChange={(e) => setUserFormData({ ...userFormData, role: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    >
                      <option value="marketing">Marketing</option>
                      <option value="admin">Admin</option>
                      <option value="manager">Manager</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Company *</label>
                    <select
                      required
                      value={userFormData.company}
                      onChange={(e) => setUserFormData({ ...userFormData, company: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                    >
                      <option value="">Select Company</option>
                      {companies.map(company => (
                        <option key={company.id} value={company.id}>{company.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-8 py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-indigo-600 transition-all duration-200 shadow-lg disabled:opacity-50"
                  >
                    {formLoading ? 'Saving...' : (editingUser ? 'Update User' : 'Add User')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowUserForm(false);
                      setEditingUser(null);
                      setUserFormData({ username: '', email: '', password: '', full_name: '', role: 'marketing', company: '' });
                    }}
                    className="border-2 border-gray-300 text-gray-700 px-8 py-3 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-200"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto">
              {users.length === 0 ? (
                <div className="text-center py-16">
                  <Users className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-xl font-bold text-gray-800 mb-2">No users registered</h3>
                  <p className="text-gray-600 mb-6">Add your first user to get started</p>
                </div>
              ) : (
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">ID</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Username</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Full Name</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Email</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Role</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Company</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {users.map(user => {
                      const userCompany = companies.find(c => c.id === user.company);
                      return (
                        <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4 text-sm text-gray-900">#{user.id}</td>
                          <td className="px-6 py-4 font-medium text-gray-900">{user.username}</td>
                          <td className="px-6 py-4 text-sm text-gray-900">{user.full_name}</td>
                          <td className="px-6 py-4 text-sm text-gray-900">{user.email}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${user.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                              user.role === 'marketing' ? 'bg-blue-100 text-blue-800' :
                                'bg-green-100 text-green-800'
                              }`}>
                              {user.role}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-900">{userCompany?.name || 'N/A'}</td>
                          <td className="px-6 py-4">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => {
                                  setEditingUser(user);
                                  setUserFormData({
                                    username: user.username,
                                    email: user.email,
                                    password: '',
                                    full_name: user.full_name,
                                    role: user.role,
                                    company: user.company?.toString() || ''
                                  });
                                  setShowUserForm(true);
                                  window.scrollTo({ top: 0, behavior: 'smooth' });
                                }}
                                className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 transition-all"
                                title="Edit user"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteUser(user.id)}
                                className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-all"
                                title="Delete user"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {activeTab === 'decisions' && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">AI Decision Management</h2>
                <p className="text-sm text-gray-500 mt-1">Generate and send AI recommendations to marketing teams</p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowDecisionForm(!showDecisionForm)}
                  className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-6 py-3 rounded-xl font-semibold hover:from-yellow-600 hover:to-orange-600 transition-all duration-200 flex items-center shadow-lg"
                >
                  <Lightbulb className="mr-2 h-5 w-5" />
                  {showDecisionForm ? 'Cancel' : 'Create Manual Decision'}
                </button>
                <button
                  onClick={() => createDecision()}
                  className="bg-gradient-to-r from-blue-500 to-indigo-500 text-white px-6 py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-indigo-600 transition-all duration-200 flex items-center shadow-lg"
                >
                  <Sparkles className="mr-2 h-5 w-5" />
                  Create AI Decision
                </button>
              </div>
            </div>

            {showDecisionForm && (
              <form onSubmit={handleSendDecision} className="bg-gradient-to-br from-yellow-50 to-orange-50 p-8 rounded-2xl border border-yellow-200 mb-8 shadow-sm">
                <h3 className="text-xl font-bold text-gray-800 mb-6">Generate AI Recommendation</h3>

                {formError && (
                  <div className="mb-6 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 text-red-600 p-4 rounded-xl">
                    {formError}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Target Company *</label>
                    <select
                      required
                      value={decisionFormData.company}
                      onChange={(e) => setDecisionFormData({ ...decisionFormData, company: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all bg-white"
                    >
                      <option value="">Select Company</option>
                      {companies.map(company => (
                        <option key={company.id} value={company.id}>{company.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Priority *</label>
                    <select
                      required
                      value={decisionFormData.priority}
                      onChange={(e) => setDecisionFormData({ ...decisionFormData, priority: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all bg-white"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                      <option value="urgent">Urgent</option>
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Recommendation Title *</label>
                    <input
                      type="text"
                      required
                      value={decisionFormData.title}
                      onChange={(e) => setDecisionFormData({ ...decisionFormData, title: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all bg-white"
                      placeholder="e.g., Boost Summer Collection Promotions"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Recommendation Details *</label>
                    <textarea
                      required
                      value={decisionFormData.recommendation}
                      onChange={(e) => setDecisionFormData({ ...decisionFormData, recommendation: e.target.value })}
                      rows="4"
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all bg-white"
                      placeholder="Provide detailed recommendation based on AI insights..."
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">Supporting Insights</label>
                    <textarea
                      value={decisionFormData.insights}
                      onChange={(e) => setDecisionFormData({ ...decisionFormData, insights: e.target.value })}
                      rows="3"
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all bg-white"
                      placeholder="Add data-driven insights to support the recommendation..."
                    />
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white px-8 py-3 rounded-xl font-semibold hover:from-yellow-600 hover:to-orange-600 transition-all duration-200 shadow-lg disabled:opacity-50 flex items-center"
                  >
                    <Send className="mr-2 h-4 w-4" />
                    {formLoading ? 'Sending...' : 'Send to Marketing Team'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowDecisionForm(false);
                      setDecisionFormData({ company: '', title: '', recommendation: '', priority: 'medium', insights: '' });
                    }}
                    className="border-2 border-gray-300 text-gray-700 px-8 py-3 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-200"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-4">
              {notifications.filter(n => n.type === 'ai_decision').length === 0 ? (
                <div className="text-center py-16">
                  <Lightbulb className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                  <h3 className="text-xl font-bold text-gray-800 mb-2">No AI decisions sent yet</h3>
                  <p className="text-gray-600 mb-6">Create your first AI recommendation to help marketing teams</p>
                </div>
              ) : (
                notifications
                  .filter(n => n.type === 'ai_decision')
                  .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                  .map(notification => {
                    const company = companies.find(c => c.id === notification.company);
                    return (
                      <div
                        key={notification.id}
                        className="bg-gradient-to-r from-yellow-50 to-orange-50 border-l-4 border-yellow-400 p-6 rounded-xl shadow-sm"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center mb-2">
                              <Lightbulb className="h-5 w-5 text-yellow-600 mr-2" />
                              <h4 className="font-bold text-gray-800 text-lg">{notification.title}</h4>
                              <span className={`ml-3 inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${notification.priority === 'urgent' ? 'bg-red-100 text-red-800' :
                                notification.priority === 'high' ? 'bg-orange-100 text-orange-800' :
                                  notification.priority === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                                    'bg-green-100 text-green-800'
                                }`}>
                                {notification.priority}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 mb-3">{notification.message}</p>
                            <div className="flex items-center text-xs text-gray-500">
                              <Building2 className="h-4 w-4 mr-1" />
                              <span className="font-medium">{company?.name || 'Unknown'}</span>
                              <span className="mx-2">•</span>
                              <span>{new Date(notification.timestamp).toLocaleString()}</span>
                            </div>
                          </div>
                          <button
                            onClick={() => generatePDF(notification)}
                            className="ml-4 bg-white border-2 border-yellow-400 text-yellow-700 px-4 py-2 rounded-xl font-semibold hover:bg-yellow-50 transition-all flex items-center shadow-sm"
                            title="Download as PDF"
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </button>
                        </div>
                      </div>
                    );
                  })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminDashboard;