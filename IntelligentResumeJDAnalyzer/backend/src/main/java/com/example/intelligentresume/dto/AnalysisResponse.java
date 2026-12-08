package com.example.intelligentresume.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class AnalysisResponse {

    private Long id;
    private Long userId;
    private Long resumeId;
    private Long jobDescriptionId;
    private BigDecimal overallMatch;
    private BigDecimal skillMatch;
    private BigDecimal keywordMatch;
    private BigDecimal experienceMatch;
    private BigDecimal educationMatch;
    private BigDecimal contentSimilarity;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    // Clean DTO representations (Phase 12)
    private ResumeResponse resume;
    private JobDescriptionResponse jobDescription;
    private MatchMetricsDto matchMetrics;
    private SkillGapAnalysisResponse skillGaps;
    private java.util.List<RecommendationResponse> recommendations = new java.util.ArrayList<>();

    public AnalysisResponse() {
    }

    public AnalysisResponse(Long id, Long userId, Long resumeId, Long jobDescriptionId, BigDecimal overallMatch, BigDecimal skillMatch, BigDecimal keywordMatch, BigDecimal experienceMatch, BigDecimal educationMatch, BigDecimal contentSimilarity, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.userId = userId;
        this.resumeId = resumeId;
        this.jobDescriptionId = jobDescriptionId;
        this.overallMatch = overallMatch;
        this.skillMatch = skillMatch;
        this.keywordMatch = keywordMatch;
        this.experienceMatch = experienceMatch;
        this.educationMatch = educationMatch;
        this.contentSimilarity = contentSimilarity;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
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

    public Long getResumeId() {
        return resumeId;
    }

    public void setResumeId(Long resumeId) {
        this.resumeId = resumeId;
    }

    public Long getJobDescriptionId() {
        return jobDescriptionId;
    }

    public void setJobDescriptionId(Long jobDescriptionId) {
        this.jobDescriptionId = jobDescriptionId;
    }

    public BigDecimal getOverallMatch() {
        return overallMatch;
    }

    public void setOverallMatch(BigDecimal overallMatch) {
        this.overallMatch = overallMatch;
    }

    public BigDecimal getSkillMatch() {
        return skillMatch;
    }

    public void setSkillMatch(BigDecimal skillMatch) {
        this.skillMatch = skillMatch;
    }

    public BigDecimal getKeywordMatch() {
        return keywordMatch;
    }

    public void setKeywordMatch(BigDecimal keywordMatch) {
        this.keywordMatch = keywordMatch;
    }

    public BigDecimal getExperienceMatch() {
        return experienceMatch;
    }

    public void setExperienceMatch(BigDecimal experienceMatch) {
        this.experienceMatch = experienceMatch;
    }

    public BigDecimal getEducationMatch() {
        return educationMatch;
    }

    public void setEducationMatch(BigDecimal educationMatch) {
        this.educationMatch = educationMatch;
    }

    public BigDecimal getContentSimilarity() {
        return contentSimilarity;
    }

    public void setContentSimilarity(BigDecimal contentSimilarity) {
        this.contentSimilarity = contentSimilarity;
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

    public ResumeResponse getResume() {
        return resume;
    }

    public void setResume(ResumeResponse resume) {
        this.resume = resume;
    }

    public JobDescriptionResponse getJobDescription() {
        return jobDescription;
    }

    public void setJobDescription(JobDescriptionResponse jobDescription) {
        this.jobDescription = jobDescription;
    }

    public MatchMetricsDto getMatchMetrics() {
        return matchMetrics;
    }

    public void setMatchMetrics(MatchMetricsDto matchMetrics) {
        this.matchMetrics = matchMetrics;
    }

    public SkillGapAnalysisResponse getSkillGaps() {
        return skillGaps;
    }

    public void setSkillGaps(SkillGapAnalysisResponse skillGaps) {
        this.skillGaps = skillGaps;
    }

    public java.util.List<RecommendationResponse> getRecommendations() {
        return recommendations;
    }

    public void setRecommendations(java.util.List<RecommendationResponse> recommendations) {
        this.recommendations = recommendations;
    }
}
