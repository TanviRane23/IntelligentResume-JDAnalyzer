package com.example.intelligentresume.dto;

public class JobRequiredSkillResponse {

    private Long skillId;
    private String skillName;
    private String category;
    private String requirementType; // "REQUIRED" or "PREFERRED"

    public JobRequiredSkillResponse() {
    }

    public JobRequiredSkillResponse(Long skillId, String skillName, String category, String requirementType) {
        this.skillId = skillId;
        this.skillName = skillName;
        this.category = category;
        this.requirementType = requirementType;
    }

    public Long getSkillId() {
        return skillId;
    }

    public void setSkillId(Long skillId) {
        this.skillId = skillId;
    }

    public String getSkillName() {
        return skillName;
    }

    public void setSkillName(String skillName) {
        this.skillName = skillName;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getRequirementType() {
        return requirementType;
    }

    public void setRequirementType(String requirementType) {
        this.requirementType = requirementType;
    }
}
