package com.example.intelligentresume.serviceimpl;

import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.example.intelligentresume.dto.CertificationResponse;
import com.example.intelligentresume.dto.EducationResponse;
import com.example.intelligentresume.dto.ExperienceResponse;
import com.example.intelligentresume.dto.ProjectResponse;
import com.example.intelligentresume.dto.ResumeDetailResponse;
import com.example.intelligentresume.dto.ResumeResponse;
import com.example.intelligentresume.dto.SkillResponse;
import com.example.intelligentresume.entity.Certification;
import com.example.intelligentresume.entity.Education;
import com.example.intelligentresume.entity.Experience;
import com.example.intelligentresume.entity.Project;
import com.example.intelligentresume.entity.Resume;
import com.example.intelligentresume.entity.ResumeStatus;
import com.example.intelligentresume.entity.Skill;
import com.example.intelligentresume.entity.SkillStatus;
import com.example.intelligentresume.entity.User;
import com.example.intelligentresume.exception.DocumentParsingException;
import com.example.intelligentresume.exception.FileStorageException;
import com.example.intelligentresume.exception.InvalidFileException;
import com.example.intelligentresume.exception.ResourceNotFoundException;
import com.example.intelligentresume.parser.ExtractedResumeData;
import com.example.intelligentresume.parser.ResumeDataExtractor;
import com.example.intelligentresume.parser.ResumeParser;
import com.example.intelligentresume.parser.ResumeParserFactory;
import com.example.intelligentresume.repository.ResumeRepository;
import com.example.intelligentresume.repository.SkillRepository;
import com.example.intelligentresume.repository.UserRepository;
import com.example.intelligentresume.security.SecurityUtil;
import com.example.intelligentresume.service.ResumeService;

@Service
@Transactional
public class ResumeServiceImpl implements ResumeService {

    private static final Logger log
            = LoggerFactory.getLogger(ResumeServiceImpl.class);

    private final ResumeRepository resumeRepository;
    private final UserRepository userRepository;
    private final SecurityUtil securityUtil;
    private final ResumeParserFactory resumeParserFactory;
    private final SkillRepository skillRepository;
    private final ResumeDataExtractor resumeDataExtractor;

    @Value("${app.upload.resume-dir:uploads/resumes}")
    private String uploadDir;

    @Value("${app.upload.max-file-size-bytes:10485760}")
    private long maxFileSizeBytes;

    public ResumeServiceImpl(
            ResumeRepository resumeRepository,
            UserRepository userRepository,
            SecurityUtil securityUtil,
            ResumeParserFactory resumeParserFactory,
            SkillRepository skillRepository,
            ResumeDataExtractor resumeDataExtractor) {

        this.resumeRepository = resumeRepository;
        this.userRepository = userRepository;
        this.securityUtil = securityUtil;
        this.resumeParserFactory = resumeParserFactory;
        this.skillRepository = skillRepository;
        this.resumeDataExtractor = resumeDataExtractor;
    }

