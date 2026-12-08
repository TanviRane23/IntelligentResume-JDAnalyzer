package com.example.intelligentresume.service;

import com.example.intelligentresume.dto.ResumeResponse;
import org.springframework.core.io.Resource;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface ResumeService {

    /**
     * Uploads and stores a resume file (PDF or DOCX) for the currently authenticated user.
     * Status is set to UPLOADED.
     *
     * @param file The uploaded MultipartFile
     * @return ResumeResponse containing saved resume metadata
     */
    ResumeResponse uploadResume(MultipartFile file);

    /**
     * Parses the text content from an uploaded resume file (Phase 6).
     * Transitions status from UPLOADED -> PROCESSING -> PROCESSED (or FAILED).
     * Stores extracted text in resumes.parsed_text.
     * Enforces that only the owner can trigger parsing.
     *
     * @param id The resume ID
     * @return ResumeResponse with PROCESSED status and parsed text
     */
    ResumeResponse parseResume(Long id);

    /**
     * Retrieves the extracted parsed text for a resume with ownership verification.
     *
     * @param id The resume ID
     * @return The extracted plain text
     */
    String getParsedText(Long id);

    /**
     * Retrieves all resumes belonging to the currently authenticated user.
     *
     * @return List of ResumeResponse DTOs
     */
    List<ResumeResponse> getMyResumes();

    /**
     * Retrieves resumes belonging to a specific user (Admin or user-verified).
     *
     * @param userId The ID of the user
     * @return List of ResumeResponse DTOs
     */
    List<ResumeResponse> getResumesByUserId(Long userId);

    /**
     * Retrieves resume metadata by ID with ownership verification.
     *
     * @param id The resume ID
     * @return ResumeResponse DTO
     */
    ResumeResponse getResumeById(Long id);

    /**
     * Loads the physical resume file as a Spring Resource for download/viewing with ownership verification.
     *
     * @param id The resume ID
     * @return Spring Resource
     */
    Resource loadResumeAsResource(Long id);

    /**
     * Extracts structured information (skills, education, experience, projects, certifications)
     * from parsed resume text and populates existing database tables (Phase 7).
     * Enforces authenticated user ownership and avoids duplicate extraction on repeated calls.
     *
     * @param id The resume ID
     * @return ResumeDetailResponse containing all structured data
     */
    com.example.intelligentresume.dto.ResumeDetailResponse extractResumeData(Long id);

    /**
     * Retrieves the complete structured resume data with ownership verification.
     *
     * @param id The resume ID
     * @return ResumeDetailResponse containing all structured data
     */
    com.example.intelligentresume.dto.ResumeDetailResponse getResumeDetails(Long id);

    /**
     * Deletes a resume by ID with ownership verification.
     * Cascades deletion to child records and removes the physical file.
     *
     * @param id The resume ID
     */
    void deleteResume(Long id);
}
