package com.example.intelligentresume.parser;

import com.example.intelligentresume.entity.*;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/**
 * Data container holding structured information extracted from a resume.
 */
public class ExtractedResumeData {

    private Set<Skill> skills = new HashSet<>();
    private List<Education> educationList = new ArrayList<>();
    private List<Experience> experienceList = new ArrayList<>();
    private List<Project> projectList = new ArrayList<>();
    private List<Certification> certificationList = new ArrayList<>();

    public ExtractedResumeData() {
    }

    public ExtractedResumeData(
            Set<Skill> skills,
            List<Education> educationList,
            List<Experience> experienceList,
            List<Project> projectList,
            List<Certification> certificationList) {
        this.skills = skills != null ? skills : new HashSet<>();
        this.educationList = educationList != null ? educationList : new ArrayList<>();
        this.experienceList = experienceList != null ? experienceList : new ArrayList<>();
        this.projectList = projectList != null ? projectList : new ArrayList<>();
        this.certificationList = certificationList != null ? certificationList : new ArrayList<>();
    }

    public Set<Skill> getSkills() {
        return skills;
    }

    public void setSkills(Set<Skill> skills) {
        this.skills = skills;
    }

    public List<Education> getEducationList() {
        return educationList;
    }

    public void setEducationList(List<Education> educationList) {
        this.educationList = educationList;
    }

    public List<Experience> getExperienceList() {
        return experienceList;
    }

    public void setExperienceList(List<Experience> experienceList) {
        this.experienceList = experienceList;
    }

    public List<Project> getProjectList() {
        return projectList;
    }

    public void setProjectList(List<Project> projectList) {
        this.projectList = projectList;
    }

    public List<Certification> getCertificationList() {
        return certificationList;
    }

    public void setCertificationList(List<Certification> certificationList) {
        this.certificationList = certificationList;
    }
}
