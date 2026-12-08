package com.example.intelligentresume.repository;

import com.example.intelligentresume.entity.GapType;
import com.example.intelligentresume.entity.SkillGap;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface SkillGapRepository extends JpaRepository<SkillGap, Long> {

    List<SkillGap> findByAnalysisId(Long analysisId);

    List<SkillGap> findByAnalysisIdAndGapType(Long analysisId, GapType gapType);

    boolean existsByAnalysisId(Long analysisId);

    @Modifying
    @Query("DELETE FROM SkillGap sg WHERE sg.analysis.id = :analysisId")
    void deleteByAnalysisId(@Param("analysisId") Long analysisId);
}

