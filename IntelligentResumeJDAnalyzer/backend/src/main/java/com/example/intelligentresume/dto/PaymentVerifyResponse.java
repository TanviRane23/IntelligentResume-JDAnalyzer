package com.example.intelligentresume.dto;

public class PaymentVerifyResponse {

    private String paymentId;
    private String orderId;
    private String status;
    private String planType;
    private SubscriptionResponse subscription;

    public PaymentVerifyResponse() {
    }

    public PaymentVerifyResponse(String paymentId, String orderId, String status, String planType, SubscriptionResponse subscription) {
        this.paymentId = paymentId;
        this.orderId = orderId;
        this.status = status;
        this.planType = planType;
        this.subscription = subscription;
    }

    public String getPaymentId() {
        return paymentId;
    }

    public void setPaymentId(String paymentId) {
        this.paymentId = paymentId;
    }

    public String getOrderId() {
        return orderId;
    }

    public void setOrderId(String orderId) {
        this.orderId = orderId;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getPlanType() {
        return planType;
    }

    public void setPlanType(String planType) {
        this.planType = planType;
    }

    public SubscriptionResponse getSubscription() {
        return subscription;
    }

    public void setSubscription(SubscriptionResponse subscription) {
        this.subscription = subscription;
    }
}
