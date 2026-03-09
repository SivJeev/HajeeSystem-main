import axios from 'axios';

const API_BASE_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    console.error('API Error:', error.response?.status, error.config?.url);
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('currentUser');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  register: (customerData) => api.post('/auth/register', customerData),
  login: (email, password) => api.post('/auth/login', { email, password }),
  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('currentUser');
  }
};

export const adminAuthApi = {
  login: (username, password) => api.post('/admin/auth/login', { username, password }),
  verifyToken: () => api.post('/admin/auth/verify-token'),
  logout: () => api.post('/admin/auth/logout'),
  getUsers: () => api.get('/admin/auth/users'),
  getCompanies: () => api.get('/admin/auth/companies'),
};

export const customersApi = {
  getProfile: (customerId) => api.get(`/customers/${customerId}`),
  updateProfile: (customerId, data) => api.put(`/customers/${customerId}`, data),
  getAllCustomers: () => api.get('/customers/'),
};

export const dressesApi = {
  getAllDresses: (params) => api.get('/dresses', { params }),
  getDressById: (id) => api.get(`/dresses/${id}`),
  searchDresses: (params) => api.get('/dresses/search', { params }),
  getDressesByCategory: (category) => api.get(`/dresses/category/${category}`),
  getDressesByCompany: (company) => api.get(`/dresses/company/${company}`),
  getPopularDresses: (limit = 50) => api.get('/dresses/popular', { params: { limit } }),
  getAllCategories: () => api.get('/dresses/categories'),
  getAllCompanies: () => api.get('/dresses/companies'),

  addDress: (dressData) => api.post('/dresses', dressData),

  updateDress: (id, dressData) => api.put(`/dresses/${id}`, dressData),

  deleteDress: (id) => api.delete(`/dresses/${id}`),

  addBulkDresses: (dressesArray) => api.post('/dresses/bulk', { dresses: dressesArray }),

  getAiRecommendations: (params) => api.get('/dresses/rf/recommend', { params }),

  getSegmentRecommendations: (params) => {
    return api.get('/dresses/segment/recommend', {
      params: {
        customer_id: params.customer_id,
        age: params.age,
        gender: params.gender,
        budget: params.budget || 10000,
        limit: params.limit || 100
      }
    });
  },

  analyzeSegment: (params) => {
    return api.get('/dresses/segment/analysis', {
      params: {
        customer_id: params.customer_id,
        age: params.age,
        gender: params.gender
      }
    });
  }
};


export const salesApi = {
  getAllSales: () => api.get('/sales'),
  addSale: (saleData) => api.post('/sales', saleData),
  getSalesByCompany: (company) => api.get(`/sales/company/${company}`),
};

export const cartApi = {
  getCart: (customerId) => api.get(`/cart/${customerId}`),
  saveCart: (customerId, cartData) => api.post(`/cart/${customerId}`, { cart: cartData }),
  getWishlist: (customerId) => api.get(`/wishlist/${customerId}`),
  saveWishlist: (customerId, wishlistData) => api.post(`/wishlist/${customerId}`, { wishlist: wishlistData }),
};

export const notificationsApi = {
  getAllNotifications: () => api.get('/notifications'),
  addNotification: (notificationData) => api.post('/notifications', notificationData),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
};

export default api;
