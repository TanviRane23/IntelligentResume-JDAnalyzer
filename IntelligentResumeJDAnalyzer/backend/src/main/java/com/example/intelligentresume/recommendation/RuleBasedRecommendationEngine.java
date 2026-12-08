package com.example.intelligentresume.recommendation;

import com.example.intelligentresume.entity.*;
import com.example.intelligentresume.repository.SkillGapRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Deterministic, rule-based recommendation engine.
 * Generates tailored recommendations across SKILL, RESUME, LEARNING, and PROJECT categories
 * based on candidate resume, job description, skill gaps, experience, and education metrics.
 */
@Component
public class RuleBasedRecommendationEngine implements RecommendationEngine {

    private static final Logger log = LoggerFactory.getLogger(RuleBasedRecommendationEngine.class);

    private final SkillGapRepository skillGapRepository;

    public RuleBasedRecommendationEngine(SkillGapRepository skillGapRepository) {
        this.skillGapRepository = skillGapRepository;
    }

    @Override
    public List<Recommendation> generateRecommendations(AnalysisResult analysis) {
        if (analysis == null) {
            throw new IllegalArgumentException("AnalysisResult cannot be null.");
        }

        Resume resume = analysis.getResume();
        JobDescription jd = analysis.getJobDescription();
        String jobTitle = (jd != null && jd.getJobTitle() != null) ? jd.getJobTitle() : "Target Role";

        // Retrieve skill gaps for this analysis
        List<SkillGap> gaps = skillGapRepository.findByAnalysisId(analysis.getId());
        List<String> matchedSkills = new ArrayList<>();
        List<String> missingSkills = new ArrayList<>();
        List<String> recommendedSkills = new ArrayList<>();

        if (!gaps.isEmpty()) {
            for (SkillGap g : gaps) {
                if (g.getSkill() == null) continue;
                String name = g.getSkill().getName();
                if (g.getGapType() == GapType.MATCHED) matchedSkills.add(name);
                else if (g.getGapType() == GapType.MISSING) missingSkills.add(name);
                else if (g.getGapType() == GapType.RECOMMENDED) recommendedSkills.add(name);
            }
        } else {
            // Fallback: derive directly from entities if skill gaps not yet persisted
            Set<String> candidateSkillNames = new HashSet<>();
            if (resume != null && resume.getSkills() != null) {
                for (Skill s : resume.getSkills()) {
                    if (s != null && s.getName() != null) candidateSkillNames.add(s.getName().trim().toLowerCase());
                }
            }
            if (jd != null && jd.getRequiredSkills() != null) {
                for (JobRequiredSkill jrs : jd.getRequiredSkills()) {
                    if (jrs == null || jrs.getSkill() == null) continue;
                    String sName = jrs.getSkill().getName();
                    if (candidateSkillNames.contains(sName.trim().toLowerCase())) {
                        matchedSkills.add(sName);
                    } else if (jrs.getRequirementType() == RequirementType.REQUIRED) {
                        missingSkills.add(sName);
                    } else {
                        recommendedSkills.add(sName);
                    }
                }
            }
        }

        BigDecimal expMatch = analysis.getExperienceMatch() != null ? analysis.getExperienceMatch() : BigDecimal.ZERO;
        BigDecimal eduMatch = analysis.getEducationMatch() != null ? analysis.getEducationMatch() : BigDecimal.ZERO;
        BigDecimal keywordMatch = analysis.getKeywordMatch() != null ? analysis.getKeywordMatch() : BigDecimal.ZERO;

        List<Recommendation> list = new ArrayList<>();

        // -------------------------------------------------------------------------
        // 1. SKILL RECOMMENDATIONS
        // -------------------------------------------------------------------------
        if (!missingSkills.isEmpty()) {
            String topMissing = missingSkills.get(0);
            list.add(new Recommendation(
                    analysis,
                    "Acquire Core Required Skill: " + topMissing,
                    "The role \"" + jobTitle + "\" requires proficiency in " + topMissing +
                            ". Demonstrating verifiable hands-on competence in this technology will directly increase candidate qualification.",
                    RecommendationCategory.SKILL,
                    RecommendationPriority.HIGH
            ));

            if (missingSkills.size() > 1) {
                String additional = missingSkills.subList(1, Math.min(missingSkills.size(), 4)).stream()
                        .collect(Collectors.joining(", "));
                list.add(new Recommendation(
                        analysis,
                        "Bridge Secondary Technical Gaps (" + additional + ")",
                        "Develop working competency in " + additional + " to satisfy the complete core technical stack expected for this position.",
                        RecommendationCategory.SKILL,
                        RecommendationPriority.HIGH
                ));
            }
        } else {
            // All required skills matched!
            String topMatched = !matchedSkills.isEmpty() ? String.join(", ", matchedSkills.subList(0, Math.min(matchedSkills.size(), 3))) : "technical stack";
            list.add(new Recommendation(
                    analysis,
                    "Deepen Production Expertise in " + topMatched,
                    "You satisfy all mandatory skill requirements for \"" + jobTitle +
                            "\". Focus on advanced performance optimization, architectural patterns, and production resilience to stand out as a top candidate.",
                    RecommendationCategory.SKILL,
                    RecommendationPriority.MEDIUM
            ));
        }

        if (!recommendedSkills.isEmpty()) {
            String topPref = recommendedSkills.subList(0, Math.min(recommendedSkills.size(), 3)).stream()
                    .collect(Collectors.joining(", "));
            list.add(new Recommendation(
                    analysis,
                    "Learn Preferred Supporting Skills: " + topPref,
                    "The job description highlights " + topPref + " as preferred bonus qualifications. Adding these skills provides a competitive hiring advantage.",
                    RecommendationCategory.SKILL,
                    RecommendationPriority.MEDIUM
            ));
        } else {
            list.add(new Recommendation(
                    analysis,
                    "Explore Modern Tooling & Complementary Frameworks",
                    "Strengthen your profile by exploring modern continuous integration, automated testing, and cloud monitoring tools complementary to " + jobTitle + ".",
                    RecommendationCategory.SKILL,
                    RecommendationPriority.LOW
            ));
        }

        // -------------------------------------------------------------------------
        // 2. RESUME RECOMMENDATIONS
        // -------------------------------------------------------------------------
        if (keywordMatch.compareTo(new BigDecimal("75.00")) < 0) {
            list.add(new Recommendation(
                    analysis,
                    "Optimize ATS Keyword Density for " + jobTitle,
                    "Incorporate key terminology, framework names, and domain concepts from the job description directly into your resume summary and experience bullet points to improve automated screening scores.",
                    RecommendationCategory.RESUME,
                    RecommendationPriority.HIGH
            ));
        } else {
            list.add(new Recommendation(
                    analysis,
                    "Refine Resume Impact Metrics with Google XYZ Formula",
                    "Format achievement bullet points using metric-driven phrasing: 'Accomplished [X], as measured by [Y], by doing [Z]' to provide concrete evidence of engineering contribution.",
                    RecommendationCategory.RESUME,
                    RecommendationPriority.MEDIUM
            ));
        }

        if (expMatch.compareTo(new BigDecimal("80.00")) < 0) {
            list.add(new Recommendation(
                    analysis,
                    "Emphasize High-Velocity Deliverables to Offset Experience Gap",
                    "Highlight significant project ownership, rapid feature delivery, and complexity of responsibilities to demonstrate senior-level autonomy despite lower total years of formal experience.",
                    RecommendationCategory.RESUME,
                    RecommendationPriority.HIGH
            ));
        } else {
            list.add(new Recommendation(
                    analysis,
                    "Prominently Showcase Scalability and System Architecture Roles",
                    "Your experience aligns well with the required tenure. Highlight cross-functional leadership, mentoring, and architectural decisions under your most recent roles.",
                    RecommendationCategory.RESUME,
                    RecommendationPriority.LOW
            ));
        }

        if (eduMatch.compareTo(new BigDecimal("80.00")) < 0) {
            list.add(new Recommendation(
                    analysis,
                    "Feature Accredited Certifications and Continuous Education",
                    "To support formal educational requirements, prominently position specialized professional certifications, bootcamps, and technical specializations in your resume header.",
                    RecommendationCategory.RESUME,
                    RecommendationPriority.MEDIUM
            ));
        }

        // -------------------------------------------------------------------------
        // 3. LEARNING RECOMMENDATIONS
        // -------------------------------------------------------------------------
        if (!missingSkills.isEmpty()) {
            String focusSkill = missingSkills.get(0);
            list.add(new Recommendation(
                    analysis,
                    "Targeted Learning Path: Master " + focusSkill + " Fundamentals",
                    "Undertake a comprehensive, project-driven course or official documentation track for " + focusSkill +
                            ", focusing on core architecture, idioms, and industry standard tooling.",
                    RecommendationCategory.LEARNING,
                    RecommendationPriority.HIGH
            ));
        } else {
            list.add(new Recommendation(
                    analysis,
                    "Advanced System Design & Distributed Systems Mastery",
                    "Study scalable system design, event-driven architectures, caching strategies, and database sharding to excel in technical design rounds for " + jobTitle + ".",
                    RecommendationCategory.LEARNING,
                    RecommendationPriority.MEDIUM
            ));
        }

        list.add(new Recommendation(
                analysis,
                "Explore Cloud Native & DevOps Best Practices",
                "Familiarize yourself with automated deployment pipelines, infrastructure as code, containerization, and observability practices standard in modern software engineering teams.",
                RecommendationCategory.LEARNING,
                RecommendationPriority.LOW
        ));

        // -------------------------------------------------------------------------
        // 4. PROJECT RECOMMENDATIONS
        // -------------------------------------------------------------------------
        if (!missingSkills.isEmpty()) {
            String missingTarget = missingSkills.get(0);
            String anchorSkill = !matchedSkills.isEmpty() ? matchedSkills.get(0) : "core language";
            list.add(new Recommendation(
                    analysis,
                    "Build a Proof-of-Concept Project Integrating " + missingTarget,
                    "Design and publish an end-to-end repository that combines your existing expertise in " + anchorSkill +
                            " with " + missingTarget + ". Include automated unit tests, clean modular structure, and clear documentation.",
                    RecommendationCategory.PROJECT,
                    RecommendationPriority.HIGH
            ));
        } else {
            String primarySkill = !matchedSkills.isEmpty() ? matchedSkills.get(0) : "Java";
            list.add(new Recommendation(
                    analysis,
                    "Create a Production-Ready Reference Application with " + primarySkill,
                    "Develop an open-source reference project showcasing microservices, robust exception handling, caching, and CI/CD automation to serve as an impressive portfolio centerpiece.",
                    RecommendationCategory.PROJECT,
                    RecommendationPriority.MEDIUM
            ));
        }

        list.add(new Recommendation(
                analysis,
                "Publish Technical Project Walkthrough or Documentation",
                "Accompany your repository with an insightful README covering system architecture diagrams, API specifications, performance benchmarks, and deployment steps.",
                RecommendationCategory.PROJECT,
                RecommendationPriority.LOW
        ));

        log.info("Rule-based recommendation engine generated {} recommendations for analysis ID {}", list.size(), analysis.getId());
        return list;
    }
}
