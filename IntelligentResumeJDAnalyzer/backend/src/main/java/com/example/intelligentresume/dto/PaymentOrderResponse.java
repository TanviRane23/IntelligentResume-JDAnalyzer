package com.example.intelligentresume.dto;

public class PaymentOrderResponse {

    private String orderId;
    private Integer amount; // in paise (e.g. 19900 for Rs.199)
    private String currency;
    private String keyId; // Razorpay public key for checkout frontend
    private String planType;
    private String planName;
    private String userFullName;
    private String userEmail;
    private String userPhone;

    public PaymentOrderResponse() {
    }

    public PaymentOrderResponse(String orderId, Integer amount, String currency, String keyId,
                                String planType, String planName,
                                String userFullName, String userEmail, String userPhone) {
        this.orderId = orderId;
        this.amount = amount;
        this.currency = currency;
        this.keyId = keyId;
        this.planType = planType;
        this.planName = planName;
        this.userFullName = userFullName;
        this.userEmail = userEmail;
        this.userPhone = userPhone;
    }

    public String getOrderId() {
        return orderId;
    }

    public void setOrderId(String orderId) {
        this.orderId = orderId;
    }

    public Integer getAmount() {
        return amount;
    }

    public void setAmount(Integer amount) {
        this.amount = amount;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public String getKeyId() {
        return keyId;
    }

    public void setKeyId(String keyId) {
        this.keyId = keyId;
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

    public String getUserFullName() {
        return userFullName;
    }

    public void setUserFullName(String userFullName) {
        this.userFullName = userFullName;
    }

    public String getUserEmail() {
        return userEmail;
    }

    public void setUserEmail(String userEmail) {
        this.userEmail = userEmail;
    }

    public String getUserPhone() {
        return userPhone;
    }

    public void setUserPhone(String userPhone) {
        this.userPhone = userPhone;
    }
}
