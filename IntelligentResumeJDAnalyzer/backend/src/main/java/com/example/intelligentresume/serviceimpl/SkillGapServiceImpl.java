package com.example.intelligentresume.serviceimpl;

import com.example.intelligentresume.dto.SkillGapAnalysisResponse;
import com.example.intelligentresume.dto.SkillGapResponse;
import com.example.intelligentresume.entity.*;
import com.example.intelligentresume.exception.ResourceNotFoundException;
import com.example.intelligentresume.repository.AnalysisResultRepository;
import com.example.intelligentresume.repository.SkillGapRepository;
import com.example.intelligentresume.repository.SkillRepository;
import com.example.intelligentresume.security.SecurityUtil;
import com.example.intelligentresume.service.SkillGapService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Phase 10 — Skill Gap Analysis Service Implementation.
 *
 * <p><strong>Configured Business Rules:</strong></p>
 * <ul>
 *   <li><strong>MATCHED:</strong> The skill exists in both the Job Description required/preferred skills
 *       and the candidate's resume skills.
 *       <ul>
 *           <li><code>HIGH</code> Importance: When requirement_type == REQUIRED (candidate meets mandatory criterion).</li>
 *           <li><code>MEDIUM</code> Importance: When requirement_type == PREFERRED (candidate meets preferred criterion).</li>
 *       </ul>
 *   </li>
 *   <li><strong>MISSING:</strong> A mandatory skill specified in the Job Description (requirement_type == REQUIRED)
 *       is completely absent from the candidate's resume skills.
 *       <ul>
 *           <li><code>HIGH</code> Importance: Critical qualification gap directly impacting job suitability.</li>
 *       </ul>
 *   </li>
 *   <li><strong>RECOMMENDED:</strong> Concrete evidence-based supporting skills from vetted catalog:
 *       <ul>
 *           <li><strong>Evidence A (JD Preferred):</strong> JD preferred skills absent from resume.
 *               (<code>MEDIUM</code> Importance — recruiter explicitly indicated desirability).</li>
 *           <li><strong>Evidence B (JD Text Evidence):</strong> Active catalog skills mentioned in JD text
 *               (description/responsibilities/qualifications) not present in resume.
 *               (<code>MEDIUM</code> Importance — directly referenced in posting context).</li>
 *           <li><strong>Evidence C (Ecosystem Affinity):</strong> Complementary catalog skills within the same
 *               domain/category as required JD skills (e.g., DevOps, Database, Backend) not present in resume.
 *               (<code>LOW</code> Importance — complementary stack extension).</li>
 *       </ul>
 *   </li>
 *   <li><strong>Duplicate Prevention:</strong> Strict set tracking across all categories ensures no skill is
 *       classified more than once. Database records for the analysis are idempotently replaced to prevent duplicates.
 *   </li>
 * </ul>
 */
@Service
@Transactional
public class SkillGapServiceImpl implements SkillGapService {

    private static final Logger log = LoggerFactory.getLogger(SkillGapServiceImpl.class);

    private final SkillGapRepository skillGapRepository;
    private final AnalysisResultRepository analysisResultRepository;
    private final SkillRepository skillRepository;
    private final SecurityUtil securityUtil;

    public SkillGapServiceImpl(
            SkillGapRepository skillGapRepository,
            AnalysisResultRepository analysisResultRepository,
            SkillRepository skillRepository,
            SecurityUtil securityUtil) {
        this.skillGapRepository = skillGapRepository;
        this.analysisResultRepository = analysisResultRepository;
        this.skillRepository = skillRepository;
        this.securityUtil = securityUtil;
    }

    @Override
    public SkillGapAnalysisResponse getSkillGapsForAnalysis(Long analysisId) {
        if (analysisId == null) {
            throw new IllegalArgumentException("Analysis ID cannot be null.");
        }

        AnalysisResult analysis = analysisResultRepository.findById(analysisId)
                .orElseThrow(() -> new ResourceNotFoundException("AnalysisResult", "id", analysisId));

        // Enforce user ownership of the analysis resource
        securityUtil.verifyOwnership(analysis.getUser().getId());

        List<SkillGap> gaps = skillGapRepository.findByAnalysisId(analysisId);
        if (gaps.isEmpty()) {
            gaps = analyzeAndPersistSkillGaps(analysis);
        }

        return buildAnalysisResponse(analysis, gaps);
    }

