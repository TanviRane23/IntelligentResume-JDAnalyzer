package com.example.intelligentresume.parser;

import com.example.intelligentresume.entity.RequirementType;
import com.example.intelligentresume.entity.Skill;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Deterministic Job Description Parser & Skill Classifier (Phase 8).
 * Extracts structured job attributes:
 * - responsibilities
 * - qualifications
 * - educationRequirement
 * - experienceRequirement
 * - required skills categorized as REQUIRED vs PREFERRED based on textual evidence.
 */
@Component
public class JobDescriptionParser {

    private static final Logger log = LoggerFactory.getLogger(JobDescriptionParser.class);

    private static final Pattern RESPONSIBILITIES_HEADER = Pattern.compile(
            "(?i)^\\s*(?:responsibilities|key\\s+responsibilities|role\\s+responsibilities|duties|what\\s+you('ll|\\s+will)\\s+do|what\\s+you'll\\s+be\\s+doing|the\\s+role)\\s*[:\\-]?\\s*$"
    );

    private static final Pattern REQUIRED_HEADER = Pattern.compile(
            "(?i)^\\s*(?:minimum\\s+qualifications|basic\\s+qualifications|requirements|required\\s+qualifications|must\\s+have|what\\s+we\\s+are\\s+looking\\s+for|core\\s+requirements|required\\s+skills|technical\\s+requirements|who\\s+you\\s+are)\\s*[:\\-]?\\s*$"
    );

    private static final Pattern PREFERRED_HEADER = Pattern.compile(
            "(?i)^\\s*(?:preferred\\s+qualifications|nice\\s+to\\s+have|bonus\\s+points|preferred\\s+skills|desired\\s+qualifications|good\\s+to\\s+have|desired\\s+skills|bonus\\s+qualifications|bonus)\\s*[:\\-]?\\s*$"
    );

    private static final Pattern QUALIFICATIONS_HEADER = Pattern.compile(
            "(?i)^\\s*(?:qualifications|skills\\s*(&|and)\\s*experience|skills\\s+required)\\s*[:\\-]?\\s*$"
    );

    private static final Pattern EDU_REGEX = Pattern.compile(
            "(?i)\\b(?:Bachelor(?:'s)?(?:\\s+degree)?|Master(?:'s)?(?:\\s+degree)?|Doctorate|PhD|B\\.?Tech|B\\.?E\\.?|B\\.?S\\b|M\\.?S\\b|M\\.?Tech|MCA|Degree\\s+in\\s+[A-Za-z\\s&/]+|equivalent\\s+practical\\s+experience)[^\\n.]*"
    );

    private static final Pattern EXP_REGEX = Pattern.compile(
            "(?i)(?:\\b(?:\\d+\\+?\\s*(?:to|-)\\s*\\d+\\+?|\\d+\\+?)\\s*(?:years?|yrs?)(?:\\s+of)?(?:\\s+relevant|\\s+professional|\\s+industry)?\\s+(?:experience|exp|hands-on\\s+experience)[^\\n.]*)"
    );

