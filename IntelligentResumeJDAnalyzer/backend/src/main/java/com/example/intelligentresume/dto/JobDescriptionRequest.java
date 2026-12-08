package com.example.intelligentresume.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class JobDescriptionRequest {

    @NotBlank(message = "Job title is required and cannot be empty")
    @Size(max = 200, message = "Job title cannot exceed 200 characters")
    private String jobTitle;

    @Size(max = 200, message = "Company name cannot exceed 200 characters")
    private String company;

    @NotBlank(message = "Job description is required and cannot be empty")
    private String description;

    private String educationRequirement;
    private String experienceRequirement;
    private String responsibilities;
    private String qualifications;

    public JobDescriptionRequest() {
    }

    public JobDescriptionRequest(String jobTitle, String company, String description) {
        this.jobTitle = jobTitle;
        this.company = company;
        this.description = description;
    }

    public JobDescriptionRequest(String jobTitle, String company, String description, String educationRequirement, String experienceRequirement, String responsibilities, String qualifications) {
        this.jobTitle = jobTitle;
        this.company = company;
        this.description = description;
        this.educationRequirement = educationRequirement;
        this.experienceRequirement = experienceRequirement;
        this.responsibilities = responsibilities;
        this.qualifications = qualifications;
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
}
