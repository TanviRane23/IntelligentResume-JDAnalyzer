package com.example.intelligentresume.serviceimpl;

import com.example.intelligentresume.dto.RecommendationResponse;
import com.example.intelligentresume.dto.SkillGapAnalysisResponse;
import com.example.intelligentresume.dto.SkillGapResponse;
import com.example.intelligentresume.entity.AnalysisResult;
import com.example.intelligentresume.exception.ResourceNotFoundException;
import com.example.intelligentresume.repository.AnalysisResultRepository;
import com.example.intelligentresume.security.SecurityUtil;
import com.example.intelligentresume.service.PdfReportService;
import com.example.intelligentresume.service.RecommendationService;
import com.example.intelligentresume.service.SkillGapService;
import com.example.intelligentresume.service.SubscriptionService;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
@Transactional(readOnly = true)
public class PdfReportServiceImpl implements PdfReportService {

    private static final Logger log = LoggerFactory.getLogger(PdfReportServiceImpl.class);

    private final AnalysisResultRepository analysisResultRepository;
    private final SkillGapService skillGapService;
    private final RecommendationService recommendationService;
    private final SecurityUtil securityUtil;
    private final SubscriptionService subscriptionService;

    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    // Predefined Color Palette
    private static final Color COLOR_NAVY_BG = new Color(15, 23, 42);       // #0f172a slate-900
    private static final Color COLOR_WHITE = new Color(255, 255, 255);
    private static final Color COLOR_TEXT_MUTED = new Color(148, 163, 184); // #94a3b8 slate-400
    private static final Color COLOR_BOX_BG = new Color(248, 250, 252);     // #f8fafc slate-50
    private static final Color COLOR_BORDER = new Color(226, 232, 240);     // #e2e8f0 slate-200
    private static final Color COLOR_LABEL = new Color(71, 85, 105);        // #475569 slate-600
    private static final Color COLOR_TEXT_DARK = new Color(15, 23, 42);     // #0f172a
    private static final Color COLOR_CARD_BG = new Color(241, 245, 249);    // #f1f5f9 slate-100
    private static final Color COLOR_DIVIDER = new Color(203, 213, 225);    // #cbd5e1 slate-300

    private static final Color COLOR_PRIMARY = new Color(37, 99, 235);      // blue-600
    private static final Color COLOR_SUCCESS = new Color(16, 185, 129);     // emerald-500
    private static final Color COLOR_WARNING = new Color(217, 119, 6);      // amber-600
    private static final Color COLOR_DANGER = new Color(220, 38, 38);       // red-600
    private static final Color COLOR_SECONDARY = new Color(100, 116, 139);  // slate-500

    public PdfReportServiceImpl(
            AnalysisResultRepository analysisResultRepository,
            SkillGapService skillGapService,
            RecommendationService recommendationService,
            SecurityUtil securityUtil,
            SubscriptionService subscriptionService) {
        this.analysisResultRepository = analysisResultRepository;
        this.skillGapService = skillGapService;
        this.recommendationService = recommendationService;
        this.securityUtil = securityUtil;
        this.subscriptionService = subscriptionService;
    }

