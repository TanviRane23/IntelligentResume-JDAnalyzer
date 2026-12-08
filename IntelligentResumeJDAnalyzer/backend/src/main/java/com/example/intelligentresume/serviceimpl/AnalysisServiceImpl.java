package com.example.intelligentresume.serviceimpl;

import com.example.intelligentresume.dto.*;
import com.example.intelligentresume.entity.*;
import com.example.intelligentresume.exception.ResourceNotFoundException;
import com.example.intelligentresume.exception.ValidationException;
import com.example.intelligentresume.matching.MatchingEngine;
import com.example.intelligentresume.matching.MatchingMetrics;
import com.example.intelligentresume.repository.AnalysisResultRepository;
import com.example.intelligentresume.repository.JobDescriptionRepository;
import com.example.intelligentresume.repository.ResumeRepository;
import com.example.intelligentresume.repository.UserRepository;
import com.example.intelligentresume.security.SecurityUtil;
import com.example.intelligentresume.service.AnalysisService;
import com.example.intelligentresume.service.RecommendationService;
import com.example.intelligentresume.service.SkillGapService;
import com.example.intelligentresume.service.SubscriptionService;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional
public class AnalysisServiceImpl implements AnalysisService {

    private static final Logger log =
            LoggerFactory.getLogger(AnalysisServiceImpl.class);

    private final AnalysisResultRepository analysisResultRepository;
    private final ResumeRepository resumeRepository;
    private final JobDescriptionRepository jobDescriptionRepository;
    private final UserRepository userRepository;
    private final SecurityUtil securityUtil;
    private final MatchingEngine matchingEngine;
    private final SkillGapService skillGapService;
    private final RecommendationService recommendationService;
    private final SubscriptionService subscriptionService;

    public AnalysisServiceImpl(
            AnalysisResultRepository analysisResultRepository,
            ResumeRepository resumeRepository,
            JobDescriptionRepository jobDescriptionRepository,
            UserRepository userRepository,
            SecurityUtil securityUtil,
            MatchingEngine matchingEngine,
            SkillGapService skillGapService,
            RecommendationService recommendationService,
            SubscriptionService subscriptionService) {

        this.analysisResultRepository = analysisResultRepository;
        this.resumeRepository = resumeRepository;
        this.jobDescriptionRepository = jobDescriptionRepository;
        this.userRepository = userRepository;
        this.securityUtil = securityUtil;
        this.matchingEngine = matchingEngine;
        this.skillGapService = skillGapService;
        this.recommendationService = recommendationService;
        this.subscriptionService = subscriptionService;
    }

