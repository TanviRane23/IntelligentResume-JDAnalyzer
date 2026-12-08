package com.example.intelligentresume.serviceimpl;

import com.example.intelligentresume.dto.PremiumFeaturesResponse;
import com.example.intelligentresume.dto.SubscriptionResponse;
import com.example.intelligentresume.entity.PlanType;
import com.example.intelligentresume.entity.Subscription;
import com.example.intelligentresume.entity.SubscriptionStatus;
import com.example.intelligentresume.entity.User;
import com.example.intelligentresume.exception.PremiumFeatureRequiredException;
import com.example.intelligentresume.exception.ResourceNotFoundException;
import com.example.intelligentresume.exception.SubscriptionLimitExceededException;
import com.example.intelligentresume.repository.AnalysisResultRepository;
import com.example.intelligentresume.repository.SubscriptionRepository;
import com.example.intelligentresume.repository.UserRepository;
import com.example.intelligentresume.security.SecurityUtil;
import com.example.intelligentresume.service.SubscriptionService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.YearMonth;

@Service
@Transactional
public class SubscriptionServiceImpl implements SubscriptionService {

    private static final Logger log = LoggerFactory.getLogger(SubscriptionServiceImpl.class);

    private final SubscriptionRepository subscriptionRepository;
    private final UserRepository userRepository;
    private final AnalysisResultRepository analysisResultRepository;
    private final SecurityUtil securityUtil;

    public SubscriptionServiceImpl(
            SubscriptionRepository subscriptionRepository,
            UserRepository userRepository,
            AnalysisResultRepository analysisResultRepository,
            SecurityUtil securityUtil) {
        this.subscriptionRepository = subscriptionRepository;
        this.userRepository = userRepository;
        this.analysisResultRepository = analysisResultRepository;
        this.securityUtil = securityUtil;
    }

    @Override
    public SubscriptionResponse getCurrentUserSubscription() {
        Long currentUserId = securityUtil.getCurrentUserId();
        if (currentUserId == null) {
            throw new AccessDeniedException("User must be authenticated to retrieve subscription details.");
        }
        return getSubscriptionByUserId(currentUserId);
    }

    @Override
    public SubscriptionResponse getSubscriptionByUserId(Long userId) {
        securityUtil.verifyOwnership(userId);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        Subscription subscription = getOrCreateUserSubscription(user);
        long analysesUsedThisMonth = getMonthlyAnalysesUsage(userId);
        return SubscriptionResponse.fromEntity(subscription, analysesUsedThisMonth);
    }

    @Override
    public Subscription createDefaultFreeSubscription(User user) {
        if (user == null || user.getId() == null) {
            throw new IllegalArgumentException("User cannot be null when creating subscription.");
        }

        // Check if user already has a subscription
        return subscriptionRepository.findFirstByUserIdOrderByCreatedAtDesc(user.getId())
                .orElseGet(() -> {
                    log.info("Provisioning default FREE subscription for user ID: {}", user.getId());
                    Subscription newSub = new Subscription();
                    newSub.setUser(user);
                    newSub.setPlanType(PlanType.FREE);
                    newSub.setStatus(SubscriptionStatus.ACTIVE);
                    newSub.setStartDate(LocalDateTime.now());
                    newSub.setEndDate(null); // Perpetual / ongoing
                    return subscriptionRepository.save(newSub);
                });
    }

    @Override
    public Subscription getOrCreateUserSubscription(User user) {
        if (user == null || user.getId() == null) {
            throw new IllegalArgumentException("User cannot be null when retrieving subscription.");
        }

        return subscriptionRepository.findFirstByUserIdOrderByCreatedAtDesc(user.getId())
                .orElseGet(() -> {
                    log.info("Existing user ID: {} has no subscription. Safely auto-initializing FREE plan.", user.getId());
                    Subscription fallbackSub = new Subscription();
                    fallbackSub.setUser(user);
                    fallbackSub.setPlanType(PlanType.FREE);
                    fallbackSub.setStatus(SubscriptionStatus.ACTIVE);
                    fallbackSub.setStartDate(LocalDateTime.now());
                    fallbackSub.setEndDate(null);
                    return subscriptionRepository.save(fallbackSub);
                });
    }

