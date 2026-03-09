import React, { createContext, useContext, useState, useEffect } from 'react';

const AdminContext = createContext();

export const useAdminContext = () => useContext(AdminContext);

const API_BASE_URL = 'http://localhost:5000/api/admin';

export const AdminProvider = ({ children }) => {
  const [adminUser, setAdminUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    const initializeAdmin = async () => {
      const savedUser = sessionStorage.getItem('adminUser');
      const savedToken = sessionStorage.getItem('adminToken');

      if (!savedUser || !savedToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/verify-token`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${savedToken}`,
            'Content-Type': 'application/json',
          },
        });

        const data = await response.json();

        if (data.success) {
          setAdminUser(data.user);
        } else {
          sessionStorage.removeItem('adminUser');
          sessionStorage.removeItem('adminToken');
        }
      } catch (error) {
        console.error('Token verification failed:', error);
        sessionStorage.removeItem('adminUser');
        sessionStorage.removeItem('adminToken');
      }

      setLoading(false);
    };

    initializeAdmin();
  }, []);

  const adminLogin = async (username, password) => {
    try {
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (data.success) {
        setAdminUser(data.user);
        sessionStorage.setItem('adminUser', JSON.stringify(data.user));
        sessionStorage.setItem('adminToken', data.token);
        return { success: true, user: data.user, redirect: data.redirect_to };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      console.error('Admin login error:', error);
      return { success: false, message: 'Network error. Please try again.' };
    }
  };

  const adminLogout = async () => {
    const token = sessionStorage.getItem('adminToken');

    if (token) {
      try {
        await fetch(`${API_BASE_URL}/logout`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        });
      } catch (error) {
        console.error('Logout error:', error);
      }
    }

    setAdminUser(null);
    sessionStorage.removeItem('adminUser');
    sessionStorage.removeItem('adminToken');
  };

  const isAdmin = () => {
    return adminUser && adminUser.role === 'admin';
  };

  const isMarketing = () => {
    return adminUser && adminUser.role === 'marketing';
  };

  const getUserCompany = () => {
    return adminUser?.company || null;
  };

  const fetchUsers = async () => {
    const token = sessionStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_BASE_URL}/users`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Fetch users error:', error);
      return { success: false, message: 'Failed to fetch users' };
    }
  };

  const fetchCompanies = async () => {
    const token = sessionStorage.getItem('adminToken');

    try {
      const response = await fetch(`${API_BASE_URL}/companies`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Fetch companies error:', error);
      return { success: false, message: 'Failed to fetch companies' };
    }
  };

  return (
    <AdminContext.Provider value={{
      adminUser,
      loading,
      authError,
      isAdmin,
      isMarketing,
      getUserCompany,
      adminLogin,
      adminLogout,
      fetchUsers,
      fetchCompanies
    }}>
      {children}
    </AdminContext.Provider>
  );
};