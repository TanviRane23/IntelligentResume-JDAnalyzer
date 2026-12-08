package com.example.intelligentresume.dto;

import java.util.ArrayList;
import java.util.List;

public class ResumeDetailResponse {

    private ResumeResponse resume;
    private List<SkillResponse> skills = new ArrayList<>();
    private List<EducationResponse> education = new ArrayList<>();
    private List<ExperienceResponse> experience = new ArrayList<>();
    private List<ProjectResponse> projects = new ArrayList<>();
    private List<CertificationResponse> certifications = new ArrayList<>();

    public ResumeDetailResponse() {
    }

    public ResumeDetailResponse(
            ResumeResponse resume,
            List<SkillResponse> skills,
            List<EducationResponse> education,
            List<ExperienceResponse> experience,
            List<ProjectResponse> projects,
            List<CertificationResponse> certifications) {
        this.resume = resume;
        this.skills = skills != null ? skills : new ArrayList<>();
        this.education = education != null ? education : new ArrayList<>();
        this.experience = experience != null ? experience : new ArrayList<>();
        this.projects = projects != null ? projects : new ArrayList<>();
        this.certifications = certifications != null ? certifications : new ArrayList<>();
    }

    public ResumeResponse getResume() {
        return resume;
    }

    public void setResume(ResumeResponse resume) {
        this.resume = resume;
    }

    public List<SkillResponse> getSkills() {
        return skills;
    }

    public void setSkills(List<SkillResponse> skills) {
        this.skills = skills;
    }

    public List<EducationResponse> getEducation() {
        return education;
    }

    public void setEducation(List<EducationResponse> education) {
        this.education = education;
    }

    public List<ExperienceResponse> getExperience() {
        return experience;
    }

    public void setExperience(List<ExperienceResponse> experience) {
        this.experience = experience;
    }

    public List<ProjectResponse> getProjects() {
        return projects;
    }

    public void setProjects(List<ProjectResponse> projects) {
        this.projects = projects;
    }

    public List<CertificationResponse> getCertifications() {
        return certifications;
    }

    public void setCertifications(List<CertificationResponse> certifications) {
        this.certifications = certifications;
    }
}