    @Override
    public byte[] generateAnalysisPdfReport(Long analysisId) {
        if (analysisId == null || analysisId <= 0) {
            throw new ResourceNotFoundException("AnalysisResult", "id", analysisId);
        }

        AnalysisResult analysis = analysisResultRepository.findById(analysisId)
                .orElseThrow(() -> new ResourceNotFoundException("AnalysisResult", "id", analysisId));

        // STRICT PRIVACY: Enforce ownership - only the owner can access their reports
        securityUtil.verifyOwnership(analysis.getUser().getId());

        // PHASE 3: Detailed PDF report requires an active, unexpired PREMIUM subscription
        subscriptionService.requirePremium(analysis.getUser().getId());

        // Gather Skill Gaps
        SkillGapAnalysisResponse skillGaps = null;
        try {
            skillGaps = skillGapService.getSkillGapsForAnalysis(analysisId);
        } catch (Exception e) {
            log.warn("Could not retrieve skill gaps for PDF report ID {}: {}", analysisId, e.getMessage());
        }

        // Gather Recommendations
        List<RecommendationResponse> recommendations = new ArrayList<>();
        try {
            recommendations = recommendationService.getRecommendationsForAnalysis(analysisId);
        } catch (Exception e) {
            log.warn("Could not retrieve recommendations for PDF report ID {}: {}", analysisId, e.getMessage());
        }

        try (PDDocument document = new PDDocument()) {
            PDType1Font fontBold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
            PDType1Font fontRegular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            PDType1Font fontOblique = new PDType1Font(Standard14Fonts.FontName.HELVETICA_OBLIQUE);

            PdfContext ctx = new PdfContext(document, fontBold, fontRegular, fontOblique);

            // 1. Header Banner
            drawHeaderBanner(ctx, analysis);

            // 2. Report Metadata Box
            drawMetadataBox(ctx, analysis);

            // 3. Match Metrics Scorecard
            drawMatchMetrics(ctx, analysis);

            // 4. Matched Skills Section
            drawMatchedSkills(ctx, skillGaps);

            // 5. Missing Skills Section
            drawMissingSkills(ctx, skillGaps);

            // 6. Actionable Recommendations Section
            drawRecommendations(ctx, recommendations);

            // Close last content stream and flush bytes
            ctx.closeCurrentStream();

            ByteArrayOutputStream baos = new ByteArrayOutputStream();
            document.save(baos);
            log.info("Successfully generated PDF report for analysis ID {}", analysisId);
            return baos.toByteArray();
        } catch (IOException e) {
            log.error("Failed to generate PDF report for analysis ID {}: {}", analysisId, e.getMessage(), e);
            throw new RuntimeException("Failed to generate PDF report: " + e.getMessage(), e);
        }
    }

    private void drawHeaderBanner(PdfContext ctx, AnalysisResult analysis) throws IOException {
        PDPageContentStream cs = ctx.cs;

        // Draw navy header background
        cs.setNonStrokingColor(COLOR_NAVY_BG);
        cs.addRect(40, ctx.y - 65, 515, 65);
        cs.fill();

        // Title
        cs.beginText();
        cs.setFont(ctx.fontBold, 16);
        cs.setNonStrokingColor(COLOR_WHITE);
        cs.newLineAtOffset(55, ctx.y - 28);
        cs.showText("INTELLIGENT RESUME & JD MATCH REPORT");
        cs.endText();

        // Subtitle
        cs.beginText();
        cs.setFont(ctx.fontRegular, 9);
        cs.setNonStrokingColor(COLOR_TEXT_MUTED);
        cs.newLineAtOffset(55, ctx.y - 48);
        cs.showText("Comprehensive Compatibility, Skill Gap & Upskilling Intelligence Report");
        cs.endText();

        ctx.y -= 85;
    }

    private void drawMetadataBox(PdfContext ctx, AnalysisResult analysis) throws IOException {
        ctx.checkPageBreak(120);

        PDPageContentStream cs = ctx.cs;

        // Draw box border and light background
        cs.setNonStrokingColor(COLOR_BOX_BG);
        cs.addRect(40, ctx.y - 95, 515, 95);
        cs.fill();

        cs.setStrokingColor(COLOR_BORDER);
        cs.setLineWidth(1);
        cs.addRect(40, ctx.y - 95, 515, 95);
        cs.stroke();

        String userName = analysis.getUser() != null ? sanitize(analysis.getUser().getFullName()) : "Anonymous";
        String resumeName = analysis.getResume() != null ? sanitize(analysis.getResume().getFileName()) : "N/A";
        String jdTitle = analysis.getJobDescription() != null ? sanitize(analysis.getJobDescription().getJobTitle()) : "N/A";
        String company = (analysis.getJobDescription() != null && analysis.getJobDescription().getCompany() != null)
                ? sanitize(analysis.getJobDescription().getCompany()) : "Confidential";
        String analysisDate = analysis.getCreatedAt() != null ? analysis.getCreatedAt().format(DATE_FORMATTER) : "N/A";

        float startY = ctx.y - 20;

        // Column 1
        drawField(cs, ctx, 55, startY, "Candidate Name:", userName);
        drawField(cs, ctx, 55, startY - 22, "Resume File:", resumeName);
        drawField(cs, ctx, 55, startY - 44, "Analysis Date:", analysisDate);

        // Column 2
        drawField(cs, ctx, 310, startY, "Job Title:", jdTitle);
        drawField(cs, ctx, 310, startY - 22, "Company:", company);
        drawField(cs, ctx, 310, startY - 44, "Report Status:", "COMPLETED & VERIFIED");

        ctx.y -= 115;
    }

