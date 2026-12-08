package com.example.intelligentresume.dto;

import java.math.BigDecimal;

public class MatchMetricsDto {

    private BigDecimal overallMatch;
    private BigDecimal skillMatch;
    private BigDecimal keywordMatch;
    private BigDecimal experienceMatch;
    private BigDecimal educationMatch;
    private BigDecimal contentSimilarity;

    public MatchMetricsDto() {
    }

    public MatchMetricsDto(BigDecimal overallMatch, BigDecimal skillMatch, BigDecimal keywordMatch, BigDecimal experienceMatch, BigDecimal educationMatch, BigDecimal contentSimilarity) {
        this.overallMatch = overallMatch;
        this.skillMatch = skillMatch;
        this.keywordMatch = keywordMatch;
        this.experienceMatch = experienceMatch;
        this.educationMatch = educationMatch;
        this.contentSimilarity = contentSimilarity;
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
}
