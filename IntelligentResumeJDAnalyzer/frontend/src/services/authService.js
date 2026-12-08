import api from './api';

/**
 * Authentication Service
 * Communicates with backend endpoints: /api/auth/*
 */
export const authService = {
  /**
   * Register a new user
   * @param {Object} userData - { fullName, email, phone, password, confirmPassword, role }
   */
  register: async (userData) => {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  /**
   * Log in user
   * @param {Object} credentials - { email, password }
   */
  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  /**
   * Get current authenticated user profile
   */
  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  /**
   * Get profile via dedicated profile endpoint
   */
  getProfile: async () => {
    const response = await api.get('/profile');
    return response.data;
  },

  /**
   * Update authenticated user profile
   * @param {Object} profileData - { fullName, phone, location }
   */
  updateProfile: async (profileData) => {
    const response = await api.put('/profile', profileData);
    return response.data;
  },

  /**
   * Log out current user
   */
  logout: async () => {
    try {
      await api.post('/auth/logout');
    } catch (e) {
      // Even if network request fails, proceed with local logout
      console.warn('Backend logout notification skipped/failed:', e.message);
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    }
  },
};


export default authService;