    private void drawField(PDPageContentStream cs, PdfContext ctx, float x, float y, String label, String value) throws IOException {
        cs.beginText();
        cs.setFont(ctx.fontBold, 9);
        cs.setNonStrokingColor(COLOR_LABEL);
        cs.newLineAtOffset(x, y);
        cs.showText(label + " ");
        cs.setFont(ctx.fontRegular, 9);
        cs.setNonStrokingColor(COLOR_TEXT_DARK);
        cs.showText(truncate(value, 32));
        cs.endText();
    }

    private void drawMatchMetrics(PdfContext ctx, AnalysisResult analysis) throws IOException {
        ctx.checkPageBreak(130);

        PDPageContentStream cs = ctx.cs;

        // Section Title
        drawSectionHeader(ctx, "MATCH METRICS OVERVIEW");

        // Metrics Grid (2 rows x 3 columns)
        float colWidth = 165;
        float startX = 40;
        float cardH = 40;

        String[][] metrics = {
                {"OVERALL MATCH", String.format("%.1f%%", analysis.getOverallMatch())},
                {"SKILL MATCH", String.format("%.1f%%", analysis.getSkillMatch())},
                {"KEYWORD MATCH", String.format("%.1f%%", analysis.getKeywordMatch())},
                {"EXPERIENCE MATCH", String.format("%.1f%%", analysis.getExperienceMatch())},
                {"EDUCATION MATCH", String.format("%.1f%%", analysis.getEducationMatch())},
                {"CONTENT SIMILARITY", String.format("%.1f%%", analysis.getContentSimilarity())}
        };

        for (int i = 0; i < metrics.length; i++) {
            int row = i / 3;
            int col = i % 3;
            float x = startX + (col * (colWidth + 10));
            float y = ctx.y - (row * (cardH + 8)) - cardH;

            // Card background
            cs.setNonStrokingColor(COLOR_CARD_BG);
            cs.addRect(x, y, colWidth, cardH);
            cs.fill();

            // Accent bar on card left
            if (i == 0) {
                cs.setNonStrokingColor(COLOR_PRIMARY);
            } else if (i == 1) {
                cs.setNonStrokingColor(COLOR_SUCCESS);
            } else {
                cs.setNonStrokingColor(COLOR_SECONDARY);
            }
            cs.addRect(x, y, 4, cardH);
            cs.fill();

            // Label
            cs.beginText();
            cs.setFont(ctx.fontBold, 8);
            cs.setNonStrokingColor(COLOR_SECONDARY);
            cs.newLineAtOffset(x + 12, y + 25);
            cs.showText(metrics[i][0]);
            cs.endText();

            // Value
            cs.beginText();
            cs.setFont(ctx.fontBold, 14);
            cs.setNonStrokingColor(COLOR_TEXT_DARK);
            cs.newLineAtOffset(x + 12, y + 9);
            cs.showText(metrics[i][1]);
            cs.endText();
        }

        ctx.y -= (2 * (cardH + 8) + 15);
    }

