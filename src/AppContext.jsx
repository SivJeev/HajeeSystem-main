import { createContext, useContext, useState } from 'react';
import { initialDresses, initialSales, initialNotifications } from './mockData';

const AppContext = createContext();

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [dresses, setDresses] = useState(initialDresses);
  const [sales, setSales] = useState(initialSales);
  const [notifications, setNotifications] = useState(initialNotifications);
  const [currentUser, setCurrentUser] = useState(null);

  const addSale = (sale) => {
    const newSale = {
      ...sale,
      id: sales.length + 1,
      timestamp: new Date().toISOString()
    };
    setSales([...sales, newSale]);
  };

  const addDress = (dress) => {
    const newDress = {
      ...dress,
      id: Math.max(...dresses.map(d => d.id), 0) + 1
    };
    setDresses([...dresses, newDress]);
  };

  const updateDress = (id, updatedDress) => {
    setDresses(dresses.map(d => d.id === id ? { ...d, ...updatedDress } : d));
  };

  const deleteDress = (id) => {
    setDresses(dresses.filter(d => d.id !== id));
  };

  const addNotification = (notification) => {
    const newNotification = {
      ...notification,
      id: notifications.length + 1,
      timestamp: new Date().toISOString(),
      read: false
    };
    setNotifications([...notifications, newNotification]);
  };

  const markNotificationAsRead = (id) => {
    setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const login = (user) => {
    setCurrentUser(user);
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const value = {
    dresses,
    sales,
    notifications,
    currentUser,
    addSale,
    addDress,
    updateDress,
    deleteDress,
    addNotification,
    markNotificationAsRead,
    login,
    logout
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