    @Override
    public List<SkillGap> analyzeAndPersistSkillGaps(AnalysisResult analysis) {
        if (analysis == null || analysis.getId() == null) {
            throw new IllegalArgumentException("Valid persisted AnalysisResult is required for skill gap analysis.");
        }

        Resume resume = analysis.getResume();
        JobDescription jd = analysis.getJobDescription();

        // 1. Clean existing skill gap records for this analysis (idempotent duplicate prevention)
        skillGapRepository.deleteByAnalysisId(analysis.getId());
        skillGapRepository.flush();

        // 2. Extract Candidate Skills
        Set<Long> candidateSkillIds = new HashSet<>();
        Set<String> candidateSkillNames = new HashSet<>();
        if (resume != null && resume.getSkills() != null) {
            for (Skill s : resume.getSkills()) {
                if (s != null && s.getId() != null) {
                    candidateSkillIds.add(s.getId());
                    if (s.getName() != null) {
                        candidateSkillNames.add(s.getName().trim().toLowerCase());
                    }
                }
            }
        }

        // 3. Extract Job Description Skills
        List<JobRequiredSkill> jdSkills = (jd != null && jd.getRequiredSkills() != null)
                ? jd.getRequiredSkills()
                : Collections.emptyList();

        Map<Long, JobRequiredSkill> jdSkillsMap = new LinkedHashMap<>();
        Set<String> jdRequiredCategories = new HashSet<>();
        for (JobRequiredSkill jrs : jdSkills) {
            if (jrs != null && jrs.getSkill() != null && jrs.getSkill().getId() != null) {
                jdSkillsMap.put(jrs.getSkill().getId(), jrs);
                if (jrs.getSkill().getCategory() != null) {
                    jdRequiredCategories.add(jrs.getSkill().getCategory().trim().toLowerCase());
                }
            }
        }

        // 4. Track processed skill IDs to guarantee zero duplication across all classifications
        Set<Long> processedSkillIds = new HashSet<>();
        List<SkillGap> gapsToPersist = new ArrayList<>();

        // 5. Identify MATCHED Skills
        for (JobRequiredSkill jrs : jdSkillsMap.values()) {
            Skill skill = jrs.getSkill();
            boolean isMatched = candidateSkillIds.contains(skill.getId()) ||
                    (skill.getName() != null && candidateSkillNames.contains(skill.getName().trim().toLowerCase()));

            if (isMatched) {
                GapImportance importance = (jrs.getRequirementType() == RequirementType.REQUIRED)
                        ? GapImportance.HIGH
                        : GapImportance.MEDIUM;

                SkillGap sg = new SkillGap(analysis, skill, GapType.MATCHED, importance);
                gapsToPersist.add(sg);
                processedSkillIds.add(skill.getId());
            }
        }

        // 6. Identify MISSING Skills (Required skills absent from resume)
        for (JobRequiredSkill jrs : jdSkillsMap.values()) {
            Skill skill = jrs.getSkill();
            if (processedSkillIds.contains(skill.getId())) {
                continue;
            }

            if (jrs.getRequirementType() == RequirementType.REQUIRED) {
                SkillGap sg = new SkillGap(analysis, skill, GapType.MISSING, GapImportance.HIGH);
                gapsToPersist.add(sg);
                processedSkillIds.add(skill.getId());
            }
        }

        // 7. Identify RECOMMENDED Skills (Evidence-based supporting skills)
        // Source A: JD PREFERRED skills that candidate lacks (Direct recruiter evidence)
        for (JobRequiredSkill jrs : jdSkillsMap.values()) {
            Skill skill = jrs.getSkill();
            if (processedSkillIds.contains(skill.getId())) {
                continue;
            }

            if (jrs.getRequirementType() == RequirementType.PREFERRED) {
                SkillGap sg = new SkillGap(analysis, skill, GapType.RECOMMENDED, GapImportance.MEDIUM);
                gapsToPersist.add(sg);
                processedSkillIds.add(skill.getId());
            }
        }

        // Load active skills catalog for contextual evidence extraction
        List<Skill> activeCatalogSkills = skillRepository.findByStatus(SkillStatus.ACTIVE);

        // Build composite JD text for textual evidence checking
        StringBuilder jdTextBuilder = new StringBuilder();
        if (jd != null) {
            if (jd.getDescription() != null) jdTextBuilder.append(jd.getDescription()).append(" ");
            if (jd.getResponsibilities() != null) jdTextBuilder.append(jd.getResponsibilities()).append(" ");
            if (jd.getQualifications() != null) jdTextBuilder.append(jd.getQualifications()).append(" ");
        }
        String jdFullTextLower = jdTextBuilder.toString().toLowerCase();

        // Source B: Active catalog skills directly mentioned in JD text
        for (Skill catalogSkill : activeCatalogSkills) {
            if (catalogSkill == null || catalogSkill.getId() == null) continue;
            if (processedSkillIds.contains(catalogSkill.getId())) continue;
            if (candidateSkillIds.contains(catalogSkill.getId())) continue;
            if (catalogSkill.getName() != null && candidateSkillNames.contains(catalogSkill.getName().trim().toLowerCase())) continue;

            String pattern = "\\b" + Pattern.quote(catalogSkill.getName().toLowerCase()) + "\\b";
            if (Pattern.compile(pattern).matcher(jdFullTextLower).find()) {
                SkillGap sg = new SkillGap(analysis, catalogSkill, GapType.RECOMMENDED, GapImportance.MEDIUM);
                gapsToPersist.add(sg);
                processedSkillIds.add(catalogSkill.getId());
            }
        }

        // Source C: Complementary catalog skills within the same technical domain/category
        int categoryRecommendedCount = 0;
        for (Skill catalogSkill : activeCatalogSkills) {
            if (categoryRecommendedCount >= 3) break;
            if (catalogSkill == null || catalogSkill.getId() == null) continue;
            if (processedSkillIds.contains(catalogSkill.getId())) continue;
            if (candidateSkillIds.contains(catalogSkill.getId())) continue;
            if (catalogSkill.getName() != null && candidateSkillNames.contains(catalogSkill.getName().trim().toLowerCase())) continue;

            if (catalogSkill.getCategory() != null && jdRequiredCategories.contains(catalogSkill.getCategory().trim().toLowerCase())) {
                SkillGap sg = new SkillGap(analysis, catalogSkill, GapType.RECOMMENDED, GapImportance.LOW);
                gapsToPersist.add(sg);
                processedSkillIds.add(catalogSkill.getId());
                categoryRecommendedCount++;
            }
        }

        // 8. Persist all verified, non-duplicate skill gaps
        List<SkillGap> savedList = skillGapRepository.saveAllAndFlush(gapsToPersist);
        log.info("Skill Gap Analysis for Analysis ID {}: Saved {} entries (Matched={}, Missing={}, Recommended={})",
                analysis.getId(), savedList.size(),
                savedList.stream().filter(g -> g.getGapType() == GapType.MATCHED).count(),
                savedList.stream().filter(g -> g.getGapType() == GapType.MISSING).count(),
                savedList.stream().filter(g -> g.getGapType() == GapType.RECOMMENDED).count());

        return savedList;
    }

