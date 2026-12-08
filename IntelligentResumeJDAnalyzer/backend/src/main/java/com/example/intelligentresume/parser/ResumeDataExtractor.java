package com.example.intelligentresume.parser;

import com.example.intelligentresume.entity.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Deterministic Resume Data Extractor (Phase 7).
 * Parses structured entities from parsed resume text:
 * - Skills (matched against active catalog in DB, case-insensitive, alias support)
 * - Education (degree, field, institution, university, graduation year)
 * - Experience (company, job title, start date, end date, description)
 * - Projects (project name, description, technologies, project URL)
 * - Certifications (certification name, issuing organization, issue date, credential ID, URL)
 */
@Component
public class ResumeDataExtractor {

    private static final Logger log = LoggerFactory.getLogger(ResumeDataExtractor.class);

    // --------------------------------------------------------------------------
    // Section Header Regular Expressions
    // --------------------------------------------------------------------------
    private static final Pattern SKILLS_HEADER = Pattern.compile(
            "(?i)^\\s*(?:technical\\s+skills|core\\s+competencies|key\\s+skills|skills\\s*(&|and)\\s*(?:abilities|tools|proficiencies)|skills|technologies|tech\\s+stack|tools\\s*(&|and)\\s*technologies)\\s*[:\\-]?\\s*$"
    );

    private static final Pattern EXP_HEADER = Pattern.compile(
            "(?i)^\\s*(?:professional\\s+experience|work\\s+experience|employment\\s+history|work\\s+history|career\\s+history|experience|internships|company)\\s*[:\\-]?\\s*$"
    );

    private static final Pattern EDU_HEADER = Pattern.compile(
            "(?i)^\\s*(?:educational\\s+background|academic\\s+background|academic\\s+qualifications|academics|education|qualifications|degree)\\s*[:\\-]?\\s*$"
    );

    private static final Pattern PROJ_HEADER = Pattern.compile(
            "(?i)^\\s*(?:key\\s+projects|personal\\s+projects|technical\\s+projects|academic\\s+projects|notable\\s+projects|projects|project\\s+name|project)\\s*[:\\-]?\\s*$"
    );

    private static final Pattern CERT_HEADER = Pattern.compile(
            "(?i)^\\s*(?:licenses\\s*(&|and)\\s*certifications|professional\\s+certifications|courses\\s*(&|and)\\s*certifications|certifications|certificates|certification\\s+name|certification|certificate)\\s*[:\\-]?\\s*$"
    );

    private static final Pattern SUMMARY_HEADER = Pattern.compile(
            "(?i)^\\s*(?:professional\\s+summary|executive\\s+summary|career\\s+objective|about\\s+me|summary|profile|objective)\\s*[:\\-]?\\s*$"
    );

    // --------------------------------------------------------------------------
    // Known Skill Aliases (Alias -> Canonical name in database)
    // --------------------------------------------------------------------------
    private static final Map<String, String> SKILL_ALIASES = new LinkedHashMap<>();

    static {
    // SPRING
    SKILL_ALIASES.put("spring boot", "Spring Boot");
    SKILL_ALIASES.put("springboot", "Spring Boot");
    SKILL_ALIASES.put("spring security", "Spring Security");
    SKILL_ALIASES.put("spring", "Spring");

    // REACT
    SKILL_ALIASES.put("react.js", "React");
    SKILL_ALIASES.put("reactjs", "React");
    SKILL_ALIASES.put("react js", "React");
    SKILL_ALIASES.put("react", "React");
    SKILL_ALIASES.put("redux", "Redux");

    // JAVASCRIPT
    SKILL_ALIASES.put("javascript (es6+)", "JavaScript");
    SKILL_ALIASES.put("javascript(es6+)", "JavaScript");
    SKILL_ALIASES.put("javascript es6+", "JavaScript");
    SKILL_ALIASES.put("javascript es6", "JavaScript");
    SKILL_ALIASES.put("es6 javascript", "JavaScript");
    SKILL_ALIASES.put("javascript", "JavaScript");
    SKILL_ALIASES.put("js", "JavaScript");

    // TYPESCRIPT
    SKILL_ALIASES.put("typescript", "TypeScript");
    SKILL_ALIASES.put("type script", "TypeScript");
    SKILL_ALIASES.put("ts", "TypeScript");

    // HTML
    SKILL_ALIASES.put("html5", "HTML");
    SKILL_ALIASES.put("html 5", "HTML");
    SKILL_ALIASES.put("html", "HTML");

    // CSS
    SKILL_ALIASES.put("css3", "CSS");
    SKILL_ALIASES.put("css 3", "CSS");
    SKILL_ALIASES.put("css", "CSS");

    // BOOTSTRAP
    SKILL_ALIASES.put("bootstrap", "Bootstrap");

    // TAILWIND
    SKILL_ALIASES.put("tailwind css", "Tailwind CSS");
    SKILL_ALIASES.put("tailwindcss", "Tailwind CSS");
    SKILL_ALIASES.put("tailwind", "Tailwind CSS");

    // NODE.JS
    SKILL_ALIASES.put("node.js", "Node.js");
    SKILL_ALIASES.put("nodejs", "Node.js");
    SKILL_ALIASES.put("node js", "Node.js");
    SKILL_ALIASES.put("node", "Node.js");

    // EXPRESS.JS
    SKILL_ALIASES.put("express.js", "Express.js");
    SKILL_ALIASES.put("expressjs", "Express.js");
    SKILL_ALIASES.put("express js", "Express.js");
    SKILL_ALIASES.put("express", "Express.js");

    // REST API
    SKILL_ALIASES.put("restful apis", "REST API");
    SKILL_ALIASES.put("restful api", "REST API");
    SKILL_ALIASES.put("rest apis", "REST API");
    SKILL_ALIASES.put("rest api", "REST API");

    // PROGRAMMING LANGUAGES
    SKILL_ALIASES.put("java", "Java");
    SKILL_ALIASES.put("python", "Python");
    SKILL_ALIASES.put("c++", "C++");
    SKILL_ALIASES.put("c", "C");

    // DATABASES
    SKILL_ALIASES.put("mysql", "MySQL");
    SKILL_ALIASES.put("postgresql", "PostgreSQL");
    SKILL_ALIASES.put("postgres", "PostgreSQL");
    SKILL_ALIASES.put("mongodb", "MongoDB");
    SKILL_ALIASES.put("mongo db", "MongoDB");
    SKILL_ALIASES.put("redis", "Redis");
    SKILL_ALIASES.put("sql", "SQL");

    // JAVA / BACKEND
    SKILL_ALIASES.put("hibernate", "Hibernate");

    // GRAPHQL
    SKILL_ALIASES.put("graphql", "GraphQL");
    SKILL_ALIASES.put("graph ql", "GraphQL");

    // VERSION CONTROL
    SKILL_ALIASES.put("github", "GitHub");
    SKILL_ALIASES.put("git hub", "GitHub");
    SKILL_ALIASES.put("git", "Git");

    // DEVOPS
    SKILL_ALIASES.put("docker", "Docker");
    SKILL_ALIASES.put("kubernetes", "Kubernetes");
    SKILL_ALIASES.put("k8s", "Kubernetes");

    // CI/CD
    SKILL_ALIASES.put("ci/cd", "CI/CD");
    SKILL_ALIASES.put("ci cd", "CI/CD");
    SKILL_ALIASES.put("cicd", "CI/CD");
    SKILL_ALIASES.put("ci-cd", "CI/CD");

    // CLOUD
    SKILL_ALIASES.put("aws", "AWS");
    SKILL_ALIASES.put("amazon web services", "AWS");
    SKILL_ALIASES.put("azure", "Azure");
    SKILL_ALIASES.put("microsoft azure", "Azure");

    // OPERATING SYSTEM
    SKILL_ALIASES.put("linux", "Linux");

    // TESTING
    SKILL_ALIASES.put("junit", "JUnit");
    SKILL_ALIASES.put("j unit", "JUnit");
    SKILL_ALIASES.put("mockito", "Mockito");
    SKILL_ALIASES.put("selenium", "Selenium");
    SKILL_ALIASES.put("postman", "Postman");

    // SOFT SKILLS
    SKILL_ALIASES.put("problem solving", "Problem Solving");
    SKILL_ALIASES.put("communication", "Communication");
    SKILL_ALIASES.put("team leadership", "Team Leadership");

    // AGILE
    SKILL_ALIASES.put("agile methodology", "Agile Methodology");
    SKILL_ALIASES.put("agile", "Agile Methodology");
    SKILL_ALIASES.put("scrum", "Agile Methodology");

        // Multi-word / specific terms first
      

    // =========================================================
    // SPRING
    // =========================================================
    
    }

