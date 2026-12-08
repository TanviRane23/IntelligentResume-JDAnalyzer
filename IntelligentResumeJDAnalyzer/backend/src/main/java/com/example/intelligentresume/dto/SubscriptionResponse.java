package com.example.intelligentresume.dto;

import com.example.intelligentresume.entity.PlanType;
import com.example.intelligentresume.entity.Subscription;

import java.time.LocalDateTime;

public class SubscriptionResponse {

    private Long id;
    private Long userId;
    private String planType;
    private String planName;
    private String status;
    private Integer price;
    private String currency;
    private Integer monthlyLimit;
    private Long analysesUsedThisMonth;
    private Long analysesRemaining;
    private boolean unlimitedAnalyses;
    private LocalDateTime startDate;
    private LocalDateTime endDate;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public SubscriptionResponse() {
    }

    public SubscriptionResponse(Long id, Long userId, String planType, String planName,
                                String status, Integer price, String currency,
                                Integer monthlyLimit, Long analysesUsedThisMonth,
                                Long analysesRemaining, boolean unlimitedAnalyses,
                                LocalDateTime startDate, LocalDateTime endDate,
                                LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.userId = userId;
        this.planType = planType;
        this.planName = planName;
        this.status = status;
        this.price = price;
        this.currency = currency;
        this.monthlyLimit = monthlyLimit;
        this.analysesUsedThisMonth = analysesUsedThisMonth;
        this.analysesRemaining = analysesRemaining;
        this.unlimitedAnalyses = unlimitedAnalyses;
        this.startDate = startDate;
        this.endDate = endDate;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public static SubscriptionResponse fromEntity(Subscription subscription) {
        return fromEntity(subscription, 0L);
    }

    public static SubscriptionResponse fromEntity(Subscription subscription, long analysesUsedThisMonth) {
        if (subscription == null) return null;
        PlanType plan = subscription.getPlanType();
        boolean unlimited = plan.isUnlimited();
        Integer monthlyLimit = unlimited ? null : plan.getMonthlyLimit();
        Long analysesRemaining = unlimited ? null : Math.max(0L, (long) plan.getMonthlyLimit() - analysesUsedThisMonth);

        return new SubscriptionResponse(
                subscription.getId(),
                subscription.getUser() != null ? subscription.getUser().getId() : null,
                plan.name(),
                plan.getDisplayName(),
                subscription.getStatus().name(),
                plan.getPrice(),
                "INR",
                monthlyLimit,
                analysesUsedThisMonth,
                analysesRemaining,
                unlimited,
                subscription.getStartDate(),
                subscription.getEndDate(),
                subscription.getCreatedAt(),
                subscription.getUpdatedAt()
        );
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getPlanType() {
        return planType;
    }

    public void setPlanType(String planType) {
        this.planType = planType;
    }

    public String getPlanName() {
        return planName;
    }

    public void setPlanName(String planName) {
        this.planName = planName;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Integer getPrice() {
        return price;
    }

    public void setPrice(Integer price) {
        this.price = price;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public Integer getMonthlyLimit() {
        return monthlyLimit;
    }

    public void setMonthlyLimit(Integer monthlyLimit) {
        this.monthlyLimit = monthlyLimit;
    }

    public Long getAnalysesUsedThisMonth() {
        return analysesUsedThisMonth;
    }

    public void setAnalysesUsedThisMonth(Long analysesUsedThisMonth) {
        this.analysesUsedThisMonth = analysesUsedThisMonth;
    }

    public Long getAnalysesRemaining() {
        return analysesRemaining;
    }

    public void setAnalysesRemaining(Long analysesRemaining) {
        this.analysesRemaining = analysesRemaining;
    }

    public boolean isUnlimitedAnalyses() {
        return unlimitedAnalyses;
    }

    public void setUnlimitedAnalyses(boolean unlimitedAnalyses) {
        this.unlimitedAnalyses = unlimitedAnalyses;
    }

    public LocalDateTime getStartDate() {
        return startDate;
    }

    public void setStartDate(LocalDateTime startDate) {
        this.startDate = startDate;
    }

    public LocalDateTime getEndDate() {
        return endDate;
    }

    public void setEndDate(LocalDateTime endDate) {
        this.endDate = endDate;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
