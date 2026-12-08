package com.example.intelligentresume.parser;

import com.example.intelligentresume.exception.DocumentParsingException;

import java.io.File;

/**
 * Base interface for resume document text extraction parsers.
 */
public interface ResumeParser {

    /**
     * Extracts readable plain text from a resume document file.
     *
     * @param file Physical document file on disk
     * @return Extracted plain text
     * @throws DocumentParsingException if extraction fails or file is corrupted
     */
    String extractText(File file) throws DocumentParsingException;

    /**
     * Checks whether this parser supports the given file type or extension.
     *
     * @param fileType "PDF", "DOCX", or file extension
     * @return true if supported
     */
    boolean supports(String fileType);
}
