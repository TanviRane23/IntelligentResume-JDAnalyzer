package com.example.intelligentresume.service;

import com.example.intelligentresume.dto.PaymentOrderResponse;
import com.example.intelligentresume.dto.PaymentResponse;
import com.example.intelligentresume.dto.PaymentVerifyRequest;
import com.example.intelligentresume.dto.PaymentVerifyResponse;

import java.util.List;

public interface PaymentService {

    /**
     * Create a Razorpay order in TEST MODE for the authenticated user to upgrade to PREMIUM.
     * Price is strictly determined backend-side as ₹199 (19900 paise).
     */
    PaymentOrderResponse createPremiumOrder();

    /**
     * Verify payment signature from Razorpay.
     * On successful cryptographic verification:
     * - Marks payment as SUCCESS
     * - Upgrades user's subscription to ACTIVE PREMIUM
     * If verification fails:
     * - Marks payment as FAILED
     * - Does NOT make user Premium
     */
    PaymentVerifyResponse verifyPaymentAndUpgrade(PaymentVerifyRequest request);

    /**
     * Get transaction/payment history for currently authenticated user.
     */
    List<PaymentResponse> getCurrentUserPayments();

    /**
     * Get Razorpay Key ID for frontend checkout initialization.
     * Secret is strictly backend-only and NEVER returned.
     */
    String getRazorpayKeyId();
}
