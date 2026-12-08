package com.example.intelligentresume.parser;

import com.example.intelligentresume.exception.DocumentParsingException;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Factory for selecting the appropriate ResumeParser based on file type or extension.
 */
@Component
public class ResumeParserFactory {

    private final List<ResumeParser> parsers;

    public ResumeParserFactory(List<ResumeParser> parsers) {
        this.parsers = parsers;
    }

    /**
     * Resolves the matching parser for the given file type.
     *
     * @param fileType "PDF", "DOCX", or file extension
     * @return Matching ResumeParser instance
     * @throws DocumentParsingException if no matching parser is registered
     */
    public ResumeParser getParser(String fileType) {
        return parsers.stream()
                .filter(p -> p.supports(fileType))
                .findFirst()
                .orElseThrow(() -> new DocumentParsingException(
                        "No parser available for document type: '" + fileType + "'. Supported types are PDF and DOCX."));
    }
}
