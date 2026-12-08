package com.example.intelligentresume.repository;

import com.example.intelligentresume.entity.Recommendation;
import com.example.intelligentresume.entity.RecommendationCategory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface RecommendationRepository extends JpaRepository<Recommendation, Long> {

    List<Recommendation> findByAnalysisId(Long analysisId);

    List<Recommendation> findByAnalysisIdAndCategory(Long analysisId, RecommendationCategory category);

    boolean existsByAnalysisId(Long analysisId);

    @Modifying
    @Query("DELETE FROM Recommendation r WHERE r.analysis.id = :analysisId")
    void deleteByAnalysisId(@Param("analysisId") Long analysisId);
}

