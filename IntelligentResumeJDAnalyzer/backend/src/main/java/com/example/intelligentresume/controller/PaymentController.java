package com.example.intelligentresume.controller;

import com.example.intelligentresume.dto.ApiResponse;
import com.example.intelligentresume.dto.PaymentOrderResponse;
import com.example.intelligentresume.dto.PaymentResponse;
import com.example.intelligentresume.dto.PaymentVerifyRequest;
import com.example.intelligentresume.dto.PaymentVerifyResponse;
import com.example.intelligentresume.service.PaymentService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping({"/api/payments", "/api/payment"})
public class PaymentController {

    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    /**
     * Create a Razorpay order in TEST MODE to upgrade to Premium.
     * POST /api/payments/create-order
     */
    @PostMapping("/create-order")
    public ResponseEntity<ApiResponse<PaymentOrderResponse>> createPremiumOrder() {
        PaymentOrderResponse response = paymentService.createPremiumOrder();
        return ResponseEntity.ok(ApiResponse.success("Razorpay payment order created successfully", response));
    }

    /**
     * Verify payment signature and upgrade user to Premium on successful verification.
     * POST /api/payments/verify
     */
    @PostMapping("/verify")
    public ResponseEntity<ApiResponse<PaymentVerifyResponse>> verifyPayment(@Valid @RequestBody PaymentVerifyRequest request) {
        PaymentVerifyResponse response = paymentService.verifyPaymentAndUpgrade(request);
        return ResponseEntity.ok(ApiResponse.success("Payment verified successfully. Premium subscription activated!", response));
    }

    /**
     * Retrieve transaction / payment history for currently authenticated user.
     * GET /api/payments/history or /api/payments/me
     */
    @GetMapping({"/history", "/me", ""})
    public ResponseEntity<ApiResponse<List<PaymentResponse>>> getMyPayments() {
        List<PaymentResponse> payments = paymentService.getCurrentUserPayments();
        return ResponseEntity.ok(ApiResponse.success("Payment history retrieved successfully", payments));
    }

    /**
     * Public gateway configuration status for frontend checkout initialization.
     * Secret is NEVER exposed.
     * GET /api/payments/config
     */
    @GetMapping("/config")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getPaymentConfig() {
        String keyId = paymentService.getRazorpayKeyId();
        boolean isConfigured = keyId != null && !keyId.trim().isEmpty();
        boolean isTestMode = isConfigured && keyId.startsWith("rzp_test_");

        Map<String, Object> config = new HashMap<>();
        config.put("keyId", keyId);
        config.put("configured", isConfigured);
        config.put("testMode", isTestMode);
        config.put("currency", "INR");
        config.put("planAmountPaise", 19900);
        config.put("planAmountRupees", 199);

        return ResponseEntity.ok(ApiResponse.success("Payment gateway configuration retrieved", config));
    }
}
