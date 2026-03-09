import { useState, useEffect, useMemo } from 'react';
import { useAdminContext } from '../ProtectedRoute/AdminContext';
import { Plus, Edit2, Trash2, Bell, DollarSign, ShoppingBag, TrendingUp, AlertTriangle, BarChart, Package, Zap, RefreshCw, Download } from 'lucide-react';
import { dressesApi, salesApi, notificationsApi } from '../services/api';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

const MarketingDashboard = () => {
  const { adminUser } = useAdminContext();
  const [dresses, setDresses] = useState([]);
  const [sales, setSales] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [companies, setCompanies] = useState([]);

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingDress, setEditingDress] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: '',
    size: 'M',
    color: '',
    price: '',
    stock_quantity: '',
    image_url: ''
  });
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');

  const categories = ['Evening Wear', 'Casual', 'Party Wear', 'Wedding', 'Traditional', 'Summer', 'Winter', 'Spring', 'Fall'];
  const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
  const colors = ['Red', 'Blue', 'Black', 'White', 'Green', 'Yellow', 'Pink', 'Purple', 'Orange', 'Mixed'];

  const loadData = async () => {
    setLoading(true);
    setError('');

    try {
      const dressesResponse = await dressesApi.getAllDresses();
      if (dressesResponse?.data?.success) {
        setDresses(dressesResponse.data.dresses || []);
      }

      const salesResponse = await fetch('http://localhost:5000/api/sales/admin/recent?limit=100');
      const salesData = await salesResponse.json();

      if (salesData.success && salesData.sales) {
        setSales(salesData.sales);
      }

      const notificationsResponse = await notificationsApi.getAllNotifications();
      if (notificationsResponse?.data?.success) {
        setNotifications(notificationsResponse.data.notifications || []);
      }

      const companiesRes = await fetch('http://localhost:5000/api/companies', { headers });
      const companiesData = await companiesRes.json();
      if (companiesData.success) {
        setCompanies(companiesData.companies || []);
      }

    } catch (err) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (adminUser) {
      loadData();
    }
  }, [adminUser]);

  const companyDresses = useMemo(() => {
    if (!dresses || !adminUser?.company) return [];

    const companyId = typeof adminUser.company === 'object' ? adminUser.company.id : adminUser.company;
    return dresses.filter(d => d.company == companyId);
  }, [dresses, adminUser]);

  const companySales = useMemo(() => {
    if (!sales || !adminUser?.company || companyDresses.length === 0) return [];

    const companyDressIds = companyDresses.map(d => d.id);
    const processedSales = [];

    sales.forEach(sale => {
      if (sale.items && Array.isArray(sale.items)) {
        const companyItems = sale.items.filter(item =>
          companyDressIds.includes(parseInt(item.productId))
        );

        companyItems.forEach(item => {
          processedSales.push({
            sale_id: sale.id,
            order_id: sale.orderId || sale.order_id,
            order_date: sale.createdAt || sale.created_at,
            customer_name: sale.customerName || sale.customer_name,
            dress_id: parseInt(item.productId),
            dress_name: item.productName || item.product_name,
            quantity: parseInt(item.quantity),
            price: parseFloat(item.unitPrice || item.unit_price),
            total: parseFloat(item.totalPrice || item.total_price),
            order_status: sale.orderStatus || sale.order_status,
            payment_status: sale.paymentStatus || sale.payment_status
          });
        });
      }
    });

    return processedSales;
  }, [sales, adminUser, companyDresses]);

  const companyNotifications = useMemo(() => {
    if (!notifications || !adminUser?.company) return [];

    const companyId = typeof adminUser.company === 'object' ? adminUser.company.id : adminUser.company;
    return notifications.filter(n => n.company === companyId);
  }, [notifications, adminUser]);

  const analytics = useMemo(() => {
    const totalRevenue = companySales.reduce((sum, sale) => sum + (parseFloat(sale.total) || 0), 0);
    const totalSold = companySales.reduce((sum, sale) => sum + (parseInt(sale.quantity) || 0), 0);
    const avgPrice = totalSold > 0 ? totalRevenue / totalSold : 0;

    const salesByCategory = {};
    companySales.forEach(sale => {
      const dress = companyDresses.find(d => d.id === sale.dress_id);
      if (dress && dress.category) {
        salesByCategory[dress.category] = (salesByCategory[dress.category] || 0) + parseInt(sale.quantity || 0);
      }
    });

    const topSellingCategory = Object.entries(salesByCategory)
      .sort((a, b) => b[1] - a[1])[0];

    const lowStockProducts = companyDresses.filter(d => parseInt(d.stock_quantity) < 10);
    const outOfStockProducts = companyDresses.filter(d => parseInt(d.stock_quantity) === 0);

    const totalProducts = companyDresses.length;
    const inStockProducts = companyDresses.filter(d => parseInt(d.stock_quantity) > 0).length;
    const stockHealth = totalProducts > 0 ? (inStockProducts / totalProducts) * 100 : 0;

    return {
      totalRevenue,
      totalSold,
      avgPrice,
      salesByCategory,
      topSellingCategory,
      lowStockProducts,
      outOfStockProducts,
      stockHealth,
      totalProducts,
      inStockProducts
    };
  }, [companySales, companyDresses]);

  const aiNotifications = useMemo(() => {
    const notifications = [];
    const now = new Date();

    if (analytics.lowStockProducts.length > 0) {
      analytics.lowStockProducts.slice(0, 3).forEach(product => {
        notifications.push({
          id: `ai-stock-low-${product.id}`,
          type: 'warning',
          title: 'Low Stock Alert',
          message: `${product.name} is running low (${product.stock_quantity} left). Consider restocking.`,
          timestamp: now.toISOString(),
          read: false,
          aiGenerated: true
        });
      });
    }

    if (analytics.topSellingCategory) {
      notifications.push({
        id: `ai-top-category-${analytics.topSellingCategory[0]}`,
        type: 'success',
        title: 'Top Performing Category',
        message: `${analytics.topSellingCategory[0]} is your best-selling category with ${analytics.topSellingCategory[1]} units sold. Consider adding more products in this category.`,
        timestamp: now.toISOString(),
        read: false,
        aiGenerated: true
      });
    }

    if (analytics.stockHealth < 70 && analytics.totalProducts > 0) {
      notifications.push({
        id: 'ai-stock-health-warning',
        type: 'warning',
        title: 'Stock Health Warning',
        message: `Only ${Math.round(analytics.stockHealth)}% of your products are in stock. Consider reviewing inventory.`,
        timestamp: now.toISOString(),
        read: false,
        aiGenerated: true
      });
    }

    if (analytics.totalRevenue > 100000) {
      notifications.push({
        id: 'ai-revenue-milestone',
        type: 'success',
        title: 'Revenue Milestone',
        message: `Congratulations! You've reached Rs. ${Math.round(analytics.totalRevenue / 1000)}K in revenue.`,
        timestamp: now.toISOString(),
        read: false,
        aiGenerated: true
      });
    }

    if (analytics.totalProducts === 0) {
      notifications.push({
        id: 'ai-no-products',
        type: 'info',
        title: 'No Products Found',
        message: 'You haven\'t added any products yet. Add your first dress to start tracking sales and analytics.',
        timestamp: now.toISOString(),
        read: false,
        aiGenerated: true
      });
    }

    return notifications;
  }, [analytics]);

  const allNotifications = [...companyNotifications];

  const handleSubmit = async (e) => {
    
    e.preventDefault();
    setFormError('');
    setError('');

    if (!formData.name.trim()) {
      setFormError('Dress name is required');
      return;
    }
    if (!formData.category) {
      setFormError('Category is required');
      return;
    }
    if (!formData.price || parseFloat(formData.price) <= 0) {
      setFormError('Valid price is required');
      return;
    }

    if (!adminUser?.company) {
      setFormError('User does not have a company assigned. Please contact administrator.');
      return;
    }

    setFormLoading(true);

    try {
      const companyId = typeof adminUser.company === 'object' ? adminUser.company.id : adminUser.company;

      const dressData = {
        name: formData.name,
        description: formData.description,
        category: formData.category,
        size: formData.size,
        color: formData.color,
        price: parseFloat(formData.price),
        stock_quantity: parseInt(formData.stock_quantity) || 0,
        image_url: formData.image_url,
        company: companyId
      };

      let result;

      if (editingDress) {
        result = await dressesApi.updateDress(editingDress.id, dressData);
        if (result?.data?.success) {
          setDresses(prev => prev.map(d => d.id === editingDress.id ? result.data.dress : d));
          alert('Dress updated successfully!');
        }
      } else {
        result = await dressesApi.addDress(dressData);
        if (result?.data?.success) {
          setDresses(prev => [...prev, result.data.dress]);
          alert('Dress added successfully!');
        }
      }

      if (result?.data?.success) {
        setFormData({
          name: '',
          description: '',
          category: '',
          size: 'M',
          color: '',
          price: '',
          stock_quantity: '',
          image_url: ''
        });
        setShowAddForm(false);
        setEditingDress(null);
        setFormError('');
        loadData();
      } else {
        setFormError(result?.data?.message || 'Failed to save dress');
      }
    } catch (err) {
      setFormError('An unexpected error occurred');
    } finally {
      setFormLoading(false);
    }
  };

  const handleEdit = (dress) => {
    setEditingDress(dress);
    setFormData({
      name: dress.name,
      description: dress.description || '',
      category: dress.category,
      size: dress.size,
      color: dress.color,
      price: dress.price.toString(),
      stock_quantity: dress.stock_quantity?.toString() || '0',
      image_url: dress.image_url || ''
    });
    setShowAddForm(true);
    setFormError('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this dress?')) {
      try {
        const result = await dressesApi.deleteDress(id);
        if (result?.data?.success) {
          setDresses(prev => prev.filter(d => d.id !== id));
          alert('Dress deleted successfully!');
          loadData();
        } else {
          alert(result?.data?.message || 'Failed to delete dress');
        }
      } catch (err) {
        alert('Error deleting dress. Please try again.');
      }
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

  const handleCancel = () => {
    setShowAddForm(false);
    setEditingDress(null);
    setFormData({
      name: '',
      description: '',
      category: '',
      size: 'M',
      color: '',
      price: '',
      stock_quantity: '',
      image_url: ''
    });
    setFormError('');
  };

  const markNotificationAsRead = async (notificationId) => {
    setNotifications(prev =>
      prev.map(notification =>
        notification.id === notificationId
          ? { ...notification, read: true }
          : notification
      )
    );

    try {
      if (!notificationId.startsWith('ai-')) {
        await notificationsApi.markAsRead(notificationId);
      }
    } catch (err) { }
  };

  const handleRefresh = () => {
    loadData();
  };

  if (!adminUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
        <div className="text-center p-8 bg-white rounded-2xl shadow-2xl max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Access Required</h1>
          <p className="text-gray-600 mb-6">Please log in to access the marketing dashboard.</p>
        </div>
      </div>
    );
  }

  if (adminUser.role !== 'marketing') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center p-4">
        <div className="text-center p-8 bg-white rounded-2xl shadow-2xl max-w-md">
          <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-500 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Access Denied</h1>
          <p className="text-gray-600 mb-6">This dashboard is only accessible to marketing team members.</p>
          <div className="bg-gray-100 px-4 py-2 rounded-lg inline-block">
            <p className="text-sm text-gray-500">Current role: <span className="font-semibold">{adminUser.role}</span></p>
          </div>
        </div>
      </div>
    );
  }

  const companyName = typeof adminUser.company === 'object' ? adminUser.company.name : '';

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="bg-gradient-to-r from-emerald-600 via-teal-500 to-cyan-500 text-white py-8 shadow-2xl">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold mb-2">Marketing Dashboard</h1>
              <div className="flex items-center space-x-3">
                <div className="bg-white/20 px-4 py-1 rounded-full text-sm">
                  <span className="font-semibold">{companyName || 'No Company Assigned'}</span>
                </div>
                <p className="text-emerald-100 text-sm">Welcome, {adminUser.full_name || adminUser.username}</p>
              </div>
            </div>
            <div className="mt-4 md:mt-0">
              <div className="flex items-center space-x-2">
                <div className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl">
                  <span className="text-sm font-medium">{adminUser.role.toUpperCase()}</span>
                </div>
                <button
                  onClick={handleRefresh}
                  disabled={loading}
                  className="bg-white/20 backdrop-blur-sm px-4 py-2 rounded-xl hover:bg-white/30 transition-colors flex items-center"
                  title="Refresh data"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 mt-6 mb-8">
        <div className="flex space-x-1 bg-white rounded-2xl shadow-lg p-1">
          <button
            onClick={() => setActiveTab('dashboard')}
            className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${activeTab === 'dashboard'
              ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md'
              : 'text-gray-600 hover:text-emerald-600 hover:bg-gray-50'
              }`}
          >
            <BarChart className="inline-block mr-2 h-4 w-4" />
            Dashboard
          </button>
          <button
            onClick={() => setActiveTab('products')}
            className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${activeTab === 'products'
              ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md'
              : 'text-gray-600 hover:text-emerald-600 hover:bg-gray-50'
              }`}
          >
            <Package className="inline-block mr-2 h-4 w-4" />
            Products ({companyDresses.length})
          </button>
          <button
            onClick={() => setActiveTab('sales')}
            className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${activeTab === 'sales'
              ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md'
              : 'text-gray-600 hover:text-emerald-600 hover:bg-gray-50'
              }`}
          >
            <TrendingUp className="inline-block mr-2 h-4 w-4" />
            Sales ({companySales.length})
          </button>
          <button
            onClick={() => setActiveTab('notifications')}
            className={`flex-1 py-3 px-4 rounded-xl text-sm font-medium transition-all ${activeTab === 'notifications'
              ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-md'
              : 'text-gray-600 hover:text-emerald-600 hover:bg-gray-50'
              }`}
          >
            <Bell className="inline-block mr-2 h-4 w-4" />
            Notifications ({allNotifications.filter(n => !n.read).length})
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pb-8">
        {error && (
          <div className="mb-6 bg-gradient-to-r from-red-50 to-orange-50 border-l-4 border-red-500 p-4 rounded-xl shadow">
            <div className="flex items-center">
              <AlertTriangle className="h-5 w-5 text-red-500 mr-3" />
              <div className="flex-1">
                <p className="text-sm text-red-700">{error}</p>
              </div>
              <button
                onClick={() => setError('')}
                className="text-red-500 hover:text-red-700"
              >
                ×
              </button>
            </div>
          </div>
        )}

        {loading && (
          <div className="text-center py-12">
            <div className="inline-flex items-center justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-500 mr-3"></div>
              <span className="text-gray-600">Loading data...</span>
            </div>
          </div>
        )}

        {!loading && activeTab === 'dashboard' && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-emerald-400">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm mb-1">Total Revenue</p>
                    <p className="text-3xl font-bold text-gray-800">
                      Rs. {analytics.totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">From {analytics.totalSold} units sold</p>
                  </div>
                  <div className="bg-gradient-to-r from-emerald-100 to-teal-100 p-4 rounded-2xl">
                    <DollarSign className="h-8 w-8 text-emerald-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-blue-400">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm mb-1">Units Sold</p>
                    <p className="text-3xl font-bold text-gray-800">{analytics.totalSold}</p>
                    <p className="text-xs text-gray-500 mt-1">Across all products</p>
                  </div>
                  <div className="bg-gradient-to-r from-blue-100 to-cyan-100 p-4 rounded-2xl">
                    <ShoppingBag className="h-8 w-8 text-blue-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-purple-400">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm mb-1">Avg Price</p>
                    <p className="text-3xl font-bold text-gray-800">
                      Rs. {analytics.avgPrice.toFixed(2)}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">Per unit</p>
                  </div>
                  <div className="bg-gradient-to-r from-purple-100 to-violet-100 p-4 rounded-2xl">
                    <TrendingUp className="h-8 w-8 text-purple-600" />
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-lg p-6 border-l-4 border-orange-400">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-500 text-sm mb-1">Stock Health</p>
                    <p className="text-3xl font-bold text-gray-800">{Math.round(analytics.stockHealth)}%</p>
                    <p className="text-xs text-gray-500 mt-1">{analytics.inStockProducts}/{analytics.totalProducts} in stock</p>
                  </div>
                  <div className="bg-gradient-to-r from-orange-100 to-amber-100 p-4 rounded-2xl">
                    <Package className="h-8 w-8 text-orange-600" />
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-gray-800 flex items-center">
                    <TrendingUp className="mr-3 h-6 w-6 text-emerald-500" />
                    Top Selling Categories
                  </h3>
                  <span className="text-sm text-gray-500">All Time</span>
                </div>
                {Object.keys(analytics.salesByCategory).length > 0 ? (
                  <div className="space-y-4">
                    {Object.entries(analytics.salesByCategory)
                      .sort((a, b) => b[1] - a[1])
                      .slice(0, 5)
                      .map(([category, count]) => (
                        <div key={category} className="flex items-center justify-between p-3 bg-gradient-to-r from-gray-50 to-white rounded-xl hover:shadow-md transition-shadow">
                          <div className="flex items-center">
                            <div className="w-3 h-3 rounded-full bg-emerald-500 mr-3"></div>
                            <span className="font-medium text-gray-700">{category}</span>
                          </div>
                          <div className="flex items-center">
                            <span className="font-bold text-gray-800">{count} units</span>
                            <div className="ml-3 w-24 h-2 bg-gray-200 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full"
                                style={{
                                  width: `${Math.max(
                                    5,
                                    (count / Math.max(1, ...Object.values(analytics.salesByCategory))) * 100
                                  )}%`
                                }}
                              ></div>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-500">
                    <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p>No sales data available yet</p>
                    <p className="text-sm mt-2">Sales categories will appear here once you make sales</p>
                  </div>
                )}
              </div>

              <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 rounded-2xl shadow-lg p-6">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="text-xl font-bold text-gray-800 flex items-center">
                    <Zap className="mr-3 h-6 w-6 text-emerald-500" />
                    AI Recommendations
                  </h3>
                  <span className="text-xs bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-3 py-1 rounded-full">Live</span>
                </div>
                <div className="space-y-4">
                  {aiNotifications.length > 0 ? (
                    aiNotifications.slice(0, 3).map(notification => (
                      <div
                        key={notification.id}
                        className={`bg-white rounded-xl p-4 shadow-sm border ${notification.type === 'warning' ? 'border-orange-200' :
                          notification.type === 'success' ? 'border-green-200' :
                            'border-blue-200'
                          }`}
                      >
                        <div className="flex items-start">
                          {notification.type === 'warning' ? (
                            <AlertTriangle className="h-5 w-5 text-orange-500 mt-0.5 mr-3 flex-shrink-0" />
                          ) : notification.type === 'success' ? (
                            <TrendingUp className="h-5 w-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" />
                          ) : (
                            <Bell className="h-5 w-5 text-blue-500 mt-0.5 mr-3 flex-shrink-0" />
                          )}
                          <div>
                            <h4 className="font-bold text-gray-800">{notification.title}</h4>
                            <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                            <div className="mt-2">
                              <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-700">
                                <Zap className="h-3 w-3 mr-1" />
                                AI Recommendation
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Zap className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <p>No AI recommendations yet</p>
                      <p className="text-sm mt-2">Recommendations will appear based on your sales and inventory data</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-100 rounded-2xl shadow-lg p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-800 flex items-center">
                  <Zap className="mr-3 h-6 w-6 text-emerald-500" />
                  AI Recommendations
                </h3>
                <span className="text-xs bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-3 py-1 rounded-full">Live</span>
              </div>
              <div>
                <div className="space-y-4">
                  {aiNotifications.length > 0 ? (
                    aiNotifications.slice(0, 3).map(notification => (
                      <div
                        key={notification.id}
                        className={`bg-white rounded-xl p-4 shadow-sm border ${notification.type === 'warning' ? 'border-orange-200' :
                          notification.type === 'success' ? 'border-green-200' :
                            'border-blue-200'
                          }`}
                      >
                        <div className="flex items-start">
                          {notification.type === 'warning' ? (
                            <AlertTriangle className="h-5 w-5 text-orange-500 mt-0.5 mr-3 flex-shrink-0" />
                          ) : notification.type === 'success' ? (
                            <TrendingUp className="h-5 w-5 text-green-500 mt-0.5 mr-3 flex-shrink-0" />
                          ) : (
                            <Bell className="h-5 w-5 text-blue-500 mt-0.5 mr-3 flex-shrink-0" />
                          )}
                          <div>
                            <h4 className="font-bold text-gray-800">{notification.title}</h4>
                            <p className="text-sm text-gray-600 mt-1">{notification.message}</p>
                            <div className="mt-2">
                              <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-gradient-to-r from-emerald-100 to-teal-100 text-emerald-700">
                                <Zap className="h-3 w-3 mr-1" />
                                AI Recommendation
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-gray-500">
                      <Zap className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                      <p>No AI recommendations yet</p>
                      <p className="text-sm mt-2">Recommendations will appear based on your sales and inventory data</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}

        {activeTab === 'products' && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Product Management</h2>
                <p className="text-sm text-gray-500 mt-1">
                  {companyDresses.length} products • {analytics.inStockProducts} in stock • {analytics.outOfStockProducts.length} out of stock
                </p>
              </div>
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                disabled={formLoading}
                className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-6 py-3 rounded-xl font-semibold hover:from-emerald-600 hover:to-teal-600 transition-all duration-200 flex items-center shadow-lg disabled:opacity-50"
              >
                <Plus className="mr-2 h-5 w-5" />
                {showAddForm ? 'Cancel' : 'Add New Dress'}
              </button>
            </div>

            {showAddForm && (
              <form onSubmit={handleSubmit} className="bg-gradient-to-br from-gray-50 to-white p-8 rounded-2xl border border-gray-200 mb-8 shadow-sm">
                <h3 className="text-xl font-bold text-gray-800 mb-6">
                  {editingDress ? '✏️ Edit Dress' : '➕ Add New Dress'}
                </h3>

                {formError && (
                  <div className="mb-6 bg-gradient-to-r from-red-50 to-orange-50 border border-red-200 text-red-600 p-4 rounded-xl">
                    <div className="flex items-center">
                      <AlertTriangle className="h-5 w-5 mr-3" />
                      {formError}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Dress Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                      placeholder="Enter dress name"
                      disabled={formLoading}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Category *
                    </label>
                    <select
                      required
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                      disabled={formLoading}
                    >
                      <option value="">Select Category</option>
                      {categories.map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Size
                    </label>
                    <select
                      value={formData.size}
                      onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                      disabled={formLoading}
                    >
                      {sizes.map(size => (
                        <option key={size} value={size}>{size}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Color
                    </label>
                    <select
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                      disabled={formLoading}
                    >
                      <option value="">Select Color</option>
                      {colors.map(color => (
                        <option key={color} value={color}>{color}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Price (Rs.) *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
                      value={formData.price}
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                      placeholder="0.00"
                      disabled={formLoading}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Stock Quantity
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={formData.stock_quantity}
                      onChange={(e) => setFormData({ ...formData, stock_quantity: e.target.value })}
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                      placeholder="0"
                      disabled={formLoading}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Description
                    </label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      rows="3"
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                      placeholder="Enter dress description"
                      disabled={formLoading}
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Image URL
                    </label>
                    <input
                      type="url"
                      value={formData.image_url}
                      onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                      placeholder="https://images.pexels.com/photo-..."
                      className="w-full border-2 border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-all"
                      disabled={formLoading}
                    />
                    <p className="text-xs text-gray-500 mt-2">
                      💡 Pro tip: Use high-quality images from Unsplash or Pexels for better conversions
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    type="submit"
                    disabled={formLoading}
                    className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-8 py-3 rounded-xl font-semibold hover:from-emerald-600 hover:to-teal-600 transition-all duration-200 flex items-center shadow-lg disabled:opacity-50"
                  >
                    {formLoading ? (
                      <>
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                        </svg>
                        {editingDress ? 'Updating...' : 'Adding...'}
                      </>
                    ) : (
                      editingDress ? 'Update Dress' : 'Add to Catalog'
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancel}
                    disabled={formLoading}
                    className="border-2 border-gray-300 text-gray-700 px-8 py-3 rounded-xl font-semibold hover:bg-gray-50 transition-all duration-200 disabled:opacity-50"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-hidden rounded-xl border border-gray-200 shadow">
              {companyDresses.length === 0 ? (
                <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-white rounded-xl">
                  <div className="w-20 h-20 bg-gradient-to-r from-emerald-100 to-teal-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <ShoppingBag className="h-10 w-10 text-emerald-500" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-3">No dresses in catalog</h3>
                  <p className="text-gray-600 mb-6 max-w-md mx-auto">Add your first dress to start selling and see analytics</p>
                  <button
                    onClick={() => setShowAddForm(true)}
                    className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white px-8 py-3 rounded-xl font-semibold hover:from-emerald-600 hover:to-teal-600 transition-all duration-200 shadow-lg"
                  >
                    <Plus className="inline mr-2 h-5 w-5" />
                    Add First Dress
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                      <tr>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Image</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Name</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Category</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Price</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Stock</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Status</th>
                        <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {companyDresses.map(dress => (
                        <tr key={dress.id} className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-white transition-colors">
                          <td className="px-6 py-4">
                            {dress.image_url ? (
                              <img
                                src={dress.image_url}
                                alt={dress.name}
                                className="w-14 h-14 object-cover rounded-lg shadow-sm"
                              />
                            ) : (
                              <div className="w-14 h-14 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg flex items-center justify-center">
                                <ShoppingBag className="h-6 w-6 text-gray-400" />
                              </div>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div>
                              <div className="font-medium text-gray-900">{dress.name}</div>
                              <div className="text-sm text-gray-500">{dress.size} • {dress.color}</div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                              {dress.category}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-medium text-gray-900">
                            Rs. {parseFloat(dress.price).toLocaleString()}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center">
                              <div className="w-24 h-2 bg-gray-200 rounded-full overflow-hidden mr-3">
                                <div
                                  className={`h-full rounded-full ${dress.stock_quantity > 20
                                    ? 'bg-green-500'
                                    : dress.stock_quantity > 5
                                      ? 'bg-yellow-500'
                                      : 'bg-red-500'
                                    }`}
                                  style={{ width: `${Math.min(100, (dress.stock_quantity / 50) * 100)}%` }}
                                ></div>
                              </div>
                              <span className={`font-medium ${dress.stock_quantity > 20
                                ? 'text-green-700'
                                : dress.stock_quantity > 5
                                  ? 'text-yellow-700'
                                  : 'text-red-700'
                                }`}>
                                {dress.stock_quantity || 0}
                              </span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${dress.stock_quantity > 0
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                              }`}>
                              {dress.stock_quantity > 0 ? 'In Stock' : 'Out of Stock'}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex space-x-2">
                              <button
                                onClick={() => handleEdit(dress)}
                                disabled={formLoading}
                                className="p-2 bg-gradient-to-r from-blue-50 to-blue-100 text-blue-600 rounded-lg hover:from-blue-100 hover:to-blue-200 transition-all duration-200 shadow-sm disabled:opacity-50"
                                title="Edit dress"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(dress.id)}
                                disabled={formLoading}
                                className="p-2 bg-gradient-to-r from-red-50 to-red-100 text-red-600 rounded-lg hover:from-red-100 hover:to-red-200 transition-all duration-200 shadow-sm disabled:opacity-50"
                                title="Delete dress"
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
              )}
            </div>
          </div>
        )}

        {activeTab === 'sales' && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Sales Analytics</h2>
                <p className="text-sm text-gray-500 mt-1">
                  {companySales.length} sales • Total Revenue: Rs. {analytics.totalRevenue.toFixed(2)}
                </p>
              </div>
            </div>

            {companySales.length === 0 ? (
              <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-white rounded-xl">
                <div className="w-20 h-20 bg-gradient-to-r from-blue-100 to-cyan-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <ShoppingBag className="h-10 w-10 text-blue-500" />
                </div>
                <h3 className="text-2xl font-bold text-gray-800 mb-3">No sales recorded yet</h3>
                <p className="text-gray-600 mb-6 max-w-md mx-auto">Sales will appear here once customers start purchasing your products</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                    <tr>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Order ID</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Product</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Category</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Quantity</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Price</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Total</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Date</th>
                      <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {companySales
                      .sort((a, b) => new Date(b.order_date) - new Date(a.order_date))
                      .slice(0, 20)
                      .map((sale, index) => {
                        const dress = companyDresses.find(d => d.id === sale.dress_id);
                        return (
                          <tr key={`${sale.sale_id}-${index}`} className="hover:bg-gradient-to-r hover:from-gray-50 hover:to-white transition-colors">
                            <td className="px-6 py-4 text-sm text-gray-900 font-mono">
                              #{sale.order_id?.toString().slice(-6)}
                            </td>
                            <td className="px-6 py-4">
                              <div className="font-medium text-gray-900">{sale.dress_name || dress?.name || 'Unknown'}</div>
                              {sale.customer_name && (
                                <div className="text-sm text-gray-500">Customer: {sale.customer_name}</div>
                              )}
                            </td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-emerald-100 text-emerald-800">
                                {dress?.category || 'Uncategorized'}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-900">
                              {sale.quantity || 1}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-900">
                              Rs. {parseFloat(sale.price).toLocaleString()}
                            </td>
                            <td className="px-6 py-4 font-medium text-gray-900">
                              Rs. {(sale.price * (sale.quantity || 1)).toLocaleString()}
                            </td>
                            <td className="px-6 py-4 text-sm text-gray-500">
                              {new Date(sale.order_date).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-4">
                              <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${sale.order_status === 'completed' || sale.order_status === 'delivered'
                                ? 'bg-green-100 text-green-800'
                                : sale.order_status === 'pending'
                                  ? 'bg-yellow-100 text-yellow-800'
                                  : 'bg-blue-100 text-blue-800'
                                }`}>
                                {sale.order_status || 'Processing'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'notifications' && (
          <div className="bg-white rounded-2xl shadow-lg p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl font-bold text-gray-800">Notifications</h2>
                <p className="text-sm text-gray-500 mt-1">
                  {allNotifications.filter(n => !n.read).length} unread • {allNotifications.length} total
                </p>
              </div>
              <button
                onClick={() => {
                  setNotifications(prev => prev.map(n => ({ ...n, read: true })));
                  alert('All notifications marked as read!');
                }}
                className="bg-gradient-to-r from-gray-600 to-gray-700 text-white px-4 py-2 rounded-xl text-sm font-medium hover:from-gray-700 hover:to-gray-800 transition-all"
              >
                Mark all as read
              </button>
            </div>

            <div className="space-y-4">
              {allNotifications.length === 0 ? (
                <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-white rounded-xl">
                  <div className="w-20 h-20 bg-gradient-to-r from-gray-100 to-gray-200 rounded-full flex items-center justify-center mx-auto mb-6">
                    <Bell className="h-10 w-10 text-gray-400" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-800 mb-3">No notifications yet</h3>
                  <p className="text-gray-600 max-w-md mx-auto">Notifications will appear here for important updates, alerts, and AI recommendations</p>
                </div>
              ) : (
                allNotifications
                  .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
                  .map(notification => (
                    <div
                      key={notification.id}
                      className={`p-5 rounded-xl border-l-4 cursor-pointer transition-all hover:shadow-md ${notification.read
                        ? 'bg-gray-50 border-gray-300'
                        : 'bg-gradient-to-r from-white to-blue-50 border-blue-400'
                        } ${notification.type === 'warning' ? 'border-l-orange-400' :
                          notification.type === 'success' ? 'border-l-green-400' :
                            'border-l-blue-400'
                        }`}
                      onClick={() => markNotificationAsRead(notification.id)}
                    >
                      <div className="flex items-start">
                        <div className={`p-2 rounded-lg mr-4 ${notification.type === 'warning' ? 'bg-orange-100 text-orange-600' :
                          notification.type === 'success' ? 'bg-green-100 text-green-600' :
                            'bg-blue-100 text-blue-600'
                          }`}>
                          {notification.type === 'warning' ? <AlertTriangle className="h-5 w-5" /> :
                            notification.type === 'success' ? <TrendingUp className="h-5 w-5" /> :
                              <Bell className="h-5 w-5" />}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between">
                            <h4 className="font-bold text-gray-800">{notification.title}</h4>
                            <div className="flex items-center">
                              {!notification.read && (
                                <div className="w-2 h-2 bg-blue-500 rounded-full mr-2"></div>
                              )}
                              <span className="text-xs text-gray-500">
                                {new Date(notification.timestamp).toLocaleString()}
                              </span>
                            </div>
                          </div>
                          <p className="text-sm text-gray-600 mt-2">{notification.message}</p>
                          <button
                            onClick={() => generatePDF(notification)}
                            className="ml-4 mt-4 bg-white border-2 border-yellow-400 text-yellow-700 px-4 py-2 rounded-xl font-semibold hover:bg-yellow-50 transition-all flex items-center shadow-sm"
                            title="Download as PDF"
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default MarketingDashboard;