    @Override
    public void checkAnalysisQuota(Long userId) {
        if (userId == null) {
            throw new AccessDeniedException("User must be authenticated to perform analysis.");
        }

        // Acquire pessimistic write lock on the user's subscription record for concurrency/bypass protection
        Subscription subscription = subscriptionRepository.findByUserIdForUpdate(userId)
                .orElseGet(() -> {
                    User user = userRepository.findById(userId)
                            .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
                    return getOrCreateUserSubscription(user);
                });

        if (subscription.getPlanType() == PlanType.FREE || !isPremium(userId)) {
            long used = getMonthlyAnalysesUsage(userId);
            int limit = PlanType.FREE.getMonthlyLimit(); // 3
            if (used >= limit) {
                log.warn("User ID {} reached FREE monthly analysis quota: {}/{}", userId, used, limit);
                throw new SubscriptionLimitExceededException(
                        "Free plan monthly analysis limit reached. Upgrade to Premium for unlimited analyses."
                );
            }
            log.info("User ID {} quota check passed: {}/{} monthly analyses used", userId, used, limit);
        } else {
            log.info("User ID {} has active PREMIUM subscription. Unlimited analyses allowed.", userId);
        }
    }

    @Override
    @Transactional(readOnly = true)
    public long getMonthlyAnalysesUsage(Long userId) {
        YearMonth currentMonth = YearMonth.now();
        LocalDateTime startOfMonth = currentMonth.atDay(1).atStartOfDay();
        LocalDateTime endOfMonth = currentMonth.atEndOfMonth().atTime(23, 59, 59, 999999999);
        return analysisResultRepository.countByUserIdAndCreatedAtBetween(userId, startOfMonth, endOfMonth);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean isPremium(Long userId) {
        if (userId == null) {
            return false;
        }

        return subscriptionRepository.findFirstByUserIdOrderByCreatedAtDesc(userId)
                .map(sub -> {
                    if (sub.getPlanType() != PlanType.PREMIUM) {
                        return false;
                    }
                    if (sub.getStatus() != SubscriptionStatus.ACTIVE) {
                        return false;
                    }
                    if (sub.getEndDate() != null && sub.getEndDate().isBefore(LocalDateTime.now())) {
                        log.debug("Subscription for user ID {} has expired on {}", userId, sub.getEndDate());
                        return false;
                    }
                    return true;
                })
                .orElse(false);
    }

    @Override
    @Transactional(readOnly = true)
    public void requirePremium(Long userId) {
        if (!isPremium(userId)) {
            log.warn("Premium access denied for user ID {}", userId);
            throw new PremiumFeatureRequiredException("This feature requires a Premium subscription.");
        }
    }

    @Override
    @Transactional(readOnly = true)
    public PremiumFeaturesResponse getCurrentUserFeatures() {
        Long currentUserId = securityUtil.getCurrentUserId();
        if (currentUserId == null) {
            throw new AccessDeniedException("User must be authenticated to retrieve feature access.");
        }

        boolean premium = isPremium(currentUserId);
        String planType = premium ? PlanType.PREMIUM.name() : PlanType.FREE.name();

        PremiumFeaturesResponse resp = new PremiumFeaturesResponse(planType, premium);

        // Implemented Features:
        resp.addFeature("unlimitedAnalysis", premium, true,
                "Unlimited Resume-JD matching analyses per calendar month");
        resp.addFeature("detailedPdfReport", premium, true,
                "Download comprehensive analysis report in PDF format");
        resp.addFeature("detailedAnalysis", premium, true,
                "Detailed match analysis breakdown and complete historical record access");

        // Future Features (available in plan, but not yet implemented):
        resp.addFeature("aiResumeImprovement", premium, false,
                "AI-powered contextual resume optimization recommendations");
        resp.addFeature("resumeTailoring", premium, false,
                "Intelligent resume tailoring to specific job descriptions");
        resp.addFeature("coverLetterGenerator", premium, false,
                "Automated personalized cover letter generation");
        resp.addFeature("interviewQuestionGenerator", premium, false,
                "AI-generated interview questions and model answers based on JD gaps");

        return resp;
    }
}
