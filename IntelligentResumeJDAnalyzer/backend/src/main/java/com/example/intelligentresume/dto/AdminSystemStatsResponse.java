package com.example.intelligentresume.dto;

import java.math.BigDecimal;
import java.util.Map;

public class AdminSystemStatsResponse {

    private long totalUsers;
    private long activeUsers;
    private long inactiveUsers;
    private long totalResumes;
    private long totalJobDescriptions;
    private long totalAnalyses;
    private long totalSkills;
    private BigDecimal averageMatchScore;
    private Map<String, Long> usersByRole;
    private String systemStatus;

    public AdminSystemStatsResponse() {
    }

    public AdminSystemStatsResponse(long totalUsers, long activeUsers, long inactiveUsers,
                                    long totalResumes, long totalJobDescriptions, long totalAnalyses,
                                    long totalSkills, BigDecimal averageMatchScore,
                                    Map<String, Long> usersByRole, String systemStatus) {
        this.totalUsers = totalUsers;
        this.activeUsers = activeUsers;
        this.inactiveUsers = inactiveUsers;
        this.totalResumes = totalResumes;
        this.totalJobDescriptions = totalJobDescriptions;
        this.totalAnalyses = totalAnalyses;
        this.totalSkills = totalSkills;
        this.averageMatchScore = averageMatchScore;
        this.usersByRole = usersByRole;
        this.systemStatus = systemStatus;
    }

    public long getTotalUsers() {
        return totalUsers;
    }

    public void setTotalUsers(long totalUsers) {
        this.totalUsers = totalUsers;
    }

    public long getActiveUsers() {
        return activeUsers;
    }

    public void setActiveUsers(long activeUsers) {
        this.activeUsers = activeUsers;
    }

    public long getInactiveUsers() {
        return inactiveUsers;
    }

    public void setInactiveUsers(long inactiveUsers) {
        this.inactiveUsers = inactiveUsers;
    }

    public long getTotalResumes() {
        return totalResumes;
    }

    public void setTotalResumes(long totalResumes) {
        this.totalResumes = totalResumes;
    }

    public long getTotalJobDescriptions() {
        return totalJobDescriptions;
    }

    public void setTotalJobDescriptions(long totalJobDescriptions) {
        this.totalJobDescriptions = totalJobDescriptions;
    }

    public long getTotalAnalyses() {
        return totalAnalyses;
    }

    public void setTotalAnalyses(long totalAnalyses) {
        this.totalAnalyses = totalAnalyses;
    }

    public long getTotalSkills() {
        return totalSkills;
    }

    public void setTotalSkills(long totalSkills) {
        this.totalSkills = totalSkills;
    }

    public BigDecimal getAverageMatchScore() {
        return averageMatchScore;
    }

    public void setAverageMatchScore(BigDecimal averageMatchScore) {
        this.averageMatchScore = averageMatchScore;
    }

    public Map<String, Long> getUsersByRole() {
        return usersByRole;
    }

    public void setUsersByRole(Map<String, Long> usersByRole) {
        this.usersByRole = usersByRole;
    }

    public String getSystemStatus() {
        return systemStatus;
    }

    public void setSystemStatus(String systemStatus) {
        this.systemStatus = systemStatus;
    }
}
