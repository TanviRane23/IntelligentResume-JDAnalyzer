package com.example.intelligentresume.controller;

import com.example.intelligentresume.dto.ApiResponse;
import com.example.intelligentresume.dto.JobDescriptionRequest;
import com.example.intelligentresume.dto.JobDescriptionResponse;
import com.example.intelligentresume.service.JobDescriptionService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/job-descriptions")
public class JobDescriptionController {

    private final JobDescriptionService jobDescriptionService;

    public JobDescriptionController(JobDescriptionService jobDescriptionService) {
        this.jobDescriptionService = jobDescriptionService;
    }

    /**
     * Create and parse a new Job Description via direct text input.
     * Enforces authentication and extracts structured requirements & skills (Phase 8).
     */
    @PostMapping
    public ResponseEntity<ApiResponse<JobDescriptionResponse>> createJobDescription(
            @Valid @RequestBody JobDescriptionRequest request) {
        JobDescriptionResponse response = jobDescriptionService.createJobDescription(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Job description created and parsed successfully", response));
    }

    /**
     * Optional: Create and parse a Job Description via file upload (PDF, DOCX, or TXT).
     */
    @PostMapping(value = "/upload", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<JobDescriptionResponse>> uploadJobDescription(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "jobTitle", required = false) String jobTitle,
            @RequestParam(value = "company", required = false) String company) {
        JobDescriptionResponse response = jobDescriptionService.createJobDescriptionFromFile(file, jobTitle, company);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Job description uploaded and parsed successfully", response));
    }

    /**
     * Retrieve all Job Descriptions belonging to the currently authenticated user.
     * Enforces user ownership.
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<JobDescriptionResponse>>> getMyJobDescriptions() {
        List<JobDescriptionResponse> list = jobDescriptionService.getMyJobDescriptions();
        return ResponseEntity.ok(ApiResponse.success("Job descriptions retrieved successfully", list));
    }

    /**
     * Retrieve a single Job Description by ID.
     * Enforces user ownership (or Admin).
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<JobDescriptionResponse>> getJobDescriptionById(@PathVariable Long id) {
        JobDescriptionResponse response = jobDescriptionService.getJobDescriptionById(id);
        return ResponseEntity.ok(ApiResponse.success("Job description retrieved successfully", response));
    }

    /**
     * Delete a Job Description by ID.
     * Enforces user ownership (or Admin).
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteJobDescription(@PathVariable Long id) {
        jobDescriptionService.deleteJobDescription(id);
        return ResponseEntity.ok(ApiResponse.success("Job description deleted successfully", null));
    }
}
