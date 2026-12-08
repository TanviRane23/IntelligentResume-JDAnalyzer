-- ==============================================================================
-- Project: Intelligent Resume and Job Description Analyzer
-- Component: Database Schema Definition (Phase 2)
-- Database Name: intelligent_resume_analyzer
-- Character Set: utf8mb4 | Collation: utf8mb4_unicode_ci
-- ==============================================================================

-- 1. Create Database if it does not already exist
CREATE DATABASE IF NOT EXISTS intelligent_resume_analyzer
    DEFAULT CHARACTER SET utf8mb4
    DEFAULT COLLATE utf8mb4_unicode_ci;

USE intelligent_resume_analyzer;

-- ------------------------------------------------------------------------------
-- Clean Drop Existing Tables in Reverse Dependency Order (Safe for Re-running)
-- ------------------------------------------------------------------------------
SET FOREIGN_KEY_CHECKS = 0;

DROP TABLE IF EXISTS subscriptions;
DROP TABLE IF EXISTS recommendations;
DROP TABLE IF EXISTS skill_gaps;
DROP TABLE IF EXISTS analysis_results;
DROP TABLE IF EXISTS job_required_skills;
DROP TABLE IF EXISTS job_descriptions;
DROP TABLE IF EXISTS certifications;
DROP TABLE IF EXISTS projects;
DROP TABLE IF EXISTS experience;
DROP TABLE IF EXISTS education;
DROP TABLE IF EXISTS resume_skills;
DROP TABLE IF EXISTS resumes;
DROP TABLE IF EXISTS skills;
DROP TABLE IF EXISTS user_roles;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS users;

SET FOREIGN_KEY_CHECKS = 1;

-- ==============================================================================
-- 1. USERS TABLE
-- ==============================================================================
CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(150) NOT NULL,
    phone VARCHAR(30) NULL,
    password VARCHAR(255) NOT NULL COMMENT 'BCrypt hashed password',
    location VARCHAR(150) NULL,
    status ENUM('ACTIVE', 'INACTIVE', 'SUSPENDED') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_users_email UNIQUE (email),
    INDEX idx_users_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 2. ROLES TABLE