    // --------------------------------------------------------------------------
    // Education & Experience Regex Patterns
    // --------------------------------------------------------------------------
    private static final Pattern DEGREE_PATTERN = Pattern.compile(
            "(?i)\\b(Bachelor of Technology|Bachelor of Engineering|Bachelor of Science|Bachelor of Arts|Bachelor of Computer Applications|" +
                    "Master of Technology|Master of Engineering|Master of Science|Master of Computer Applications|Master of Business Administration|" +
                    "Doctor of Philosophy|Ph\\.?D|Doctorate|B\\.?Tech|B\\.?E\\.?|B\\.?Sc?|BCA|B\\.?A\\.?|M\\.?Tech|M\\.?E\\.?|M\\.?Sc?|MCA|MBA|Diploma|Associate Degree)\\b"
    );

    private static final Pattern FIELD_PATTERN = Pattern.compile(
            "(?i)(?:in|major(?:ing)? in|specialization in|field of study:?|field:?)\\s+([A-Za-z\\s&/]+?)(?=(?:,|from|at|\\||\\n|\\(|\\b(19|20)\\d{2}\\b|$))"
    );

    private static final Pattern INSTITUTION_PATTERN = Pattern.compile(
            "(?i)([A-Z][A-Za-z\\s&.,'-]*(?:University|College|Institute|School|Academy|Polytechnic)[A-Za-z\\s&.,'-]*)"
    );

    private static final Pattern YEAR_PATTERN = Pattern.compile("\\b(19|20)\\d{2}\\b");

    private static final Pattern URL_PATTERN = Pattern.compile(
            "https?://[^\\s)\\]>'\"]+|www\\.[^\\s)\\]>'\"]+|github\\.com/[^\\s)\\]>'\"]+"
    );

    private static final Pattern DATE_RANGE_PATTERN = Pattern.compile(
            "(?i)((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)[a-z]*\\.?,?\\s*\\d{4}|\\b(?:19|20)\\d{2}\\b)\\s*[-–—to]+\\s*((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)[a-z]*\\.?,?\\s*\\d{4}|\\b(?:19|20)\\d{2}\\b|Present|Current|Till Date|Ongoing)"
    );

    /**
     * Main entry point for structured resume data extraction.
     */
    public ExtractedResumeData extract(String parsedText, List<Skill> activeSkills) {
        if (parsedText == null || parsedText.trim().isEmpty()) {
            return new ExtractedResumeData();
        }

        // 1. Segment text into sections
        Map<SectionType, String> sections = segmentSections(parsedText);

        boolean hasExplicitSections = !sections.getOrDefault(SectionType.SKILLS, "").isEmpty() ||
                !sections.getOrDefault(SectionType.EDUCATION, "").isEmpty() ||
                !sections.getOrDefault(SectionType.EXPERIENCE, "").isEmpty() ||
                !sections.getOrDefault(SectionType.PROJECTS, "").isEmpty() ||
                !sections.getOrDefault(SectionType.CERTIFICATIONS, "").isEmpty();

        // 2. Extract Skills (from Skills section and full text, matched strictly against known DB catalog)
        String skillsText = sections.getOrDefault(SectionType.SKILLS, "");
        Set<Skill> extractedSkills = extractSkills(skillsText, parsedText, activeSkills);

        // 3. Extract Education
        String eduText = sections.getOrDefault(SectionType.EDUCATION, "");
        List<Education> extractedEducation = extractEducation(eduText, hasExplicitSections ? null : parsedText);

        // 4. Extract Experience
        String expText = sections.getOrDefault(SectionType.EXPERIENCE, "");
        List<Experience> extractedExperience = extractExperience(expText, hasExplicitSections ? null : parsedText);

        // 5. Extract Projects
        String projText = sections.getOrDefault(SectionType.PROJECTS, "");
        List<Project> extractedProjects = extractProjects(projText, hasExplicitSections ? null : parsedText);

        // 6. Extract Certifications
        String certText = sections.getOrDefault(SectionType.CERTIFICATIONS, "");
        List<Certification> extractedCertifications = extractCertifications(certText, hasExplicitSections ? null : parsedText);

        log.info("Extracted from resume: Skills={}, Education={}, Experience={}, Projects={}, Certifications={}",
                extractedSkills.size(), extractedEducation.size(), extractedExperience.size(),
                extractedProjects.size(), extractedCertifications.size());

        return new ExtractedResumeData(
                extractedSkills,
                extractedEducation,
                extractedExperience,
                extractedProjects,
                extractedCertifications
        );
    }

