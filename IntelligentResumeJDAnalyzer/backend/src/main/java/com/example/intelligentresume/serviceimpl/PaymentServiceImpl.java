package com.example.intelligentresume.serviceimpl;

import com.example.intelligentresume.dto.PaymentOrderResponse;
import com.example.intelligentresume.dto.PaymentResponse;
import com.example.intelligentresume.dto.PaymentVerifyRequest;
import com.example.intelligentresume.dto.PaymentVerifyResponse;
import com.example.intelligentresume.dto.SubscriptionResponse;
import com.example.intelligentresume.entity.Payment;
import com.example.intelligentresume.entity.PaymentStatus;
import com.example.intelligentresume.entity.PlanType;
import com.example.intelligentresume.entity.Subscription;
import com.example.intelligentresume.entity.SubscriptionStatus;
import com.example.intelligentresume.entity.User;
import com.example.intelligentresume.exception.PaymentException;
import com.example.intelligentresume.exception.PaymentVerificationException;
import com.example.intelligentresume.exception.ResourceNotFoundException;
import com.example.intelligentresume.repository.PaymentRepository;
import com.example.intelligentresume.repository.SubscriptionRepository;
import com.example.intelligentresume.repository.UserRepository;
import com.example.intelligentresume.security.SecurityUtil;
import com.example.intelligentresume.service.PaymentService;
import com.example.intelligentresume.service.SubscriptionService;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import org.json.JSONObject;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class PaymentServiceImpl implements PaymentService {

    private static final Logger log = LoggerFactory.getLogger(PaymentServiceImpl.class);

    @Value("${razorpay.key.id:}")
    private String razorpayKeyId;

    @Value("${razorpay.key.secret:}")
    private String razorpayKeySecret;

    @Value("${razorpay.currency:INR}")
    private String currency;

    @Value("${razorpay.plan-amount-paise:19900}")
    private Integer planAmountPaise;

    private final PaymentRepository paymentRepository;
    private final UserRepository userRepository;
    private final SubscriptionRepository subscriptionRepository;
    private final SubscriptionService subscriptionService;
    private final SecurityUtil securityUtil;

    public PaymentServiceImpl(
            PaymentRepository paymentRepository,
            UserRepository userRepository,
            SubscriptionRepository subscriptionRepository,
            SubscriptionService subscriptionService,
            SecurityUtil securityUtil) {
        this.paymentRepository = paymentRepository;
        this.userRepository = userRepository;
        this.subscriptionRepository = subscriptionRepository;
        this.subscriptionService = subscriptionService;
        this.securityUtil = securityUtil;
    }

    @Override
    public PaymentOrderResponse createPremiumOrder() {
        Long userId = securityUtil.getCurrentUserId();
        if (userId == null) {
            throw new AccessDeniedException("User must be authenticated to upgrade to Premium.");
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        // Reject if user already holds active non-expired Premium subscription
        if (subscriptionService.isPremium(userId)) {
            throw new PaymentException("You already have an active Premium subscription.");
        }

        // Validate environment variable credentials
        if (razorpayKeyId == null || razorpayKeyId.trim().isEmpty() ||
                razorpayKeySecret == null || razorpayKeySecret.trim().isEmpty()) {
            log.error("Razorpay credentials not configured in environment variables (RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET).");
            throw new PaymentException("Razorpay payment gateway credentials are not configured. Please set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your environment variables.");
        }

        // Enforce ₹199 (19900 paise) backend-determined price
        int amountPaise = (planAmountPaise != null && planAmountPaise > 0) ? planAmountPaise : 19900;
        String payCurrency = (currency != null && !currency.trim().isEmpty()) ? currency.trim().toUpperCase() : "INR";

        try {
            RazorpayClient razorpayClient = new RazorpayClient(razorpayKeyId.trim(), razorpayKeySecret.trim());

            JSONObject orderRequest = new JSONObject();
            orderRequest.put("amount", amountPaise);
            orderRequest.put("currency", payCurrency);
            orderRequest.put("receipt", "rcpt_" + userId + "_" + System.currentTimeMillis());

            JSONObject notes = new JSONObject();
            notes.put("userId", String.valueOf(userId));
            notes.put("planType", PlanType.PREMIUM.name());
            notes.put("userEmail", user.getEmail());
            orderRequest.put("notes", notes);

            log.info("Creating Razorpay TEST order for user ID: {} with amount: {} paise ({})", userId, amountPaise, payCurrency);
            Order order = razorpayClient.orders.create(orderRequest);
            String razorpayOrderId = order.get("id");

            // Persist payment transaction in CREATED state
            Payment payment = new Payment(user, razorpayOrderId, amountPaise, payCurrency, PlanType.PREMIUM);
            payment.setStatus(PaymentStatus.CREATED);
            paymentRepository.save(payment);

            log.info("Razorpay order successfully created. Order ID: {}, DB Payment ID: {}", razorpayOrderId, payment.getId());

            return new PaymentOrderResponse(
                    razorpayOrderId,
                    amountPaise,
                    payCurrency,
                    razorpayKeyId.trim(),
                    PlanType.PREMIUM.name(),
                    PlanType.PREMIUM.getDisplayName(),
                    user.getFullName(),
                    user.getEmail(),
                    user.getPhone()
            );

        } catch (PaymentException pe) {
            throw pe;
        } catch (Exception e) {
            log.error("Failed to create Razorpay order for user ID {}: {}", userId, e.getMessage(), e);
            throw new PaymentException("Failed to initiate Razorpay payment order: " + e.getMessage(), e);
        }
    }

    @Override
    public PaymentVerifyResponse verifyPaymentAndUpgrade(PaymentVerifyRequest request) {
        Long userId = securityUtil.getCurrentUserId();
        if (userId == null) {
            throw new AccessDeniedException("User must be authenticated to verify payment.");
        }

        if (razorpayKeySecret == null || razorpayKeySecret.trim().isEmpty()) {
            throw new PaymentException("Razorpay Key Secret is missing. Cannot verify signature.");
        }

        Payment payment = paymentRepository.findByRazorpayOrderId(request.getRazorpayOrderId())
                .orElseThrow(() -> new ResourceNotFoundException("Payment Order", "razorpayOrderId", request.getRazorpayOrderId()));

        // Security check: verify ownership
        if (!payment.getUser().getId().equals(userId)) {
            log.warn("Security violation: User ID {} attempted to verify payment order {} belonging to user ID {}",
                    userId, request.getRazorpayOrderId(), payment.getUser().getId());
            throw new AccessDeniedException("Unauthorized: Payment order does not belong to the current user.");
        }

        // Cryptographic HMAC-SHA256 signature verification
        boolean isValid = verifySignature(
                request.getRazorpayOrderId(),
                request.getRazorpayPaymentId(),
                request.getRazorpaySignature(),
                razorpayKeySecret.trim()
        );

        if (!isValid) {
            payment.setStatus(PaymentStatus.FAILED);
            payment.setRazorpayPaymentId(request.getRazorpayPaymentId());
            payment.setRazorpaySignature(request.getRazorpaySignature());
            payment.setFailureReason("Cryptographic signature verification failed (HMAC-SHA256 mismatch)");
            paymentRepository.save(payment);

            log.warn("Payment verification FAILED for user ID {} on order ID {}. Reason: Invalid Signature.",
                    userId, request.getRazorpayOrderId());
            throw new PaymentVerificationException("Payment verification failed: Invalid Razorpay signature. Subscription was not upgraded.");
        }

        // Verification succeeded - update payment status
        payment.setStatus(PaymentStatus.SUCCESS);
        payment.setRazorpayPaymentId(request.getRazorpayPaymentId());
        payment.setRazorpaySignature(request.getRazorpaySignature());
        payment.setFailureReason(null);
        paymentRepository.save(payment);

        // Upgrade user's subscription to ACTIVE PREMIUM (1 month validity)
        User user = payment.getUser();
        Subscription subscription = subscriptionRepository.findByUserIdForUpdate(user.getId())
                .orElseGet(() -> subscriptionService.getOrCreateUserSubscription(user));

        subscription.setPlanType(PlanType.PREMIUM);
        subscription.setStatus(SubscriptionStatus.ACTIVE);
        subscription.setStartDate(LocalDateTime.now());
        subscription.setEndDate(LocalDateTime.now().plusMonths(1));
        subscriptionRepository.save(subscription);

        log.info("Payment SUCCESS verified: Razorpay Payment ID {} -> User ID {} upgraded to ACTIVE PREMIUM until {}",
                request.getRazorpayPaymentId(), user.getId(), subscription.getEndDate());

        long usage = subscriptionService.getMonthlyAnalysesUsage(user.getId());
        SubscriptionResponse subResponse = SubscriptionResponse.fromEntity(subscription, usage);

        return new PaymentVerifyResponse(
                request.getRazorpayPaymentId(),
                request.getRazorpayOrderId(),
                PaymentStatus.SUCCESS.name(),
                PlanType.PREMIUM.name(),
                subResponse
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<PaymentResponse> getCurrentUserPayments() {
        Long userId = securityUtil.getCurrentUserId();
        if (userId == null) {
            throw new AccessDeniedException("User must be authenticated to retrieve payment history.");
        }
        return paymentRepository.findByUserIdOrderByCreatedAtDesc(userId)
                .stream()
                .map(PaymentResponse::fromEntity)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public String getRazorpayKeyId() {
        return (razorpayKeyId != null) ? razorpayKeyId.trim() : "";
    }

    /**
     * Compute and compare HMAC-SHA256 of "order_id|payment_id" with the secret in constant time.
     */
    private boolean verifySignature(String orderId, String paymentId, String actualSignature, String secret) {
        if (orderId == null || paymentId == null || actualSignature == null || secret == null) {
            return false;
        }

        try {
            String payload = orderId.trim() + "|" + paymentId.trim();
            Mac sha256Hmac = Mac.getInstance("HmacSHA256");
            SecretKeySpec secretKey = new SecretKeySpec(secret.trim().getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            sha256Hmac.init(secretKey);

            byte[] hash = sha256Hmac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
            StringBuilder hexString = new StringBuilder();
            for (byte b : hash) {
                String hex = Integer.toHexString(0xff & b);
                if (hex.length() == 1) {
                    hexString.append('0');
                }
                hexString.append(hex);
            }

            String expectedSignature = hexString.toString();
            return MessageDigest.isEqual(
                    expectedSignature.getBytes(StandardCharsets.UTF_8),
                    actualSignature.trim().getBytes(StandardCharsets.UTF_8)
            );
        } catch (Exception e) {
            log.error("Error calculating HMAC-SHA256 signature: {}", e.getMessage(), e);
            return false;
        }
    }
}
