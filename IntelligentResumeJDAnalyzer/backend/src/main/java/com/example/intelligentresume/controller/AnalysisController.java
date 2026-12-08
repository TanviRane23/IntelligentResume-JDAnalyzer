package com.example.intelligentresume.controller;

import com.example.intelligentresume.dto.AnalysisRequest;
import com.example.intelligentresume.dto.AnalysisResponse;
import com.example.intelligentresume.dto.ApiResponse;
import com.example.intelligentresume.service.AnalysisService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/analysis")
public class AnalysisController {

    private final AnalysisService analysisService;
    private final com.example.intelligentresume.service.SkillGapService skillGapService;
    private final com.example.intelligentresume.service.RecommendationService recommendationService;
    private final com.example.intelligentresume.service.PdfReportService pdfReportService;

    public AnalysisController(
            AnalysisService analysisService,
            com.example.intelligentresume.service.SkillGapService skillGapService,
            com.example.intelligentresume.service.RecommendationService recommendationService,
            com.example.intelligentresume.service.PdfReportService pdfReportService) {
        this.analysisService = analysisService;
        this.skillGapService = skillGapService;
        this.recommendationService = recommendationService;
        this.pdfReportService = pdfReportService;
    }

    /**
     * Trigger Resume–Job Description matching engine analysis (Phase 9).
     * Compares resume against job description and persists structured matching metrics into analysis_results.
     */
    @PostMapping
    public ResponseEntity<ApiResponse<AnalysisResponse>> analyzeResumeAgainstJob(
            @Valid @RequestBody AnalysisRequest request) {
        AnalysisResponse response = analysisService.analyzeResumeAgainstJob(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Resume matching analysis completed successfully", response));
    }

    /**
     * Retrieve analysis result by ID with user ownership enforcement.
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<AnalysisResponse>> getAnalysisById(@PathVariable Long id) {
        AnalysisResponse response = analysisService.getAnalysisById(id);
        return ResponseEntity.ok(ApiResponse.success("Analysis result retrieved successfully", response));
    }

    /**
     * Retrieve skill gap analysis breakdown (matched, missing, recommended) for an analysis (Phase 10).
     */
    @GetMapping("/{analysisId}/skill-gaps")
    public ResponseEntity<ApiResponse<com.example.intelligentresume.dto.SkillGapAnalysisResponse>> getSkillGapsForAnalysis(
            @PathVariable Long analysisId) {
        com.example.intelligentresume.dto.SkillGapAnalysisResponse response =
                skillGapService.getSkillGapsForAnalysis(analysisId);
        return ResponseEntity.ok(ApiResponse.success("Skill gaps retrieved successfully", response));
    }

    /**
     * Retrieve recommendations across SKILL, RESUME, LEARNING, and PROJECT categories (Phase 11).
     */
    @GetMapping("/{analysisId}/recommendations")
    public ResponseEntity<ApiResponse<List<com.example.intelligentresume.dto.RecommendationResponse>>> getRecommendationsForAnalysis(
            @PathVariable Long analysisId) {
        List<com.example.intelligentresume.dto.RecommendationResponse> list =
                recommendationService.getRecommendationsForAnalysis(analysisId);
        return ResponseEntity.ok(ApiResponse.success("Recommendations retrieved successfully", list));
    }

    /**
     * Delete analysis result by ID with user ownership enforcement (Phase 12).
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteAnalysis(@PathVariable Long id) {
        analysisService.deleteAnalysis(id);
        return ResponseEntity.ok(ApiResponse.success("Analysis result deleted successfully", null));
    }

    /**
     * Retrieve all analysis results for the currently authenticated user.
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<AnalysisResponse>>> getMyAnalyses() {
        List<AnalysisResponse> list = analysisService.getMyAnalyses();
        return ResponseEntity.ok(ApiResponse.success("User analyses retrieved successfully", list));
    }

    /**
     * Retrieve analysis results for a specific resume with ownership enforcement.
     */
    @GetMapping("/resume/{resumeId}")
    public ResponseEntity<ApiResponse<List<AnalysisResponse>>> getAnalysesByResumeId(@PathVariable Long resumeId) {
        List<AnalysisResponse> list = analysisService.getAnalysesByResumeId(resumeId);
        return ResponseEntity.ok(ApiResponse.success("Resume analyses retrieved successfully", list));
    }

    /**
     * Retrieve analysis results for a specific job description with ownership enforcement.
     */
    @GetMapping("/job-description/{jobDescriptionId}")
    public ResponseEntity<ApiResponse<List<AnalysisResponse>>> getAnalysesByJobDescriptionId(@PathVariable Long jobDescriptionId) {
        List<AnalysisResponse> list = analysisService.getAnalysesByJobDescriptionId(jobDescriptionId);
        return ResponseEntity.ok(ApiResponse.success("Job description analyses retrieved successfully", list));
    }

    /**
     * Download comprehensive PDF analysis report (Phase 21).
     * Includes candidate name, resume, JD title, metrics, matched/missing skills, and recommendations.
     * Enforces strict user ownership and confidentiality.
     */
    @GetMapping(value = "/{id}/pdf", produces = org.springframework.http.MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> downloadPdfReport(@PathVariable Long id) {
        byte[] pdfBytes = pdfReportService.generateAnalysisPdfReport(id);
        org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
        headers.setContentType(org.springframework.http.MediaType.APPLICATION_PDF);
        headers.setContentDisposition(org.springframework.http.ContentDisposition.attachment()
                .filename("Analysis_Report_" + id + ".pdf").build());
        headers.setContentLength(pdfBytes.length);
        return new ResponseEntity<>(pdfBytes, headers, org.springframework.http.HttpStatus.OK);
    }

    /**
     * Alias for report retrieval.
     */
    @GetMapping(value = "/{id}/report", produces = org.springframework.http.MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> getAnalysisReport(@PathVariable Long id) {
        return downloadPdfReport(id);
    }
}
