# Intelligent Resume and Job Description Analyzer

[![Build Status](https://img.shields.io/badge/Build-Passing-brightgreen.svg)]()
[![Java](https://img.shields.io/badge/Java-17%2B-orange.svg)]()
[![Spring Boot](https://img.shields.io/badge/Spring%20Boot-3.3.5-brightgreen.svg)]()
[![React](https://img.shields.io/badge/React-19-blue.svg)]()
[![License](https://img.shields.io/badge/License-Proprietary-lightgrey.svg)]()

The **Intelligent Resume and Job Description Analyzer** is an enterprise-grade full-stack web application that evaluates candidate resumes against target job descriptions. The system parses multi-format documents (PDF, DOCX), extracts structured candidate qualifications against a canonical skill taxonomy, computes a 6-dimension deterministic alignment scorecard, generates prioritized upskilling recommendations, and exports verified PDF reports.

---

## Features

### Candidate Experience
- **Stateless Authentication**: Secure registration, login, and logout powered by Bearer JWT tokens with BCrypt password hashing.
- **Resume Management**: Drag-and-drop or file upload supporting PDF and DOCX documents with binary magic-byte inspection, UUID storage, and automatic parsing.
- **Job Description Management**: Create, view, and manage employer job descriptions with requirements, responsibilities, and qualifications.
- **6-Dimension Matching Engine**: Deterministic alignment computation:
  1. *Overall Match* (Weighted composite)
  2. *Skill Match* (Canonical taxonomy set intersection)
  3. *Keyword Match* (Domain keyword frequency analysis)
  4. *Experience Match* (Years stated vs years required heuristic)
  5. *Education Match* (Degree hierarchy alignment)
  6. *Content Similarity* (Cosine similarity over term frequency vectors)
- **Skill Gap Identification**: Visual categorization of `MATCHED` competencies, `MISSING` gaps with importance levels (`HIGH`, `MEDIUM`, `LOW`), and contextual `RECOMMENDED` skills.
- **Actionable AI Recommendations**: Suggestions across `SKILL`, `RESUME`, `LEARNING`, and `PROJECT` categories with priority badges.
- **Analysis History & Audit**: Full audit trail of past evaluations with search, sorting, and inline breakdown inspection.
- **Official PDF Export**: Dynamic multi-page PDF generation (Apache PDFBox 3) with candidate name, scorecards, skill pills, and recommendations.
- **Candidate Profile**: Edit personal contact information with conflict protection and credential privacy.

### Recruiter & Administrative Experience
- **Strict Role-Based Access Control**: Rigid backend isolation (`ADMIN ≠ USER`, `RECRUITER ≠ USER`).
- **Recruiter Portal**: Screen matched candidates across managed job postings with anonymized candidate match profiles and scorecard inspection.
- **Admin Portal**: System-wide health metrics, user overview directory, account status lifecycle controls (`ACTIVE`, `INACTIVE`, `SUSPENDED`), and skill taxonomy CRUD.

---

## Technology Stack

### Frontend
- **Framework**: React.js (v19)
- **Routing**: React Router (v7)
- **Build Tool**: Vite
- **Styling**: Vanilla CSS3 Design System (Responsive, Modern Light-Blue Palette)
- **HTTP Client**: Axios with JWT Interceptor

### Backend
- **Language**: Java 17+ (Java 26 compatible)
- **Framework**: Spring Boot 3.3.5 (Spring MVC, Spring Data JPA, Spring Security 6)
- **Authentication**: JJWT (Java JWT) 0.12.6, BCrypt
- **Document Parsing**: Apache PDFBox 3.0.2, Apache POI 5.3.0
- **PDF Generation**: Apache PDFBox 3.0.2
- **Build Tool**: Apache Maven 3.9+

### Database
- **Engine**: MySQL Server 8.0+
- **Connection Pool**: HikariCP
- **Relational Integrity**: 15 normalized tables, 18 foreign key constraints, 0 orphan records

---

## System Architecture

```
[ Browser / Client ] ──(HTTPS / JWT Bearer)──> [ Spring Boot 3.3.5 API Gateway ]
                                                         │
                                   ┌─────────────────────┼─────────────────────┐
                                   ▼                     ▼                     ▼
                           [Security Filter]     [Parsing Engine]      [Matching Engine]
                           - BCrypt Hashing      - PDFBox 3 (PDF)      - 6 Match Dimensions
                           - JWT Verification    - Apache POI (DOCX)   - Skill Gap Analysis
                           - Method RBAC         - Skill Extractor     - Recommendations
                                   │                     │                     │
                                   └─────────────────────┼─────────────────────┘
                                                         ▼
                                             [ MySQL 8.0 Database ]
                                           (15 Tables, Strict FKs)
```

---

## Folder Structure

```
IntelligentResumeJDAnalyzer/
├── backend/                              # Spring Boot Java Backend
│   ├── src/main/java/com/example/intelligentresume/
│   │   ├── config/                       # Web & Security Configuration
│   │   ├── controller/                   # REST Controllers (Auth, Resume, JD, Analysis, Admin, Recruiter)
│   │   ├── dto/                          # Clean Data Transfer Objects
│   │   ├── entity/                       # JPA Entities (User, Resume, JobDescription, AnalysisResult, Skill)
│   │   ├── exception/                    # Global Exception Handler & Custom Errors
│   │   ├── matching/                     # Deterministic Matching Engine
│   │   ├── parser/                       # Document Parsers (PDFBox & POI)
│   │   ├── repository/                   # Spring Data JPA Repositories
│   │   ├── security/                     # SecurityConfig, JWT Filter, SecurityUtil
│   │   ├── service/                      # Service Layer Interfaces
│   │   └── serviceimpl/                  # Service Layer Implementations
│   ├── src/main/resources/
│   │   ├── application.properties        # Base / Development configuration
│   │   └── application-prod.properties   # Production configuration profile
│   ├── pom.xml                           # Maven dependencies and build configuration
│   └── .env.example                      # Backend environment template
│
├── frontend/                             # React 19 Frontend
│   ├── src/
│   │   ├── components/                   # Navbar, ProtectedRoute, SkillGapAndRecommendations
│   │   ├── context/                      # AuthContext
│   │   ├── pages/                        # HomePage, Login, Register, UserDashboard, ResumesPage,
│   │   │                                 # JobDescriptionsPage, HistoryPage, Profile, AdminDashboard, RecruiterDashboard
│   │   ├── routes/                       # AppRoutes (Protected, PublicOnly, RBAC)
│   │   ├── services/                     # api.js, authService, resumeService, jobDescriptionService, analysisService
│   │   ├── index.css                     # Global Light-Blue Theme Design System
│   │   ├── App.jsx                       # Root application component
│   │   └── main.jsx                      # React DOM entry point
│   ├── package.json                      # NPM dependencies & scripts
│   ├── vite.config.js                    # Vite configuration
│   └── .env.example                      # Frontend environment template
│
├── database/
│   └── schema.sql                        # Complete MySQL DDL schema and seed data
│
├── docs/                                 # Comprehensive Technical Documentation
│   ├── architecture.md                   # System Architecture & Component Design
│   ├── database-design.md                # Full Database Schema & Entity Relationships
│   ├── api-documentation.md              # REST API Reference
│   ├── authentication-flow.md            # JWT & RBAC Authentication Flow
│   ├── resume-processing-flow.md         # Document Ingestion & Skill Extraction Pipeline
│   ├── matching-algorithm.md             # 6-Dimension Deterministic Match Engine
│   ├── skill-gap-logic.md                # Skill Gap Classification & Rules
│   ├── ai-recommendation-architecture.md # Upskilling Recommendation System
│   └── deployment-guide.md               # Production Deployment Guide
│
├── .gitignore                            # Git exclusion rules
└── README.md                             # Main project overview & documentation
```

---

## Prerequisites

- **Java Development Kit (JDK)**: JDK 17 or higher
- **Apache Maven**: Version 3.8+
- **Node.js**: Node 18+ (Node 20+ recommended)
- **Database**: MySQL Server 8.0+ running locally on port `3306`

---

## Installation & Setup

### 1. Database Provisioning
Log in to MySQL and initialize the schema:
```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS intelligent_resume_analyzer CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
mysql -u root -p intelligent_resume_analyzer < database/schema.sql
```

### 2. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Configure environment variables in `backend/.env` (or use defaults in `application.properties`).
3. Compile and launch the Spring Boot application:
   ```bash
   mvn spring-boot:run
   ```
   The backend will start at: `http://localhost:8080`.
   Verify health: `GET http://localhost:8080/api/test`.

### 3. Frontend Setup
1. Navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Launch the Vite development server:
   ```bash
   npm run dev
   ```
   The frontend application will be live at: `http://localhost:5173`.

---

## Environment Variables

### Backend Configuration (`backend/.env`)
| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `SPRING_PROFILES_ACTIVE` | Active Spring profile (`dev` or `prod`) | `dev` |
| `SERVER_PORT` | HTTP Server port | `8080` |
| `DB_URL` | MySQL JDBC connection string | `jdbc:mysql://localhost:3306/intelligent_resume_analyzer` |
| `DB_USERNAME` | Database username | `root` |
| `DB_PASSWORD` | Database password | `your_mysql_password` |
| `CORS_ALLOWED_ORIGINS` | Comma-separated allowed origins | `http://localhost:5173` |
| `JWT_SECRET` | 256-bit hexadecimal secret key | *(Required for security)* |
| `JWT_EXPIRATION_MS` | JWT validity duration in milliseconds | `86400000` (24 hours) |
| `RESUME_UPLOAD_DIR` | Directory for physical resume files | `uploads/resumes` |
| `AI_ENABLED` | Enable external OpenAI recommendations | `false` |
| `AI_API_KEY` | OpenAI API key (optional) | *(Optional)* |

### Frontend Configuration (`frontend/.env`)
| Variable | Description | Default |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | Backend REST API endpoint | `http://localhost:8080/api` |

---

## REST API Overview

| Domain | Method | URL | Auth | Description |
| :--- | :--- | :--- | :--- | :--- |
| **Auth** | `POST` | `/api/auth/register` | Public | Register new candidate account |
| **Auth** | `POST` | `/api/auth/login` | Public | Authenticate and issue Bearer JWT |
| **Auth** | `POST` | `/api/auth/logout` | User | Terminate session / token discard |
| **Resumes** | `POST` | `/api/resumes/upload` | User | Multipart upload of PDF/DOCX resume |
| **Resumes** | `GET` | `/api/resumes` | User | List user uploaded resumes |
| **Resumes** | `GET` | `/api/resumes/{id}` | Owner | Get parsed resume details |
| **Resumes** | `DELETE`| `/api/resumes/{id}` | Owner | Delete resume and cascade dependencies |
| **JDs** | `POST` | `/api/job-descriptions` | User | Create target job description |
| **JDs** | `GET` | `/api/job-descriptions` | User | List user saved job descriptions |
| **JDs** | `DELETE`| `/api/job-descriptions/{id}` | Owner | Delete job description |
| **Analysis** | `POST` | `/api/analysis` | User | Trigger deterministic matching engine |
| **Analysis** | `GET` | `/api/analysis` | User | Retrieve past analysis history |
| **Analysis** | `GET` | `/api/analysis/{id}` | Owner | View detailed 6-dimension metrics |
| **Analysis** | `GET` | `/api/analysis/{id}/skill-gaps` | Owner | View matched and missing skills |
| **Analysis** | `GET` | `/api/analysis/{id}/recommendations` | Owner | View prioritized upskilling advice |
| **Analysis** | `GET` | `/api/analysis/{id}/pdf` | Owner | Download verified binary PDF report |
| **Profile** | `GET` | `/api/profile` | User | View candidate profile |
| **Profile** | `PUT` | `/api/profile` | User | Update personal information |
| **Recruiter** | `GET` | `/api/recruiter/candidates` | Recruiter | Candidate screening overview |
| **Recruiter** | `GET` | `/api/recruiter/stats` | Recruiter | Recruiter hiring metrics |
| **Admin** | `GET` | `/api/admin/stats` | Admin | System health and volume KPIs |
| **Admin** | `GET` | `/api/admin/users` | Admin | User overview directory |
| **Admin** | `PATCH` | `/api/admin/users/{id}/status` | Admin | Account status management |
| **Admin** | `CRUD` | `/api/admin/skills` | Admin | Canonical skill taxonomy management |

*For complete API documentation with schemas and sample payloads, see [docs/api-documentation.md](docs/api-documentation.md).*

---

## Testing & Verification

Comprehensive end-to-end integration and security test scripts are included in the repository root:

```bash
# Run Complete Phase 22 End-to-End Integration Suite (32 checks)
$env:NODE_PATH=".\frontend\node_modules"; node test_phase22_complete_integration.js

# Run Phase 21 Reports & PDF History Test Suite (8 checks)
$env:NODE_PATH=".\frontend\node_modules"; node test_phase21_reports_history.js

# Run Phase 20 Admin & Recruiter Role-Based Security Suite (5 checks)
$env:NODE_PATH=".\frontend\node_modules"; node test_admin_recruiter_phase20.js
```

---

## Production Build Commands

```bash
# 1. Build Backend Executable Production Archive
cd backend
mvn clean package -DskipTests
# Output: backend/target/intelligentresume-1.0.0-SNAPSHOT.jar

# 2. Build Frontend Static Production Distribution
cd ../frontend
npm run build
# Output: frontend/dist/ (HTML, JS bundle, CSS bundle)
```

---

## Deployment Instructions

### Production Execution (Local / Virtual Machine)
1. Run backend using production profile:
   ```bash
   java -jar -Dspring.profiles.active=prod backend/target/intelligentresume-1.0.0-SNAPSHOT.jar
   ```
2. Serve frontend static assets using Nginx or Caddy:
   ```bash
   # Point web server root to: frontend/dist/
   ```
*For complete systemd service, Nginx reverse proxy, and MySQL provisioning configurations, see [docs/deployment-guide.md](docs/deployment-guide.md).*

---

## Known Limitations

1. **PDF Text Extraction**: Resumes containing scanned images or bitmap representations require Optical Character Recognition (OCR), which is not bundled by default; standard text-layer PDF documents and DOCX files are fully supported.
2. **Deterministic Matching Scope**: Experience matching calculates duration based on detected chronological patterns and stated metrics; nuanced non-linear career trajectories are approximated by rule-based heuristics.
3. **Stateless JWT Revocation**: Tokens remain valid until expiration (`24h` by default); immediate token invalidation requires administrative user account suspension (`PATCH /api/admin/users/{id}/status` to `SUSPENDED`).
