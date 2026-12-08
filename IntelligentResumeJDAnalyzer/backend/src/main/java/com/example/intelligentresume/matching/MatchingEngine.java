package com.example.intelligentresume.matching;

import com.example.intelligentresume.entity.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.Period;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Deterministic Resume–Job Description Matching Engine (Phase 9).
 *
 * <p><strong>Disclaimer:</strong> The calculated match score is an algorithmic document
 * matching metric evaluating textual and structured alignment between a candidate's resume
 * and job description requirements. It does NOT constitute an objective measure of hiring
 * suitability or human potential.</p>
 *
 * <h3>Calculation Formulas:</h3>
 * <ul>
 *   <li><strong>Skill Match (40%):</strong>
 *       Ratio of matched required skills (80% weight) and matched preferred skills (20% weight)
 *       derived from the catalog in the skills table.
 *   </li>
 *   <li><strong>Experience Match (25%):</strong>
 *       Proportion of candidate's verified/extracted years of experience relative to JD required years:
 *       <code>min(100.0, (candidateYears / requiredYears) * 100.0)</code>.
 *   </li>
 *   <li><strong>Keyword Match (15%):</strong>
 *       Jaccard-inspired vocabulary overlap of meaningful tokens after stop-word removal:
 *       <code>(|Keywords_resume ∩ Keywords_jd| / |Keywords_jd|) * 100.0</code>.
 *   </li>
 *   <li><strong>Content Similarity (10%):</strong>
 *       Cosine Similarity over term frequency vectors:
 *       <code>(A · B) / (||A||_2 * ||B||_2) * 100.0</code>.
 *   </li>
 *   <li><strong>Education Match (10%):</strong>
 *       Hierarchical level comparison between candidate's highest attained degree and JD requirements
 *       (Doctorate=4, Master's=3, Bachelor's=2, Associate/Diploma=1, None=0).
 *   </li>
 *   <li><strong>Overall Match:</strong>
 *       <code>(0.40 * Skill) + (0.25 * Experience) + (0.15 * Keyword) + (0.10 * Similarity) + (0.10 * Education)</code>
 *   </li>
 * </ul>
 */
@Component
public class MatchingEngine {

    private static final Logger log = LoggerFactory.getLogger(MatchingEngine.class);

    // Common English stop words
    private static final Set<String> STOP_WORDS = new HashSet<>(Arrays.asList(
            "a", "about", "above", "after", "again", "against", "all", "am", "an", "and", "any", "are",
            "arent", "as", "at", "be", "because", "been", "before", "being", "below", "between", "both",
            "but", "by", "cant", "cannot", "could", "couldnt", "did", "didnt", "do", "does", "doesnt",
            "doing", "dont", "down", "during", "each", "few", "for", "from", "further", "had", "hadnt",
            "has", "hasnt", "have", "havent", "having", "he", "hed", "hell", "hes", "her", "here",
            "heres", "hers", "herself", "him", "himself", "his", "how", "hows", "i", "id", "ill",
            "im", "ive", "if", "in", "into", "is", "isnt", "it", "its", "itself", "lets", "me", "more",
            "most", "mustnt", "my", "myself", "no", "nor", "not", "of", "off", "on", "once", "only",
            "or", "other", "ought", "our", "ours", "ourselves", "out", "over", "own", "same", "shant",
            "she", "shed", "shell", "shes", "should", "shouldnt", "so", "some", "such", "than", "that",
            "thats", "the", "their", "theirs", "them", "themselves", "then", "there", "theres", "these",
            "they", "theyd", "theyll", "theyre", "theyve", "this", "those", "through", "to", "too",
            "under", "until", "up", "very", "was", "wasnt", "we", "wed", "well", "were", "werent",
            "weve", "what", "whats", "when", "whens", "where", "wheres", "which", "while", "who",
            "whos", "whom", "why", "whys", "with", "wont", "would", "wouldnt", "you", "youd", "youll",
            "youre", "youve", "your", "yours", "yourself", "yourselves", "will", "can", "role", "overview",
            "responsibilities", "requirements", "qualifications", "preferred", "looking", "candidate",
            "team", "work", "join", "including", "across", "must", "experience", "years", "year"
    ));

