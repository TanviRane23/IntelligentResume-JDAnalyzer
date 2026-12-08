package com.example.intelligentresume.dto;

import java.util.LinkedHashMap;
import java.util.Map;

public class PremiumFeaturesResponse {

    private String planType;
    private boolean premium;
    private Map<String, Boolean> features = new LinkedHashMap<>();
    private Map<String, FeatureDetailDto> featureMatrix = new LinkedHashMap<>();

    public PremiumFeaturesResponse() {
    }

    public PremiumFeaturesResponse(String planType, boolean premium) {
        this.planType = planType;
        this.premium = premium;
    }

    public String getPlanType() {
        return planType;
    }

    public void setPlanType(String planType) {
        this.planType = planType;
    }

    public boolean isPremium() {
        return premium;
    }

    public void setPremium(boolean premium) {
        this.premium = premium;
    }

    public Map<String, Boolean> getFeatures() {
        return features;
    }

    public void setFeatures(Map<String, Boolean> features) {
        this.features = features;
    }

    public Map<String, FeatureDetailDto> getFeatureMatrix() {
        return featureMatrix;
    }

    public void setFeatureMatrix(Map<String, FeatureDetailDto> featureMatrix) {
        this.featureMatrix = featureMatrix;
    }

    public void addFeature(String key, boolean availableInPlan, boolean implemented, String description) {
        // Simple map indicates if the feature is actively available and implemented right now:
        this.features.put(key, availableInPlan && implemented);
        // Detailed matrix distinguishes availableInPlan from implemented:
        this.featureMatrix.put(key, new FeatureDetailDto(key, availableInPlan, implemented, description));
    }
}
