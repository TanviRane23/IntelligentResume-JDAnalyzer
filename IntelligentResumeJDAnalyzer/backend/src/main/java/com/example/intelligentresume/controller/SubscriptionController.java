package com.example.intelligentresume.controller;

import com.example.intelligentresume.dto.ApiResponse;
import com.example.intelligentresume.dto.SubscriptionResponse;
import com.example.intelligentresume.service.SubscriptionService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping({"/api/subscriptions", "/api/subscription"})
public class SubscriptionController {

    private final SubscriptionService subscriptionService;
    private final com.example.intelligentresume.service.PaymentService paymentService;

    public SubscriptionController(
            SubscriptionService subscriptionService,
            com.example.intelligentresume.service.PaymentService paymentService) {
        this.subscriptionService = subscriptionService;
        this.paymentService = paymentService;
    }

    /**
     * Retrieve subscription and plan details for the currently authenticated user.
     * GET /api/subscriptions/me or /api/subscription/me
     */
    @GetMapping({"/me", "/current", ""})
    public ResponseEntity<ApiResponse<SubscriptionResponse>> getMySubscription() {
        SubscriptionResponse response = subscriptionService.getCurrentUserSubscription();
        return ResponseEntity.ok(ApiResponse.success("Subscription details retrieved successfully", response));
    }

    /**
     * Retrieve subscription details for a specific user (enforces user ownership or Admin role).
     * GET /api/subscriptions/user/{userId}
     */
    @GetMapping("/user/{userId}")
    public ResponseEntity<ApiResponse<SubscriptionResponse>> getSubscriptionByUserId(@PathVariable Long userId) {
        SubscriptionResponse response = subscriptionService.getSubscriptionByUserId(userId);
        return ResponseEntity.ok(ApiResponse.success("User subscription retrieved successfully", response));
    }

    /**
     * Retrieve feature accessibility matrix and plan metadata for the currently authenticated user.
     * GET /api/subscriptions/features or /api/subscription/features
     */
    @GetMapping("/features")
    public ResponseEntity<ApiResponse<com.example.intelligentresume.dto.PremiumFeaturesResponse>> getFeatures() {
        com.example.intelligentresume.dto.PremiumFeaturesResponse response = subscriptionService.getCurrentUserFeatures();
        return ResponseEntity.ok(ApiResponse.success("Feature matrix retrieved successfully", response));
    }

    /**
     * Create Razorpay order to upgrade subscription (route alias).
     * POST /api/subscriptions/create-order or /api/subscription/create-order
     */
    @PostMapping("/create-order")
    public ResponseEntity<ApiResponse<com.example.intelligentresume.dto.PaymentOrderResponse>> createOrder() {
        com.example.intelligentresume.dto.PaymentOrderResponse response = paymentService.createPremiumOrder();
        return ResponseEntity.ok(ApiResponse.success("Payment order created successfully", response));
    }

    /**
     * Verify Razorpay payment and upgrade subscription (route alias).
     * POST /api/subscriptions/verify-payment or /api/subscriptions/verify
     */
    @PostMapping({"/verify-payment", "/verify"})
    public ResponseEntity<ApiResponse<com.example.intelligentresume.dto.PaymentVerifyResponse>> verifyPayment(
            @jakarta.validation.Valid @RequestBody com.example.intelligentresume.dto.PaymentVerifyRequest request) {
        com.example.intelligentresume.dto.PaymentVerifyResponse response = paymentService.verifyPaymentAndUpgrade(request);
        return ResponseEntity.ok(ApiResponse.success("Payment verified and subscription upgraded", response));
    }
}