-- ==============================================================================
CREATE TABLE roles (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(50) NOT NULL,
    CONSTRAINT uk_roles_name UNIQUE (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 3. USER_ROLES TABLE (Many-to-Many Mapping)
-- ==============================================================================
CREATE TABLE user_roles (
    user_id BIGINT NOT NULL,
    role_id BIGINT NOT NULL,
    PRIMARY KEY (user_id, role_id),
    CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) 
        REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) 
        REFERENCES roles (id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_user_roles_role_id (role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 4. SKILLS TABLE (Master Catalog)
-- ==============================================================================
CREATE TABLE skills (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(100) NOT NULL COMMENT 'Programming Languages, Frontend, Backend, Database, Frameworks, Cloud, DevOps, Testing, Tools, Soft Skills',
    status ENUM('ACTIVE', 'INACTIVE') NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT uk_skills_name UNIQUE (name),
    INDEX idx_skills_category (category),
    INDEX idx_skills_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 5. RESUMES TABLE
-- ==============================================================================
CREATE TABLE resumes (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(50) NOT NULL,
    file_path VARCHAR(500) NOT NULL,
    parsed_text LONGTEXT NULL,
    status ENUM('UPLOADED', 'PROCESSING', 'PROCESSED', 'FAILED') NOT NULL DEFAULT 'UPLOADED',
    uploaded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_resumes_user FOREIGN KEY (user_id) 
        REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_resumes_user_id (user_id),
    INDEX idx_resumes_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 6. RESUME_SKILLS TABLE (Many-to-Many Mapping)
-- ==============================================================================
CREATE TABLE resume_skills (
    resume_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    PRIMARY KEY (resume_id, skill_id),
    CONSTRAINT fk_resume_skills_resume FOREIGN KEY (resume_id) 
        REFERENCES resumes (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_resume_skills_skill FOREIGN KEY (skill_id) 
        REFERENCES skills (id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_resume_skills_skill_id (skill_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 7. EDUCATION TABLE
-- ==============================================================================
CREATE TABLE education (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    resume_id BIGINT NOT NULL,
    degree VARCHAR(150) NOT NULL,
    field_of_study VARCHAR(150) NULL,
    institution VARCHAR(255) NOT NULL,
    university VARCHAR(255) NULL,
    graduation_year INT NULL,
    description TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_education_resume FOREIGN KEY (resume_id) 
        REFERENCES resumes (id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_education_resume_id (resume_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 8. EXPERIENCE TABLE
-- ==============================================================================
CREATE TABLE experience (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    resume_id BIGINT NOT NULL,
    company VARCHAR(200) NOT NULL,
    job_title VARCHAR(150) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NULL COMMENT 'NULL indicates current employment',
    description TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_experience_resume FOREIGN KEY (resume_id) 
        REFERENCES resumes (id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_experience_resume_id (resume_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 9. PROJECTS TABLE
-- ==============================================================================
CREATE TABLE projects (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    resume_id BIGINT NOT NULL,
    project_name VARCHAR(200) NOT NULL,
    description TEXT NULL,
    technologies VARCHAR(500) NULL,
    project_url VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_projects_resume FOREIGN KEY (resume_id) 
        REFERENCES resumes (id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_projects_resume_id (resume_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 10. CERTIFICATIONS TABLE
-- ==============================================================================
CREATE TABLE certifications (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    resume_id BIGINT NOT NULL,
    certification_name VARCHAR(255) NOT NULL,
    issuing_organization VARCHAR(255) NOT NULL,
    issue_date DATE NULL,
    credential_id VARCHAR(150) NULL,
    credential_url VARCHAR(500) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_certifications_resume FOREIGN KEY (resume_id) 
        REFERENCES resumes (id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_certifications_resume_id (resume_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 11. JOB_DESCRIPTIONS TABLE
-- ==============================================================================
CREATE TABLE job_descriptions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    job_title VARCHAR(200) NOT NULL,
    company VARCHAR(200) NULL,
    description LONGTEXT NOT NULL,
    education_requirement TEXT NULL,
    experience_requirement TEXT NULL,
    responsibilities LONGTEXT NULL,
    qualifications LONGTEXT NULL,
    source_type ENUM('TEXT', 'FILE') NOT NULL DEFAULT 'TEXT',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_job_descriptions_user FOREIGN KEY (user_id) 
        REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_job_descriptions_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 12. JOB_REQUIRED_SKILLS TABLE (Many-to-Many Mapping)
-- ==============================================================================
CREATE TABLE job_required_skills (
    job_description_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    requirement_type ENUM('REQUIRED', 'PREFERRED') NOT NULL DEFAULT 'REQUIRED',
    PRIMARY KEY (job_description_id, skill_id),
    CONSTRAINT fk_job_required_skills_job FOREIGN KEY (job_description_id) 
        REFERENCES job_descriptions (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_job_required_skills_skill FOREIGN KEY (skill_id) 
        REFERENCES skills (id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_job_required_skills_skill_id (skill_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 13. ANALYSIS_RESULTS TABLE
-- ==============================================================================
CREATE TABLE analysis_results (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    resume_id BIGINT NOT NULL,
    job_description_id BIGINT NOT NULL,
    overall_match DECIMAL(5,2) NOT NULL DEFAULT 0.00 COMMENT 'Percentage 0.00 to 100.00',
    skill_match DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    keyword_match DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    experience_match DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    education_match DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    content_similarity DECIMAL(5,2) NOT NULL DEFAULT 0.00,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_analysis_results_user FOREIGN KEY (user_id) 
        REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_analysis_results_resume FOREIGN KEY (resume_id) 
        REFERENCES resumes (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_analysis_results_job FOREIGN KEY (job_description_id) 
        REFERENCES job_descriptions (id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_analysis_results_user_id (user_id),
    INDEX idx_analysis_results_resume_id (resume_id),
    INDEX idx_analysis_results_job_id (job_description_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 14. SKILL_GAPS TABLE
-- ==============================================================================
CREATE TABLE skill_gaps (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    analysis_id BIGINT NOT NULL,
    skill_id BIGINT NOT NULL,
    gap_type ENUM('MATCHED', 'MISSING', 'RECOMMENDED') NOT NULL,
    importance ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL DEFAULT 'MEDIUM',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_skill_gaps_analysis FOREIGN KEY (analysis_id) 
        REFERENCES analysis_results (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_skill_gaps_skill FOREIGN KEY (skill_id) 
        REFERENCES skills (id) ON DELETE RESTRICT ON UPDATE CASCADE,
    INDEX idx_skill_gaps_analysis_id (analysis_id),
    INDEX idx_skill_gaps_skill_id (skill_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 15. RECOMMENDATIONS TABLE
-- ==============================================================================
CREATE TABLE recommendations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    analysis_id BIGINT NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    category ENUM('RESUME', 'SKILL', 'LEARNING', 'PROJECT') NOT NULL,
    priority ENUM('LOW', 'MEDIUM', 'HIGH') NOT NULL DEFAULT 'MEDIUM',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_recommendations_analysis FOREIGN KEY (analysis_id) 
        REFERENCES analysis_results (id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_recommendations_analysis_id (analysis_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 16. SUBSCRIPTIONS TABLE
-- ==============================================================================
CREATE TABLE subscriptions (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    plan_type ENUM('FREE', 'PREMIUM') NOT NULL DEFAULT 'FREE',
    status ENUM('ACTIVE', 'EXPIRED', 'CANCELLED') NOT NULL DEFAULT 'ACTIVE',
    start_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    end_date DATETIME NULL COMMENT 'NULL indicates perpetual or no fixed expiration',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_subscriptions_user FOREIGN KEY (user_id) 
        REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT uk_subscriptions_user UNIQUE (user_id),
    INDEX idx_subscriptions_user_id (user_id),
    INDEX idx_subscriptions_plan_type (plan_type),
    INDEX idx_subscriptions_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- 17. PAYMENTS TABLE (Razorpay Integration - Phase 5)
-- ==============================================================================
CREATE TABLE payments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT NOT NULL,
    razorpay_order_id VARCHAR(100) NOT NULL UNIQUE,
    razorpay_payment_id VARCHAR(100) NULL UNIQUE,
    razorpay_signature VARCHAR(255) NULL,
    amount INT NOT NULL COMMENT 'Amount in paise, e.g. 19900 for Rs.199',
    currency VARCHAR(10) NOT NULL DEFAULT 'INR',
    status ENUM('CREATED', 'SUCCESS', 'FAILED') NOT NULL DEFAULT 'CREATED',
    plan_type ENUM('FREE', 'PREMIUM') NOT NULL DEFAULT 'PREMIUM',
    failure_reason TEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_payments_user FOREIGN KEY (user_id) 
        REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE,
    INDEX idx_payments_user_id (user_id),
    INDEX idx_payments_order_id (razorpay_order_id),
    INDEX idx_payments_payment_id (razorpay_payment_id),
    INDEX idx_payments_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ==============================================================================
-- INITIAL SEED DATA: Roles and Skills Catalog
-- ==============================================================================

-- 1. Insert Standard Application Roles
INSERT INTO roles (name) VALUES 
('USER'),
('RECRUITER'),
('ADMIN')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- 2. Insert Technical & Professional Skills Catalog
INSERT INTO skills (name, category, status) VALUES
-- Programming Languages
('Java', 'Programming Languages', 'ACTIVE'),
('Python', 'Programming Languages', 'ACTIVE'),
('C', 'Programming Languages', 'ACTIVE'),
('C++', 'Programming Languages', 'ACTIVE'),
('JavaScript', 'Programming Languages', 'ACTIVE'),
('TypeScript', 'Programming Languages', 'ACTIVE'),
('SQL', 'Programming Languages', 'ACTIVE'),

-- Frontend
('HTML', 'Frontend', 'ACTIVE'),
('CSS', 'Frontend', 'ACTIVE'),
('React', 'Frontend', 'ACTIVE'),
('Redux', 'Frontend', 'ACTIVE'),
('Tailwind CSS', 'Frontend', 'ACTIVE'),
('Bootstrap', 'Frontend', 'ACTIVE'),

-- Backend
('Spring Boot', 'Backend', 'ACTIVE'),
('Spring', 'Backend', 'ACTIVE'),
('Spring Security', 'Backend', 'ACTIVE'),
('Node.js', 'Backend', 'ACTIVE'),
('Express.js', 'Backend', 'ACTIVE'),
('Hibernate', 'Backend', 'ACTIVE'),
('REST API', 'Backend', 'ACTIVE'),
('GraphQL', 'Backend', 'ACTIVE'),

-- Database
('MySQL', 'Database', 'ACTIVE'),
('PostgreSQL', 'Database', 'ACTIVE'),
('MongoDB', 'Database', 'ACTIVE'),
('Redis', 'Database', 'ACTIVE'),

-- Cloud & DevOps
('Git', 'DevOps', 'ACTIVE'),
('GitHub', 'DevOps', 'ACTIVE'),
('Docker', 'DevOps', 'ACTIVE'),
('Kubernetes', 'DevOps', 'ACTIVE'),
('AWS', 'Cloud', 'ACTIVE'),
('Azure', 'Cloud', 'ACTIVE'),
('CI/CD', 'DevOps', 'ACTIVE'),
('Linux', 'DevOps', 'ACTIVE'),

-- Testing
('JUnit', 'Testing', 'ACTIVE'),
('Mockito', 'Testing', 'ACTIVE'),
('Selenium', 'Testing', 'ACTIVE'),
('Postman', 'Testing', 'ACTIVE'),

-- Soft Skills
('Problem Solving', 'Soft Skills', 'ACTIVE'),
('Communication', 'Soft Skills', 'ACTIVE'),
('Team Leadership', 'Soft Skills', 'ACTIVE'),
('Agile Methodology', 'Soft Skills', 'ACTIVE')
ON DUPLICATE KEY UPDATE category=VALUES(category), status=VALUES(status);
