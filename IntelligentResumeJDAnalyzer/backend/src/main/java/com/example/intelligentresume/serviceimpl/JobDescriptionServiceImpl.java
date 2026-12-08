package com.example.intelligentresume.serviceimpl;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.example.intelligentresume.dto.JobDescriptionRequest;
import com.example.intelligentresume.dto.JobDescriptionResponse;
import com.example.intelligentresume.dto.JobRequiredSkillResponse;
import com.example.intelligentresume.entity.JobDescription;
import com.example.intelligentresume.entity.JobRequiredSkill;
import com.example.intelligentresume.entity.JobRequiredSkillId;
import com.example.intelligentresume.entity.RequirementType;
import com.example.intelligentresume.entity.Skill;
import com.example.intelligentresume.entity.SkillStatus;
import com.example.intelligentresume.entity.SourceType;
import com.example.intelligentresume.entity.User;
import com.example.intelligentresume.exception.DocumentParsingException;
import com.example.intelligentresume.exception.InvalidFileException;
import com.example.intelligentresume.exception.ResourceNotFoundException;
import com.example.intelligentresume.exception.ValidationException;
import com.example.intelligentresume.parser.JobDescriptionParser;
import com.example.intelligentresume.parser.ParsedJobDescriptionData;
import com.example.intelligentresume.parser.ResumeParser;
import com.example.intelligentresume.parser.ResumeParserFactory;
import com.example.intelligentresume.repository.JobDescriptionRepository;
import com.example.intelligentresume.repository.JobRequiredSkillRepository;
import com.example.intelligentresume.repository.SkillRepository;
import com.example.intelligentresume.repository.UserRepository;
import com.example.intelligentresume.security.SecurityUtil;
import com.example.intelligentresume.service.JobDescriptionService;