    @Override
    public ResumeResponse uploadResume(MultipartFile file) {

        // 1. Authenticate user
        Long currentUserId = securityUtil.getCurrentUserId();

        if (currentUserId == null) {
            throw new AccessDeniedException(
                    "User must be authenticated to upload resumes.");
        }

        User user = userRepository.findById(currentUserId)
                .orElseThrow(()
                        -> new ResourceNotFoundException(
                        "User", "id", currentUserId));

        // 2. Empty file validation
        if (file == null || file.isEmpty() || file.getSize() == 0) {
            throw new InvalidFileException(
                    "Uploaded file cannot be empty. Please select a valid resume file.");
        }

        // 3. File size validation
        if (file.getSize() > maxFileSizeBytes) {
            throw new InvalidFileException(String.format(
                    "File size (%d bytes) exceeds the maximum allowed limit of %d bytes (10MB).",
                    file.getSize(),
                    maxFileSizeBytes));
        }

        // 4. Filename validation
        String rawFilename = file.getOriginalFilename();

        if (rawFilename == null || rawFilename.trim().isEmpty()) {
            throw new InvalidFileException(
                    "Filename is missing. Please select a valid file.");
        }

        if (rawFilename.contains("..")
                || rawFilename.contains("/")
                || rawFilename.contains("\\")) {

            log.warn(
                    "Path traversal sequence detected in filename: {}",
                    rawFilename);

            throw new InvalidFileException(
                    "Invalid filename containing path traversal characters: "
                    + rawFilename);
        }

        String cleanFilename
                = Paths.get(rawFilename).getFileName().toString();

        // 5. Extension validation
        int dotIndex = cleanFilename.lastIndexOf('.');

        if (dotIndex == -1) {
            throw new InvalidFileException(
                    "File has no extension. Only PDF and DOCX files are supported.");
        }

        String extension
                = cleanFilename.substring(dotIndex).toLowerCase();

        if (!extension.equals(".pdf")
                && !extension.equals(".docx")) {

            throw new InvalidFileException(
                    "Unsupported file type: '" + extension
                    + "'. Only PDF and DOCX files are supported.");
        }

        // 6. File content validation
        String normalizedFileType;

        try (InputStream is = file.getInputStream()) {

            byte[] header = new byte[1024];

            int bytesRead = is.read(header);

            if (bytesRead < 4) {
                throw new InvalidFileException(
                        "Corrupted or incomplete file content.");
            }

            if (extension.equals(".pdf")) {

                /*
                 * PDF validation.
                 *
                 * Instead of checking only bytes 0-3, search the first
                 * 1024 bytes for the %PDF signature.
                 */
                boolean validPdf = false;

                for (int i = 0; i <= bytesRead - 4; i++) {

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

                normalizedFileType = "PDF";

            } else {

                /*
                 * DOCX files are ZIP containers and normally start
                 * with PK.
                 */
                if (header[0] != 0x50
                        || header[1] != 0x4B) {

                    throw new InvalidFileException(
                            "File content is not a valid DOCX document.");
                }

                normalizedFileType = "DOCX";
            }

        } catch (IOException e) {

            throw new InvalidFileException(
                    "Failed to read file contents for validation: "
                    + e.getMessage(),
                    e);
        }

        // 7. Secure physical storage
        Path uploadPath
                = Paths.get(uploadDir)
                        .toAbsolutePath()
                        .normalize();

        try {

            Files.createDirectories(uploadPath);

        } catch (IOException e) {

            throw new FileStorageException(
                    "Could not initialize upload storage directory: "
                    + e.getMessage(),
                    e);
        }

        // UUID based secure filename
        String uniqueStoredFilename
                = UUID.randomUUID()
                + "_"
                + System.currentTimeMillis()
                + extension;

        Path targetLocation
                = uploadPath.resolve(uniqueStoredFilename)
                        .normalize();

        // Prevent path traversal
        if (!targetLocation.startsWith(uploadPath)) {

            throw new FileStorageException(
                    "Path traversal attempt detected. "
                    + "Cannot store file outside upload directory.");
        }

        // 8. Save physical file
        try (InputStream inputStream = file.getInputStream()) {

            Files.copy(
                    inputStream,
                    targetLocation,
                    StandardCopyOption.REPLACE_EXISTING);

        } catch (IOException ex) {

            throw new FileStorageException(
                    "Failed to store file on disk: "
                    + ex.getMessage(),
                    ex);
        }

        // 9. Create database record
        LocalDateTime now = LocalDateTime.now();

        Resume resume = new Resume();

        resume.setUser(user);
        resume.setFileName(cleanFilename);
        resume.setFileType(normalizedFileType);
        resume.setFilePath(targetLocation.toString());
        resume.setStatus(ResumeStatus.UPLOADED);
        resume.setUploadedAt(now);
        resume.setCreatedAt(now);
        resume.setUpdatedAt(now);

        Resume savedResume
                = resumeRepository.save(resume);

        log.info(
                "Resume successfully uploaded and stored: ID={}, User={}, StoredAs={}",
                savedResume.getId(),
                user.getEmail(),
                uniqueStoredFilename);

        return mapToResponse(savedResume);
    }

    @Override
    @Transactional(noRollbackFor = {DocumentParsingException.class})
    public ResumeResponse parseResume(Long id) {

        // 1. Fetch resume
        Resume resume
                = resumeRepository.findById(id)
                        .orElseThrow(()
                                -> new ResourceNotFoundException(
                                "Resume", "id", id));

        // Verify ownership
        securityUtil.verifyOwnership(
                resume.getUser().getId());

        // 2. UPLOADED -> PROCESSING
        resume.setStatus(ResumeStatus.PROCESSING);
        resume.setUpdatedAt(LocalDateTime.now());

        resumeRepository.saveAndFlush(resume);

        // 3. Locate physical file
        Path filePath
                = Paths.get(resume.getFilePath())
                        .normalize();

        File physicalFile = filePath.toFile();

        if (!physicalFile.exists()) {

            resume.setStatus(ResumeStatus.FAILED);
            resume.setUpdatedAt(LocalDateTime.now());

            resumeRepository.saveAndFlush(resume);

            throw new ResourceNotFoundException(
                    "Physical resume file not found on disk at "
                    + resume.getFilePath(),
                    "id",
                    id);
        }

        // 4. Parse document
        try {

            ResumeParser parser
                    = resumeParserFactory.getParser(
                            resume.getFileType());

            String extractedText
                    = parser.extractText(physicalFile);

            if (extractedText == null
                    || extractedText.trim().isEmpty()) {

                resume.setStatus(ResumeStatus.FAILED);
                resume.setUpdatedAt(LocalDateTime.now());

                resumeRepository.saveAndFlush(resume);

                throw new DocumentParsingException(
                        "No readable text found in document. "
                        + "Document may be blank or image-only.");
            }

            // 5. Save parsed text
            resume.setParsedText(extractedText);
            resume.setStatus(ResumeStatus.PROCESSED);
            resume.setUpdatedAt(LocalDateTime.now());

            Resume saved
                    = resumeRepository.saveAndFlush(resume);

            // 6. Extract structured information
            try {

                saved = extractInternal(saved);

            } catch (Exception ex) {

                log.warn(
                        "Automatic structured data extraction encountered "
                        + "an issue for resume ID={}: {}",
                        id,
                        ex.getMessage());
            }

            log.info(
                    "Resume successfully parsed and structured: "
                    + "ID={}, TextLength={} chars, Status=PROCESSED",
                    saved.getId(),
                    extractedText.length());

            return mapToResponse(saved);

        } catch (Exception e) {

            log.warn(
                    "Failed to parse resume ID={}: {}",
                    id,
                    e.getMessage());

            resume.setStatus(ResumeStatus.FAILED);
            resume.setUpdatedAt(LocalDateTime.now());

            resumeRepository.saveAndFlush(resume);

            if (e instanceof DocumentParsingException dpe) {
                throw dpe;
            }

            throw new DocumentParsingException(
                    "Failed to extract text from resume: "
                    + e.getMessage(),
                    e);
        }
    }

    @Override
    public ResumeDetailResponse extractResumeData(Long id) {

        Resume resume
                = resumeRepository.findById(id)
                        .orElseThrow(()
                                -> new ResourceNotFoundException(
                                "Resume", "id", id));

        securityUtil.verifyOwnership(
                resume.getUser().getId());

        if (resume.getParsedText() == null
                || resume.getParsedText().trim().isEmpty()) {

            parseResume(id);

            resume
                    = resumeRepository.findById(id)
                            .orElseThrow(()
                                    -> new ResourceNotFoundException(
                                    "Resume", "id", id));
        }

        Resume structuredResume
                = extractInternal(resume);

        log.info(
                "Explicit extraction completed for resume ID={}",
                id);

        return mapToDetailResponse(structuredResume);
    }

    @Override
    @Transactional(readOnly = true)
    public ResumeDetailResponse getResumeDetails(Long id) {

        Resume resume
                = resumeRepository.findById(id)
                        .orElseThrow(()
                                -> new ResourceNotFoundException(
                                "Resume", "id", id));

        securityUtil.verifyOwnership(
                resume.getUser().getId());

        return mapToDetailResponse(resume);
    }

    /**
     * Extracts structured resume data.
     */
    private Resume extractInternal(Resume resume) {

        List<Skill> activeSkills
                = skillRepository.findByStatus(
                        SkillStatus.ACTIVE);

        ExtractedResumeData data
                = resumeDataExtractor.extract(
                        resume.getParsedText(),
                        activeSkills);

        // Clear previous records
        resume.getEducationList().clear();
        resume.getExperienceList().clear();
        resume.getProjects().clear();
        resume.getCertifications().clear();
        resume.getSkills().clear();

        resumeRepository.saveAndFlush(resume);

        // Skills
        resume.getSkills().addAll(
                data.getSkills());

        // Education
        for (Education edu
                : data.getEducationList()) {

            edu.setResume(resume);
            resume.getEducationList().add(edu);
        }

        // Experience
        for (Experience exp
                : data.getExperienceList()) {

            exp.setResume(resume);
            resume.getExperienceList().add(exp);
        }

        // Projects
        for (Project proj
                : data.getProjectList()) {

            proj.setResume(resume);
            resume.getProjects().add(proj);
        }

        // Certifications
        for (Certification cert
                : data.getCertificationList()) {

            cert.setResume(resume);
            resume.getCertifications().add(cert);
        }

        resume.setUpdatedAt(LocalDateTime.now());

        return resumeRepository.saveAndFlush(resume);
    }

    private ResumeDetailResponse mapToDetailResponse(
            Resume resume) {

        ResumeResponse resumeResponse
                = mapToResponse(resume);

        List<SkillResponse> skillResponses
                = resume.getSkills()
                        .stream()
                        .map(s -> new SkillResponse(
                        s.getId(),
                        s.getName(),
                        s.getCategory(),
                        s.getStatus() != null
                        ? s.getStatus().name()
                        : "ACTIVE",
                        s.getCreatedAt(),
                        s.getUpdatedAt()))
                        .sorted(
                                Comparator.comparing(
                                        SkillResponse::getName,
                                        String.CASE_INSENSITIVE_ORDER))
                        .collect(Collectors.toList());

        List<EducationResponse> educationResponses
                = resume.getEducationList()
                        .stream()
                        .map(e -> new EducationResponse(
                        e.getId(),
                        resume.getId(),
                        e.getDegree(),
                        e.getFieldOfStudy(),
                        e.getInstitution(),
                        e.getUniversity(),
                        e.getGraduationYear(),
                        e.getDescription(),
                        e.getCreatedAt(),
                        e.getUpdatedAt()))
                        .collect(Collectors.toList());

        List<ExperienceResponse> experienceResponses
                = resume.getExperienceList()
                        .stream()
                        .map(exp -> new ExperienceResponse(
                        exp.getId(),
                        resume.getId(),
                        exp.getCompany(),
                        exp.getJobTitle(),
                        exp.getStartDate(),
                        exp.getEndDate(),
                        exp.getDescription(),
                        exp.getCreatedAt(),
                        exp.getUpdatedAt()))
                        .collect(Collectors.toList());

        List<ProjectResponse> projectResponses
                = resume.getProjects()
                        .stream()
                        .map(p -> new ProjectResponse(
                        p.getId(),
                        resume.getId(),
                        p.getProjectName(),
                        p.getDescription(),
                        p.getTechnologies(),
                        p.getProjectUrl(),
                        p.getCreatedAt(),
                        p.getUpdatedAt()))
                        .collect(Collectors.toList());

        List<CertificationResponse> certificationResponses
                = resume.getCertifications()
                        .stream()
                        .map(cert -> new CertificationResponse(
                        cert.getId(),
                        resume.getId(),
                        cert.getCertificationName(),
                        cert.getIssuingOrganization(),
                        cert.getIssueDate(),
                        cert.getCredentialId(),
                        cert.getCredentialUrl(),
                        cert.getCreatedAt(),
                        cert.getUpdatedAt()))
                        .collect(Collectors.toList());

        return new ResumeDetailResponse(
                resumeResponse,
                skillResponses,
                educationResponses,
                experienceResponses,
                projectResponses,
                certificationResponses);
    }

    @Override
    @Transactional(readOnly = true)
    public String getParsedText(Long id) {

        Resume resume
                = resumeRepository.findById(id)
                        .orElseThrow(()
                                -> new ResourceNotFoundException(
                                "Resume", "id", id));

        securityUtil.verifyOwnership(
                resume.getUser().getId());

        if (resume.getParsedText() == null) {

            throw new DocumentParsingException(
                    "Resume has not been parsed yet or text extraction failed.");
        }

        return resume.getParsedText();
    }

    @Override
    @Transactional(readOnly = true)
    public List<ResumeResponse> getMyResumes() {

        Long currentUserId
                = securityUtil.getCurrentUserId();

        if (currentUserId == null) {

            throw new AccessDeniedException(
                    "User must be authenticated.");
        }

        return resumeRepository
                .findByUserId(currentUserId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<ResumeResponse> getResumesByUserId(
            Long userId) {

        securityUtil.verifyOwnership(userId);

        return resumeRepository
                .findByUserId(userId)
                .stream()
                .map(this::mapToResponse)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public ResumeResponse getResumeById(Long id) {

        Resume resume
                = resumeRepository.findById(id)
                        .orElseThrow(()
                                -> new ResourceNotFoundException(
                                "Resume", "id", id));

        securityUtil.verifyOwnership(
                resume.getUser().getId());

        return mapToResponse(resume);
    }

    @Override
    @Transactional(readOnly = true)
    public Resource loadResumeAsResource(Long id) {

        Resume resume
                = resumeRepository.findById(id)
                        .orElseThrow(()
                                -> new ResourceNotFoundException(
                                "Resume", "id", id));

        securityUtil.verifyOwnership(
                resume.getUser().getId());

        try {

            Path filePath
                    = Paths.get(resume.getFilePath())
                            .normalize();

            Resource resource
                    = new UrlResource(filePath.toUri());

            if (resource.exists()
                    && resource.isReadable()) {

                return resource;

            } else {

                throw new ResourceNotFoundException(
                        "Physical file not found for resume",
                        "id",
                        id);
            }

        } catch (MalformedURLException ex) {

            throw new ResourceNotFoundException(
                    "Invalid file URI for resume",
                    "id",
                    id);
        }
    }

    @Override
    @Transactional
    public void deleteResume(Long id) {

        Resume resume
                = resumeRepository.findById(id)
                        .orElseThrow(()
                                -> new ResourceNotFoundException(
                                "Resume", "id", id));

        securityUtil.verifyOwnership(
                resume.getUser().getId());

        if (resume.getFilePath() != null) {

            try {

                Path filePath
                        = Paths.get(resume.getFilePath())
                                .normalize();

                Files.deleteIfExists(filePath);

            } catch (IOException e) {

                log.warn(
                        "Could not delete physical resume file at path {}: {}",
                        resume.getFilePath(),
                        e.getMessage());
            }
        }

        resumeRepository.delete(resume);

        log.info(
                "Deleted resume ID={} for user ID={}",
                id,
                resume.getUser().getId());
    }

    private ResumeResponse mapToResponse(
            Resume resume) {

        return new ResumeResponse(
                resume.getId(),
                resume.getUser() != null
                ? resume.getUser().getId()
                : null,
                resume.getFileName(),
                resume.getFileType(),
                resume.getFilePath(),
                resume.getStatus().name(),
                resume.getParsedText(),
                resume.getUploadedAt(),
                resume.getCreatedAt(),
                resume.getUpdatedAt());
    }
}
