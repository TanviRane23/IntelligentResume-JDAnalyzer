package com.example.intelligentresume.dto;

import java.math.BigDecimal;

public class RecruiterDashboardStats {

    private long activeJobPostings;
    private long totalCandidatesScreened;
    private long highMatchCandidates;
    private BigDecimal averageMatchScore;

    public RecruiterDashboardStats() {
    }

    public RecruiterDashboardStats(long activeJobPostings, long totalCandidatesScreened,
                                   long highMatchCandidates, BigDecimal averageMatchScore) {
        this.activeJobPostings = activeJobPostings;
        this.totalCandidatesScreened = totalCandidatesScreened;
        this.highMatchCandidates = highMatchCandidates;
        this.averageMatchScore = averageMatchScore;
    }

    public long getActiveJobPostings() {
        return activeJobPostings;
    }

    public void setActiveJobPostings(long activeJobPostings) {
        this.activeJobPostings = activeJobPostings;
    }

    public long getTotalCandidatesScreened() {
        return totalCandidatesScreened;
    }

    public void setTotalCandidatesScreened(long totalCandidatesScreened) {
        this.totalCandidatesScreened = totalCandidatesScreened;
    }

    public long getHighMatchCandidates() {
        return highMatchCandidates;
    }

    public void setHighMatchCandidates(long highMatchCandidates) {
        this.highMatchCandidates = highMatchCandidates;
    }

    public BigDecimal getAverageMatchScore() {
        return averageMatchScore;
    }

    public void setAverageMatchScore(BigDecimal averageMatchScore) {
        this.averageMatchScore = averageMatchScore;
    }
}
