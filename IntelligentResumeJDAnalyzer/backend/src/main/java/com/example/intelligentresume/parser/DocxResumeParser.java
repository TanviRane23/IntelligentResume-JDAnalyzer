package com.example.intelligentresume.parser;

import com.example.intelligentresume.exception.DocumentParsingException;
import org.apache.poi.xwpf.usermodel.XWPFDocument;
import org.apache.poi.xwpf.usermodel.XWPFParagraph;
import org.apache.poi.xwpf.usermodel.XWPFTable;
import org.apache.poi.xwpf.usermodel.XWPFTableCell;
import org.apache.poi.xwpf.usermodel.XWPFTableRow;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.File;
import java.io.FileInputStream;
import java.io.InputStream;

/**
 * DOCX resume text extractor using Apache POI OOXML.
 * Extracts paragraphs and tables, preserving document structure and meaningful content.
 */
@Component
public class DocxResumeParser implements ResumeParser {

    private static final Logger log = LoggerFactory.getLogger(DocxResumeParser.class);

    @Override
    public String extractText(File file) throws DocumentParsingException {
        if (file == null || !file.exists()) {
            throw new DocumentParsingException("DOCX file does not exist on disk.");
        }
        if (file.length() == 0) {
            throw new DocumentParsingException("DOCX file is empty (0 bytes).");
        }

        try (InputStream fis = new FileInputStream(file);
             XWPFDocument document = new XWPFDocument(fis)) {

            StringBuilder sb = new StringBuilder();

            // 1. Extract paragraphs
            for (XWPFParagraph paragraph : document.getParagraphs()) {
                String text = paragraph.getText();
                if (text != null && !text.trim().isEmpty()) {
                    sb.append(text.trim()).append("\n");
                }
            }

            // 2. Extract tables (preserving structured experience, education, skills tables)
            for (XWPFTable table : document.getTables()) {
                for (XWPFTableRow row : table.getRows()) {
                    StringBuilder rowBuilder = new StringBuilder();
                    for (XWPFTableCell cell : row.getTableCells()) {
                        String cellText = cell.getText();
                        if (cellText != null && !cellText.trim().isEmpty()) {
                            if (rowBuilder.length() > 0) {
                                rowBuilder.append(" | ");
                            }
                            rowBuilder.append(cellText.trim());
                        }
                    }
                    if (rowBuilder.length() > 0) {
                        sb.append(rowBuilder).append("\n");
                    }
                }
            }

            String extracted = sb.toString().trim();
            if (extracted.isEmpty()) {
                log.warn("DOCX contains no extractable text: {}", file.getName());
                throw new DocumentParsingException("No readable text found in DOCX document.");
            }

            return extracted;
        } catch (DocumentParsingException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to parse DOCX document {}: {}", file.getName(), e.getMessage());
            throw new DocumentParsingException("Failed to parse DOCX document: file is corrupted or unreadable.", e);
        }
    }

    @Override
    public boolean supports(String fileType) {
        if (fileType == null) return false;
        String normalized = fileType.trim().toUpperCase();
        return normalized.equals("DOCX") || normalized.equals(".DOCX") || normalized.endsWith("DOCX");
    }
}