    private void drawMatchedSkills(PdfContext ctx, SkillGapAnalysisResponse skillGaps) throws IOException {
        drawSectionHeader(ctx, "MATCHED SKILLS");

        List<String> matched = new ArrayList<>();
        if (skillGaps != null && skillGaps.getMatchedSkills() != null) {
            for (SkillGapResponse item : skillGaps.getMatchedSkills()) {
                matched.add(item.getSkillName());
            }
        }

        if (matched.isEmpty()) {
            drawEmptyNotice(ctx, "No direct skill matches identified between candidate resume and job description.");
            return;
        }

        drawSkillPills(ctx, matched, new Color(220, 252, 231), new Color(22, 101, 52), "[MATCH]");
    }

    private void drawMissingSkills(PdfContext ctx, SkillGapAnalysisResponse skillGaps) throws IOException {
        drawSectionHeader(ctx, "MISSING SKILLS (IDENTIFIED GAPS)");

        List<String> missing = new ArrayList<>();
        if (skillGaps != null && skillGaps.getMissingSkills() != null) {
            for (SkillGapResponse item : skillGaps.getMissingSkills()) {
                missing.add(item.getSkillName());
            }
        }

        if (missing.isEmpty()) {
            drawEmptyNotice(ctx, "Outstanding! No required skills were found missing from the candidate resume.");
            return;
        }

        drawSkillPills(ctx, missing, new Color(254, 226, 226), new Color(153, 27, 27), "[GAP]");
    }

    private void drawRecommendations(PdfContext ctx, List<RecommendationResponse> recommendations) throws IOException {
        drawSectionHeader(ctx, "STRATEGIC RECOMMENDATIONS & UPSKILLING PATHWAY");

        if (recommendations == null || recommendations.isEmpty()) {
            drawEmptyNotice(ctx, "No specific recommendations generated for this analysis.");
            return;
        }

        for (RecommendationResponse rec : recommendations) {
            ctx.checkPageBreak(65);

            PDPageContentStream cs = ctx.cs;

            float boxH = 50;
            cs.setNonStrokingColor(COLOR_BOX_BG);
            cs.addRect(40, ctx.y - boxH, 515, boxH);
            cs.fill();

            cs.setStrokingColor(COLOR_BORDER);
            cs.setLineWidth(1);
            cs.addRect(40, ctx.y - boxH, 515, boxH);
            cs.stroke();

            // Priority badge on left
            String priority = rec.getPriority() != null ? rec.getPriority() : "MEDIUM";
            if ("HIGH".equalsIgnoreCase(priority)) {
                cs.setNonStrokingColor(COLOR_DANGER);
            } else if ("MEDIUM".equalsIgnoreCase(priority)) {
                cs.setNonStrokingColor(COLOR_WARNING);
            } else {
                cs.setNonStrokingColor(COLOR_PRIMARY);
            }
            cs.addRect(40, ctx.y - boxH, 5, boxH);
            cs.fill();

            // Category & Title
            cs.beginText();
            cs.setFont(ctx.fontBold, 9);
            cs.setNonStrokingColor(COLOR_TEXT_DARK);
            cs.newLineAtOffset(55, ctx.y - 18);
            String header = String.format("[%s - %s] %s",
                    rec.getCategory() != null ? rec.getCategory() : "GENERAL",
                    priority,
                    sanitize(rec.getTitle() != null ? rec.getTitle() : ""));
            cs.showText(truncate(header, 75));
            cs.endText();

            // Description
            cs.beginText();
            cs.setFont(ctx.fontRegular, 8);
            cs.setNonStrokingColor(COLOR_LABEL);
            cs.newLineAtOffset(55, ctx.y - 34);
            cs.showText(truncate(sanitize(rec.getDescription() != null ? rec.getDescription() : ""), 95));
            cs.endText();

            ctx.y -= (boxH + 8);
        }
    }

    private void drawSectionHeader(PdfContext ctx, String title) throws IOException {
        ctx.checkPageBreak(50);
        PDPageContentStream cs = ctx.cs;

        cs.beginText();
        cs.setFont(ctx.fontBold, 11);
        cs.setNonStrokingColor(COLOR_TEXT_DARK);
        cs.newLineAtOffset(40, ctx.y - 15);
        cs.showText(title);
        cs.endText();

        // Divider line
        cs.setStrokingColor(COLOR_DIVIDER);
        cs.setLineWidth(1);
        cs.moveTo(40, ctx.y - 20);
        cs.lineTo(555, ctx.y - 20);
        cs.stroke();

        ctx.y -= 32;
    }

