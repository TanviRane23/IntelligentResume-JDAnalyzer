package com.example.intelligentresume.dto;

import java.time.LocalDateTime;

public class SkillGapResponse {

    private Long id;
    private Long analysisId;
    private Long skillId;
    private String skillName;
    private String category;
    private String gapType;
    private String importance;
    private String requirementType;
    private LocalDateTime createdAt;

    public SkillGapResponse() {
    }

    public SkillGapResponse(Long id, Long analysisId, Long skillId, String skillName, String gapType, String importance, LocalDateTime createdAt) {
        this.id = id;
        this.analysisId = analysisId;
        this.skillId = skillId;
        this.skillName = skillName;
        this.gapType = gapType;
        this.importance = importance;
        this.createdAt = createdAt;
    }

    public SkillGapResponse(Long id, Long analysisId, Long skillId, String skillName, String category, String gapType, String importance, String requirementType, LocalDateTime createdAt) {
        this.id = id;
        this.analysisId = analysisId;
        this.skillId = skillId;
        this.skillName = skillName;
        this.category = category;
        this.gapType = gapType;
        this.importance = importance;
        this.requirementType = requirementType;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getAnalysisId() {
        return analysisId;
    }

    public void setAnalysisId(Long analysisId) {
        this.analysisId = analysisId;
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

    public String getGapType() {
        return gapType;
    }

    public void setGapType(String gapType) {
        this.gapType = gapType;
    }

    public String getImportance() {
        return importance;
    }

    public void setImportance(String importance) {
        this.importance = importance;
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

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
