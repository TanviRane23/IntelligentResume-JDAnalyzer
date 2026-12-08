# Resume Processing & Parsing Pipeline — Intelligent Resume & JD Analyzer

## 1. Document Ingestion Pipeline

The resume processing pipeline takes raw candidate documents and transforms them into structured database entities:

```
[Raw File Upload (PDF / DOCX)]
              │
              ▼
   [File Validation Stage]
   ├── Check extension (.pdf, .docx)
   ├── Inspect binary magic bytes (%PDF- or PK..)
   └── Max upload limit enforcement (10MB)
              │
              ▼
   [Secure Storage Stage]
   ├── Generate UUID-based filename (e.g. 550e8400..._17909.pdf)
   ├── Resolve within upload directory with path traversal guard
   └── Save file stream to disk
              │
              ▼
   [Text Extraction Stage]
   ├── PDF: Apache PDFBox 3.0.2 (PDFTextStripper)
   └── DOCX: Apache POI 5.3.0 (XWPFDocument)
              │
              ▼
   [Text Normalization Stage]
   ├── Unicode character replacement (smart quotes, em-dashes)
   ├── Whitespace normalization and line-feed cleaning
   └── Case-folding and tokenization
              │
              ▼
   [Entity Extraction Stage]
   ├── Skill Extraction: Regex & Canonical Taxonomy matching
   ├── Work Experience: Section headers, date ranges, title parsing
   ├── Education: Degree, institution, and year heuristics
   ├── Projects: Heading markers and technology mentions
   └── Certifications: Keyword discovery
              │
              ▼
   [Persistence Stage]
   ├── Save Resume entity with status = PROCESSED
   └── Insert child entities into resume_skills, experience, education, etc.
```

---

## 2. Text Extraction Engines

### 2.1 PDF Parsing (Apache PDFBox 3)
- Encapsulated in `PdfResumeParser.java`.
- Parses PDF document streams safely.
- Catches and handles encrypted or password-protected PDFs (`InvalidPasswordException`) with clean validation error messages.

### 2.2 DOCX Parsing (Apache POI 5)
- Encapsulated in `DocxResumeParser.java`.
- Extracts paragraph text and table cell data from modern Microsoft Word OpenXML formats.

---

## 3. Skill & Section Extraction Engine

- `RegexSkillExtractor.java` matches tokens from the extracted text against the `skills` table in MySQL.
- Tokenization handles word boundaries, multi-word skills (e.g. "Spring Boot", "Machine Learning", "REST API"), and case-insensitive matching.
- Extracted skills are deduplicated and persisted in the `resume_skills` join table, ready for deterministic comparison against job description requirements.
