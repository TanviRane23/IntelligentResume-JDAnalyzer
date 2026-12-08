package com.example.intelligentresume.recommendation;

import com.example.intelligentresume.entity.AnalysisResult;
import com.example.intelligentresume.entity.Recommendation;

import java.util.List;

/**
 * Abstraction for generating recommendations based on candidate resume,
 * target job description, matched/missing skills, experience, and education.
 */
public interface RecommendationEngine {

    /**
     * Generates a list of tailored recommendations across SKILL, RESUME, LEARNING, and PROJECT categories.
     *
     * @param analysis Persisted AnalysisResult with associated Resume and JobDescription
     * @return List of generated Recommendation entities (unpersisted or ready to persist)
     */
    List<Recommendation> generateRecommendations(AnalysisResult analysis);
}
