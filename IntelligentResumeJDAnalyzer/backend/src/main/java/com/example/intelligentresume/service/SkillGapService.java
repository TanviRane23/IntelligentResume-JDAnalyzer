package com.example.intelligentresume.service;

import com.example.intelligentresume.dto.SkillGapAnalysisResponse;
import com.example.intelligentresume.dto.SkillGapResponse;
import com.example.intelligentresume.entity.AnalysisResult;
import com.example.intelligentresume.entity.SkillGap;

import java.util.List;

public interface SkillGapService {

    /**
     * Retrieve skill gap analysis breakdown (matched, missing, recommended) for the specified analysis.
     * Enforces user access control and ownership.
     *
     * @param analysisId ID of the analysis result
     * @return SkillGapAnalysisResponse containing grouped lists of skills
     */
    SkillGapAnalysisResponse getSkillGapsForAnalysis(Long analysisId);

    /**
     * Executes deterministic skill gap analysis and persists results into the skill_gaps table.
     * Guarantees duplicate prevention and idempotent re-computation.
     *
     * @param analysis the persisted AnalysisResult entity
     * @return list of newly persisted SkillGap records
     */
    List<SkillGap> analyzeAndPersistSkillGaps(AnalysisResult analysis);
}
