# System Architecture — Intelligent Resume & JD Analyzer

## 1. Architectural Overview

The **Intelligent Resume and Job Description Analyzer** is built on a decoupled, enterprise-grade Full-Stack Client-Server Architecture consisting of:
1. **Frontend Presentation Layer**: Single Page Application (SPA) developed with **React 19**, **React Router v7**, and a vanilla CSS3 responsive light-blue design system.
2. **Backend Application Layer**: Stateless Spring Boot 3.3.5 REST API engine powered by **Spring MVC**, **Spring Security 6**, and **Spring Data JPA**.
3. **Storage & Persistence Layer**: **MySQL 8.x** relational database with strict foreign keys, indexing, and transactional isolation.
4. **Processing & Extraction Engines**: Multi-format document parser (Apache PDFBox & Apache POI), deterministic token/keyword extraction engine, taxonomy matching engine, and dynamic PDF generation engine.

```
+-----------------------------------------------------------------------------------+
|                              Client Browser Tier                                  |
|   React 19 SPA | React Router v7 | Axios HTTP Client | Light-Blue UI Design       |
+-----------------------------------------------------------------------------------+
                                         │  HTTPS / REST (JWT Bearer Auth)
                                         ▼
+-----------------------------------------------------------------------------------+
|                        Spring Boot 3.3.5 Application Tier                         |
|                                                                                   |
|  [Security Filter Chain]  ──>  JwtAuthenticationFilter  ──>  SecurityUtil         |
|                                         │                                         |
|  [REST Controllers]                    │                                         |
|  ├── AuthController          ├── ProfileController        ├── AdminController     |
|  ├── ResumeController        ├── JobDescriptionController ├── RecruiterController |
|  └── AnalysisController      └── Health/TestController                            |
|                                         │                                         |
|  [Service & Business Layer]             │                                         |
|  ├── AuthService             ├── ResumeService            ├── JobDescriptionServ  |
|  ├── MatchingEngine          ├── SkillGapService          ├── RecommendationServ  |
|  ├── PdfReportService        ├── AdminService             └── RecruiterService    |
|                                         │                                         |
|  [Processing Pipelines]                 │                                         |
|  ├── PdfResumeParser (PDFBox 3)         ├── RegexSkillExtractor                   |
|  ├── DocxResumeParser (Apache POI 5)    └── PdfReportServiceImpl (PDFBox 3)       |
|                                         │                                         |
|  [Data Access Layer (JPA)]              │                                         |
|  └── Spring Data JPA Repositories (AnalysisResult, Resume, JobDescription, User)  |
+-----------------------------------------------------------------------------------+
                                         │  JDBC (HikariCP Connection Pool)
                                         ▼
+-----------------------------------------------------------------------------------+
|                              MySQL 8.0 Database Tier                              |
|   15 Tables | 18 Foreign Keys | Full Relational Integrity | utf8mb4 Collation     |
+-----------------------------------------------------------------------------------+
```

---

## 2. Core Architectural Principles

### 2.1 Stateless Authentication
- Spring Security is configured with `SessionCreationPolicy.STATELESS`.
- No HTTP sessions are maintained on the server; client requests authenticate using cryptographically signed HMAC-SHA256 JWT tokens transmitted via `Authorization: Bearer <token>` headers.
- Secret keys and expiration timeouts are externalized into environment variables.

### 2.2 Strict Defense-in-Depth Authorization
- Role separation is maintained at both the API filter level and method level: `ADMIN ≠ USER`, `RECRUITER ≠ USER`.
- `@EnableMethodSecurity(prePostEnabled = true)` with `@PreAuthorize` annotations guards admin and recruiter endpoints.
- Object-level ownership validation (`SecurityUtil.verifyOwnership(ownerId)`) ensures candidates cannot read, download, or delete documents or analysis reports belonging to other users.

### 2.3 Deterministic Matching Engine
- The core matching algorithm executes locally and deterministically across 6 scoring dimensions without depending on external network APIs for basic evaluation:
  1. Overall Match (weighted aggregate)
  2. Skill Match (set intersection against canonical skill taxonomy)
  3. Keyword Match (text tokenization & frequency analysis)
  4. Experience Match (stated years vs required years heuristic)
  5. Education Match (credential level alignment)
  6. Content Similarity (Cosine similarity over normalized TF vectors)

### 2.4 Hybrid Upskilling Intelligence
- Upskilling recommendations are generated by deterministic rules analyzing missing competencies and career progression paths.
- An optional OpenAI LLM fallback is configurable via `app.ai.enabled` to augment structured recommendations when an external API key is provided.

---

## 3. Component Interaction Flow

1. **User Authentication**: Client posts credentials to `/api/auth/login`. AuthenticationManager validates against MySQL via `BCryptPasswordEncoder`. Returns JWT token, user ID, role, and profile info.
2. **Document Ingestion**: Client sends multipart form data to `/api/resumes/upload`. File stream undergoes magic byte validation. Stored with UUID-hashed filename in persistent upload directory.
3. **Parsing & Skill Extraction**: Apache PDFBox / Apache POI extracts plaintext. Regular expressions and taxonomy matching identify skills, experience, and education, storing structured child entities.
4. **Evaluation**: Client triggers `/api/analysis` referencing `resumeId` and `jobDescriptionId`. `MatchingEngine` computes 6-dimension metrics. `SkillGapService` maps matched vs missing competencies. `RecommendationService` persists strategic suggestions.
5. **Report Generation**: Client requests `/api/analysis/{id}/pdf`. `PdfReportServiceImpl` streams a multi-page, formatted PDF directly to the client with ownership verification.
