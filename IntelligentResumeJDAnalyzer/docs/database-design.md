# Database Design & Schema Specification — Intelligent Resume & JD Analyzer

## 1. Database Overview
- **Database Engine**: MySQL 8.x
- **Schema Name**: `intelligent_resume_analyzer`
- **Character Set**: `utf8mb4`
- **Collation**: `utf8mb4_unicode_ci`
- **Total Tables**: 15
- **Foreign Key Constraints**: 18
- **Primary Keys**: Auto-incrementing unsigned `BIGINT` (surrogate keys) across all primary entities, composite keys on join tables (`user_roles`, `job_required_skills`, `resume_skills`).

---

## 2. Entity Relationship Overview

```
                      +-------------------+
                      |       ROLES       |
                      +-------------------+
                                │
                          (user_roles)
                                │
+-------------------+ 1       * ▼
|       USERS       |───────────┼────────────────────────────────────────┐
+-------------------+           │                                        │
          │ 1                   │ 1                                      │ 1
          │                     │                                        │
          ▼ *                   ▼ *                                      ▼ *
+-------------------+ 1       * +-------------------+ 1                * +-------------------+
|      RESUMES      |───────────|  JOB_DESCRIPTIONS |                  |  ANALYSIS_RESULTS   |
+-------------------+           +-------------------+                  +-------------------+
  │ 1       │ 1                           │ 1                                    │ 1
  ▼ *       ▼ *                           ▼ *                                    │
(experience)(projects)             (job_required_skills)                         │
  │ 1       │ 1                           │                                      │
  ▼ *       ▼ *                           ▼ *                                    ├──────────┐
(education) (certifications)        +-----------+                                │ 1        │ 1
  │ 1                               |  SKILLS   |                                ▼ *        ▼ *
  ▼ *                               +-----------+                          (skill_gaps)(recommendations)
(resume_skills) ──────────────────────────▲
```

---

## 3. Table Catalog