@Service
@Transactional
public class JobDescriptionServiceImpl
        implements JobDescriptionService {

    private static final Logger log
            = LoggerFactory.getLogger(
                    JobDescriptionServiceImpl.class);

    private final JobDescriptionRepository jobDescriptionRepository;
    private final JobRequiredSkillRepository jobRequiredSkillRepository;
    private final UserRepository userRepository;
    private final SkillRepository skillRepository;
    private final SecurityUtil securityUtil;
    private final JobDescriptionParser jobDescriptionParser;
    private final ResumeParserFactory resumeParserFactory;

    @Value("${app.upload.max-file-size-bytes:10485760}")
    private long maxFileSizeBytes;

    public JobDescriptionServiceImpl(
            JobDescriptionRepository jobDescriptionRepository,
            JobRequiredSkillRepository jobRequiredSkillRepository,
            UserRepository userRepository,
            SkillRepository skillRepository,
            SecurityUtil securityUtil,
            JobDescriptionParser jobDescriptionParser,
            ResumeParserFactory resumeParserFactory) {

        this.jobDescriptionRepository
                = jobDescriptionRepository;

        this.jobRequiredSkillRepository
                = jobRequiredSkillRepository;

        this.userRepository
                = userRepository;

        this.skillRepository
                = skillRepository;

        this.securityUtil
                = securityUtil;

        this.jobDescriptionParser
                = jobDescriptionParser;

        this.resumeParserFactory
                = resumeParserFactory;
    }

    @Override
    public JobDescriptionResponse createJobDescription(
            JobDescriptionRequest request) {

        // 1. Authenticate user
        Long currentUserId
                = securityUtil.getCurrentUserId();

        if (currentUserId == null) {

            throw new AccessDeniedException(
                    "User must be authenticated to create job descriptions.");
        }

        User user
                = userRepository.findById(currentUserId)
                        .orElseThrow(()
                                -> new ResourceNotFoundException(
                                "User",
                                "id",
                                currentUserId));

        // 2. Validate input
        if (request == null) {

            throw new ValidationException(
                    "Job description request payload cannot be empty.");
        }

        if (request.getJobTitle() == null
                || request.getJobTitle().trim().isEmpty()) {

            throw new ValidationException(
                    "Job title is required and cannot be empty.");
        }

        if (request.getDescription() == null
                || request.getDescription().trim().isEmpty()) {

            throw new ValidationException(
                    "Job description content is required and cannot be empty.");
        }

        String jobTitle
                = request.getJobTitle().trim();

        String description
                = request.getDescription().trim();

        String company
                = request.getCompany() != null
                ? request.getCompany().trim()
                : null;

        // 3. Fetch active skills
        List<Skill> activeSkills
                = skillRepository.findByStatus(
                        SkillStatus.ACTIVE);

        // 4. Parse JD
        ParsedJobDescriptionData parsedData
                = jobDescriptionParser.parseJobDescription(
                        description,
                        activeSkills);

        // 5. Build entity
        JobDescription jd
                = new JobDescription();

        jd.setUser(user);
        jd.setJobTitle(jobTitle);
        jd.setCompany(company);
        jd.setDescription(description);
        jd.setSourceType(SourceType.TEXT);

        jd.setResponsibilities(
                request.getResponsibilities() != null
                && !request.getResponsibilities()
                        .trim().isEmpty()
                        ? request.getResponsibilities().trim()
                        : parsedData.getResponsibilities());

        jd.setQualifications(
                request.getQualifications() != null
                && !request.getQualifications()
                        .trim().isEmpty()
                        ? request.getQualifications().trim()
                        : parsedData.getQualifications());

        jd.setEducationRequirement(
                request.getEducationRequirement() != null
                && !request.getEducationRequirement()
                        .trim().isEmpty()
                        ? request.getEducationRequirement().trim()
                        : parsedData.getEducationRequirement());

        jd.setExperienceRequirement(
                request.getExperienceRequirement() != null
                && !request.getExperienceRequirement()
                        .trim().isEmpty()
                        ? request.getExperienceRequirement().trim()
                        : parsedData.getExperienceRequirement());

        // 6. Save JD
        JobDescription savedJd
                = jobDescriptionRepository.saveAndFlush(jd);

        // 7. Save required skills
        List<JobRequiredSkill> requiredSkillsList
                = persistJobRequiredSkills(
                        savedJd,
                        parsedData.getRequiredSkills());

        log.info(
                "Created Job Description ID={} by user ID={}, extracted {} skills",
                savedJd.getId(),
                currentUserId,
                requiredSkillsList.size());

        return mapToResponse(savedJd);
    }

    @Override
    public JobDescriptionResponse createJobDescriptionFromFile(
            MultipartFile file,
            String jobTitleParam,
            String companyParam) {

        // 1. Authenticate user
        Long currentUserId
                = securityUtil.getCurrentUserId();

        if (currentUserId == null) {

            throw new AccessDeniedException(
                    "User must be authenticated to upload job descriptions.");
        }

        User user
                = userRepository.findById(currentUserId)
                        .orElseThrow(()
                                -> new ResourceNotFoundException(
                                "User",
                                "id",
                                currentUserId));

        // 2. Basic file validation
        if (file == null
                || file.isEmpty()
                || file.getSize() == 0) {

            throw new InvalidFileException(
                    "Uploaded file cannot be empty. "
                    + "Please select a valid document.");
        }

        if (file.getSize() > maxFileSizeBytes) {

            throw new InvalidFileException(String.format(
                    "File size (%d bytes) exceeds the maximum allowed "
                    + "limit of %d bytes (10MB).",
                    file.getSize(),
                    maxFileSizeBytes));
        }

        // 3. Filename validation
        String rawFilename
                = file.getOriginalFilename();

        if (rawFilename == null
                || rawFilename.trim().isEmpty()) {

            throw new InvalidFileException(
                    "Filename is missing. Please select a valid file.");
        }

        if (rawFilename.contains("..")
                || rawFilename.contains("/")
                || rawFilename.contains("\\")) {

            throw new InvalidFileException(
                    "Invalid filename containing path traversal characters: "
                    + rawFilename);
        }

        String cleanFilename
                = Paths.get(rawFilename)
                        .getFileName()
                        .toString();

        // 4. Extension validation
        int dotIndex
                = cleanFilename.lastIndexOf('.');

        if (dotIndex == -1) {

            throw new InvalidFileException(
                    "File has no extension. "
                    + "Supported types are PDF, DOCX, and TXT.");
        }

        String extension
                = cleanFilename.substring(dotIndex)
                        .toLowerCase();

        if (!extension.equals(".pdf")
                && !extension.equals(".docx")
                && !extension.equals(".txt")) {

            throw new InvalidFileException(
                    "Unsupported file type: '"
                    + extension
                    + "'. Supported types are PDF, DOCX, and TXT.");
        }

        // 5. Extract text
        String extractedText;

        if (extension.equals(".txt")) {

            try {

                extractedText
                        = new String(
                                file.getBytes(),
                                StandardCharsets.UTF_8);

            } catch (IOException e) {

                throw new InvalidFileException(
                        "Failed to read text file: "
                        + e.getMessage(),
                        e);
            }

        } else {

            /*
             * Validate PDF / DOCX content.
             */
            try (InputStream is
                    = file.getInputStream()) {

                /*
                 * Read first 1024 bytes instead of only 8 bytes.
                 */
                byte[] header
                        = new byte[1024];

                int bytesRead
                        = is.read(header);

                if (bytesRead < 4) {

                    throw new InvalidFileException(
                            "Corrupted or incomplete file content.");
                }

                if (extension.equals(".pdf")) {

                    /*
                     * Search first 1024 bytes for %PDF.
                     */
                    boolean validPdf = false;

                    for (int i = 0;
                            i <= bytesRead - 4;
                            i++) {

                        if (header[i] == 0x25
                                && header[i + 1] == 0x50
                                && header[i + 2] == 0x44
                                && header[i + 3] == 0x46) {

                            validPdf = true;
                            break;
                        }
                    }

                    if (!validPdf) {

                        throw new InvalidFileException(
                                "File content is not a valid PDF document.");
                    }

                } else if (extension.equals(".docx")) {

                    /*
                     * DOCX is a ZIP archive.
                     */
                    if (header[0] != 0x50
                            || header[1] != 0x4B) {

                        throw new InvalidFileException(
                                "File content is not a valid DOCX document.");
                    }
                }

            } catch (IOException e) {

                throw new InvalidFileException(
                        "Failed to read file for header verification: "
                        + e.getMessage(),
                        e);
            }

            // 6. Create temporary file
            Path tempFile = null;

            try {

                tempFile
                        = Files.createTempFile(
                                "jd_upload_",
                                extension);

                file.transferTo(
                        tempFile.toFile());

                // 7. Resolve parser
                ResumeParser parser
                        = resumeParserFactory.getParser(
                                extension
                                        .replace(".", "")
                                        .toUpperCase());

                // 8. Extract text
                extractedText
                        = parser.extractText(
                                tempFile.toFile());

            } catch (IOException e) {

                throw new InvalidFileException(
                        "Failed to process uploaded file: "
                        + e.getMessage(),
                        e);

            } finally {

                if (tempFile != null) {

                    try {

                        Files.deleteIfExists(
                                tempFile);

                    } catch (IOException ignored) {
                    }
                }
            }
        }

        // 9. Check extracted text
        if (extractedText == null
                || extractedText.trim().isEmpty()) {

            throw new DocumentParsingException(
                    "No readable text found in document. "
                    + "Document may be blank or image-only.");
        }

        // 10. Determine Job Title
        String resolvedJobTitle
                = jobTitleParam != null
                && !jobTitleParam.trim().isEmpty()
                ? jobTitleParam.trim()
                : null;

        if (resolvedJobTitle == null) {

            String baseName
                    = cleanFilename
                            .substring(0, dotIndex)
                            .replace("_", " ")
                            .replace("-", " ")
                            .trim();

            if (!baseName.isEmpty()) {
                resolvedJobTitle = baseName;
            }
        }

        if (resolvedJobTitle == null
                || resolvedJobTitle.trim().isEmpty()) {

            throw new ValidationException(
                    "Job title is required and could not be determined "
                    + "from the uploaded file.");
        }

        String resolvedCompany
                = companyParam != null
                && !companyParam.trim().isEmpty()
                ? companyParam.trim()
                : null;

        // 11. Parse structured data
        List<Skill> activeSkills
                = skillRepository.findByStatus(
                        SkillStatus.ACTIVE);

        ParsedJobDescriptionData parsedData
                = jobDescriptionParser.parseJobDescription(
                        extractedText,
                        activeSkills);

        // 12. Build entity
        JobDescription jd
                = new JobDescription();

        jd.setUser(user);
        jd.setJobTitle(resolvedJobTitle);
        jd.setCompany(resolvedCompany);
        jd.setDescription(extractedText.trim());
        jd.setSourceType(SourceType.FILE);

        jd.setResponsibilities(
                parsedData.getResponsibilities());

        jd.setQualifications(
                parsedData.getQualifications());

        jd.setEducationRequirement(
                parsedData.getEducationRequirement());

        jd.setExperienceRequirement(
                parsedData.getExperienceRequirement());

        // 13. Save
        JobDescription savedJd
                = jobDescriptionRepository
                        .saveAndFlush(jd);

        // 14. Save skills
        List<JobRequiredSkill> requiredSkillsList
                = persistJobRequiredSkills(
                        savedJd,
                        parsedData.getRequiredSkills());

        log.info(
                "Created Job Description from file ID={} "
                + "by user ID={}, extracted {} skills",
                savedJd.getId(),
                currentUserId,
                requiredSkillsList.size());

        return mapToResponse(savedJd);
    }

    @Override
    @Transactional(readOnly = true)
    public List<JobDescriptionResponse>
            getMyJobDescriptions() {

        Long currentUserId
                = securityUtil.getCurrentUserId();

        if (currentUserId == null) {

            throw new AccessDeniedException(
                    "User must be authenticated to view job descriptions.");
        }

        return jobDescriptionRepository
                .findByUserId(currentUserId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public JobDescriptionResponse
            getJobDescriptionById(Long id) {

        JobDescription jd
                = jobDescriptionRepository.findById(id)
                        .orElseThrow(()
                                -> new ResourceNotFoundException(
                                "JobDescription",
                                "id",
                                id));

        securityUtil.verifyOwnership(
                jd.getUser().getId());

        return mapToResponse(jd);
    }

    @Override
    public void deleteJobDescription(Long id) {

        JobDescription jd
                = jobDescriptionRepository.findById(id)
                        .orElseThrow(()
                                -> new ResourceNotFoundException(
                                "JobDescription",
                                "id",
                                id));

        securityUtil.verifyOwnership(
                jd.getUser().getId());

        jobDescriptionRepository.delete(jd);

        log.info(
                "Deleted Job Description ID={} by user ID={}",
                id,
                securityUtil.getCurrentUserId());
    }

    @Override
    @Transactional(readOnly = true)
    public List<JobDescriptionResponse>
            getJobDescriptionsByUserId(Long userId) {

        securityUtil.verifyOwnership(userId);

        return jobDescriptionRepository
                .findByUserId(userId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    private List<JobRequiredSkill>
            persistJobRequiredSkills(
                    JobDescription jd,
                    Map<Skill, RequirementType> skillsMap) {

        jd.getRequiredSkills().clear();

        if (skillsMap == null
                || skillsMap.isEmpty()) {

            return Collections.emptyList();
        }

        Set<Long> processedSkillIds
                = new HashSet<>();

        for (Map.Entry<Skill, RequirementType> entry
                : skillsMap.entrySet()) {

            Skill skill
                    = entry.getKey();

            if (skill == null
                    || skill.getId() == null
                    || processedSkillIds.contains(
                            skill.getId())) {

                continue;
            }

            processedSkillIds.add(
                    skill.getId());

            RequirementType reqType
                    = entry.getValue() != null
                    ? entry.getValue()
                    : RequirementType.REQUIRED;

            JobRequiredSkill jrs
                    = new JobRequiredSkill();

            jrs.setId(
                    new JobRequiredSkillId(
                            jd.getId(),
                            skill.getId()));

            jrs.setJobDescription(jd);
            jrs.setSkill(skill);
            jrs.setRequirementType(reqType);

            jd.getRequiredSkills().add(jrs);
        }

        JobDescription saved
                = jobDescriptionRepository
                        .saveAndFlush(jd);

        return saved.getRequiredSkills();
    }

    private JobDescriptionResponse
            mapToResponse(JobDescription jd) {

        List<JobRequiredSkillResponse> skillResponses
                = new ArrayList<>();

        List<JobRequiredSkill> reqSkills
                = jd.getRequiredSkills();

        if (reqSkills == null
                || reqSkills.isEmpty()) {

            reqSkills
                    = jobRequiredSkillRepository
                            .findByJobDescriptionId(
                                    jd.getId());
        }

        if (reqSkills != null) {

            for (JobRequiredSkill jrs
                    : reqSkills) {

                if (jrs.getSkill() != null) {

                    skillResponses.add(
                            new JobRequiredSkillResponse(
                                    jrs.getSkill().getId(),
                                    jrs.getSkill().getName(),
                                    jrs.getSkill().getCategory(),
                                    jrs.getRequirementType() != null
                                    ? jrs.getRequirementType().name()
                                    : RequirementType.REQUIRED.name()
                            )
                    );
                }
            }
        }

        // Sort required first, preferred second
        skillResponses.sort((a, b) -> {

            int typeCompare
                    = a.getRequirementType()
                            .compareTo(
                                    b.getRequirementType());

            if (typeCompare != 0) {
                return typeCompare;
            }

            return a.getSkillName()
                    .compareToIgnoreCase(
                            b.getSkillName());
        });

        return new JobDescriptionResponse(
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
                : SourceType.TEXT.name(),
                jd.getCreatedAt(),
                jd.getUpdatedAt(),
                skillResponses);
    }
}
