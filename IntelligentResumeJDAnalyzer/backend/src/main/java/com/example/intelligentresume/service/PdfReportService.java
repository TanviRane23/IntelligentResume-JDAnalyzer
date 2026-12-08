package com.example.intelligentresume.service;

public interface PdfReportService {

    /**
     * Generates a comprehensive, professional PDF report for a completed analysis.
     * Enforces user ownership and includes match metrics, skill gaps, and recommendations.
     *
     * @param analysisId the ID of the analysis
     * @return raw PDF byte array
     */
    byte[] generateAnalysisPdfReport(Long analysisId);
}