    private static final Pattern EXP_YEARS_REGEX = Pattern.compile(
            "(?i)\\b(?:(\\d+(?:\\.\\d+)?)\\+?\\s*(?:to|-)\\s*(\\d+(?:\\.\\d+)?)|(\\d+(?:\\.\\d+)?)\\+?)\\s*(?:years?|yrs?)"
    );

    /**
     * Executes the comprehensive matching engine comparison between Resume and Job Description.
     */
    public MatchingMetrics match(Resume resume, JobDescription jobDescription) {
        MatchingMetrics metrics = new MatchingMetrics();

        // 1. Skill Match & Tracking
        calculateSkillMatch(resume, jobDescription, metrics);

        // 2. Keyword Match
        calculateKeywordMatch(resume, jobDescription, metrics);

        // 3. Content Similarity (Cosine Similarity over TF Vectors)
        calculateContentSimilarity(resume, jobDescription, metrics);

        // 4. Experience Match
        calculateExperienceMatch(resume, jobDescription, metrics);

        // 5. Education Match
        calculateEducationMatch(resume, jobDescription, metrics);

        // 6. Overall Match (Weighted Composition)
        calculateOverallMatch(metrics);

        log.info("Matching Engine Result: Overall={}%, Skill={}%, Exp={}%, Keyw={}%, Sim={}%, Edu={}%",
                metrics.getOverallMatch(), metrics.getSkillMatch(), metrics.getExperienceMatch(),
                metrics.getKeywordMatch(), metrics.getContentSimilarity(), metrics.getEducationMatch());

        return metrics;
    }

    /**
     * Skill Match:
     * Compares resume_skills with job_required_skills.
     * Weights Required skills at 80% and Preferred skills at 20%.
     */
    private void calculateSkillMatch(Resume resume, JobDescription jobDescription, MatchingMetrics metrics) {
        Set<Long> resumeSkillIds = new HashSet<>();
        if (resume.getSkills() != null) {
            for (Skill s : resume.getSkills()) {
                if (s != null && s.getId() != null) {
                    resumeSkillIds.add(s.getId());
                }
            }
        }

        List<JobRequiredSkill> jdSkills = jobDescription.getRequiredSkills() != null
                ? jobDescription.getRequiredSkills()
                : Collections.emptyList();

        List<Skill> reqSkills = new ArrayList<>();
        List<Skill> prefSkills = new ArrayList<>();

        for (JobRequiredSkill jrs : jdSkills) {
            if (jrs == null || jrs.getSkill() == null) continue;
            if (jrs.getRequirementType() == RequirementType.REQUIRED) {
                reqSkills.add(jrs.getSkill());
            } else {
                prefSkills.add(jrs.getSkill());
            }
        }

        List<Skill> matchedReq = new ArrayList<>();
        List<Skill> missingReq = new ArrayList<>();
        for (Skill s : reqSkills) {
            if (resumeSkillIds.contains(s.getId())) {
                matchedReq.add(s);
            } else {
                missingReq.add(s);
            }
        }

        List<Skill> matchedPref = new ArrayList<>();
        List<Skill> missingPref = new ArrayList<>();
        for (Skill s : prefSkills) {
            if (resumeSkillIds.contains(s.getId())) {
                matchedPref.add(s);
            } else {
                missingPref.add(s);
            }
        }

        metrics.setMatchedRequiredSkills(matchedReq);
        metrics.setMissingRequiredSkills(missingReq);
        metrics.setMatchedPreferredSkills(matchedPref);
        metrics.setMissingPreferredSkills(missingPref);

        double score;
        if (reqSkills.isEmpty() && prefSkills.isEmpty()) {
            score = 100.0;
        } else if (prefSkills.isEmpty()) {
            score = ((double) matchedReq.size() / reqSkills.size()) * 100.0;
        } else if (reqSkills.isEmpty()) {
            score = ((double) matchedPref.size() / prefSkills.size()) * 100.0;
        } else {
            double reqRatio = (double) matchedReq.size() / reqSkills.size();
            double prefRatio = (double) matchedPref.size() / prefSkills.size();
            score = (reqRatio * 80.0) + (prefRatio * 20.0);
        }

        metrics.setSkillMatch(toBigDecimal(clamp(score)));
    }

