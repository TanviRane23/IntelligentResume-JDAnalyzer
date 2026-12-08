package com.example.intelligentresume.parser;

import com.example.intelligentresume.exception.DocumentParsingException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.encryption.InvalidPasswordException;
import org.apache.pdfbox.text.PDFTextStripper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.io.File;
import java.io.IOException;

/**
 * PDF resume text extractor using Apache PDFBox 3.x.
 * Handles single/multi-page PDFs, empty text, password-protected PDFs, and corrupted files.
 */
@Component
public class PdfResumeParser implements ResumeParser {

    private static final Logger log = LoggerFactory.getLogger(PdfResumeParser.class);

    @Override
    public String extractText(File file) throws DocumentParsingException {
        if (file == null || !file.exists()) {
            throw new DocumentParsingException("PDF file does not exist on disk.");
        }
        if (file.length() == 0) {
            throw new DocumentParsingException("PDF file is empty (0 bytes).");
        }

        try (PDDocument document = Loader.loadPDF(file)) {
            if (document.isEncrypted()) {
                throw new DocumentParsingException("PDF document is encrypted or password-protected and cannot be parsed.");
            }

            int pageCount = document.getNumberOfPages();
            log.debug("Extracting text from PDF ({} pages): {}", pageCount, file.getName());

            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setSortByPosition(true);
            String text = stripper.getText(document);

            if (text == null || text.trim().isEmpty()) {
                log.warn("PDF contains no extractable text (image-only or scanned): {}", file.getName());
                throw new DocumentParsingException("No readable text found in PDF. Scanned or image-only documents require OCR which is not enabled.");
            }

            return text.trim();
        } catch (InvalidPasswordException e) {
            throw new DocumentParsingException("PDF document is password protected and cannot be opened.", e);
        } catch (IOException e) {
            log.error("Failed to parse PDF document {}: {}", file.getName(), e.getMessage());
            throw new DocumentParsingException("Failed to parse PDF document: file is corrupted or unreadable.", e);
        }
    }

    @Override
    public boolean supports(String fileType) {
        if (fileType == null) return false;
        String normalized = fileType.trim().toUpperCase();
        return normalized.equals("PDF") || normalized.equals(".PDF") || normalized.endsWith("PDF");
    }
}