    // --------------------------------------------------------------------------
    // 1. Section Segmentation
    // --------------------------------------------------------------------------
    private enum SectionType {
        SUMMARY,
        SKILLS,
        EXPERIENCE,
        EDUCATION,
        PROJECTS,
        CERTIFICATIONS,
        UNKNOWN
    }

    private Map<SectionType, String> segmentSections(String text) {
        Map<SectionType, StringBuilder> builders = new EnumMap<>(SectionType.class);
        for (SectionType type : SectionType.values()) {
            builders.put(type, new StringBuilder());
        }

        String[] lines = text.split("\\r?\\n");
        SectionType currentSection = SectionType.UNKNOWN;

        for (String rawLine : lines) {
            String trimmed = rawLine.trim();
            if (trimmed.isEmpty()) continue;

            // Check if line is a standalone section heading
            SectionType detectedHeader = detectHeader(trimmed);
            if (detectedHeader != null) {
                currentSection = detectedHeader;
                continue;
            }

            // Check for inline header with colon, e.g. "Skills: Java, React", "Project Name: ...", "Company: ..."
            SectionType inlineHeader = detectInlineHeader(trimmed, currentSection);
            if (inlineHeader != null) {
                currentSection = inlineHeader;
                // Preserve the full line for key-value parsing, or append content after colon
                builders.get(currentSection).append(trimmed).append("\n");
                continue;
            }

            // Append to current section
            builders.get(currentSection).append(trimmed).append("\n");
        }

        Map<SectionType, String> result = new EnumMap<>(SectionType.class);
        for (Map.Entry<SectionType, StringBuilder> entry : builders.entrySet()) {
            result.put(entry.getKey(), entry.getValue().toString().trim());
        }
        return result;
    }

    private SectionType detectHeader(String line) {
        if (SKILLS_HEADER.matcher(line).matches()) return SectionType.SKILLS;
        if (EXP_HEADER.matcher(line).matches()) return SectionType.EXPERIENCE;
        if (EDU_HEADER.matcher(line).matches()) return SectionType.EDUCATION;
        if (PROJ_HEADER.matcher(line).matches()) return SectionType.PROJECTS;
        if (CERT_HEADER.matcher(line).matches()) return SectionType.CERTIFICATIONS;
        if (SUMMARY_HEADER.matcher(line).matches()) return SectionType.SUMMARY;
        return null;
    }

    private SectionType detectInlineHeader(String line, SectionType currentSection) {
        int colonIdx = line.indexOf(':');
        if (colonIdx > 0 && colonIdx < 35) {
            String prefix = line.substring(0, colonIdx).trim();

            // Do not switch section if prefix is an attribute within the current section
            if (currentSection == SectionType.PROJECTS &&
                    (prefix.equalsIgnoreCase("technologies") || prefix.equalsIgnoreCase("tech stack") ||
                            prefix.equalsIgnoreCase("tools") || prefix.equalsIgnoreCase("url") ||
                            prefix.equalsIgnoreCase("link") || prefix.equalsIgnoreCase("description"))) {
                return null;
            }
            if (currentSection == SectionType.EXPERIENCE &&
                    (prefix.equalsIgnoreCase("role") || prefix.equalsIgnoreCase("job title") ||
                            prefix.equalsIgnoreCase("title") || prefix.equalsIgnoreCase("duration") ||
                            prefix.equalsIgnoreCase("dates") || prefix.equalsIgnoreCase("start date") ||
                            prefix.equalsIgnoreCase("end date") || prefix.equalsIgnoreCase("description"))) {
                return null;
            }
            if (currentSection == SectionType.EDUCATION &&
                    (prefix.equalsIgnoreCase("field") || prefix.equalsIgnoreCase("major") ||
                            prefix.equalsIgnoreCase("institution") || prefix.equalsIgnoreCase("university") ||
                            prefix.equalsIgnoreCase("college") || prefix.equalsIgnoreCase("school") ||
                            prefix.equalsIgnoreCase("year") || prefix.equalsIgnoreCase("graduation year") ||
                            prefix.equalsIgnoreCase("description"))) {
                return null;
            }
            if (currentSection == SectionType.CERTIFICATIONS &&
                    (prefix.equalsIgnoreCase("issuer") || prefix.equalsIgnoreCase("organization") ||
                            prefix.equalsIgnoreCase("issuing organization") || prefix.equalsIgnoreCase("issue date") ||
                            prefix.equalsIgnoreCase("date") || prefix.equalsIgnoreCase("credential id") ||
                            prefix.equalsIgnoreCase("id") || prefix.equalsIgnoreCase("url") ||
                            prefix.equalsIgnoreCase("link"))) {
                return null;
            }

            return detectHeader(prefix);
        }
        return null;
    }

