package com.example.intelligentresume.dto;

import java.util.ArrayList;
import java.util.List;

public class SkillGapAnalysisResponse {

    private Long analysisId;
    private List<SkillGapResponse> matchedSkills = new ArrayList<>();
    private List<SkillGapResponse> missingSkills = new ArrayList<>();
    private List<SkillGapResponse> recommendedSkills = new ArrayList<>();
    private int totalMatched;
    private int totalMissing;
    private int totalRecommended;
    private int totalSkillsAnalyzed;

    public SkillGapAnalysisResponse() {
    }

    public SkillGapAnalysisResponse(Long analysisId, List<SkillGapResponse> matchedSkills, List<SkillGapResponse> missingSkills, List<SkillGapResponse> recommendedSkills) {
        this.analysisId = analysisId;
        this.matchedSkills = matchedSkills != null ? matchedSkills : new ArrayList<>();
        this.missingSkills = missingSkills != null ? missingSkills : new ArrayList<>();
        this.recommendedSkills = recommendedSkills != null ? recommendedSkills : new ArrayList<>();
        this.totalMatched = this.matchedSkills.size();
        this.totalMissing = this.missingSkills.size();
        this.totalRecommended = this.recommendedSkills.size();
        this.totalSkillsAnalyzed = this.totalMatched + this.totalMissing + this.totalRecommended;
    }

    public Long getAnalysisId() {
        return analysisId;
    }

    public void setAnalysisId(Long analysisId) {
        this.analysisId = analysisId;
    }

    public List<SkillGapResponse> getMatchedSkills() {
        return matchedSkills;
    }

    public void setMatchedSkills(List<SkillGapResponse> matchedSkills) {
        this.matchedSkills = matchedSkills;
        this.totalMatched = matchedSkills != null ? matchedSkills.size() : 0;
        recalculateTotal();
    }

    public List<SkillGapResponse> getMissingSkills() {
        return missingSkills;
    }

    public void setMissingSkills(List<SkillGapResponse> missingSkills) {
        this.missingSkills = missingSkills;
        this.totalMissing = missingSkills != null ? missingSkills.size() : 0;
        recalculateTotal();
    }

    public List<SkillGapResponse> getRecommendedSkills() {
        return recommendedSkills;
    }

    public void setRecommendedSkills(List<SkillGapResponse> recommendedSkills) {
        this.recommendedSkills = recommendedSkills;
        this.totalRecommended = recommendedSkills != null ? recommendedSkills.size() : 0;
        recalculateTotal();
    }

    public int getTotalMatched() {
        return totalMatched;
    }

    public void setTotalMatched(int totalMatched) {
        this.totalMatched = totalMatched;
    }

    public int getTotalMissing() {
        return totalMissing;
    }

    public void setTotalMissing(int totalMissing) {
        this.totalMissing = totalMissing;
    }

    public int getTotalRecommended() {
        return totalRecommended;
    }

    public void setTotalRecommended(int totalRecommended) {
        this.totalRecommended = totalRecommended;
    }

    public int getTotalSkillsAnalyzed() {
        return totalSkillsAnalyzed;
    }

    public void setTotalSkillsAnalyzed(int totalSkillsAnalyzed) {
        this.totalSkillsAnalyzed = totalSkillsAnalyzed;
    }

    private void recalculateTotal() {
        this.totalSkillsAnalyzed = this.totalMatched + this.totalMissing + this.totalRecommended;
    }
}