    private void drawEmptyNotice(PdfContext ctx, String message) throws IOException {
        ctx.checkPageBreak(25);
        PDPageContentStream cs = ctx.cs;
        cs.beginText();
        cs.setFont(ctx.fontOblique, 9);
        cs.setNonStrokingColor(COLOR_SECONDARY);
        cs.newLineAtOffset(50, ctx.y - 10);
        cs.showText(message);
        cs.endText();
        ctx.y -= 25;
    }

    private void drawSkillPills(PdfContext ctx, List<String> skills, Color bg, Color text, String prefix) throws IOException {
        float startX = 40;
        float currentX = startX;
        float pillHeight = 18;
        float maxX = 540;

        for (String skill : skills) {
            String label = prefix + " " + sanitize(skill);
            float textWidth = label.length() * 5.2f;
            float pillWidth = textWidth + 14;

            if (currentX + pillWidth > maxX) {
                currentX = startX;
                ctx.y -= (pillHeight + 6);
                ctx.checkPageBreak(30);
            }

            PDPageContentStream cs = ctx.cs;

            // Pill background
            cs.setNonStrokingColor(bg);
            cs.addRect(currentX, ctx.y - pillHeight, pillWidth, pillHeight);
            cs.fill();

            // Pill text
            cs.beginText();
            cs.setFont(ctx.fontBold, 8);
            cs.setNonStrokingColor(text);
            cs.newLineAtOffset(currentX + 7, ctx.y - pillHeight + 5);
            cs.showText(label);
            cs.endText();

            currentX += pillWidth + 8;
        }

        ctx.y -= (pillHeight + 16);
    }

    private String sanitize(String input) {
        if (input == null) return "";
        return input
                .replace("\u2013", "-")
                .replace("\u2014", "-")
                .replace("\u2018", "'")
                .replace("\u2019", "'")
                .replace("\u201C", "\"")
                .replace("\u201D", "\"")
                .replace("\u2022", "*")
                .replaceAll("[^\\x20-\\x7E]", "")
                .trim();
    }

    private String truncate(String text, int maxLength) {
        if (text == null) return "";
        if (text.length() <= maxLength) return text;
        return text.substring(0, maxLength - 3) + "...";
    }

    /**
     * Inner context holder to manage dynamic multi-page flow and coordinates.
     */
    private static class PdfContext {
        final PDDocument doc;
        final PDType1Font fontBold;
        final PDType1Font fontRegular;
        final PDType1Font fontOblique;
        PDPageContentStream cs;
        float y;
        int pageNumber = 0;

        PdfContext(PDDocument doc, PDType1Font fontBold, PDType1Font fontRegular, PDType1Font fontOblique) throws IOException {
            this.doc = doc;
            this.fontBold = fontBold;
            this.fontRegular = fontRegular;
            this.fontOblique = fontOblique;
            addNewPage();
        }

        void addNewPage() throws IOException {
            if (cs != null) {
                drawFooter();
                cs.close();
            }
            PDPage page = new PDPage(PDRectangle.A4);
            doc.addPage(page);
            pageNumber++;
            cs = new PDPageContentStream(doc, page);
            y = 790;
        }

        void checkPageBreak(float requiredSpace) throws IOException {
            if (y - requiredSpace < 50) {
                addNewPage();
            }
        }

        void drawFooter() throws IOException {
            cs.beginText();
            cs.setFont(fontRegular, 8);
            cs.setNonStrokingColor(COLOR_TEXT_MUTED);
            cs.newLineAtOffset(40, 25);
            cs.showText("Intelligent Resume & JD Analyzer  |  Confidential Analysis Report  |  Page " + pageNumber);
            cs.endText();
        }

        void closeCurrentStream() throws IOException {
            if (cs != null) {
                drawFooter();
                cs.close();
                cs = null;
            }
        }
    }
}