    // --------------------------------------------------------------------------
    // 2. Skill Extraction (Case-insensitive, alias support, DB-constrained)
    // --------------------------------------------------------------------------
    public Set<Skill> extractSkills(String skillsText, String fullText, List<Skill> activeSkills) {
        Set<Skill> matchedSkills = new LinkedHashSet<>();
        if (activeSkills == null || activeSkills.isEmpty()) {
            return matchedSkills;
        }

        // Map known skills by lower-cased canonical name
        Map<String, Skill> skillByName = new HashMap<>();
        for (Skill skill : activeSkills) {
            skillByName.put(skill.getName().toLowerCase(), skill);
        }

        // Search text: prioritize skills section, fall back to searching full document
        String combinedSearchText = (skillsText + "\n" + fullText);

        // Check aliases and direct names
        for (Map.Entry<String, String> entry : SKILL_ALIASES.entrySet()) {
            String alias = entry.getKey();
            String canonicalName = entry.getValue();

            Skill targetSkill = skillByName.get(canonicalName.toLowerCase());
            if (targetSkill == null) continue;

            if (matchesSkillToken(combinedSearchText, alias)) {
                matchedSkills.add(targetSkill);
            }
        }

        // Also check any active database skills that may not be in SKILL_ALIASES
        for (Skill skill : activeSkills) {
            if (!matchedSkills.contains(skill)) {
                if (matchesSkillToken(combinedSearchText, skill.getName())) {
                    matchedSkills.add(skill);
                }
            }
        }

        return matchedSkills;
    }

    private boolean matchesSkillToken(String text, String token) {
        String trimmedToken = token.trim();
        // Single letter "C" needs strict boundary
        if ("c".equalsIgnoreCase(trimmedToken)) {
            Pattern p = Pattern.compile("(?i)(?:^|[\\s,;/|()\\[\\]])C(?:[\\s,;/|()\\[\\]]|$)");
            return p.matcher(text).find();
        }
        // "C++" needs literal pluses
        if ("c++".equalsIgnoreCase(trimmedToken)) {
            Pattern p = Pattern.compile("(?i)(?:^|[\\s,;/|()\\[\\]])C\\+\\+(?:[\\s,;/|()\\[\\]]|$)");
            return p.matcher(text).find();
        }
        // "CI/CD" has slash
        if ("ci/cd".equalsIgnoreCase(trimmedToken)) {
            Pattern p = Pattern.compile("(?i)(?:^|[\\s,;/|()\\[\\]])CI/CD(?:[\\s,;/|()\\[\\]]|$)");
            return p.matcher(text).find();
        }

        // Standard regex word boundary
        String escaped = Pattern.quote(trimmedToken);
        Pattern p = Pattern.compile("(?i)\\b" + escaped + "\\b");
        return p.matcher(text).find();
    }

    // --------------------------------------------------------------------------
    // 3. Education Extraction
    // --------------------------------------------------------------------------
    public List<Education> extractEducation(String eduText, String fullText) {
        List<Education> list = new ArrayList<>();
        String textToParse = (eduText != null && !eduText.trim().isEmpty()) ? eduText : fullText;
        if (textToParse == null || textToParse.trim().isEmpty()) {
            return list;
        }

        // Try Key-Value parsing first
        List<Education> kvList = parseEducationKeyValue(textToParse);
        if (!kvList.isEmpty()) {
            return kvList;
        }

        // Free-form line-by-line parsing
        String[] lines = textToParse.split("\\r?\\n");
        Education currentEdu = null;

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty()) {
                if (currentEdu != null && isValidEducation(currentEdu)) {
                    list.add(currentEdu);
                    currentEdu = null;
                }
                continue;
            }

