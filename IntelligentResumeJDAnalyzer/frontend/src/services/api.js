import axios from 'axios';

/**
 * Centralized Axios instance configuration.
 * Uses environment variable VITE_API_BASE_URL with fallback to default backend port.
 */
const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request Interceptor: Attach JWT Bearer Token if present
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

// Response Interceptor: Handle Global HTTP Responses & Token Expiration
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // If backend returns 401 Unauthorized and it's not a login attempt, clear token
    if (error.response && error.response.status === 401) {
      const isLoginRequest = error.config && error.config.url && error.config.url.includes('/auth/login');
      if (!isLoginRequest) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        // Dispatch custom event so AuthContext can synchronize if needed
        window.dispatchEvent(new Event('auth:expired'));
      }
    }

    const errorMessage =
      error.response?.data?.message ||
      error.response?.data?.error ||
      error.message ||
      'An unexpected error occurred';

    return Promise.reject({
      ...error,
      customMessage: errorMessage,
      validationErrors: error.response?.data?.data || null,
      status: error.response?.status || 500,
    });
  }
);

/**
 * Service function to test backend connectivity
 */
export const checkBackendHealth = async () => {
  const response = await api.get('/test');
  return response.data;
};

export default api;
