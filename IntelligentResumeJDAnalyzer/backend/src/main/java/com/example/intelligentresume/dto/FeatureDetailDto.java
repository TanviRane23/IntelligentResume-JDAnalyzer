package com.example.intelligentresume.dto;

public class FeatureDetailDto {

    private String name;
    private boolean availableInPlan;
    private boolean implemented;
    private String description;

    public FeatureDetailDto() {
    }

    public FeatureDetailDto(String name, boolean availableInPlan, boolean implemented, String description) {
        this.name = name;
        this.availableInPlan = availableInPlan;
        this.implemented = implemented;
        this.description = description;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public boolean isAvailableInPlan() {
        return availableInPlan;
    }

    public void setAvailableInPlan(boolean availableInPlan) {
        this.availableInPlan = availableInPlan;
    }

    public boolean isImplemented() {
        return implemented;
    }

    public void setImplemented(boolean implemented) {
        this.implemented = implemented;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
