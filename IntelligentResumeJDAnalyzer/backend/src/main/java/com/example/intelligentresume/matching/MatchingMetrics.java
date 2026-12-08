package com.example.intelligentresume.matching;

import com.example.intelligentresume.entity.Skill;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * Encapsulates computed matching metrics between a Resume and a Job Description.
 */
public class MatchingMetrics {

    private BigDecimal overallMatch = BigDecimal.ZERO;
    private BigDecimal skillMatch = BigDecimal.ZERO;
    private BigDecimal keywordMatch = BigDecimal.ZERO;
    private BigDecimal experienceMatch = BigDecimal.ZERO;
    private BigDecimal educationMatch = BigDecimal.ZERO;
    private BigDecimal contentSimilarity = BigDecimal.ZERO;

    // Tracked skills for analysis and Phase 10
    private List<Skill> matchedRequiredSkills = new ArrayList<>();
    private List<Skill> matchedPreferredSkills = new ArrayList<>();
    private List<Skill> missingRequiredSkills = new ArrayList<>();
    private List<Skill> missingPreferredSkills = new ArrayList<>();

    // Tracked keywords
    private Set<String> matchedKeywords;
    private int totalJdKeywords;

    public MatchingMetrics() {
    }

    public MatchingMetrics(
            BigDecimal overallMatch,
            BigDecimal skillMatch,
            BigDecimal keywordMatch,
            BigDecimal experienceMatch,
            BigDecimal educationMatch,
            BigDecimal contentSimilarity) {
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

    public List<Skill> getMatchedRequiredSkills() {
        return matchedRequiredSkills;
    }

    public void setMatchedRequiredSkills(List<Skill> matchedRequiredSkills) {
        this.matchedRequiredSkills = matchedRequiredSkills;
    }

    public List<Skill> getMatchedPreferredSkills() {
        return matchedPreferredSkills;
    }

    public void setMatchedPreferredSkills(List<Skill> matchedPreferredSkills) {
        this.matchedPreferredSkills = matchedPreferredSkills;
    }

    public List<Skill> getMissingRequiredSkills() {
        return missingRequiredSkills;
    }

    public void setMissingRequiredSkills(List<Skill> missingRequiredSkills) {
        this.missingRequiredSkills = missingRequiredSkills;
    }

    public List<Skill> getMissingPreferredSkills() {
        return missingPreferredSkills;
    }

    public void setMissingPreferredSkills(List<Skill> missingPreferredSkills) {
        this.missingPreferredSkills = missingPreferredSkills;
    }

    public Set<String> getMatchedKeywords() {
        return matchedKeywords;
    }

    public void setMatchedKeywords(Set<String> matchedKeywords) {
        this.matchedKeywords = matchedKeywords;
    }

    public int getTotalJdKeywords() {
        return totalJdKeywords;
    }

    public void setTotalJdKeywords(int totalJdKeywords) {
        this.totalJdKeywords = totalJdKeywords;
    }
}
