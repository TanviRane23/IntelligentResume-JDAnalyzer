import api from './api';

/**
 * Subscription Service
 * Communicates with backend endpoints: /api/subscriptions/*
 */
export const subscriptionService = {
  /**
   * Get subscription and plan details for the currently authenticated user
   * Calls: GET /api/subscriptions/me
   */
  getMySubscription: async () => {
    const response = await api.get('/subscriptions/me');
    return response.data;
  },

  /**
   * Get subscription details for a specific user (Admin or user ownership enforced by backend)
   * Calls: GET /api/subscriptions/user/:userId
   * @param {number|string} userId
   */
  getSubscriptionByUserId: async (userId) => {
    const response = await api.get(`/subscriptions/user/${userId}`);
    return response.data;
  },

  /**
   * Get feature accessibility matrix and plan metadata for the currently authenticated user
   * Calls: GET /api/subscriptions/features
   */
  getFeatures: async () => {
    const response = await api.get('/subscriptions/features');
    return response.data;
  },
};

export default subscriptionService;
