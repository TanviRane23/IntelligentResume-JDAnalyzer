package com.example.intelligentresume.entity;

public enum PlanType {
    FREE(0, 3, "Free Plan"),
    PREMIUM(199, -1, "Premium Plan");

    private final int price;
    private final int monthlyLimit; // -1 denotes unlimited
    private final String displayName;

    PlanType(int price, int monthlyLimit, String displayName) {
        this.price = price;
        this.monthlyLimit = monthlyLimit;
        this.displayName = displayName;
    }

    public int getPrice() {
        return price;
    }

    public int getMonthlyLimit() {
        return monthlyLimit;
    }

    public String getDisplayName() {
        return displayName;
    }

    public boolean isUnlimited() {
        return monthlyLimit < 0;
    }
}
