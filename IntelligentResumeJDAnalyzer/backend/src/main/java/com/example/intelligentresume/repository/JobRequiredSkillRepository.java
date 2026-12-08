package com.example.intelligentresume.repository;

import com.example.intelligentresume.entity.JobRequiredSkill;
import com.example.intelligentresume.entity.JobRequiredSkillId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface JobRequiredSkillRepository extends JpaRepository<JobRequiredSkill, JobRequiredSkillId> {
    List<JobRequiredSkill> findByJobDescriptionId(Long jobDescriptionId);
}