    // Known Skill Aliases (Alias -> Canonical name in database)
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
    SKILL_ALIASES.put("rest", "REST API");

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
}

    private enum JDSection {
        RESPONSIBILITIES,
        REQUIRED_QUALIFICATIONS,
        PREFERRED_QUALIFICATIONS,
        GENERAL_QUALIFICATIONS,
        GENERAL
    }

    public ParsedJobDescriptionData parseJobDescription(String descriptionText, List<Skill> activeSkills) {
        if (descriptionText == null || descriptionText.trim().isEmpty()) {
            return new ParsedJobDescriptionData();
        }

        // 1. Partition JD text into sections
        Map<JDSection, StringBuilder> sectionBuilders = new EnumMap<>(JDSection.class);
        for (JDSection sec : JDSection.values()) {
            sectionBuilders.put(sec, new StringBuilder());
        }

        String[] lines = descriptionText.split("\\r?\\n");
        JDSection currentSection = JDSection.GENERAL;

        for (String rawLine : lines) {
            String trimmed = rawLine.trim();
            if (trimmed.isEmpty()) continue;

            if (RESPONSIBILITIES_HEADER.matcher(trimmed).matches()) {
                currentSection = JDSection.RESPONSIBILITIES;
                continue;
            } else if (REQUIRED_HEADER.matcher(trimmed).matches()) {
                currentSection = JDSection.REQUIRED_QUALIFICATIONS;
                continue;
            } else if (PREFERRED_HEADER.matcher(trimmed).matches()) {
                currentSection = JDSection.PREFERRED_QUALIFICATIONS;
                continue;
            } else if (QUALIFICATIONS_HEADER.matcher(trimmed).matches()) {
                currentSection = JDSection.GENERAL_QUALIFICATIONS;
                continue;
            }

            sectionBuilders.get(currentSection).append(trimmed).append("\n");
        }

        String responsibilitiesText = sectionBuilders.get(JDSection.RESPONSIBILITIES).toString().trim();
        String requiredText = sectionBuilders.get(JDSection.REQUIRED_QUALIFICATIONS).toString().trim();
        String preferredText = sectionBuilders.get(JDSection.PREFERRED_QUALIFICATIONS).toString().trim();
        String generalQualText = sectionBuilders.get(JDSection.GENERAL_QUALIFICATIONS).toString().trim();

        // Combined qualifications text
        StringBuilder qualCombined = new StringBuilder();
        if (!requiredText.isEmpty()) qualCombined.append(requiredText).append("\n");
        if (!preferredText.isEmpty()) qualCombined.append(preferredText).append("\n");
        if (!generalQualText.isEmpty()) qualCombined.append(generalQualText).append("\n");

        // 2. Extract Education Requirement
        String educationRequirement = extractEducationRequirement(descriptionText);

        // 3. Extract Experience Requirement
        String experienceRequirement = extractExperienceRequirement(descriptionText);

        // 4. Extract and classify Skills (REQUIRED vs PREFERRED)
        Map<Skill, RequirementType> classifiedSkills = classifySkills(
                preferredText,
                requiredText,
                generalQualText + "\n" + responsibilitiesText + "\n" + descriptionText,
                activeSkills
        );

        log.info("Parsed Job Description: ClassifiedSkills={}, HasResponsibilities={}, HasQualifications={}",
                classifiedSkills.size(), !responsibilitiesText.isEmpty(), qualCombined.length() > 0);

        return new ParsedJobDescriptionData(
                educationRequirement,
                experienceRequirement,
                responsibilitiesText.isEmpty() ? null : responsibilitiesText,
                qualCombined.length() == 0 ? null : qualCombined.toString().trim(),
                classifiedSkills
        );
    }

    private String extractEducationRequirement(String text) {
        Matcher m = EDU_REGEX.matcher(text);
        if (m.find()) {
            return m.group(0).trim();
        }
        return null;
    }

    private String extractExperienceRequirement(String text) {
        Matcher m = EXP_REGEX.matcher(text);
        if (m.find()) {
            return m.group(0).trim();
        }
        return null;
    }

    private Map<Skill, RequirementType> classifySkills(
            String preferredSectionText,
            String requiredSectionText,
            String generalText,
            List<Skill> activeSkills) {

        Map<Skill, RequirementType> result = new LinkedHashMap<>();
        if (activeSkills == null || activeSkills.isEmpty()) {
            return result;
        }

        Map<String, Skill> skillByName = new HashMap<>();
        for (Skill s : activeSkills) {
            skillByName.put(s.getName().toLowerCase(), s);
        }

        // 1. Identify Preferred Skills
        Set<Skill> preferredSkills = new HashSet<>();
        if (!preferredSectionText.isEmpty()) {
            preferredSkills = findSkillsInText(preferredSectionText, skillByName, activeSkills);
        }

        // 2. Identify Required Skills
        Set<Skill> requiredSkills = new HashSet<>();
        if (!requiredSectionText.isEmpty()) {
            requiredSkills = findSkillsInText(requiredSectionText, skillByName, activeSkills);
        }

        // 3. Identify Skills in General Text / Responsibilities
        Set<Skill> generalSkills = findSkillsInText(generalText, skillByName, activeSkills);

        // Populate classifications:
        // Skills in requiredSectionText -> REQUIRED
        for (Skill s : requiredSkills) {
            result.put(s, RequirementType.REQUIRED);
        }

        // Skills in preferredSectionText -> PREFERRED (unless already in REQUIRED)
        for (Skill s : preferredSkills) {
            if (!result.containsKey(s)) {
                result.put(s, RequirementType.PREFERRED);
            }
        }

        // Skills found in general text outside preferred section -> REQUIRED
        for (Skill s : generalSkills) {
            if (!result.containsKey(s)) {
                result.put(s, RequirementType.REQUIRED);
            }
        }

        return result;
    }

    private Set<Skill> findSkillsInText(String text, Map<String, Skill> skillByName, List<Skill> activeSkills) {
        Set<Skill> found = new LinkedHashSet<>();
        if (text == null || text.trim().isEmpty()) {
            return found;
        }

        // Check aliases and direct names
        for (Map.Entry<String, String> entry : SKILL_ALIASES.entrySet()) {
            String alias = entry.getKey();
            String canonicalName = entry.getValue();

            Skill targetSkill = skillByName.get(canonicalName.toLowerCase());
            if (targetSkill == null) continue;

            if (matchesSkillToken(text, alias)) {
                found.add(targetSkill);
            }
        }

        // Check any active database skills
        for (Skill skill : activeSkills) {
            if (!found.contains(skill)) {
                if (matchesSkillToken(text, skill.getName())) {
                    found.add(skill);
                }
            }
        }

        return found;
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
}