    @Override
    public AnalysisResponse analyzeResumeAgainstJob(
            AnalysisRequest request) {

        // =========================================================
        // 1. AUTHENTICATE USER
        // =========================================================

        Long currentUserId = securityUtil.getCurrentUserId();

        if (currentUserId == null) {
            throw new AccessDeniedException(
                    "User must be authenticated to perform resume matching analysis.");
        }

        User user = userRepository.findById(currentUserId)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "User",
                                "id",
                                currentUserId
                        )
                );

        // =========================================================
        // 2. VALIDATE REQUEST
        // =========================================================

        if (request == null) {
            throw new ValidationException(
                    "Analysis request payload cannot be empty.");
        }

        if (request.getResumeId() == null) {
            throw new ValidationException(
                    "Resume ID is required and cannot be null.");
        }

        if (request.getJobDescriptionId() == null) {
            throw new ValidationException(
                    "Job Description ID is required and cannot be null.");
        }

        // =========================================================
        // 3. GET RESUME
        // =========================================================

        Resume resume = resumeRepository
                .findById(request.getResumeId())
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Resume",
                                "id",
                                request.getResumeId()
                        )
                );

        securityUtil.verifyOwnership(
                resume.getUser().getId());

        // =========================================================
        // 4. GET JOB DESCRIPTION
        // =========================================================

        JobDescription jobDescription =
                jobDescriptionRepository
                        .findById(request.getJobDescriptionId())
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "JobDescription",
                                        "id",
                                        request.getJobDescriptionId()
                                )
                        );

        securityUtil.verifyOwnership(
                jobDescription.getUser().getId());

        // =========================================================
        // 4b. ENFORCE SUBSCRIPTION QUOTA (PHASE 2)
        // =========================================================

        subscriptionService.checkAnalysisQuota(currentUserId);

        // =========================================================
        // 5. DEBUG RESUME AND JD DATA
        // =========================================================

        log.info("");
        log.info("==============================================");
        log.info("========== ANALYSIS DEBUG START ==============");
        log.info("==============================================");

        // ---------------- RESUME ----------------

        log.info("RESUME INFORMATION");
        log.info("----------------------------------------------");

        log.info("Resume ID: {}", resume.getId());

        log.info(
                "Resume File: {}",
                resume.getFileName()
        );

        log.info(
                "Resume Status: {}",
                resume.getStatus()
        );

        int resumeTextLength =
                resume.getParsedText() != null
                        ? resume.getParsedText().length()
                        : 0;

        log.info(
                "Resume parsedText length: {}",
                resumeTextLength
        );

        if (resumeTextLength == 0) {
            log.warn(
                    "WARNING: Resume parsedText is EMPTY!");
        }

        // ---------------- RESUME SKILLS ----------------

        log.info("");
        log.info("----- RESUME SKILLS -----");

        if (resume.getSkills() == null
                || resume.getSkills().isEmpty()) {

            log.warn("NO RESUME SKILLS FOUND!");

        } else {

            log.info(
                    "Total Resume Skills: {}",
                    resume.getSkills().size()
            );

            for (Skill skill : resume.getSkills()) {

                if (skill != null) {

                    log.info(
                            "Resume Skill -> ID={}, Name={}, Category={}",
                            skill.getId(),
                            skill.getName(),
                            skill.getCategory()
                    );
                }
            }
        }

        // ---------------- JD ----------------

        log.info("");
        log.info("JOB DESCRIPTION INFORMATION");
        log.info("----------------------------------------------");

        log.info(
                "JD ID: {}",
                jobDescription.getId()
        );

        log.info(
                "JD Title: {}",
                jobDescription.getJobTitle()
        );

        log.info(
                "JD Company: {}",
                jobDescription.getCompany()
        );

        int jdTextLength =
                jobDescription.getDescription() != null
                        ? jobDescription.getDescription().length()
                        : 0;

        log.info(
                "JD description length: {}",
                jdTextLength
        );

        if (jdTextLength == 0) {
            log.warn(
                    "WARNING: Job Description text is EMPTY!");
        }

        // ---------------- JD SKILLS ----------------

        log.info("");
        log.info("----- JD SKILLS -----");

        if (jobDescription.getRequiredSkills() == null
                || jobDescription.getRequiredSkills().isEmpty()) {

            log.warn("NO JD SKILLS FOUND!");

        } else {

            log.info(
                    "Total JD Skills: {}",
                    jobDescription
                            .getRequiredSkills()
                            .size()
            );

            for (JobRequiredSkill jrs :
                    jobDescription.getRequiredSkills()) {

                if (jrs != null
                        && jrs.getSkill() != null) {

                    log.info(
                            "JD Skill -> ID={}, Name={}, Category={}, Type={}",
                            jrs.getSkill().getId(),
                            jrs.getSkill().getName(),
                            jrs.getSkill().getCategory(),
                            jrs.getRequirementType()
                    );
                }
            }
        }

        log.info("==============================================");
        log.info("=========== ANALYSIS DEBUG END ===============");
        log.info("==============================================");
        log.info("");

        // =========================================================
        // 6. EXECUTE MATCHING
        // =========================================================

        MatchingMetrics metrics =
                matchingEngine.match(
                        resume,
                        jobDescription
                );

        // =========================================================
        // 7. DEBUG MATCHING RESULT
        // =========================================================

        log.info("");
        log.info("========== MATCHING RESULT DEBUG =============");

        log.info(
                "Overall Match: {}%",
                metrics.getOverallMatch()
        );

        log.info(
                "Skill Match: {}%",
                metrics.getSkillMatch()
        );

        log.info(
                "Keyword Match: {}%",
                metrics.getKeywordMatch()
        );

        log.info(
                "Experience Match: {}%",
                metrics.getExperienceMatch()
        );

        log.info(
                "Education Match: {}%",
                metrics.getEducationMatch()
        );

        log.info(
                "Content Similarity: {}%",
                metrics.getContentSimilarity()
        );

        log.info("==============================================");
        log.info("");

        // =========================================================
        // 8. CREATE ANALYSIS RESULT
        // =========================================================

        AnalysisResult analysisResult =
                new AnalysisResult();

        analysisResult.setUser(user);

        analysisResult.setResume(resume);

        analysisResult.setJobDescription(
                jobDescription);

        analysisResult.setOverallMatch(
                metrics.getOverallMatch());

        analysisResult.setSkillMatch(
                metrics.getSkillMatch());

        analysisResult.setKeywordMatch(
                metrics.getKeywordMatch());

        analysisResult.setExperienceMatch(
                metrics.getExperienceMatch());

        analysisResult.setEducationMatch(
                metrics.getEducationMatch());

        analysisResult.setContentSimilarity(
                metrics.getContentSimilarity());

        // =========================================================
        // 9. SAVE ANALYSIS
        // =========================================================

        AnalysisResult saved =
                analysisResultRepository
                        .saveAndFlush(
                                analysisResult);

        // =========================================================
        // 10. SKILL GAP ANALYSIS
        // =========================================================

        try {

            skillGapService
                    .analyzeAndPersistSkillGaps(
                            saved);

        } catch (Exception e) {

            log.error(
                    "Error executing skill gap analysis "
                    + "for analysis ID {}: {}",
                    saved.getId(),
                    e.getMessage(),
                    e
            );
        }

        // =========================================================
        // 11. RECOMMENDATION GENERATION
        // =========================================================

        try {

            recommendationService
                    .generateAndPersistRecommendations(
                            saved);

        } catch (Exception e) {

            log.error(
                    "Error generating recommendations "
                    + "for analysis ID {}: {}",
                    saved.getId(),
                    e.getMessage(),
                    e
            );
        }

        // =========================================================
        // 12. SUCCESS LOG
        // =========================================================

        log.info(
                "Analysis completed and persisted: "
                + "ID={}, ResumeID={}, JdID={}, OverallMatch={}%",
                saved.getId(),
                resume.getId(),
                jobDescription.getId(),
                saved.getOverallMatch()
        );

        // =========================================================
        // 13. RETURN RESPONSE
        // =========================================================

        return mapToResponse(saved);
    }

    // =============================================================
    // GET ANALYSIS BY ID
    // =============================================================

    @Override
    @Transactional(readOnly = true)
    public AnalysisResponse getAnalysisById(
            Long id) {

        if (id == null || id <= 0) {

            throw new ValidationException(
                    "Analysis ID must be a positive integer.");
        }

        AnalysisResult analysis =
                analysisResultRepository
                        .findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "AnalysisResult",
                                        "id",
                                        id
                                )
                        );

        securityUtil.verifyOwnership(
                analysis.getUser().getId());

        return mapToResponse(analysis);
    }

    // =============================================================
    // DELETE ANALYSIS
    // =============================================================

    @Override
    public void deleteAnalysis(
            Long id) {

        if (id == null || id <= 0) {

            throw new ValidationException(
                    "Analysis ID must be a positive integer.");
        }

        AnalysisResult analysis =
                analysisResultRepository
                        .findById(id)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "AnalysisResult",
                                        "id",
                                        id
                                )
                        );

        securityUtil.verifyOwnership(
                analysis.getUser().getId());

        analysisResultRepository.delete(
                analysis);

        log.info(
                "Analysis result ID {} successfully "
                + "deleted by user ID {}",
                id,
                analysis.getUser().getId()
        );
    }

    // =============================================================
    // GET CURRENT USER ANALYSES
    // =============================================================

    @Override
    @Transactional(readOnly = true)
    public List<AnalysisResponse> getMyAnalyses() {

        Long currentUserId =
                securityUtil.getCurrentUserId();

        if (currentUserId == null) {

            throw new AccessDeniedException(
                    "User must be authenticated to view analyses.");
        }

        List<AnalysisResult> list = analysisResultRepository
                .findByUserIdOrderByCreatedAtDesc(currentUserId);

        boolean isPremium = subscriptionService.isPremium(currentUserId);
        if (!isPremium) {
            // Phase 3: Free plan users can view only their latest 3 analysis records in history
            list = list.stream().limit(3).collect(Collectors.toList());
        }

        return list
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // =============================================================
    // GET ANALYSES BY RESUME
    // =============================================================

    @Override
    @Transactional(readOnly = true)
    public List<AnalysisResponse>
            getAnalysesByResumeId(
                    Long resumeId) {

        if (resumeId == null
                || resumeId <= 0) {

            throw new ValidationException(
                    "Resume ID must be a positive integer.");
        }

        Resume resume =
                resumeRepository
                        .findById(resumeId)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Resume",
                                        "id",
                                        resumeId
                                )
                        );

        securityUtil.verifyOwnership(
                resume.getUser().getId());

        return analysisResultRepository
                .findByResumeId(resumeId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // =============================================================
    // GET ANALYSES BY JD
    // =============================================================

    @Override
    @Transactional(readOnly = true)
    public List<AnalysisResponse>
            getAnalysesByJobDescriptionId(
                    Long jobDescriptionId) {

        if (jobDescriptionId == null
                || jobDescriptionId <= 0) {

            throw new ValidationException(
                    "Job Description ID must be a positive integer.");
        }

        JobDescription jd =
                jobDescriptionRepository
                        .findById(jobDescriptionId)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "JobDescription",
                                        "id",
                                        jobDescriptionId
                                )
                        );

        securityUtil.verifyOwnership(
                jd.getUser().getId());

        return analysisResultRepository
                .findByJobDescriptionId(
                        jobDescriptionId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // =============================================================
    // GET ANALYSES BY USER
    // =============================================================

    @Override
    @Transactional(readOnly = true)
    public List<AnalysisResponse>
            getAnalysesByUserId(
                    Long userId) {

        securityUtil.verifyOwnership(
                userId);

        return analysisResultRepository
                .findByUserId(userId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    // =============================================================
    // MAP ENTITY TO RESPONSE
    // =============================================================

    private AnalysisResponse mapToResponse(
            AnalysisResult ar) {

        AnalysisResponse resp =
                new AnalysisResponse(
                        ar.getId(),

                        ar.getUser() != null
                                ? ar.getUser().getId()
                                : null,

                        ar.getResume() != null
                                ? ar.getResume().getId()
                                : null,

                        ar.getJobDescription() != null
                                ? ar.getJobDescription().getId()
                                : null,

                        ar.getOverallMatch(),
                        ar.getSkillMatch(),
                        ar.getKeywordMatch(),
                        ar.getExperienceMatch(),
                        ar.getEducationMatch(),
                        ar.getContentSimilarity(),
                        ar.getCreatedAt(),
                        ar.getUpdatedAt()
                );

        // =========================================================
        // RESUME DTO
        // =========================================================

        Resume resume = ar.getResume();

        if (resume != null) {

            resp.setResume(
                    new ResumeResponse(
                            resume.getId(),

                            resume.getUser() != null
                                    ? resume.getUser().getId()
                                    : null,

                            resume.getFileName(),
                            resume.getFileType(),
                            resume.getFilePath(),

                            resume.getStatus() != null
                                    ? resume.getStatus().name()
                                    : null,

                            resume.getParsedText(),
                            resume.getUploadedAt(),
                            resume.getCreatedAt(),
                            resume.getUpdatedAt()
                    )
            );
        }

        // =========================================================
        // JOB DESCRIPTION DTO
        // =========================================================

        JobDescription jd =
                ar.getJobDescription();

        if (jd != null) {

            List<JobRequiredSkillResponse>
                    skillDtos =
                    new ArrayList<>();

            if (jd.getRequiredSkills() != null) {

                for (JobRequiredSkill jrs :
                        jd.getRequiredSkills()) {

                    if (jrs != null
                            && jrs.getSkill() != null) {

                        skillDtos.add(
                                new JobRequiredSkillResponse(
                                        jrs.getSkill().getId(),
                                        jrs.getSkill().getName(),
                                        jrs.getSkill().getCategory(),

                                        jrs.getRequirementType() != null
                                                ? jrs.getRequirementType().name()
                                                : "REQUIRED"
                                )
                        );
                    }
                }
            }

            resp.setJobDescription(
                    new JobDescriptionResponse(
                            jd.getId(),

                            jd.getUser() != null
                                    ? jd.getUser().getId()
                                    : null,

                            jd.getJobTitle(),
                            jd.getCompany(),
                            jd.getDescription(),
                            jd.getEducationRequirement(),
                            jd.getExperienceRequirement(),
                            jd.getResponsibilities(),
                            jd.getQualifications(),

                            jd.getSourceType() != null
                                    ? jd.getSourceType().name()
                                    : "TEXT",

                            jd.getCreatedAt(),
                            jd.getUpdatedAt(),
                            skillDtos
                    )
            );
        }

        // =========================================================
        // MATCH METRICS DTO
        // =========================================================

        resp.setMatchMetrics(
                new MatchMetricsDto(
                        ar.getOverallMatch(),
                        ar.getSkillMatch(),
                        ar.getKeywordMatch(),
                        ar.getExperienceMatch(),
                        ar.getEducationMatch(),
                        ar.getContentSimilarity()
                )
        );

        // =========================================================
        // SKILL GAPS
        // =========================================================

        try {

            resp.setSkillGaps(
                    skillGapService
                            .getSkillGapsForAnalysis(
                                    ar.getId())
            );

        } catch (Exception e) {

            log.debug(
                    "Could not attach skill gaps "
                    + "to analysis response: {}",
                    e.getMessage()
            );
        }

        // =========================================================
        // RECOMMENDATIONS
        // =========================================================

        try {

            resp.setRecommendations(
                    recommendationService
                            .getRecommendationsForAnalysis(
                                    ar.getId())
            );

        } catch (Exception e) {

            log.debug(
                    "Could not attach recommendations "
                    + "to analysis response: {}",
                    e.getMessage()
            );
        }

        return resp;
    }
}