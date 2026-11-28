import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('ezeestayy_token') || null);
  const [loading, setLoading] = useState(true);
  const [demoModeEnabled, setDemoModeEnabled] = useState(false);

  // Check demo mode status on backend
  useEffect(() => {
    const checkDemoStatus = async () => {
      try {
        const res = await authApi.getDemoStatus();
        setDemoModeEnabled(res.data.demo_mode_enabled === true);
      } catch {
        setDemoModeEnabled(false);
      }
    };
    checkDemoStatus();
  }, []);

  // Fetch current user if token exists
  useEffect(() => {
    const initAuth = async () => {
      const savedToken = localStorage.getItem('ezeestayy_token');
      if (savedToken) {
        try {
          const res = await authApi.getMe();
          if (res.data) {
            setUser(res.data);
            localStorage.setItem('easystay_user', JSON.stringify(res.data));
          }
        } catch (err) {
          console.warn("Session check failed:", err?.message);
          localStorage.removeItem('ezeestayy_token');
          localStorage.removeItem('easystay_user');
          setToken(null);
          setUser(null);
        }
      }
      setLoading(false);
    };
    initAuth();
  }, [token]);

  const login = async (email, password) => {
    const res = await authApi.login(email, password);
    const { access_token, user: userData } = res.data;
    localStorage.setItem('ezeestayy_token', access_token);
    localStorage.setItem('easystay_user', JSON.stringify(userData));
    setToken(access_token);
    setUser(userData);
    return userData;
  };

  const register = async (userData) => {
    const res = await authApi.register(userData);
    const { access_token, user: newUser } = res.data;
    localStorage.setItem('ezeestayy_token', access_token);
    localStorage.setItem('easystay_user', JSON.stringify(newUser));
    setToken(access_token);
    setUser(newUser);
    return newUser;
  };

  const demoLogin = async (role) => {
    const res = await authApi.demoLogin(role);
    const { access_token, user: userData } = res.data;
    localStorage.setItem('ezeestayy_token', access_token);
    localStorage.setItem('easystay_user', JSON.stringify(userData));
    setToken(access_token);
    setUser(userData);
    return userData;
  };

  const logout = () => {
    localStorage.removeItem('ezeestayy_token');
    localStorage.removeItem('easystay_user');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        demoModeEnabled,
        login,
        register,
        demoLogin,
        logout,
        isAuthenticated: !!user,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
