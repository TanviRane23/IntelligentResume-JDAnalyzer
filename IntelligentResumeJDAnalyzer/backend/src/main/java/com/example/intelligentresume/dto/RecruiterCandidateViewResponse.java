package com.example.intelligentresume.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Clean candidate view DTO for recruiters.
 * Exposes only authorized candidate matching insights without exposing private credentials.
 */
public class RecruiterCandidateViewResponse {

    private Long analysisId;
    private Long candidateId;
    private String candidateName;
    private String candidateEmail;
    private Long resumeId;
    private String resumeFileName;
    private Long jobDescriptionId;
    private String jobTitle;
    private String company;
    private BigDecimal overallMatch;
    private BigDecimal skillMatch;
    private BigDecimal experienceMatch;
    private BigDecimal educationMatch;
    private LocalDateTime analyzedAt;

    public RecruiterCandidateViewResponse() {
    }

    public RecruiterCandidateViewResponse(Long analysisId, Long candidateId, String candidateName,
                                          String candidateEmail, Long resumeId, String resumeFileName,
                                          Long jobDescriptionId, String jobTitle, String company,
                                          BigDecimal overallMatch, BigDecimal skillMatch,
                                          BigDecimal experienceMatch, BigDecimal educationMatch,
                                          LocalDateTime analyzedAt) {
        this.analysisId = analysisId;
        this.candidateId = candidateId;
        this.candidateName = candidateName;
        this.candidateEmail = candidateEmail;
        this.resumeId = resumeId;
        this.resumeFileName = resumeFileName;
        this.jobDescriptionId = jobDescriptionId;
        this.jobTitle = jobTitle;
        this.company = company;
        this.overallMatch = overallMatch;
        this.skillMatch = skillMatch;
        this.experienceMatch = experienceMatch;
        this.educationMatch = educationMatch;
        this.analyzedAt = analyzedAt;
    }

    public Long getAnalysisId() {
        return analysisId;
    }

    public void setAnalysisId(Long analysisId) {
        this.analysisId = analysisId;
    }

    public Long getCandidateId() {
        return candidateId;
    }

    public void setCandidateId(Long candidateId) {
        this.candidateId = candidateId;
    }

    public String getCandidateName() {
        return candidateName;
    }

    public void setCandidateName(String candidateName) {
        this.candidateName = candidateName;
    }

    public String getCandidateEmail() {
        return candidateEmail;
    }

    public void setCandidateEmail(String candidateEmail) {
        this.candidateEmail = candidateEmail;
    }

    public Long getResumeId() {
        return resumeId;
    }

    public void setResumeId(Long resumeId) {
        this.resumeId = resumeId;
    }

    public String getResumeFileName() {
        return resumeFileName;
    }

    public void setResumeFileName(String resumeFileName) {
        this.resumeFileName = resumeFileName;
    }

    public Long getJobDescriptionId() {
        return jobDescriptionId;
    }

    public void setJobDescriptionId(Long jobDescriptionId) {
        this.jobDescriptionId = jobDescriptionId;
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

    public LocalDateTime getAnalyzedAt() {
        return analyzedAt;
    }

    public void setAnalyzedAt(LocalDateTime analyzedAt) {
        this.analyzedAt = analyzedAt;
    }
}
