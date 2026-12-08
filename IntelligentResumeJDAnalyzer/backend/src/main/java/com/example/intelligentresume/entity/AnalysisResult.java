package com.example.intelligentresume.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Entity
@Table(name = "analysis_results")
public class AnalysisResult {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resume_id", nullable = false)
    private Resume resume;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "job_description_id", nullable = false)
    private JobDescription jobDescription;

    @Column(name = "overall_match", precision = 5, scale = 2, nullable = false)
    private BigDecimal overallMatch = BigDecimal.ZERO;

    @Column(name = "skill_match", precision = 5, scale = 2, nullable = false)
    private BigDecimal skillMatch = BigDecimal.ZERO;

    @Column(name = "keyword_match", precision = 5, scale = 2, nullable = false)
    private BigDecimal keywordMatch = BigDecimal.ZERO;

    @Column(name = "experience_match", precision = 5, scale = 2, nullable = false)
    private BigDecimal experienceMatch = BigDecimal.ZERO;

    @Column(name = "education_match", precision = 5, scale = 2, nullable = false)
    private BigDecimal educationMatch = BigDecimal.ZERO;

    @Column(name = "content_similarity", precision = 5, scale = 2, nullable = false)
    private BigDecimal contentSimilarity = BigDecimal.ZERO;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @OneToMany(mappedBy = "analysis", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<SkillGap> skillGaps = new ArrayList<>();

    @OneToMany(mappedBy = "analysis", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<Recommendation> recommendations = new ArrayList<>();

    public AnalysisResult() {
    }

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        if (createdAt == null) createdAt = now;
        if (updatedAt == null) updatedAt = now;
        if (overallMatch == null) overallMatch = BigDecimal.ZERO;
        if (skillMatch == null) skillMatch = BigDecimal.ZERO;
        if (keywordMatch == null) keywordMatch = BigDecimal.ZERO;
        if (experienceMatch == null) experienceMatch = BigDecimal.ZERO;
        if (educationMatch == null) educationMatch = BigDecimal.ZERO;
        if (contentSimilarity == null) contentSimilarity = BigDecimal.ZERO;
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public Resume getResume() {
        return resume;
    }

    public void setResume(Resume resume) {
        this.resume = resume;
    }

    public JobDescription getJobDescription() {
        return jobDescription;
    }

    public void setJobDescription(JobDescription jobDescription) {
        this.jobDescription = jobDescription;
    }

    public BigDecimal getOverallMatch() {
        return overallMatch;
    }

    public void setOverallMatch(BigDecimal overallMatch) {
        this.overallMatch = overallMatch;
    }

    public BigDecimal getSkillMatch() {
        return skillMatch;
    }

    public void setSkillMatch(BigDecimal skillMatch) {
        this.skillMatch = skillMatch;
    }

    public BigDecimal getKeywordMatch() {
        return keywordMatch;
    }

    public void setKeywordMatch(BigDecimal keywordMatch) {
        this.keywordMatch = keywordMatch;
    }

    public BigDecimal getExperienceMatch() {
        return experienceMatch;
    }

    public void setExperienceMatch(BigDecimal experienceMatch) {
        this.experienceMatch = experienceMatch;
    }

    public BigDecimal getEducationMatch() {
        return educationMatch;
    }

    public void setEducationMatch(BigDecimal educationMatch) {
        this.educationMatch = educationMatch;
    }

    public BigDecimal getContentSimilarity() {
        return contentSimilarity;
    }

    public void setContentSimilarity(BigDecimal contentSimilarity) {
        this.contentSimilarity = contentSimilarity;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public List<SkillGap> getSkillGaps() {
        return skillGaps;
    }

    public void setSkillGaps(List<SkillGap> skillGaps) {
        this.skillGaps = skillGaps;
    }

    public List<Recommendation> getRecommendations() {
        return recommendations;
    }

    public void setRecommendations(List<Recommendation> recommendations) {
        this.recommendations = recommendations;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof AnalysisResult that)) return false;
        return Objects.equals(id, that.id);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id);
    }
}
