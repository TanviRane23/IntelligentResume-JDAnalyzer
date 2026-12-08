package com.example.intelligentresume.dto;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

public class JobDescriptionResponse {

    private Long id;
    private Long userId;
    private String jobTitle;
    private String company;
    private String description;
    private String educationRequirement;
    private String experienceRequirement;
    private String responsibilities;
    private String qualifications;
    private String sourceType;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<JobRequiredSkillResponse> requiredSkills = new ArrayList<>();

    public JobDescriptionResponse() {
    }

    public JobDescriptionResponse(Long id, Long userId, String jobTitle, String company, String description, String educationRequirement, String experienceRequirement, String responsibilities, String qualifications, String sourceType, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.userId = userId;
        this.jobTitle = jobTitle;
        this.company = company;
        this.description = description;
        this.educationRequirement = educationRequirement;
        this.experienceRequirement = experienceRequirement;
        this.responsibilities = responsibilities;
        this.qualifications = qualifications;
        this.sourceType = sourceType;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.requiredSkills = new ArrayList<>();
    }

    public JobDescriptionResponse(Long id, Long userId, String jobTitle, String company, String description, String educationRequirement, String experienceRequirement, String responsibilities, String qualifications, String sourceType, LocalDateTime createdAt, LocalDateTime updatedAt, List<JobRequiredSkillResponse> requiredSkills) {
        this.id = id;
        this.userId = userId;
        this.jobTitle = jobTitle;
        this.company = company;
        this.description = description;
        this.educationRequirement = educationRequirement;
        this.experienceRequirement = experienceRequirement;
        this.responsibilities = responsibilities;
        this.qualifications = qualifications;
        this.sourceType = sourceType;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
        this.requiredSkills = requiredSkills != null ? requiredSkills : new ArrayList<>();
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

    public String getJobTitle() {
        return jobTitle;
    }

    public void setJobTitle(String jobTitle) {
        this.jobTitle = jobTitle;
    }

    public String getCompany() {
        return company;
    }

    public void setCompany(String company) {
        this.company = company;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getEducationRequirement() {
        return educationRequirement;
    }

    public void setEducationRequirement(String educationRequirement) {
        this.educationRequirement = educationRequirement;
    }

    public String getExperienceRequirement() {
        return experienceRequirement;
    }

    public void setExperienceRequirement(String experienceRequirement) {
        this.experienceRequirement = experienceRequirement;
    }

    public String getResponsibilities() {
        return responsibilities;
    }

    public void setResponsibilities(String responsibilities) {
        this.responsibilities = responsibilities;
    }

    public String getQualifications() {
        return qualifications;
    }

    public void setQualifications(String qualifications) {
        this.qualifications = qualifications;
    }

    public String getSourceType() {
        return sourceType;
    }

    public void setSourceType(String sourceType) {
        this.sourceType = sourceType;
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

    public List<JobRequiredSkillResponse> getRequiredSkills() {
        return requiredSkills;
    }

    public void setRequiredSkills(List<JobRequiredSkillResponse> requiredSkills) {
        this.requiredSkills = requiredSkills != null ? requiredSkills : new ArrayList<>();
    }
}
