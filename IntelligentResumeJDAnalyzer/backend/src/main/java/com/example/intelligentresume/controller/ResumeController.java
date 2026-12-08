package com.example.intelligentresume.controller;

import com.example.intelligentresume.dto.ApiResponse;
import com.example.intelligentresume.dto.ResumeResponse;
import com.example.intelligentresume.service.ResumeService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/resumes")
public class ResumeController {

    private final ResumeService resumeService;

    public ResumeController(ResumeService resumeService) {
        this.resumeService = resumeService;
    }

    /**
     * Upload a resume file (PDF or DOCX).
     * Automatically binds to the currently authenticated user from SecurityContext.
     */
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<ResumeResponse>> uploadResume(
            @RequestParam("file") MultipartFile file) {
        ResumeResponse response = resumeService.uploadResume(file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Resume uploaded successfully", response));
    }

    /**
     * Trigger text extraction and parsing for an uploaded resume (Phase 6).
     * Transitions status from UPLOADED -> PROCESSING -> PROCESSED (or FAILED).
     * Only the resume owner or admin can trigger parsing.
     */
    @PostMapping("/{id}/parse")
    public ResponseEntity<ApiResponse<ResumeResponse>> parseResume(@PathVariable Long id) {
        ResumeResponse response = resumeService.parseResume(id);
        return ResponseEntity.ok(ApiResponse.success("Resume parsed successfully", response));
    }

    /**
     * Retrieve the extracted plain text from a parsed resume.
     * Enforces ownership verification.
     */
    @GetMapping("/{id}/text")
    public ResponseEntity<ApiResponse<String>> getParsedText(@PathVariable Long id) {
        String text = resumeService.getParsedText(id);
        return ResponseEntity.ok(ApiResponse.success("Parsed text retrieved successfully", text));
    }

    /**
     * Get all resumes belonging to the currently authenticated user.
     */
    @GetMapping({"", "/my-resumes"})
    public ResponseEntity<ApiResponse<List<ResumeResponse>>> getMyResumes() {
        List<ResumeResponse> responses = resumeService.getMyResumes();
        return ResponseEntity.ok(ApiResponse.success("User resumes retrieved successfully", responses));
    }

    /**
     * Get resume metadata by ID with ownership enforcement.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ResumeResponse>> getResumeById(@PathVariable Long id) {
        ResumeResponse response = resumeService.getResumeById(id);
        return ResponseEntity.ok(ApiResponse.success("Resume retrieved successfully", response));
    }

    /**
     * Delete a resume by ID with ownership enforcement.
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteResume(@PathVariable Long id) {
        resumeService.deleteResume(id);
        return ResponseEntity.ok(ApiResponse.success("Resume deleted successfully", null));
    }

    /**
     * Download or view the stored physical resume file with ownership enforcement.
     */
    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> downloadResume(@PathVariable Long id) {
        ResumeResponse metadata = resumeService.getResumeById(id);
        Resource fileResource = resumeService.loadResumeAsResource(id);

        String contentType = "application/octet-stream";
        if ("PDF".equalsIgnoreCase(metadata.getFileType())) {
            contentType = MediaType.APPLICATION_PDF_VALUE;
        } else if ("DOCX".equalsIgnoreCase(metadata.getFileType())) {
            contentType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        }

        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + metadata.getFileName() + "\"")
                .body(fileResource);
    }

    /**
     * Trigger structured data extraction for a resume (Phase 7).
     * Extracts and populates education, experience, projects, certifications, and skills into database.
     * Enforces ownership verification and eliminates duplicate data on repeated calls.
     */
    @PostMapping("/{id}/extract")
    public ResponseEntity<ApiResponse<com.example.intelligentresume.dto.ResumeDetailResponse>> extractResumeData(@PathVariable Long id) {
        com.example.intelligentresume.dto.ResumeDetailResponse response = resumeService.extractResumeData(id);
        return ResponseEntity.ok(ApiResponse.success("Resume data extracted and structured successfully", response));
    }

    /**
     * Retrieve full structured resume data (Phase 7).
     * Includes skills, education, experience, projects, certifications.
     * Enforces ownership verification.
     */
    @GetMapping("/{id}/details")
    public ResponseEntity<ApiResponse<com.example.intelligentresume.dto.ResumeDetailResponse>> getResumeDetails(@PathVariable Long id) {
        com.example.intelligentresume.dto.ResumeDetailResponse response = resumeService.getResumeDetails(id);
        return ResponseEntity.ok(ApiResponse.success("Structured resume details retrieved successfully", response));
    }
}
