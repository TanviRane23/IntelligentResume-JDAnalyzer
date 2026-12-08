package com.example.intelligentresume.serviceimpl;

import com.example.intelligentresume.dto.*;
import com.example.intelligentresume.entity.*;
import com.example.intelligentresume.exception.ResourceNotFoundException;
import com.example.intelligentresume.repository.*;
import com.example.intelligentresume.security.SecurityUtil;
import com.example.intelligentresume.service.JobDescriptionService;
import com.example.intelligentresume.service.RecruiterService;
import com.example.intelligentresume.service.SkillGapService;
import com.example.intelligentresume.service.RecommendationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class RecruiterServiceImpl implements RecruiterService {

    private static final Logger log = LoggerFactory.getLogger(RecruiterServiceImpl.class);

    private final JobDescriptionRepository jobDescriptionRepository;
    private final AnalysisResultRepository analysisResultRepository;
    private final JobDescriptionService jobDescriptionService;
    private final SkillGapService skillGapService;
    private final RecommendationService recommendationService;
    private final SecurityUtil securityUtil;

    public RecruiterServiceImpl(
            JobDescriptionRepository jobDescriptionRepository,
            AnalysisResultRepository analysisResultRepository,
            JobDescriptionService jobDescriptionService,
            SkillGapService skillGapService,
            RecommendationService recommendationService,
            SecurityUtil securityUtil) {
        this.jobDescriptionRepository = jobDescriptionRepository;
        this.analysisResultRepository = analysisResultRepository;
        this.jobDescriptionService = jobDescriptionService;
        this.skillGapService = skillGapService;
        this.recommendationService = recommendationService;
        this.securityUtil = securityUtil;
    }

    @Override
    public RecruiterDashboardStats getDashboardStats() {
        Long currentUserId = securityUtil.getCurrentUserId();
        boolean isAdmin = securityUtil.hasRole("ROLE_ADMIN");

        List<JobDescription> jds = isAdmin
                ? jobDescriptionRepository.findAll()
                : (currentUserId != null ? jobDescriptionRepository.findByUserId(currentUserId) : Collections.emptyList());

        Set<Long> jdIds = jds.stream().map(JobDescription::getId).collect(Collectors.toSet());

        List<AnalysisResult> analyses = analysisResultRepository.findAll().stream()
                .filter(a -> a.getJobDescription() != null && (isAdmin || jdIds.contains(a.getJobDescription().getId())))
                .collect(Collectors.toList());

        long activeJds = jds.size();
        long totalScreened = analyses.size();
        long highMatch = analyses.stream()
                .filter(a -> a.getOverallMatch() != null && a.getOverallMatch().compareTo(BigDecimal.valueOf(75.0)) >= 0)
                .count();

        BigDecimal avgScore = BigDecimal.ZERO;
        if (!analyses.isEmpty()) {
            BigDecimal sum = analyses.stream()
                    .map(AnalysisResult::getOverallMatch)
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            avgScore = sum.divide(BigDecimal.valueOf(analyses.size()), 2, RoundingMode.HALF_UP);
        }

        return new RecruiterDashboardStats(activeJds, totalScreened, highMatch, avgScore);
    }

    @Override
    public List<JobDescriptionResponse> getRecruiterJobDescriptions() {
        return jobDescriptionService.getMyJobDescriptions();
    }

    @Override
    public List<RecruiterCandidateViewResponse> getCandidateAnalyses() {
        Long currentUserId = securityUtil.getCurrentUserId();
        boolean isAdmin = securityUtil.hasRole("ROLE_ADMIN");

        List<JobDescription> jds = isAdmin
                ? jobDescriptionRepository.findAll()
                : (currentUserId != null ? jobDescriptionRepository.findByUserId(currentUserId) : Collections.emptyList());

        Set<Long> jdIds = jds.stream().map(JobDescription::getId).collect(Collectors.toSet());

        List<AnalysisResult> candidateAnalyses = analysisResultRepository.findAll().stream()
                .filter(a -> a.getJobDescription() != null && (isAdmin || jdIds.contains(a.getJobDescription().getId())))
                .sorted(Comparator.comparing(AnalysisResult::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .collect(Collectors.toList());

        return candidateAnalyses.stream()
                .map(this::mapToCandidateViewResponse)
                .collect(Collectors.toList());
    }

    @Override
    public AnalysisResponse getCandidateAnalysisDetail(Long analysisId) {
        Long currentUserId = securityUtil.getCurrentUserId();
        boolean isAdmin = securityUtil.hasRole("ROLE_ADMIN");

        AnalysisResult ar = analysisResultRepository.findById(analysisId)
                .orElseThrow(() -> new ResourceNotFoundException("AnalysisResult", "id", analysisId));

        boolean isJdOwner = ar.getJobDescription() != null &&
                ar.getJobDescription().getUser() != null &&
                ar.getJobDescription().getUser().getId().equals(currentUserId);

        if (!isAdmin && !isJdOwner) {
            throw new AccessDeniedException("Access denied: You do not have permission to view candidate analyses outside your authorized job descriptions.");
        }

        return mapToAnalysisResponse(ar);
    }

    private RecruiterCandidateViewResponse mapToCandidateViewResponse(AnalysisResult ar) {
        String candidateName = "Anonymous Candidate";
        String candidateEmail = "Confidential";
        Long candidateId = null;

        if (ar.getUser() != null) {
            candidateId = ar.getUser().getId();
            candidateName = ar.getUser().getFullName();
            candidateEmail = ar.getUser().getEmail();
        }

        String resumeFileName = ar.getResume() != null ? ar.getResume().getFileName() : "Resume";
        Long resumeId = ar.getResume() != null ? ar.getResume().getId() : null;

        String jobTitle = ar.getJobDescription() != null ? ar.getJobDescription().getJobTitle() : "Job Posting";
        String company = ar.getJobDescription() != null ? ar.getJobDescription().getCompany() : "";
        Long jdId = ar.getJobDescription() != null ? ar.getJobDescription().getId() : null;

        return new RecruiterCandidateViewResponse(
                ar.getId(),
                candidateId,
                candidateName,
                candidateEmail,
                resumeId,
                resumeFileName,
                jdId,
                jobTitle,
                company,
                ar.getOverallMatch(),
                ar.getSkillMatch(),
                ar.getExperienceMatch(),
                ar.getEducationMatch(),
                ar.getCreatedAt()
        );
    }

    private AnalysisResponse mapToAnalysisResponse(AnalysisResult ar) {
        AnalysisResponse resp = new AnalysisResponse(
                ar.getId(),
                ar.getUser() != null ? ar.getUser().getId() : null,
                ar.getResume() != null ? ar.getResume().getId() : null,
                ar.getJobDescription() != null ? ar.getJobDescription().getId() : null,
                ar.getOverallMatch(),
                ar.getSkillMatch(),
                ar.getKeywordMatch(),
                ar.getExperienceMatch(),
                ar.getEducationMatch(),
                ar.getContentSimilarity(),
                ar.getCreatedAt(),
                ar.getUpdatedAt()
        );

        if (ar.getResume() != null) {
            Resume resume = ar.getResume();
            resp.setResume(new ResumeResponse(
                    resume.getId(),
                    resume.getUser() != null ? resume.getUser().getId() : null,
                    resume.getFileName(),
                    resume.getFileType(),
                    resume.getFilePath(),
                    resume.getStatus() != null ? resume.getStatus().name() : null,
                    resume.getParsedText(),
                    resume.getUploadedAt(),
                    resume.getCreatedAt(),
                    resume.getUpdatedAt()
            ));
        }

        if (ar.getJobDescription() != null) {
            JobDescription jd = ar.getJobDescription();
            List<JobRequiredSkillResponse> skillDtos = new ArrayList<>();
            if (jd.getRequiredSkills() != null) {
                for (JobRequiredSkill jrs : jd.getRequiredSkills()) {
                    if (jrs != null && jrs.getSkill() != null) {
                        skillDtos.add(new JobRequiredSkillResponse(
                                jrs.getSkill().getId(),
                                jrs.getSkill().getName(),
                                jrs.getSkill().getCategory(),
                                jrs.getRequirementType() != null ? jrs.getRequirementType().name() : "REQUIRED"
                        ));
                    }
                }
            }
            resp.setJobDescription(new JobDescriptionResponse(
                    jd.getId(),
                    jd.getUser() != null ? jd.getUser().getId() : null,
                    jd.getJobTitle(),
                    jd.getCompany(),
                    jd.getDescription(),
                    jd.getEducationRequirement(),
                    jd.getExperienceRequirement(),
                    jd.getResponsibilities(),
                    jd.getQualifications(),
                    jd.getSourceType() != null ? jd.getSourceType().name() : "TEXT",
                    jd.getCreatedAt(),
                    jd.getUpdatedAt(),
                    skillDtos
            ));
        }

        resp.setMatchMetrics(new MatchMetricsDto(
                ar.getOverallMatch(),
                ar.getSkillMatch(),
                ar.getKeywordMatch(),
                ar.getExperienceMatch(),
                ar.getEducationMatch(),
                ar.getContentSimilarity()
        ));

        try {
            resp.setSkillGaps(skillGapService.getSkillGapsForAnalysis(ar.getId()));
        } catch (Exception e) {
            log.debug("Skill gaps retrieval omitted: {}", e.getMessage());
        }

        try {
            resp.setRecommendations(recommendationService.getRecommendationsForAnalysis(ar.getId()));
        } catch (Exception e) {
            log.debug("Recommendations retrieval omitted: {}", e.getMessage());
        }

        return resp;
    }
}
