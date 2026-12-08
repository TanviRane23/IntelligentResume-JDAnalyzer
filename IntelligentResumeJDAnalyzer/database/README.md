# Database Setup & Architecture Guide (Phase 2)

## 1. Overview
This directory contains the complete database schema definitions, constraints, indexes, and reference seeds for the **Intelligent Resume and Job Description Analyzer**.

- **Database Name**: `intelligent_resume_analyzer`
- **Engine**: InnoDB
- **Default Character Set**: `utf8mb4`
- **Default Collation**: `utf8mb4_unicode_ci`
- **MySQL Version Assumption**: MySQL 8.0+

---

## 2. Requirements & Prerequisites
1. **MySQL Server 8.0+** running on local port `3306` (or remote MySQL instance).
2. **MySQL Command-line Client (`mysql`)** or **MySQL Workbench**.
3. Administrative privileges to execute `CREATE DATABASE` and manage table schemas.

---

## 3. How to Execute the Scripts

### Method A: Using MySQL Command Line (CLI)
Navigate to the project root directory or the `database/` directory:

```bash
# Execute the complete schema (creates database, tables, constraints, and seeds)
mysql -u root -p < database/schema.sql

# If you only need to re-seed reference roles and skills:
mysql -u root -p intelligent_resume_analyzer < database/seed.sql
```

### Method B: Using MySQL Workbench
1. Open **MySQL Workbench** and connect to your local MySQL instance.
2. Go to **File -> Open SQL Script...** and select `database/schema.sql`.
3. Click the **Execute (Lightning Bolt icon)** button.
4. Refresh the **SCHEMAS** panel in the left sidebar to see `intelligent_resume_analyzer` with all 15 tables created.

---

## 4. Tables & Responsibilities

| Table Name | Description | Cardinality / Key Relationships |
| :--- | :--- | :--- |
| **`users`** | Core user account details (Job Seekers, Recruiters, Admins) | Referenced by `user_roles`, `resumes`, `job_descriptions`, `analysis_results` |
| **`roles`** | Application security roles (`USER`, `RECRUITER`, `ADMIN`) | Referenced by `user_roles` |
| **`user_roles`** | Many-to-Many junction mapping users to security roles | Composite PK (`user_id`, `role_id`) |
| **`skills`** | Master catalog of technical and soft skills | Referenced by `resume_skills`, `job_required_skills`, `skill_gaps` |
| **`resumes`** | Uploaded candidate resumes and extracted raw text | `user_id` -> `users.id` (1 User : N Resumes) |
| **`resume_skills`** | Many-to-Many junction of skills extracted from candidate resumes | Composite PK (`resume_id`, `skill_id`) |
| **`education`** | Academic degrees, institutions, and graduation records | `resume_id` -> `resumes.id` (1 Resume : N Education) |
| **`experience`** | Professional work history, roles, companies, dates | `resume_id` -> `resumes.id` (1 Resume : N Experience) |
| **`projects`** | Technical portfolio projects and URLs | `resume_id` -> `resumes.id` (1 Resume : N Projects) |
| **`certifications`** | Professional certifications, licenses, and credential links | `resume_id` -> `resumes.id` (1 Resume : N Certifications) |
| **`job_descriptions`** | Job openings, requirements, responsibilities, and text/files | `user_id` -> `users.id` (1 Recruiter/User : N JDs) |
| **`job_required_skills`** | Skills mapped to job descriptions with `REQUIRED`/`PREFERRED` | Composite PK (`job_description_id`, `skill_id`) |
| **`analysis_results`** | Match analysis scoring between a resume and a job description | Tri-FK (`user_id`, `resume_id`, `job_description_id`) |
| **`skill_gaps`** | Detailed matched vs. missing skills for an analysis result | `analysis_id` -> `analysis_results.id`, `skill_id` -> `skills.id` |
| **`recommendations`** | Actionable suggestions generated from analysis results | `analysis_id` -> `analysis_results.id` (1 Analysis : N Recommendations) |

---

## 5. Foreign Key & Cascading Architecture

- **User Data Deletion**: When a user is deleted, their owned records (`resumes`, `job_descriptions`, `analysis_results`, and `user_roles`) are safely cascaded via `ON DELETE CASCADE`.
- **Resume Data Deletion**: Deleting a resume automatically deletes child data (`resume_skills`, `education`, `experience`, `projects`, `certifications`) via `ON DELETE CASCADE`.
- **Shared Skills Protection**: Shared catalog entries in `skills` are **NEVER deleted** when a resume, job description, or analysis is deleted (`ON DELETE RESTRICT` on mapping FKs).
- **Analysis Cleanup**: Deleting an analysis result automatically cascades and cleans up `skill_gaps` and `recommendations`.