            Matcher degMatcher = DEGREE_PATTERN.matcher(line);
            if (degMatcher.find()) {
                if (currentEdu != null && isValidEducation(currentEdu)) {
                    list.add(currentEdu);
                }
                currentEdu = new Education();
                String deg = degMatcher.group(1);
                currentEdu.setDegree(truncate(deg, 150));

                String remaining = line;
                remaining = remaining.replace(degMatcher.group(0), "");

                // Check field
                Matcher fieldMatcher = FIELD_PATTERN.matcher(line);
                if (fieldMatcher.find()) {
                    String field = cleanField(fieldMatcher.group(1));
                    currentEdu.setFieldOfStudy(truncate(field, 150));
                    remaining = remaining.replace(fieldMatcher.group(0), "");
                }

                // Check year
                Matcher yearMatcher = YEAR_PATTERN.matcher(line);
                if (yearMatcher.find()) {
                    try {
                        currentEdu.setGraduationYear(Integer.parseInt(yearMatcher.group(0)));
                        remaining = remaining.replace(yearMatcher.group(0), "");
                    } catch (NumberFormatException ignored) {}
                }

                // Clean remaining line to isolate institution
                remaining = remaining.replaceAll("^[\\s,;|\\-]+", "").replaceAll("[\\s,;|\\-]+$", "").trim();
                Matcher instMatcher = INSTITUTION_PATTERN.matcher(remaining);
                if (instMatcher.find()) {
                    String inst = cleanInstitution(instMatcher.group(1));
                    currentEdu.setInstitution(truncate(inst, 255));
                    if (inst.toLowerCase().contains("university")) {
                        currentEdu.setUniversity(truncate(inst, 255));
                    }
                } else if (!remaining.isEmpty()) {
                    String inst = cleanInstitution(remaining);
                    currentEdu.setInstitution(truncate(inst, 255));
                    if (inst.toLowerCase().contains("university")) {
                        currentEdu.setUniversity(truncate(inst, 255));
                    }
                }
            } else if (currentEdu != null) {
                // Secondary line: institution, university, or year
                if (currentEdu.getInstitution() == null) {
                    Matcher instMatcher = INSTITUTION_PATTERN.matcher(line);
                    if (instMatcher.find()) {
                        String inst = cleanInstitution(instMatcher.group(1));
                        currentEdu.setInstitution(truncate(inst, 255));
                        if (inst.toLowerCase().contains("university")) {
                            currentEdu.setUniversity(truncate(inst, 255));
                        }
                    } else if (line.toLowerCase().contains("university") || line.toLowerCase().contains("college") || line.toLowerCase().contains("institute")) {
                        currentEdu.setInstitution(truncate(cleanInstitution(line), 255));
                    }
                }

                if (currentEdu.getGraduationYear() == null) {
                    Matcher yearMatcher = YEAR_PATTERN.matcher(line);
                    if (yearMatcher.find()) {
                        try {
                            currentEdu.setGraduationYear(Integer.parseInt(yearMatcher.group(0)));
                        } catch (NumberFormatException ignored) {}
                    }
                }

                if (currentEdu.getFieldOfStudy() == null) {
                    Matcher fieldMatcher = FIELD_PATTERN.matcher(line);
                    if (fieldMatcher.find()) {
                        currentEdu.setFieldOfStudy(truncate(cleanField(fieldMatcher.group(1)), 150));
                    }
                }

                // Description
                if (currentEdu.getDescription() == null) {
                    currentEdu.setDescription(line);
                } else {
                    currentEdu.setDescription(currentEdu.getDescription() + " " + line);
                }
            }
        }

        if (currentEdu != null && isValidEducation(currentEdu)) {
            list.add(currentEdu);
        }

        // Post-processing: satisfy NOT NULL constraints on institution / degree
        for (Education edu : list) {
            if (edu.getDegree() == null || edu.getDegree().trim().isEmpty()) {
                edu.setDegree("Degree Not Specified");
            }
            if (edu.getInstitution() == null || edu.getInstitution().trim().isEmpty()) {
                edu.setInstitution("Institution Not Specified");
            }
        }

        return list;
    }

    private List<Education> parseEducationKeyValue(String text) {
        List<Education> list = new ArrayList<>();
        String[] lines = text.split("\\r?\\n");
        Education current = null;

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty()) {
                if (current != null && isValidEducation(current)) {
                    list.add(current);
                    current = null;
                }
                continue;
            }

            if (line.toLowerCase().startsWith("degree:")) {
                if (current != null && isValidEducation(current)) {
                    list.add(current);
                }
                current = new Education();
                current.setDegree(truncate(line.substring(7).trim(), 150));
            } else if (current != null && (line.toLowerCase().startsWith("field:") || line.toLowerCase().startsWith("major:"))) {
                int colonIdx = line.indexOf(':');
                current.setFieldOfStudy(truncate(line.substring(colonIdx + 1).trim(), 150));
            } else if (current != null && (line.toLowerCase().startsWith("institution:") || line.toLowerCase().startsWith("college:") || line.toLowerCase().startsWith("school:"))) {
                int colonIdx = line.indexOf(':');
                String inst = line.substring(colonIdx + 1).trim();
                current.setInstitution(truncate(inst, 255));
                if (inst.toLowerCase().contains("university")) {
                    current.setUniversity(truncate(inst, 255));
                }
            } else if (current != null && line.toLowerCase().startsWith("university:")) {
                String uni = line.substring(11).trim();
                current.setUniversity(truncate(uni, 255));
                if (current.getInstitution() == null) {
                    current.setInstitution(truncate(uni, 255));
                }
            } else if (current != null && (line.toLowerCase().startsWith("graduation year:") || line.toLowerCase().startsWith("year:"))) {
                int colonIdx = line.indexOf(':');
                String yearStr = line.substring(colonIdx + 1).trim();
                Matcher ym = YEAR_PATTERN.matcher(yearStr);
                if (ym.find()) {
                    current.setGraduationYear(Integer.parseInt(ym.group(0)));
                }
            }
        }
        if (current != null && isValidEducation(current)) {
            list.add(current);
        }
        return list;
    }

    private boolean isValidEducation(Education edu) {
        return (edu.getDegree() != null && !edu.getDegree().trim().isEmpty()) ||
                (edu.getInstitution() != null && !edu.getInstitution().trim().isEmpty());
    }

    // --------------------------------------------------------------------------
    // 4. Experience Extraction
    // --------------------------------------------------------------------------
    public List<Experience> extractExperience(String expText, String fullText) {
        List<Experience> list = new ArrayList<>();
        String textToParse = (expText != null && !expText.trim().isEmpty()) ? expText : fullText;
        if (textToParse == null || textToParse.trim().isEmpty()) {
            return list;
        }

        // Try Key-Value parsing
        List<Experience> kvList = parseExperienceKeyValue(textToParse);
        if (!kvList.isEmpty()) {
            return kvList;
        }

        // Free-form parsing
        String[] lines = textToParse.split("\\r?\\n");
        Experience currentExp = null;

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty()) {
                if (currentExp != null && isValidExperience(currentExp)) {
                    list.add(currentExp);
                    currentExp = null;
                }
                continue;
            }

            Matcher dateMatcher = DATE_RANGE_PATTERN.matcher(line);
            if (dateMatcher.find()) {
                // If previous experience already had dates/company, save it and create a new one
                if (currentExp != null && currentExp.getStartDate() != null) {
                    if (isValidExperience(currentExp)) {
                        list.add(currentExp);
                    }
                    currentExp = new Experience();
                } else if (currentExp == null) {
                    currentExp = new Experience();
                }

                // Check if company/title exists in the same line before dates
                String prefix = line.substring(0, dateMatcher.start()).trim();
                prefix = cleanPrefix(prefix);
                if (!prefix.isEmpty()) {
                    parseCompanyAndTitle(prefix, currentExp);
                }

                currentExp.setStartDate(parseStartDate(dateMatcher.group(1)));
                currentExp.setEndDate(parseEndDate(dateMatcher.group(2)));

            } else if (looksLikeExperienceHeader(line)) {
                if (currentExp != null && isValidExperience(currentExp)) {
                    list.add(currentExp);
                }
                currentExp = new Experience();
                parseCompanyAndTitle(line, currentExp);
            } else if (currentExp != null) {
                // Description lines
                if (currentExp.getDescription() == null) {
                    currentExp.setDescription(line);
                } else {
                    currentExp.setDescription(currentExp.getDescription() + "\n" + line);
                }
            }
        }

        if (currentExp != null && isValidExperience(currentExp)) {
            list.add(currentExp);
        }

        // Post-processing constraints
        for (Experience exp : list) {
            if (exp.getCompany() == null || exp.getCompany().trim().isEmpty()) {
                exp.setCompany("Company Not Specified");
            }
            if (exp.getJobTitle() == null || exp.getJobTitle().trim().isEmpty()) {
                exp.setJobTitle("Software Professional");
            }
            if (exp.getStartDate() == null) {
                exp.setStartDate(LocalDate.of(LocalDate.now().getYear(), 1, 1));
            }
        }

        return list;
    }

    private List<Experience> parseExperienceKeyValue(String text) {
        List<Experience> list = new ArrayList<>();
        String[] lines = text.split("\\r?\\n");
        Experience current = null;

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty()) {
                if (current != null && isValidExperience(current)) {
                    list.add(current);
                    current = null;
                }
                continue;
            }

            if (line.toLowerCase().startsWith("company:")) {
                if (current != null && isValidExperience(current)) {
                    list.add(current);
                }
                current = new Experience();
                current.setCompany(truncate(line.substring(8).trim(), 200));
            } else if (current != null && (line.toLowerCase().startsWith("role:") || line.toLowerCase().startsWith("job title:") || line.toLowerCase().startsWith("title:"))) {
                int colonIdx = line.indexOf(':');
                current.setJobTitle(truncate(line.substring(colonIdx + 1).trim(), 150));
            } else if (current != null && (line.toLowerCase().startsWith("duration:") || line.toLowerCase().startsWith("dates:"))) {
                int colonIdx = line.indexOf(':');
                String durationStr = line.substring(colonIdx + 1).trim();
                Matcher dm = DATE_RANGE_PATTERN.matcher(durationStr);
                if (dm.find()) {
                    current.setStartDate(parseStartDate(dm.group(1)));
                    current.setEndDate(parseEndDate(dm.group(2)));
                }
            } else if (current != null && line.toLowerCase().startsWith("start date:")) {
                current.setStartDate(parseStartDate(line.substring(11).trim()));
            } else if (current != null && line.toLowerCase().startsWith("end date:")) {
                current.setEndDate(parseEndDate(line.substring(9).trim()));
            } else if (current != null && line.toLowerCase().startsWith("description:")) {
                current.setDescription(line.substring(12).trim());
            } else if (current != null && current.getDescription() != null) {
                current.setDescription(current.getDescription() + "\n" + line);
            }
        }

        if (current != null && isValidExperience(current)) {
            list.add(current);
        }
        return list;
    }

    private boolean looksLikeExperienceHeader(String line) {
        String lower = line.toLowerCase();
        return line.contains(" at ") ||
                line.contains(" | ") ||
                (line.contains(" - ") && (lower.contains("developer") || lower.contains("engineer") || lower.contains("lead") || lower.contains("recruiter") || lower.contains("manager")));
    }

    private void parseCompanyAndTitle(String line, Experience exp) {
        line = cleanPrefix(line);
        if (line.contains(" at ")) {
            String[] parts = line.split(" at ", 2);
            exp.setJobTitle(truncate(cleanPrefix(parts[0]), 150));
            exp.setCompany(truncate(cleanPrefix(parts[1]), 200));
        } else if (line.contains(" | ")) {
            String[] parts = line.split("\\|", 2);
            exp.setJobTitle(truncate(cleanPrefix(parts[0]), 150));
            exp.setCompany(truncate(cleanPrefix(parts[1]), 200));
        } else if (line.contains(" - ")) {
            String[] parts = line.split(" - ", 2);
            String p0 = cleanPrefix(parts[0]);
            String p1 = cleanPrefix(parts[1]);
            if (isLikelyJobTitle(p1)) {
                exp.setCompany(truncate(p0, 200));
                exp.setJobTitle(truncate(p1, 150));
            } else {
                exp.setJobTitle(truncate(p0, 150));
                exp.setCompany(truncate(p1, 200));
            }
        } else {
            exp.setCompany(truncate(line, 200));
            exp.setJobTitle("Software Professional");
        }
    }

    private boolean isLikelyJobTitle(String text) {
        String lower = text.toLowerCase();
        return lower.contains("developer") || lower.contains("engineer") || lower.contains("lead") ||
                lower.contains("architect") || lower.contains("recruiter") || lower.contains("manager") ||
                lower.contains("analyst") || lower.contains("specialist") || lower.contains("consultant");
    }

    private boolean isValidExperience(Experience exp) {
        return (exp.getCompany() != null && !exp.getCompany().trim().isEmpty()) ||
                (exp.getJobTitle() != null && !exp.getJobTitle().trim().isEmpty());
    }

    private LocalDate parseStartDate(String str) {
        if (str == null) return LocalDate.of(LocalDate.now().getYear(), 1, 1);
        str = str.trim();
        Matcher ym = YEAR_PATTERN.matcher(str);
        if (ym.find()) {
            int year = Integer.parseInt(ym.group(0));
            int month = parseMonth(str);
            return LocalDate.of(year, month, 1);
        }
        return LocalDate.of(LocalDate.now().getYear(), 1, 1);
    }

    private LocalDate parseEndDate(String str) {
        if (str == null) return null;
        String lower = str.toLowerCase().trim();
        if (lower.contains("present") || lower.contains("current") || lower.contains("till date") || lower.contains("ongoing")) {
            return null; // NULL represents current employment in experience schema
        }
        Matcher ym = YEAR_PATTERN.matcher(str);
        if (ym.find()) {
            int year = Integer.parseInt(ym.group(0));
            int month = parseMonth(str);
            return LocalDate.of(year, month, 1);
        }
        return null;
    }

    private int parseMonth(String str) {
        String lower = str.toLowerCase();
        if (lower.contains("jan")) return 1;
        if (lower.contains("feb")) return 2;
        if (lower.contains("mar")) return 3;
        if (lower.contains("apr")) return 4;
        if (lower.contains("may")) return 5;
        if (lower.contains("jun")) return 6;
        if (lower.contains("jul")) return 7;
        if (lower.contains("aug")) return 8;
        if (lower.contains("sep")) return 9;
        if (lower.contains("oct")) return 10;
        if (lower.contains("nov")) return 11;
        if (lower.contains("dec")) return 12;
        return 1;
    }

    // --------------------------------------------------------------------------
    // 5. Projects Extraction
    // --------------------------------------------------------------------------
    public List<Project> extractProjects(String projText, String fullText) {
        List<Project> list = new ArrayList<>();
        String textToParse = (projText != null && !projText.trim().isEmpty()) ? projText : fullText;
        if (textToParse == null || textToParse.trim().isEmpty()) {
            return list;
        }

        // Key-Value parsing
        List<Project> kvList = parseProjectsKeyValue(textToParse);
        if (!kvList.isEmpty()) {
            return kvList;
        }

        // Free-form parsing
        String[] lines = textToParse.split("\\r?\\n");
        Project current = null;

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty()) {
                if (current != null && isValidProject(current)) {
                    list.add(current);
                    current = null;
                }
                continue;
            }

            // Check if line contains a project header / title
            if (line.toLowerCase().startsWith("project:") || line.toLowerCase().startsWith("project name:")) {
                if (current != null && isValidProject(current)) {
                    list.add(current);
                }
                current = new Project();
                int colonIdx = line.indexOf(':');
                current.setProjectName(truncate(line.substring(colonIdx + 1).trim(), 200));
            } else if (current == null && (line.startsWith("*") || line.startsWith("-") || line.matches("^[A-Z0-9].*"))) {
                current = new Project();
                String cleanTitle = line.replaceFirst("^[\\*\\-\\•]\\s*", "").trim();
                current.setProjectName(truncate(cleanTitle, 200));
            } else if (current != null) {
                // Check technologies
                if (line.toLowerCase().startsWith("technologies:") || line.toLowerCase().startsWith("tech stack:") || line.toLowerCase().startsWith("tools:")) {
                    int colonIdx = line.indexOf(':');
                    current.setTechnologies(truncate(line.substring(colonIdx + 1).trim(), 500));
                    continue;
                }

                // Check URL
                Matcher urlMatcher = URL_PATTERN.matcher(line);
                if (urlMatcher.find()) {
                    current.setProjectUrl(truncate(urlMatcher.group(0), 500));
                }

                // Append description
                if (current.getDescription() == null) {
                    current.setDescription(line);
                } else {
                    current.setDescription(current.getDescription() + "\n" + line);
                }
            }
        }

        if (current != null && isValidProject(current)) {
            list.add(current);
        }

        return list;
    }

    private List<Project> parseProjectsKeyValue(String text) {
        List<Project> list = new ArrayList<>();
        String[] lines = text.split("\\r?\\n");
        Project current = null;

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty()) {
                if (current != null && isValidProject(current)) {
                    list.add(current);
                    current = null;
                }
                continue;
            }

            if (line.toLowerCase().startsWith("project name:") || line.toLowerCase().startsWith("project:")) {
                if (current != null && isValidProject(current)) {
                    list.add(current);
                }
                current = new Project();
                int colonIdx = line.indexOf(':');
                current.setProjectName(truncate(line.substring(colonIdx + 1).trim(), 200));
            } else if (current != null && (line.toLowerCase().startsWith("technologies:") || line.toLowerCase().startsWith("tech stack:"))) {
                int colonIdx = line.indexOf(':');
                current.setTechnologies(truncate(line.substring(colonIdx + 1).trim(), 500));
            } else if (current != null && (line.toLowerCase().startsWith("url:") || line.toLowerCase().startsWith("link:") || line.toLowerCase().startsWith("github:"))) {
                int colonIdx = line.indexOf(':');
                current.setProjectUrl(truncate(line.substring(colonIdx + 1).trim(), 500));
            } else if (current != null && line.toLowerCase().startsWith("description:")) {
                int colonIdx = line.indexOf(':');
                current.setDescription(line.substring(colonIdx + 1).trim());
            } else if (current != null) {
                if (current.getDescription() == null) {
                    current.setDescription(line);
                } else {
                    current.setDescription(current.getDescription() + "\n" + line);
                }
            }
        }

        if (current != null && isValidProject(current)) {
            list.add(current);
        }
        return list;
    }

    private boolean isValidProject(Project p) {
        return p.getProjectName() != null && !p.getProjectName().trim().isEmpty();
    }

    // --------------------------------------------------------------------------
    // 6. Certifications Extraction
    // --------------------------------------------------------------------------
    public List<Certification> extractCertifications(String certText, String fullText) {
        List<Certification> list = new ArrayList<>();
        String textToParse = (certText != null && !certText.trim().isEmpty()) ? certText : fullText;
        if (textToParse == null || textToParse.trim().isEmpty()) {
            return list;
        }

        // Key-Value parsing
        List<Certification> kvList = parseCertificationsKeyValue(textToParse);
        if (!kvList.isEmpty()) {
            return kvList;
        }

        // Free-form parsing
        String[] lines = textToParse.split("\\r?\\n");
        Certification current = null;

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty()) {
                if (current != null && isValidCertification(current)) {
                    list.add(current);
                    current = null;
                }
                continue;
            }

            if (line.toLowerCase().startsWith("certification:") || line.toLowerCase().startsWith("certificate:") || line.toLowerCase().startsWith("name:")) {
                if (current != null && isValidCertification(current)) {
                    list.add(current);
                }
                current = new Certification();
                int colonIdx = line.indexOf(':');
                current.setCertificationName(truncate(line.substring(colonIdx + 1).trim(), 255));
            } else if (current == null && (line.startsWith("*") || line.startsWith("-") || line.matches("^[A-Z0-9].*"))) {
                current = new Certification();
                String clean = line.replaceFirst("^[\\*\\-\\•]\\s*", "").trim();
                parseCertificationLine(clean, current);
            } else if (current != null) {
                if (line.toLowerCase().startsWith("issuer:") || line.toLowerCase().startsWith("organization:") || line.toLowerCase().startsWith("issuing organization:")) {
                    int colonIdx = line.indexOf(':');
                    current.setIssuingOrganization(truncate(line.substring(colonIdx + 1).trim(), 255));
                } else if (line.toLowerCase().startsWith("credential id:") || line.toLowerCase().startsWith("id:")) {
                    int colonIdx = line.indexOf(':');
                    current.setCredentialId(truncate(line.substring(colonIdx + 1).trim(), 150));
                } else if (line.toLowerCase().startsWith("url:") || line.toLowerCase().startsWith("link:")) {
                    int colonIdx = line.indexOf(':');
                    current.setCredentialUrl(truncate(line.substring(colonIdx + 1).trim(), 500));
                } else if (line.toLowerCase().startsWith("date:") || line.toLowerCase().startsWith("issue date:")) {
                    int colonIdx = line.indexOf(':');
                    current.setIssueDate(parseStartDate(line.substring(colonIdx + 1).trim()));
                } else {
                    // Check URL in line
                    Matcher um = URL_PATTERN.matcher(line);
                    if (um.find()) {
                        current.setCredentialUrl(truncate(um.group(0), 500));
                    }
                    // Check date
                    Matcher ym = YEAR_PATTERN.matcher(line);
                    if (ym.find() && current.getIssueDate() == null) {
                        try {
                            current.setIssueDate(LocalDate.of(Integer.parseInt(ym.group(0)), 1, 1));
                        } catch (Exception ignored) {}
                    }
                }
            }
        }

        if (current != null && isValidCertification(current)) {
            list.add(current);
        }

        // Post-processing constraints
        for (Certification c : list) {
            if (c.getIssuingOrganization() == null || c.getIssuingOrganization().trim().isEmpty()) {
                c.setIssuingOrganization("Professional Organization");
            }
            if (c.getCertificationName() == null || c.getCertificationName().trim().isEmpty()) {
                c.setCertificationName("Professional Certification");
            }
        }

        return list;
    }

    private List<Certification> parseCertificationsKeyValue(String text) {
        List<Certification> list = new ArrayList<>();
        String[] lines = text.split("\\r?\\n");
        Certification current = null;

        for (String rawLine : lines) {
            String line = rawLine.trim();
            if (line.isEmpty()) {
                if (current != null && isValidCertification(current)) {
                    list.add(current);
                    current = null;
                }
                continue;
            }

            if (line.toLowerCase().startsWith("certification name:") || line.toLowerCase().startsWith("certification:") || line.toLowerCase().startsWith("certificate:")) {
                if (current != null && isValidCertification(current)) {
                    list.add(current);
                }
                current = new Certification();
                int colonIdx = line.indexOf(':');
                current.setCertificationName(truncate(line.substring(colonIdx + 1).trim(), 255));
            } else if (current != null && (line.toLowerCase().startsWith("issuing organization:") || line.toLowerCase().startsWith("issuer:") || line.toLowerCase().startsWith("organization:"))) {
                int colonIdx = line.indexOf(':');
                current.setIssuingOrganization(truncate(line.substring(colonIdx + 1).trim(), 255));
            } else if (current != null && (line.toLowerCase().startsWith("issue date:") || line.toLowerCase().startsWith("date:"))) {
                int colonIdx = line.indexOf(':');
                current.setIssueDate(parseStartDate(line.substring(colonIdx + 1).trim()));
            } else if (current != null && (line.toLowerCase().startsWith("credential id:") || line.toLowerCase().startsWith("id:"))) {
                int colonIdx = line.indexOf(':');
                current.setCredentialId(truncate(line.substring(colonIdx + 1).trim(), 150));
            } else if (current != null && (line.toLowerCase().startsWith("credential url:") || line.toLowerCase().startsWith("url:") || line.toLowerCase().startsWith("link:"))) {
                int colonIdx = line.indexOf(':');
                current.setCredentialUrl(truncate(line.substring(colonIdx + 1).trim(), 500));
            }
        }

        if (current != null && isValidCertification(current)) {
            list.add(current);
        }
        return list;
    }

    private void parseCertificationLine(String line, Certification cert) {
        if (line.contains(" - ")) {
            String[] parts = line.split(" - ", 2);
            cert.setCertificationName(truncate(parts[0].trim(), 255));
            String org = parts[1].replaceAll("\\(\\s*\\d{4}\\s*\\)", "").trim();
            cert.setIssuingOrganization(truncate(org, 255));
        } else {
            cert.setCertificationName(truncate(line, 255));
            String lower = line.toLowerCase();
            if (lower.contains("aws") || lower.contains("amazon")) cert.setIssuingOrganization("Amazon Web Services");
            else if (lower.contains("microsoft") || lower.contains("azure")) cert.setIssuingOrganization("Microsoft");
            else if (lower.contains("google")) cert.setIssuingOrganization("Google Cloud");
            else if (lower.contains("oracle")) cert.setIssuingOrganization("Oracle");
            else if (lower.contains("cisco")) cert.setIssuingOrganization("Cisco");
            else if (lower.contains("kubernetes") || lower.contains("cka")) cert.setIssuingOrganization("CNCF");
            else cert.setIssuingOrganization("Professional Organization");
        }

        // Year check
        Matcher ym = YEAR_PATTERN.matcher(line);
        if (ym.find()) {
            try {
                cert.setIssueDate(LocalDate.of(Integer.parseInt(ym.group(0)), 1, 1));
            } catch (Exception ignored) {}
        }
    }

    private boolean isValidCertification(Certification c) {
        return c.getCertificationName() != null && !c.getCertificationName().trim().isEmpty();
    }

    // --------------------------------------------------------------------------
    // Helpers
    // --------------------------------------------------------------------------
    private String cleanInstitution(String inst) {
        if (inst == null) return null;
        return inst.replaceAll("^[\\-\\•\\*\\s,;|]+", "")
                .replaceAll("[,\\|\\(].*$", "")
                .trim();
    }

    private String cleanField(String field) {
        if (field == null) return null;
        return field.replaceAll("^[\\-\\•\\*\\s,;|]+", "")
                .replaceAll("[,\\|\\(].*$", "")
                .trim();
    }

    private String cleanPrefix(String prefix) {
        if (prefix == null) return "";
        return prefix.replaceAll("[\\(\\[\\-,|\\s]+$", "").replaceAll("^[\\*\\-\\•\\s]+", "").trim();
    }

    private String truncate(String str, int maxLen) {
        if (str == null) return null;
        str = str.trim();
        return str.length() <= maxLen ? str : str.substring(0, maxLen);
    }
}
