-- ==============================================================================
-- Project: Intelligent Resume and Job Description Analyzer
-- Component: Reference Seed Data (Phase 2)
-- Database Name: intelligent_resume_analyzer
-- ==============================================================================

USE intelligent_resume_analyzer;

-- ------------------------------------------------------------------------------
-- 1. Standard Roles
-- ------------------------------------------------------------------------------
INSERT INTO roles (name) VALUES 
('USER'),
('RECRUITER'),
('ADMIN')
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- ------------------------------------------------------------------------------
-- 2. Technical & Professional Skills Catalog
-- ------------------------------------------------------------------------------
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

-- Testing & Tools
('JUnit', 'Testing', 'ACTIVE'),
('Mockito', 'Testing', 'ACTIVE'),
('Selenium', 'Testing', 'ACTIVE'),
('Postman', 'Testing', 'ACTIVE'),

-- Soft Skills & Methodologies
('Problem Solving', 'Soft Skills', 'ACTIVE'),
('Communication', 'Soft Skills', 'ACTIVE'),
('Team Leadership', 'Soft Skills', 'ACTIVE'),
('Agile Methodology', 'Soft Skills', 'ACTIVE')
ON DUPLICATE KEY UPDATE category=VALUES(category), status=VALUES(status);
