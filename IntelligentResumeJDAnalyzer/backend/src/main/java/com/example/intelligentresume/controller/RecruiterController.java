package com.example.intelligentresume.controller;

import com.example.intelligentresume.dto.*;
import com.example.intelligentresume.service.RecruiterService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recruiter")
@PreAuthorize("hasAnyRole('RECRUITER', 'ADMIN')")
public class RecruiterController {

    private final RecruiterService recruiterService;

    public RecruiterController(RecruiterService recruiterService) {
        this.recruiterService = recruiterService;
    }

    /**
     * Recruiter overview dashboard metrics.
     * GET /api/recruiter/stats
     */
    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<RecruiterDashboardStats>> getDashboardStats() {
        RecruiterDashboardStats stats = recruiterService.getDashboardStats();
        return ResponseEntity.ok(ApiResponse.success("Recruiter statistics retrieved successfully", stats));
    }

    /**
     * Retrieve recruiter's managed job descriptions.
     * GET /api/recruiter/job-descriptions
     */
    @GetMapping("/job-descriptions")
    public ResponseEntity<ApiResponse<List<JobDescriptionResponse>>> getRecruiterJobDescriptions() {
        List<JobDescriptionResponse> jds = recruiterService.getRecruiterJobDescriptions();
        return ResponseEntity.ok(ApiResponse.success("Recruiter job descriptions retrieved successfully", jds));
    }

    /**
     * Candidate-analysis views within authorized scope.
     * GET /api/recruiter/candidates
     */
    @GetMapping("/candidates")
    public ResponseEntity<ApiResponse<List<RecruiterCandidateViewResponse>>> getCandidateAnalyses() {
        List<RecruiterCandidateViewResponse> candidates = recruiterService.getCandidateAnalyses();
        return ResponseEntity.ok(ApiResponse.success("Candidate analysis views retrieved successfully", candidates));
    }

    /**
     * Detailed candidate analysis results for recruiter's job posting.
     * GET /api/recruiter/candidates/{analysisId}
     */
    @GetMapping("/candidates/{analysisId}")
    public ResponseEntity<ApiResponse<AnalysisResponse>> getCandidateAnalysisDetail(@PathVariable Long analysisId) {
        AnalysisResponse detail = recruiterService.getCandidateAnalysisDetail(analysisId);
        return ResponseEntity.ok(ApiResponse.success("Candidate analysis detail retrieved successfully", detail));
    }
}
