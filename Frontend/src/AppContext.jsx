import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  initialDresses,
  initialSales,
  initialNotifications
} from './mockData';
import {
  authApi,
  adminAuthApi,
  customersApi,
  dressesApi,
  salesApi,
  cartApi,
  notificationsApi
} from './services/api';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [dresses, setDresses] = useState([]);
  const [sales, setSales] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [customers, setCustomers] = useState([]);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [initialized, setInitialized] = useState(false);

  const loadInitialData = useCallback(async () => {
    setLoading(true);

    try {
      const dressesResponse = await dressesApi.getAllDresses();

      if (dressesResponse?.data?.success) {
        setDresses(dressesResponse.data.dresses || []);
      } else {
        setDresses(initialDresses);
      }

      const salesResponse = await salesApi.getAllSales();
      if (salesResponse?.data?.success) {
        setSales(salesResponse.data.sales || []);
      } else {
        setSales(initialSales);
      }

      const notificationsResponse = await notificationsApi.getAllNotifications();
      if (notificationsResponse?.data?.success) {
        setNotifications(notificationsResponse.data.notifications || []);
      } else {
        setNotifications(initialNotifications);
      }

      setInitialized(true);
    } catch (error) {
      console.error('Error loading initial data:', error);
      setDresses(initialDresses);
      setSales(initialSales);
      setNotifications(initialNotifications);
      setInitialized(true);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadCustomerData = useCallback(async (customerId) => {
    try {
      const cartResponse = await cartApi.getCart(customerId);
      if (cartResponse?.data?.success) {
        setCart(cartResponse.data.cart || []);
      } else {
        const savedCart = localStorage.getItem(`cart_${customerId}`);
        if (savedCart) {
          setCart(JSON.parse(savedCart));
        }
      }

      const wishlistResponse = await cartApi.getWishlist(customerId);
      if (wishlistResponse?.data?.success) {
        setWishlist(wishlistResponse.data.wishlist || []);
      } else {
        const savedWishlist = localStorage.getItem(`wishlist_${customerId}`);
        if (savedWishlist) {
          setWishlist(JSON.parse(savedWishlist));
        }
      }
    } catch (error) {
      console.error('Error loading customer data:', error);
    }
  }, []);

  useEffect(() => {
    const savedUser = localStorage.getItem('currentUser');
    const savedToken = localStorage.getItem('token');

    if (savedUser && savedToken && savedToken !== 'undefined') {
      try {
        const user = JSON.parse(savedUser);
        setCurrentUser(user);

        if (user.role === 'customer') {
          loadCustomerData(user.id);
        }
      } catch (error) {
        console.error('Error parsing saved user:', error);
        localStorage.removeItem('currentUser');
        localStorage.removeItem('token');
      }
    }

    loadInitialData();
  }, [loadInitialData, loadCustomerData]);

  const login = async (username, password) => {
    setLoading(true);
    setError(null);

    try {
      const response = await authApi.login(username, password);

      if (response?.data?.success) {
        const customer = response.data.customer;
        const token = response.data.token;

        if (!token) {
          console.error('No token received from server');
          return { success: false, message: 'Authentication failed - no token received' };
        }

        const user = {
          ...customer,
          role: 'customer',
          username: customer.email,
          id: customer.id || customer.customerId
        };

        localStorage.setItem('token', token);
        localStorage.setItem('currentUser', JSON.stringify(user));

        setCurrentUser(user);
        await loadCustomerData(user.id);
        await loadInitialData();

        return { success: true, role: 'customer', user };
      } else {
        const message = response?.data?.message || 'Invalid credentials';
        return { success: false, message };
      }
    } catch (error) {
      console.error('Login error:', error);
      const message = error.response?.data?.message || 'Login failed. Please check your credentials.';
      setError(message);
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  const registerCustomer = async (customerData) => {
    setLoading(true);
    setError(null);

    try {
      const response = await authApi.register(customerData);

      if (response?.data?.success) {
        const newCustomer = response.data.customer;
        const token = response.data.token;

        if (!token) {
          console.error('No token received from server');
          return { success: false, message: 'Registration failed - no token received' };
        }

        const user = {
          ...newCustomer,
          role: 'customer',
          username: newCustomer.email,
          id: newCustomer.id || newCustomer.customerId
        };

        localStorage.setItem('token', token);
        localStorage.setItem('currentUser', JSON.stringify(user));

        setCurrentUser(user);
        setCustomers(prev => [...prev, newCustomer]);

        await loadCustomerData(user.id);
        await loadInitialData();

        return {
          success: true,
          message: response.data.message || 'Registration successful',
          customer: newCustomer
        };
      } else {
        return {
          success: false,
          message: response?.data?.message || 'Registration failed'
        };
      }
    } catch (error) {
      console.error('Registration error:', error);
      const message = error.response?.data?.message || 'Registration failed. Please try again.';
      setError(message);
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    if (currentUser?.role === 'customer' && currentUser.id) {
      try {
        await cartApi.saveCart(currentUser.id, cart);
        await cartApi.saveWishlist(currentUser.id, wishlist);
      } catch (error) {
        console.error('Error saving user data on logout:', error);
      }
    }

    setCurrentUser(null);
    setCart([]);
    setWishlist([]);
    localStorage.removeItem('currentUser');
    localStorage.removeItem('token');
    setError(null);
  };

  const addDress = async (dress) => {
    setLoading(true);
    setError(null);

    try {
      const response = await dressesApi.addDress(dress);

      if (response?.data?.success) {
        const newDress = response.data.dress;

        setDresses(prev => [...prev, newDress]);

        return { success: true, dress: newDress };
      } else {
        const message = response?.data?.message || 'Failed to add dress';
        setError(message);
        return { success: false, message };
      }
    } catch (error) {
      console.error('Add dress error:', error);
      const message = error.response?.data?.message || 'Failed to add dress. Please try again.';
      setError(message);
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  const updateDress = async (id, updatedDress) => {
    setLoading(true);
    setError(null);

    try {
      const response = await dressesApi.updateDress(id, updatedDress);

      if (response?.data?.success) {
        const updated = response.data.dress || updatedDress;

        setDresses(prev =>
          prev.map(dress =>
            dress.id === id ? { ...dress, ...updated } : dress
          )
        );

        return { success: true };
      } else {
        const message = response?.data?.message || 'Failed to update dress';
        setError(message);
        return { success: false, message };
      }
    } catch (error) {
      console.error('Update dress error:', error);
      const message = error.response?.data?.message || 'Failed to update dress. Please try again.';
      setError(message);
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  const deleteDress = async (id) => {
    setLoading(true);
    setError(null);

    try {
      const response = await dressesApi.deleteDress(id);

      if (response?.data?.success) {
        setDresses(prev => prev.filter(dress => dress.id !== id));

        return { success: true };
      } else {
        const message = response?.data?.message || 'Failed to delete dress';
        setError(message);
        return { success: false, message };
      }
    } catch (error) {
      console.error('Delete dress error:', error);
      const message = error.response?.data?.message || 'Failed to delete dress. Please try again.';
      setError(message);
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  const addSale = async (sale) => {
    setLoading(true);
    setError(null);

    try {
      const response = await salesApi.addSale(sale);

      if (response?.data?.success) {
        const newSale = response.data.sale;

        setSales(prev => [...prev, newSale]);

        const notification = {
          id: Date.now(),
          company: sale.company,
          message: `New sale: ${sale.dressName} - Rs. ${sale.price}`,
          timestamp: new Date().toISOString(),
          read: false,
          type: 'sale'
        };

        try {
          const notificationResponse = await notificationsApi.addNotification(notification);
          if (notificationResponse?.data?.success) {
            setNotifications(prev => [notificationResponse.data.notification, ...prev]);
          } else {
            setNotifications(prev => [notification, ...prev]);
          }
        } catch (notifError) {
          console.error('Error adding notification:', notifError);
          setNotifications(prev => [notification, ...prev]);
        }

        return { success: true, sale: newSale };
      } else {
        const message = response?.data?.message || 'Failed to add sale';
        setError(message);
        return { success: false, message };
      }
    } catch (error) {
      console.error('Add sale error:', error);
      const message = error.response?.data?.message || 'Failed to add sale. Please try again.';
      setError(message);
      return { success: false, message };
    } finally {
      setLoading(false);
    }
  };

  const markNotificationAsRead = async (notificationId) => {
    try {
      setNotifications(prev =>
        prev.map(notification =>
          notification.id === notificationId
            ? { ...notification, read: true }
            : notification
        )
      );

      try {
        await notificationsApi.markAsRead(notificationId);
      } catch (apiError) {
        console.warn('Could not update notification via API:', apiError);
      }
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const addNotification = async (notification) => {
    try {
      const response = await notificationsApi.addNotification(notification);
      if (response?.data?.success) {
        const newNotification = response.data.notification;
        setNotifications(prev => [newNotification, ...prev]);
        return { success: true, notification: newNotification };
      } else {
        const newNotification = { ...notification, id: Date.now() };
        setNotifications(prev => [newNotification, ...prev]);
        return { success: false };
      }
    } catch (error) {
      console.error('Error adding notification:', error);
      const newNotification = { ...notification, id: Date.now() };
      setNotifications(prev => [newNotification, ...prev]);
      return { success: false };
    }
  };

  const updateCustomerProfile = async (updatedData) => {
    if (!currentUser || currentUser.role !== 'customer') {
      return { success: false, message: 'User not authenticated' };
    }

    try {
      const response = await customersApi.updateProfile(currentUser.id, updatedData);

      if (response?.data?.success) {
        const updatedCustomer = response.data.customer;
        const updatedUser = { ...currentUser, ...updatedCustomer };

        setCurrentUser(updatedUser);
        localStorage.setItem('currentUser', JSON.stringify(updatedUser));

        setCustomers(prev =>
          prev.map(c =>
            c.id === currentUser.id ? updatedCustomer : c
          )
        );

        return { success: true, message: 'Profile updated successfully' };
      } else {
        return { success: false, message: response?.data?.message || 'Update failed' };
      }
    } catch (error) {
      const message = error.response?.data?.message || 'Update failed';
      return { success: false, message };
    }
  };

  const addToCart = async (dress, quantity = 1) => {
    const existingItem = cart.find(item => item.id === dress.id);
    let updatedCart;

    if (existingItem) {
      updatedCart = cart.map(item =>
        item.id === dress.id ? { ...item, quantity: item.quantity + quantity } : item
      );
    } else {
      updatedCart = [...cart, { ...dress, quantity }];
    }

    setCart(updatedCart);

    if (currentUser?.role === 'customer' && currentUser.id) {
      try {
        await cartApi.saveCart(currentUser.id, updatedCart);
      } catch (error) {
        console.error('Error saving cart:', error);
        localStorage.setItem(`cart_${currentUser.id}`, JSON.stringify(updatedCart));
      }
    } else {
      localStorage.setItem('guest_cart', JSON.stringify(updatedCart));
    }
  };

  const removeFromCart = async (dressId) => {
    const updatedCart = cart.filter(item => item.id !== dressId);
    setCart(updatedCart);

    if (currentUser?.role === 'customer' && currentUser.id) {
      try {
        await cartApi.saveCart(currentUser.id, updatedCart);
      } catch (error) {
        console.error('Error saving cart:', error);
        localStorage.setItem(`cart_${currentUser.id}`, JSON.stringify(updatedCart));
      }
    } else {
      localStorage.setItem('guest_cart', JSON.stringify(updatedCart));
    }
  };

  const updateCartQuantity = async (dressId, quantity) => {
    if (quantity <= 0) {
      await removeFromCart(dressId);
      return;
    }

    const updatedCart = cart.map(item =>
      item.id === dressId ? { ...item, quantity } : item
    );
    setCart(updatedCart);

    if (currentUser?.role === 'customer' && currentUser.id) {
      try {
        await cartApi.saveCart(currentUser.id, updatedCart);
      } catch (error) {
        console.error('Error saving cart:', error);
        localStorage.setItem(`cart_${currentUser.id}`, JSON.stringify(updatedCart));
      }
    } else {
      localStorage.setItem('guest_cart', JSON.stringify(updatedCart));
    }
  };

  const clearCart = async () => {
    setCart([]);

    if (currentUser?.role === 'customer' && currentUser.id) {
      try {
        await cartApi.saveCart(currentUser.id, []);
      } catch (error) {
        console.error('Error clearing cart:', error);
        localStorage.removeItem(`cart_${currentUser.id}`);
      }
    } else {
      localStorage.removeItem('guest_cart');
    }
  };

  const addToWishlist = async (dress) => {
    if (!wishlist.find(item => item.id === dress.id)) {
      const updatedWishlist = [...wishlist, dress];
      setWishlist(updatedWishlist);

      if (currentUser?.role === 'customer' && currentUser.id) {
        try {
          await cartApi.saveWishlist(currentUser.id, updatedWishlist);
        } catch (error) {
          console.error('Error saving wishlist:', error);
          localStorage.setItem(`wishlist_${currentUser.id}`, JSON.stringify(updatedWishlist));
        }
      } else {
        localStorage.setItem('guest_wishlist', JSON.stringify(updatedWishlist));
      }
    }
  };

  const removeFromWishlist = async (dressId) => {
    const updatedWishlist = wishlist.filter(item => item.id !== dressId);
    setWishlist(updatedWishlist);

    if (currentUser?.role === 'customer' && currentUser.id) {
      try {
        await cartApi.saveWishlist(currentUser.id, updatedWishlist);
      } catch (error) {
        console.error('Error saving wishlist:', error);
        localStorage.setItem(`wishlist_${currentUser.id}`, JSON.stringify(updatedWishlist));
      }
    } else {
      localStorage.setItem('guest_wishlist', JSON.stringify(updatedWishlist));
    }
  };

  const isInWishlist = (dressId) => {
    return wishlist.some(item => item.id === dressId);
  };

  const value = {
    dresses,
    sales,
    notifications,
    currentUser,
    customers,
    cart,
    wishlist,
    loading,
    error,
    initialized,
    login,
    logout,
    registerCustomer,
    updateCustomerProfile,
    addDress,
    updateDress,
    deleteDress,
    addSale,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    clearCart,
    addToWishlist,
    removeFromWishlist,
    isInWishlist,
    addNotification,
    markNotificationAsRead,
    setError,
    setLoading,
    loadInitialData
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
};