    private SkillGapAnalysisResponse buildAnalysisResponse(AnalysisResult analysis, List<SkillGap> gaps) {
        JobDescription jd = analysis.getJobDescription();
        Map<Long, RequirementType> jdReqTypeMap = new HashMap<>();
        if (jd != null && jd.getRequiredSkills() != null) {
            for (JobRequiredSkill jrs : jd.getRequiredSkills()) {
                if (jrs != null && jrs.getSkill() != null) {
                    jdReqTypeMap.put(jrs.getSkill().getId(), jrs.getRequirementType());
                }
            }
        }

        List<SkillGapResponse> matched = new ArrayList<>();
        List<SkillGapResponse> missing = new ArrayList<>();
        List<SkillGapResponse> recommended = new ArrayList<>();

        for (SkillGap sg : gaps) {
            Skill skill = sg.getSkill();
            String skillName = skill != null ? skill.getName() : "Unknown";
            String category = skill != null ? skill.getCategory() : "General";
            RequirementType reqType = skill != null ? jdReqTypeMap.get(skill.getId()) : null;
            String reqTypeStr = reqType != null ? reqType.name() : "SUPPORTING";

            SkillGapResponse responseDto = new SkillGapResponse(
                    sg.getId(),
                    analysis.getId(),
                    skill != null ? skill.getId() : null,
                    skillName,
                    category,
                    sg.getGapType().name(),
                    sg.getImportance().name(),
                    reqTypeStr,
                    sg.getCreatedAt()
            );

            if (sg.getGapType() == GapType.MATCHED) {
                matched.add(responseDto);
            } else if (sg.getGapType() == GapType.MISSING) {
                missing.add(responseDto);
            } else if (sg.getGapType() == GapType.RECOMMENDED) {
                recommended.add(responseDto);
            }
        }

        return new SkillGapAnalysisResponse(analysis.getId(), matched, missing, recommended);
    }
}
