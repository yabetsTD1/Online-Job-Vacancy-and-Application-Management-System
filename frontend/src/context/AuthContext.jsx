import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function getDashboardPathForRole(role) {
  switch (role) {
    case 'Administrator':
    case 'Admin':
      return '/admin/dashboard';
    case 'Employer':
      return '/employer/dashboard';
    case 'JobSeeker':
    case 'Seeker':
      return '/seeker/dashboard';
    default:
      return '/';
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('jobconnect_token'));
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('jobconnect_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('jobconnect_token')));

  const logout = useCallback((silent = false) => {
    localStorage.removeItem('jobconnect_token');
    localStorage.removeItem('jobconnect_user');
    setToken(null);
    setUser(null);
    if (!silent) toast.success('You have been signed out.');
  }, []);

  const refreshUser = useCallback(async () => {
    const activeToken = localStorage.getItem('jobconnect_token');
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data);
      localStorage.setItem('jobconnect_user', JSON.stringify(data));
      return data;
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        logout(true);
      }
      return null;
    } finally {
      setLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    const handleExpired = () => {
      setToken(null);
      setUser(null);
      toast.error('Your session has expired. Please log in again.');
    };
    window.addEventListener('jobconnect:unauthorized', handleExpired);
    return () => window.removeEventListener('jobconnect:unauthorized', handleExpired);
  }, []);

  const login = async (email, password) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('jobconnect_token', data.token);
    localStorage.setItem('jobconnect_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('jobconnect_token', data.token);
    localStorage.setItem('jobconnect_user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
    return data.user;
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
