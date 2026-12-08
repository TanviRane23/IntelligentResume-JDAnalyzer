package com.example.intelligentresume.serviceimpl;

import com.example.intelligentresume.dto.RecommendationResponse;
import com.example.intelligentresume.entity.AnalysisResult;
import com.example.intelligentresume.entity.Recommendation;
import com.example.intelligentresume.exception.ResourceNotFoundException;
import com.example.intelligentresume.recommendation.RecommendationEngine;
import com.example.intelligentresume.repository.AnalysisResultRepository;
import com.example.intelligentresume.repository.RecommendationRepository;
import com.example.intelligentresume.security.SecurityUtil;
import com.example.intelligentresume.service.RecommendationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class RecommendationServiceImpl implements RecommendationService {

    private static final Logger log = LoggerFactory.getLogger(RecommendationServiceImpl.class);

    private final RecommendationRepository recommendationRepository;
    private final AnalysisResultRepository analysisResultRepository;
    private final RecommendationEngine recommendationEngine;
    private final SecurityUtil securityUtil;

    public RecommendationServiceImpl(
            RecommendationRepository recommendationRepository,
            AnalysisResultRepository analysisResultRepository,
            RecommendationEngine recommendationEngine,
            SecurityUtil securityUtil) {
        this.recommendationRepository = recommendationRepository;
        this.analysisResultRepository = analysisResultRepository;
        this.recommendationEngine = recommendationEngine;
        this.securityUtil = securityUtil;
    }

    @Override
    public List<RecommendationResponse> getRecommendationsForAnalysis(Long analysisId) {
        if (analysisId == null) {
            throw new IllegalArgumentException("Analysis ID cannot be null.");
        }

        AnalysisResult analysis = analysisResultRepository.findById(analysisId)
                .orElseThrow(() -> new ResourceNotFoundException("AnalysisResult", "id", analysisId));

        // Enforce user ownership of the analysis resource
        securityUtil.verifyOwnership(analysis.getUser().getId());

        List<Recommendation> recommendations = recommendationRepository.findByAnalysisId(analysisId);
        if (recommendations.isEmpty()) {
            recommendations = generateAndPersistRecommendations(analysis);
        }

        return recommendations.stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    public List<Recommendation> generateAndPersistRecommendations(AnalysisResult analysis) {
        if (analysis == null || analysis.getId() == null) {
            throw new IllegalArgumentException("Valid persisted AnalysisResult is required for generating recommendations.");
        }

        // Idempotency: clean previous recommendations for this analysis
        recommendationRepository.deleteByAnalysisId(analysis.getId());
        recommendationRepository.flush();

        // Generate recommendations via engine (AI attempt with rule-based fallback)
        List<Recommendation> generated = recommendationEngine.generateRecommendations(analysis);

        List<Recommendation> saved = recommendationRepository.saveAllAndFlush(generated);
        log.info("Persisted {} recommendations for analysis ID {}", saved.size(), analysis.getId());
        return saved;
    }

    private RecommendationResponse mapToResponse(Recommendation rec) {
        return new RecommendationResponse(
                rec.getId(),
                rec.getAnalysis() != null ? rec.getAnalysis().getId() : null,
                rec.getTitle(),
                rec.getDescription(),
                rec.getCategory() != null ? rec.getCategory().name() : "SKILL",
                rec.getPriority() != null ? rec.getPriority().name() : "MEDIUM",
                rec.getCreatedAt(),
                rec.getUpdatedAt()
        );
    }
}
