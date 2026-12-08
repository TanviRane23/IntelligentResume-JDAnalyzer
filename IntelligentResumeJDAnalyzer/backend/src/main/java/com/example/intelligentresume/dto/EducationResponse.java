package com.example.intelligentresume.dto;

import java.time.LocalDateTime;

public class EducationResponse {

    private Long id;
    private Long resumeId;
    private String degree;
    private String fieldOfStudy;
    private String institution;
    private String university;
    private Integer graduationYear;
    private String description;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;

    public EducationResponse() {
    }

    public EducationResponse(Long id, Long resumeId, String degree, String fieldOfStudy, String institution, String university, Integer graduationYear, String description, LocalDateTime createdAt, LocalDateTime updatedAt) {
        this.id = id;
        this.resumeId = resumeId;
        this.degree = degree;
        this.fieldOfStudy = fieldOfStudy;
        this.institution = institution;
        this.university = university;
        this.graduationYear = graduationYear;
        this.description = description;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getResumeId() {
        return resumeId;
    }

    public void setResumeId(Long resumeId) {
        this.resumeId = resumeId;
    }

    public String getDegree() {
        return degree;
    }

    public void setDegree(String degree) {
        this.degree = degree;
    }

    public String getFieldOfStudy() {
        return fieldOfStudy;
    }

    public void setFieldOfStudy(String fieldOfStudy) {
        this.fieldOfStudy = fieldOfStudy;
    }

    public String getInstitution() {
        return institution;
    }

    public void setInstitution(String institution) {
        this.institution = institution;
    }

    public String getUniversity() {
        return university;
    }

    public void setUniversity(String university) {
        this.university = university;
    }

    public Integer getGraduationYear() {
        return graduationYear;
    }

    public void setGraduationYear(Integer graduationYear) {
        this.graduationYear = graduationYear;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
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
}
