import api from './api';

/**
 * Payment Service for Razorpay TEST MODE Integration (Phase 5)
 * Key Secret is strictly backend-only and NEVER accessible to frontend.
 */
export const paymentService = {
  /**
   * Dynamically loads Razorpay checkout.js script into the document head/body
   * @returns {Promise<boolean>} Resolves to true when script is ready
   */
  loadRazorpayScript: () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const existingScript = document.getElementById('razorpay-checkout-script');
      if (existingScript) {
        existingScript.onload = () => resolve(true);
        existingScript.onerror = () => resolve(false);
        return;
      }
      const script = document.createElement('script');
      script.id = 'razorpay-checkout-script';
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  },

  /**
   * Initiate Premium Upgrade Order (Backend strictly fixes amount to Rs. 199 / 19900 paise)
   * Calls: POST /api/payments/create-order
   */
  createOrder: async () => {
    const response = await api.post('/payments/create-order');
    return response.data;
  },

  /**
   * Cryptographically verify payment signature and unlock Premium features
   * Calls: POST /api/payments/verify
   * @param {{ razorpayOrderId: string, razorpayPaymentId: string, razorpaySignature: string }} payload
   */
  verifyPayment: async (payload) => {
    const response = await api.post('/payments/verify', payload);
    return response.data;
  },

  /**
   * Retrieve public gateway test mode status and public key
   * Calls: GET /api/payments/config
   */
  getPaymentConfig: async () => {
    const response = await api.get('/payments/config');
    return response.data;
  },

  /**
   * Retrieve payment transaction history for the authenticated user
   * Calls: GET /api/payments/history
   */
  getPaymentHistory: async () => {
    const response = await api.get('/payments/history');
    return response.data;
  },
};

export default paymentService;
