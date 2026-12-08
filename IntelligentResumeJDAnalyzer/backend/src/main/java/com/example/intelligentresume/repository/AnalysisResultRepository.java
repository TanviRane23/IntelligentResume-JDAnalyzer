package com.example.intelligentresume.repository;

import com.example.intelligentresume.entity.AnalysisResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AnalysisResultRepository extends JpaRepository<AnalysisResult, Long> {
    List<AnalysisResult> findByUserId(Long userId);
    List<AnalysisResult> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<AnalysisResult> findByResumeId(Long resumeId);
    List<AnalysisResult> findByJobDescriptionId(Long jobDescriptionId);

    @Query("SELECT COUNT(a) FROM AnalysisResult a WHERE a.user.id = :userId AND a.createdAt >= :startDate AND a.createdAt <= :endDate")
    long countMonthlyAnalysesByUserId(
            @Param("userId") Long userId,
            @Param("startDate") LocalDateTime startDate,
            @Param("endDate") LocalDateTime endDate
    );

    long countByUserIdAndCreatedAtBetween(Long userId, LocalDateTime startDate, LocalDateTime endDate);
}
