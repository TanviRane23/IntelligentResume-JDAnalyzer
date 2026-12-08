package com.example.intelligentresume.entity;

import jakarta.persistence.*;
import java.util.Objects;

@Entity
@Table(name = "job_required_skills")
public class JobRequiredSkill {

    @EmbeddedId
    private JobRequiredSkillId id = new JobRequiredSkillId();

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("jobDescriptionId")
    @JoinColumn(name = "job_description_id", nullable = false)
    private JobDescription jobDescription;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("skillId")
    @JoinColumn(name = "skill_id", nullable = false)
    private Skill skill;

    @Enumerated(EnumType.STRING)
    @Column(name = "requirement_type", nullable = false)
    private RequirementType requirementType = RequirementType.REQUIRED;

    public JobRequiredSkill() {
    }

    public JobRequiredSkill(JobDescription jobDescription, Skill skill, RequirementType requirementType) {
        this.jobDescription = jobDescription;
        this.skill = skill;
        this.requirementType = requirementType;
        if (jobDescription != null && skill != null) {
            this.id = new JobRequiredSkillId(jobDescription.getId(), skill.getId());
        }
    }

    public JobRequiredSkillId getId() {
        return id;
    }

    public void setId(JobRequiredSkillId id) {
        this.id = id;
    }

    public JobDescription getJobDescription() {
        return jobDescription;
    }

    public void setJobDescription(JobDescription jobDescription) {
        this.jobDescription = jobDescription;
        if (jobDescription != null && this.id != null) {
            this.id.setJobDescriptionId(jobDescription.getId());
        }
    }

    public Skill getSkill() {
        return skill;
    }

    public void setSkill(Skill skill) {
        this.skill = skill;
        if (skill != null && this.id != null) {
            this.id.setSkillId(skill.getId());
        }
    }

    public RequirementType getRequirementType() {
        return requirementType;
    }

    public void setRequirementType(RequirementType requirementType) {
        this.requirementType = requirementType;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof JobRequiredSkill that)) return false;
        return Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