### 3.1 `users`
Stores user credentials, profile information, and account lifecycle status.
- `id` (BIGINT, PK, Auto-Increment)
- `full_name` (VARCHAR(150), NOT NULL)
- `email` (VARCHAR(150), NOT NULL, UNIQUE)
- `phone` (VARCHAR(30), NULL)
- `password` (VARCHAR(255), NOT NULL) — BCrypt hashed hash
- `location` (VARCHAR(150), NULL)
- `status` (ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED'), NOT NULL, DEFAULT 'ACTIVE')
- `created_at` (DATETIME, NOT NULL)
- `updated_at` (DATETIME, NOT NULL)

### 3.2 `roles`
Stores standard system roles.
- `id` (BIGINT, PK, Auto-Increment)
- `name` (VARCHAR(50), NOT NULL, UNIQUE) — (`USER`, `RECRUITER`, `ADMIN`)

### 3.3 `user_roles`
Join table establishing many-to-many relationship between users and roles.
- `user_id` (BIGINT, FK -> `users.id` ON DELETE CASCADE)
- `role_id` (BIGINT, FK -> `roles.id` ON DELETE CASCADE)
- PRIMARY KEY (`user_id`, `role_id`)

### 3.4 `resumes`
Stores uploaded resume documents and parsing metadata.
- `id` (BIGINT, PK, Auto-Increment)
- `user_id` (BIGINT, NOT NULL, FK -> `users.id` ON DELETE CASCADE)
- `file_name` (VARCHAR(255), NOT NULL)
- `file_type` (VARCHAR(20), NOT NULL) — (`PDF`, `DOCX`)
- `file_path` (VARCHAR(500), NOT NULL)
- `status` (ENUM('UPLOADED', 'PROCESSING', 'PROCESSED', 'FAILED'), NOT NULL)
- `parsed_text` (LONGTEXT, NULL)
- `uploaded_at` (DATETIME, NOT NULL)
- `created_at` (DATETIME, NOT NULL)
- `updated_at` (DATETIME, NOT NULL)

### 3.5 `skills`
Canonical skills taxonomy used for extraction and matching.
- `id` (BIGINT, PK, Auto-Increment)
- `name` (VARCHAR(100), NOT NULL, UNIQUE)
- `category` (VARCHAR(100), NOT NULL) — (e.g. `Backend`, `Cloud`, `Database`, `Language`)
- `status` (VARCHAR(50), NOT NULL, DEFAULT 'ACTIVE')
- `created_at` (DATETIME, NOT NULL)
- `updated_at` (DATETIME, NOT NULL)

### 3.6 `resume_skills`
Normalized skills extracted from a specific resume.
- `resume_id` (BIGINT, NOT NULL, FK -> `resumes.id` ON DELETE CASCADE)
- `skill_id` (BIGINT, NOT NULL, FK -> `skills.id` ON DELETE CASCADE)
- PRIMARY KEY (`resume_id`, `skill_id`)

### 3.7 `experience`
Work history extracted from a resume.
- `id` (BIGINT, PK, Auto-Increment)
- `resume_id` (BIGINT, NOT NULL, FK -> `resumes.id` ON DELETE CASCADE)
- `company_name` (VARCHAR(150), NULL)
- `job_title` (VARCHAR(150), NULL)
- `start_date` (VARCHAR(50), NULL)
- `end_date` (VARCHAR(50), NULL)
- `duration_months` (INT, NULL)
- `description` (TEXT, NULL)

### 3.8 `education`
Educational qualifications extracted from a resume.
- `id` (BIGINT, PK, Auto-Increment)
- `resume_id` (BIGINT, NOT NULL, FK -> `resumes.id` ON DELETE CASCADE)
- `institution_name` (VARCHAR(150), NULL)
- `degree` (VARCHAR(150), NULL)
- `field_of_study` (VARCHAR(150), NULL)
- `graduation_year` (INT, NULL)
- `grade` (VARCHAR(50), NULL)

### 3.9 `projects`
Projects parsed from a resume.
- `id` (BIGINT, PK, Auto-Increment)
- `resume_id` (BIGINT, NOT NULL, FK -> `resumes.id` ON DELETE CASCADE)
- `title` (VARCHAR(150), NULL)
- `description` (TEXT, NULL)
- `technologies` (VARCHAR(255), NULL)

### 3.10 `certifications`
Professional certifications parsed from a resume.
- `id` (BIGINT, PK, Auto-Increment)
- `resume_id` (BIGINT, NOT NULL, FK -> `resumes.id` ON DELETE CASCADE)
- `name` (VARCHAR(150), NOT NULL)
- `issuing_organization` (VARCHAR(150), NULL)
- `issue_date` (VARCHAR(50), NULL)

### 3.11 `job_descriptions`
Target job postings against which resumes are compared.
- `id` (BIGINT, PK, Auto-Increment)
- `user_id` (BIGINT, NOT NULL, FK -> `users.id` ON DELETE CASCADE)
- `job_title` (VARCHAR(150), NOT NULL)
- `company` (VARCHAR(150), NULL)
- `description` (LONGTEXT, NOT NULL)
- `education_requirement` (TEXT, NULL)
- `experience_requirement` (TEXT, NULL)
- `responsibilities` (LONGTEXT, NULL)
- `qualifications` (LONGTEXT, NULL)
- `source_type` (ENUM('TEXT', 'UPLOAD'), NOT NULL, DEFAULT 'TEXT')
- `created_at` (DATETIME, NOT NULL)
- `updated_at` (DATETIME, NOT NULL)

### 3.12 `job_required_skills`
Skills extracted from or assigned to a job description.
- `job_description_id` (BIGINT, NOT NULL, FK -> `job_descriptions.id` ON DELETE CASCADE)
- `skill_id` (BIGINT, NOT NULL, FK -> `skills.id` ON DELETE CASCADE)
- `requirement_type` (ENUM('REQUIRED', 'PREFERRED'), NOT NULL, DEFAULT 'REQUIRED')
- PRIMARY KEY (`job_description_id`, `skill_id`)

### 3.13 `analysis_results`
Analysis evaluations recording the 6-dimension match metrics.
- `id` (BIGINT, PK, Auto-Increment)
- `user_id` (BIGINT, NOT NULL, FK -> `users.id` ON DELETE CASCADE)
- `resume_id` (BIGINT, NOT NULL, FK -> `resumes.id` ON DELETE CASCADE)
- `job_description_id` (BIGINT, NOT NULL, FK -> `job_descriptions.id` ON DELETE CASCADE)
- `overall_match` (DECIMAL(5,2), NOT NULL)
- `skill_match` (DECIMAL(5,2), NOT NULL)
- `keyword_match` (DECIMAL(5,2), NOT NULL)
- `experience_match` (DECIMAL(5,2), NOT NULL)
- `education_match` (DECIMAL(5,2), NOT NULL)
- `content_similarity` (DECIMAL(5,2), NOT NULL)
- `created_at` (DATETIME, NOT NULL)
- `updated_at` (DATETIME, NOT NULL)

### 3.14 `skill_gaps`
Categorized comparison of skills for an evaluation.
- `id` (BIGINT, PK, Auto-Increment)
- `analysis_id` (BIGINT, NOT NULL, FK -> `analysis_results.id` ON DELETE CASCADE)
- `skill_id` (BIGINT, NOT NULL, FK -> `skills.id` ON DELETE CASCADE)
- `gap_type` (ENUM('MATCHED', 'MISSING', 'RECOMMENDED'), NOT NULL)
- `importance` (ENUM('HIGH', 'MEDIUM', 'LOW'), NOT NULL, DEFAULT 'MEDIUM')
- `created_at` (DATETIME, NOT NULL)

### 3.15 `recommendations`
Strategic upskilling and document improvement suggestions.
- `id` (BIGINT, PK, Auto-Increment)
- `analysis_id` (BIGINT, NOT NULL, FK -> `analysis_results.id` ON DELETE CASCADE)
- `category` (ENUM('SKILL', 'RESUME', 'LEARNING', 'PROJECT'), NOT NULL)
- `title` (VARCHAR(200), NOT NULL)
- `description` (TEXT, NOT NULL)
- `priority` (ENUM('HIGH', 'MEDIUM', 'LOW'), NOT NULL, DEFAULT 'MEDIUM')
- `created_at` (DATETIME, NOT NULL)
- `updated_at` (DATETIME, NOT NULL)