    /**
     * Keyword Match:
     * Extracts normalized vocabulary from JD and Resume after stop word filtration.
     * Computes intersection ratio: (|K_resume ∩ K_jd| / |K_jd|) * 100.0.
     */
    private void calculateKeywordMatch(Resume resume, JobDescription jobDescription, MatchingMetrics metrics) {
        String resumeText = getSafeResumeText(resume);
        String jdText = getSafeJdText(jobDescription);

        Set<String> resumeKeywords = extractKeywords(resumeText);
        Set<String> jdKeywords = extractKeywords(jdText);

        metrics.setTotalJdKeywords(jdKeywords.size());

        if (jdKeywords.isEmpty()) {
            metrics.setKeywordMatch(toBigDecimal(100.0));
            metrics.setMatchedKeywords(Collections.emptySet());
            return;
        }

        Set<String> matched = new HashSet<>(jdKeywords);
        matched.retainAll(resumeKeywords);
        metrics.setMatchedKeywords(matched);

        double ratio = ((double) matched.size() / jdKeywords.size()) * 100.0;
        metrics.setKeywordMatch(toBigDecimal(clamp(ratio)));
    }

    /**
     * Content Similarity:
     * Implements transparent Cosine Similarity over term frequency vectors.
     * Formula: cos_sim = (A · B) / (||A|| * ||B||).
     */
    private void calculateContentSimilarity(Resume resume, JobDescription jobDescription, MatchingMetrics metrics) {
        String resumeText = getSafeResumeText(resume);
        String jdText = getSafeJdText(jobDescription);

        if (resumeText.trim().equalsIgnoreCase(jdText.trim())) {
            metrics.setContentSimilarity(toBigDecimal(100.0));
            return;
        }

        Map<String, Integer> freqA = computeTermFrequencies(resumeText);
        Map<String, Integer> freqB = computeTermFrequencies(jdText);

        if (freqA.isEmpty() || freqB.isEmpty()) {
            metrics.setContentSimilarity(toBigDecimal(0.0));
            return;
        }

        Set<String> allTerms = new HashSet<>(freqA.keySet());
        allTerms.addAll(freqB.keySet());

        double dotProduct = 0.0;
        double normA = 0.0;
        double normB = 0.0;

        for (String term : allTerms) {
            int a = freqA.getOrDefault(term, 0);
            int b = freqB.getOrDefault(term, 0);
            dotProduct += (a * b);
            normA += (a * a);
            normB += (b * b);
        }

        if (normA == 0.0 || normB == 0.0) {
            metrics.setContentSimilarity(toBigDecimal(0.0));
            return;
        }

        double similarity = (dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))) * 100.0;
        metrics.setContentSimilarity(toBigDecimal(clamp(similarity)));
    }

    /**
     * Experience Match:
     * Compares candidate's verified duration of experience against JD required years.
     * Formula: min(100.0, (candidateYears / requiredYears) * 100.0).
     */
    private void calculateExperienceMatch(Resume resume, JobDescription jobDescription, MatchingMetrics metrics) {
        double requiredYears = extractExperienceYears(jobDescription.getExperienceRequirement());
        if (requiredYears == 0.0) {
            requiredYears = extractExperienceYears(jobDescription.getDescription());
        }

        double candidateYears = calculateCandidateExperienceYears(resume);

        if (requiredYears <= 0.0) {
            // No specific experience requirement on JD
            metrics.setExperienceMatch(toBigDecimal(100.0));
            return;
        }

        if (candidateYears <= 0.0) {
            metrics.setExperienceMatch(toBigDecimal(0.0));
            return;
        }

        double ratio = (candidateYears / requiredYears) * 100.0;
        metrics.setExperienceMatch(toBigDecimal(clamp(ratio)));
    }

    /**
     * Education Match:
     * Hierarchical degree level matching:
     * Doctorate (4) > Master's (3) > Bachelor's (2) > Associate (1) > None (0).
     */
    private void calculateEducationMatch(Resume resume, JobDescription jobDescription, MatchingMetrics metrics) {
        int requiredLevel = determineEducationLevel(jobDescription.getEducationRequirement());
        if (requiredLevel == 0) {
            requiredLevel = determineEducationLevel(jobDescription.getDescription());
        }

        int candidateLevel = getCandidateHighestEducationLevel(resume);

        if (requiredLevel == 0) {
            // No formal degree required
            metrics.setEducationMatch(toBigDecimal(100.0));
            return;
        }

        if (candidateLevel == 0) {
            // Missing required education
            metrics.setEducationMatch(toBigDecimal(0.0));
            return;
        }

        if (candidateLevel >= requiredLevel) {
            // Meets or exceeds required degree
            metrics.setEducationMatch(toBigDecimal(100.0));
        } else if (candidateLevel == requiredLevel - 1) {
            // One degree tier below (e.g. Bachelor's vs Master's)
            metrics.setEducationMatch(toBigDecimal(75.0));
        } else {
            // Two or more tiers below
            metrics.setEducationMatch(toBigDecimal(50.0));
        }
    }

    /**
     * Overall Match:
     * Multi-factor weighted deterministic aggregation:
     * Overall = 40% Skill + 25% Experience + 15% Keyword + 10% Content Similarity + 10% Education
     */
    private void calculateOverallMatch(MatchingMetrics metrics) {
        double skill = metrics.getSkillMatch().doubleValue();
        double exp = metrics.getExperienceMatch().doubleValue();
        double keyw = metrics.getKeywordMatch().doubleValue();
        double sim = metrics.getContentSimilarity().doubleValue();
        double edu = metrics.getEducationMatch().doubleValue();

        double overall = (0.40 * skill)
                + (0.25 * exp)
                + (0.15 * keyw)
                + (0.10 * sim)
                + (0.10 * edu);

        metrics.setOverallMatch(toBigDecimal(clamp(overall)));
    }

    // --- Helper Utilities ---

    private double extractExperienceYears(String text) {
        if (text == null || text.trim().isEmpty()) return 0.0;
        Matcher m = EXP_YEARS_REGEX.matcher(text);
        if (m.find()) {
            if (m.group(3) != null) {
                return Double.parseDouble(m.group(3));
            } else if (m.group(1) != null) {
                return Double.parseDouble(m.group(1));
            }
        }
        return 0.0;
    }

    private double calculateCandidateExperienceYears(Resume resume) {
        double totalMonths = 0.0;

        if (resume.getExperienceList() != null && !resume.getExperienceList().isEmpty()) {
            LocalDate now = LocalDate.now();
            boolean hasDates = false;

            for (Experience exp : resume.getExperienceList()) {
                if (exp.getStartDate() != null) {
                    hasDates = true;
                    LocalDate end = exp.getEndDate() != null ? exp.getEndDate() : now;
                    if (end.isAfter(exp.getStartDate())) {
                        Period p = Period.between(exp.getStartDate(), end);
                        totalMonths += (p.getYears() * 12.0) + p.getMonths();
                    }
                }
            }

            if (hasDates && totalMonths > 0) {
                return totalMonths / 12.0;
            }

            // Fallback: estimate 1.5 years per documented experience position
            return resume.getExperienceList().size() * 1.5;
        }

        // Scan raw text for experience mentions (e.g., "5+ years of experience")
        if (resume.getParsedText() != null) {
            double parsed = extractExperienceYears(resume.getParsedText());
            if (parsed > 0) return parsed;
        }

        return 0.0;
    }

    private int determineEducationLevel(String text) {
        if (text == null || text.trim().isEmpty()) return 0;
        String lower = text.toLowerCase();

        if (lower.contains("doctor") || lower.contains("ph.d") || lower.contains("phd")) {
            return 4;
        }
        if (lower.contains("master") || lower.contains("m.tech") || lower.contains("mtech")
                || lower.contains("m.s") || lower.contains("ms") || lower.contains("mca")) {
            return 3;
        }
        if (lower.contains("bachelor") || lower.contains("b.tech") || lower.contains("btech")
                || lower.contains("b.e") || lower.contains("be") || lower.contains("b.s")
                || lower.contains("bs") || lower.contains("degree")) {
            return 2;
        }
        if (lower.contains("diploma") || lower.contains("associate")) {
            return 1;
        }

        return 0;
    }

    private int getCandidateHighestEducationLevel(Resume resume) {
        int highest = 0;

        if (resume.getEducationList() != null && !resume.getEducationList().isEmpty()) {
            for (Education edu : resume.getEducationList()) {
                String degree = (edu.getDegree() != null ? edu.getDegree() : "") + " "
                        + (edu.getFieldOfStudy() != null ? edu.getFieldOfStudy() : "") + " "
                        + (edu.getDescription() != null ? edu.getDescription() : "");
                int lvl = determineEducationLevel(degree);
                if (lvl > highest) highest = lvl;
            }
        }

        if (highest == 0 && resume.getParsedText() != null) {
            highest = determineEducationLevel(resume.getParsedText());
        }

        return highest;
    }

    private Set<String> extractKeywords(String text) {
        if (text == null || text.trim().isEmpty()) return Collections.emptySet();

        String normalized = text.toLowerCase()
                .replaceAll("[^a-z0-9+#\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();

        String[] tokens = normalized.split(" ");
        Set<String> result = new HashSet<>();

        for (String t : tokens) {
            String token = t.trim();
            if (token.isEmpty() || STOP_WORDS.contains(token)) continue;
            if (token.length() >= 3 || isRecognizedShortToken(token)) {
                result.add(token);
            }
        }

        return result;
    }

    private Map<String, Integer> computeTermFrequencies(String text) {
        if (text == null || text.trim().isEmpty()) return Collections.emptyMap();

        String normalized = text.toLowerCase()
                .replaceAll("[^a-z0-9+#\\s]", " ")
                .replaceAll("\\s+", " ")
                .trim();

        String[] tokens = normalized.split(" ");
        Map<String, Integer> map = new HashMap<>();

        for (String t : tokens) {
            String token = t.trim();
            if (token.isEmpty() || STOP_WORDS.contains(token)) continue;
            if (token.length() >= 3 || isRecognizedShortToken(token)) {
                map.put(token, map.getOrDefault(token, 0) + 1);
            }
        }

        return map;
    }

    private boolean isRecognizedShortToken(String token) {
        return "c".equals(token) || "r".equals(token) || "ui".equals(token)
                || "ai".equals(token) || "ml".equals(token) || "db".equals(token)
                || "qa".equals(token) || "ts".equals(token) || "js".equals(token)
                || "go".equals(token);
    }

    private String getSafeResumeText(Resume resume) {
        if (resume.getParsedText() != null && !resume.getParsedText().trim().isEmpty()) {
            return resume.getParsedText();
        }
        return "";
    }

    private String getSafeJdText(JobDescription jd) {
        if (jd.getDescription() != null && !jd.getDescription().trim().isEmpty()) {
            return jd.getDescription();
        }
        return "";
    }

    private double clamp(double value) {
        if (value < 0.0) return 0.0;
        if (value > 100.0) return 100.0;
        return value;
    }

    private BigDecimal toBigDecimal(double val) {
        return BigDecimal.valueOf(val).setScale(2, RoundingMode.HALF_UP);
    }
}
