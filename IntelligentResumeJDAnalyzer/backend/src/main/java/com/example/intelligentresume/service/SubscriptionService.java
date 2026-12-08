package com.example.intelligentresume.service;

import com.example.intelligentresume.dto.SubscriptionResponse;
import com.example.intelligentresume.entity.Subscription;
import com.example.intelligentresume.entity.User;

public interface SubscriptionService {

    /**
     * Retrieve the subscription details for the currently authenticated user.
     * Safely handles existing users who do not yet have a subscription by auto-initializing FREE plan.
     */
    SubscriptionResponse getCurrentUserSubscription();

    /**
     * Retrieve the subscription details for a specific user ID.
     */
    SubscriptionResponse getSubscriptionByUserId(Long userId);

    /**
     * Create and persist a default FREE subscription for a new or existing user.
     */
    Subscription createDefaultFreeSubscription(User user);

    /**
     * Get existing subscription or create a default FREE subscription if none exists.
     */
    Subscription getOrCreateUserSubscription(User user);

    /**
     * Check if the specified user is allowed to perform a new analysis under their subscription quota.
     * Throws SubscriptionLimitExceededException if a FREE user has reached their monthly limit of 3.
     * If user is PREMIUM, allows unlimited analyses.
     */
    void checkAnalysisQuota(Long userId);

    /**
     * Get the count of successfully persisted analyses performed by the user in the current calendar month.
     */
    long getMonthlyAnalysesUsage(Long userId);

    /**
     * Determine if a user currently has an ACTIVE, non-expired PREMIUM subscription.
     */
    boolean isPremium(Long userId);

    /**
     * Require the specified user to hold an active, non-expired PREMIUM subscription.
     * Throws PremiumFeatureRequiredException if not Premium.
     */
    void requirePremium(Long userId);

    /**
     * Retrieve the feature access matrix and metadata for the currently authenticated user.
     */
    com.example.intelligentresume.dto.PremiumFeaturesResponse getCurrentUserFeatures();
}
