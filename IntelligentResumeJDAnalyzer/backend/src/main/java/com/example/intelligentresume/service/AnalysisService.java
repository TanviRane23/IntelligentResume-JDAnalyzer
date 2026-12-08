package com.example.intelligentresume.service;

import com.example.intelligentresume.dto.AnalysisRequest;
import com.example.intelligentresume.dto.AnalysisResponse;

import java.util.List;

public interface AnalysisService {

    /**
     * Executes deterministic matching analysis comparing a Resume against a Job Description.
     * Verifies ownership and computes all 6 structured matching metrics (Phase 9).
     */
    AnalysisResponse analyzeResumeAgainstJob(AnalysisRequest request);

    /**
     * Retrieve analysis by ID with user ownership enforcement.
     */
    AnalysisResponse getAnalysisById(Long id);

    /**
     * Retrieve all analyses belonging to the currently authenticated user.
     */
    List<AnalysisResponse> getMyAnalyses();

    /**
     * Retrieve analyses for a specific resume with ownership enforcement.
     */
    List<AnalysisResponse> getAnalysesByResumeId(Long resumeId);

    /**
     * Retrieve analyses for a specific job description with ownership enforcement.
     */
    List<AnalysisResponse> getAnalysesByJobDescriptionId(Long jobDescriptionId);

    /**
     * Legacy / Admin lookup by user ID.
     */
    List<AnalysisResponse> getAnalysesByUserId(Long userId);

    /**
     * Deletes analysis result by ID with user ownership enforcement (Phase 12).
     */
    void deleteAnalysis(Long id);
}
