package com.example.intelligentresume.recommendation;

import com.example.intelligentresume.entity.AnalysisResult;
import com.example.intelligentresume.entity.Recommendation;
import com.example.intelligentresume.exception.AiServiceUnavailableException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Composite Recommendation Engine orchestrator.
 *
 * <p>Execution Strategy:</p>
 * <ol>
 *   <li>Attempts to invoke external AI engine if configured and available.</li>
 *   <li>On any failure (unconfigured API key, network error, timeout, or malformed response),
 *       logs the incident and seamlessly falls back to the deterministic rule-based engine.</li>
 *   <li>Guarantees the application never crashes due to external AI unavailability.</li>
 * </ol>
 */
@Component
@Primary
public class RecommendationEngineManager implements RecommendationEngine {

    private static final Logger log = LoggerFactory.getLogger(RecommendationEngineManager.class);

    private final AiRecommendationEngine aiRecommendationEngine;
    private final RuleBasedRecommendationEngine ruleBasedRecommendationEngine;

    public RecommendationEngineManager(
            AiRecommendationEngine aiRecommendationEngine,
            RuleBasedRecommendationEngine ruleBasedRecommendationEngine) {
        this.aiRecommendationEngine = aiRecommendationEngine;
        this.ruleBasedRecommendationEngine = ruleBasedRecommendationEngine;
    }

    @Override
    public List<Recommendation> generateRecommendations(AnalysisResult analysis) {
        try {
            log.info("Attempting AI recommendation generation for analysis ID {}...", analysis.getId());
            List<Recommendation> aiRecommendations = aiRecommendationEngine.generateRecommendations(analysis);
            if (aiRecommendations != null && !aiRecommendations.isEmpty()) {
                log.info("Successfully generated {} recommendations via AI engine.", aiRecommendations.size());
                return aiRecommendations;
            }
        } catch (AiServiceUnavailableException e) {
            log.warn("AI recommendation engine unavailable: {}. Falling back to deterministic rule-based engine.", e.getMessage());
        } catch (Exception e) {
            log.warn("Unexpected error in AI recommendation engine: {}. Falling back to deterministic rule-based engine.", e.getMessage());
        }

        // Guaranteed deterministic fallback
        log.info("Executing rule-based recommendation fallback for analysis ID {}...", analysis.getId());
        return ruleBasedRecommendationEngine.generateRecommendations(analysis);
    }
}
