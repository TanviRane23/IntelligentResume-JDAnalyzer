package com.example.intelligentresume.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.Objects;

@Embeddable
public class JobRequiredSkillId implements Serializable {

    @Column(name = "job_description_id")
    private Long jobDescriptionId;

    @Column(name = "skill_id")
    private Long skillId;

    public JobRequiredSkillId() {
    }

    public JobRequiredSkillId(Long jobDescriptionId, Long skillId) {
        this.jobDescriptionId = jobDescriptionId;
        this.skillId = skillId;
    }

    public Long getJobDescriptionId() {
        return jobDescriptionId;
    }

    public void setJobDescriptionId(Long jobDescriptionId) {
        this.jobDescriptionId = jobDescriptionId;
    }

    public Long getSkillId() {
        return skillId;
    }

    public void setSkillId(Long skillId) {
        this.skillId = skillId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof JobRequiredSkillId that)) return false;
        return Objects.equals(jobDescriptionId, that.jobDescriptionId) && Objects.equals(skillId, that.skillId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(jobDescriptionId, skillId);
    }
}
