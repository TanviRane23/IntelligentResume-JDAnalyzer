package com.example.intelligentresume.parser;

import com.example.intelligentresume.entity.RequirementType;
import com.example.intelligentresume.entity.Skill;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Container holding parsed job description attributes and classified skills.
 */
public class ParsedJobDescriptionData {

    private String educationRequirement;
    private String experienceRequirement;
    private String responsibilities;
    private String qualifications;
    private Map<Skill, RequirementType> requiredSkills = new LinkedHashMap<>();

    public ParsedJobDescriptionData() {
    }

    public ParsedJobDescriptionData(
            String educationRequirement,
            String experienceRequirement,
            String responsibilities,
            String qualifications,
            Map<Skill, RequirementType> requiredSkills) {
        this.educationRequirement = educationRequirement;
        this.experienceRequirement = experienceRequirement;
        this.responsibilities = responsibilities;
        this.qualifications = qualifications;
        this.requiredSkills = requiredSkills != null ? requiredSkills : new LinkedHashMap<>();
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

    public Map<Skill, RequirementType> getRequiredSkills() {
        return requiredSkills;
    }

    public void setRequiredSkills(Map<Skill, RequirementType> requiredSkills) {
        this.requiredSkills = requiredSkills != null ? requiredSkills : new LinkedHashMap<>();
    }
}
