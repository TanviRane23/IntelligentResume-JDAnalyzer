import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch (e) {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('token') || null);
  const [loading, setLoading] = useState(true);

  // Synchronize and verify session on initial mount
  const checkAuthStatus = useCallback(async () => {
    const storedToken = localStorage.getItem('token');
    if (!storedToken) {
      setUser(null);
      setToken(null);
      setLoading(false);
      return;
    }

    try {
      const response = await authService.getCurrentUser();
      if (response && response.success && response.data) {
        setUser(response.data);
        localStorage.setItem('user', JSON.stringify(response.data));
      } else {
        throw new Error('Failed to validate profile');
      }
    } catch (error) {
      console.warn('Session expired or invalid token:', error.message);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
      setToken(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuthStatus();

    // Listen to token expiration events from api interceptor
    const handleAuthExpired = () => {
      setUser(null);
      setToken(null);
    };

    window.addEventListener('auth:expired', handleAuthExpired);
    return () => {
      window.removeEventListener('auth:expired', handleAuthExpired);
    };
  }, [checkAuthStatus]);

  /**
   * Log in user
   */
  const login = async (email, password) => {
    const response = await authService.login({ email, password });
    if (response && response.success && response.data) {
      const authData = response.data;
      const jwtToken = authData.token;

      localStorage.setItem('token', jwtToken);
      setToken(jwtToken);

      const userProfile = {
        id: authData.userId,
        fullName: authData.fullName,
        email: authData.email,
        roles: authData.roles || [],
      };

      localStorage.setItem('user', JSON.stringify(userProfile));
      setUser(userProfile);

      return { success: true, user: userProfile, data: authData };
    }
    return { success: false, message: response?.message || 'Login failed' };
  };

  /**
   * Register new user
   */
  const register = async (userData) => {
    const response = await authService.register(userData);
    return response;
  };

  /**
   * Log out user
   */
  const logout = async () => {
    await authService.logout();
    setUser(null);
    setToken(null);
  };

  /**
   * Check if user has a specific role
   */
  const hasRole = (roleName) => {
    if (!user || !user.roles) return false;
    const normalized = roleName.toUpperCase();
    return user.roles.some((r) => {
      const rName = typeof r === 'string' ? r : r.name;
      return rName === normalized || rName === `ROLE_${normalized}`;
    });
  };

  /**
   * Get appropriate dashboard path based on role hierarchy
   */
  const getPrimaryDashboardPath = () => {
    if (!user) return '/login';
    if (hasRole('ADMIN')) return '/dashboard/admin';
    if (hasRole('RECRUITER')) return '/dashboard/recruiter';
    return '/dashboard/user';
  };

  const value = {
    user,
    token,
    isAuthenticated: !!token && !!user,
    loading,
    login,
    register,
    logout,
    hasRole,
    getPrimaryDashboardPath,
    refreshUser: checkAuthStatus,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
