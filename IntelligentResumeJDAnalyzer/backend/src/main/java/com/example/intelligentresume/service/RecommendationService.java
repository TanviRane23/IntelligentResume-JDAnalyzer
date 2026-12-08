package com.example.intelligentresume.service;

import com.example.intelligentresume.dto.RecommendationResponse;
import com.example.intelligentresume.entity.AnalysisResult;
import com.example.intelligentresume.entity.Recommendation;

import java.util.List;

public interface RecommendationService {

    /**
     * Retrieve recommendations for the specified analysis ID.
     * Enforces authentication and user resource ownership.
     *
     * @param analysisId ID of the analysis
     * @return List of mapped RecommendationResponse DTOs
     */
    List<RecommendationResponse> getRecommendationsForAnalysis(Long analysisId);

    /**
     * Generates and persists recommendations into the recommendations table.
     * Ensures idempotency and cleans previous recommendations for this analysis.
     *
     * @param analysis the persisted AnalysisResult
     * @return List of saved Recommendation entities
     */
    List<Recommendation> generateAndPersistRecommendations(AnalysisResult analysis);
}
