-- ====================================================
-- PHASE 22: DATABASE INTEGRITY VERIFICATION SCRIPT
-- ====================================================

-- 1. Table Count
SELECT '1. TABLES PRESENT:' AS section;
SHOW TABLES;

-- 2. Foreign Key Constraints
SELECT '2. FOREIGN KEY CONSTRAINTS:' AS section;
SELECT 
    TABLE_NAME, COLUMN_NAME, CONSTRAINT_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM
    INFORMATION_SCHEMA.KEY_COLUMN_USAGE
WHERE
    TABLE_SCHEMA = 'intelligent_resume_analyzer'
    AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME;

-- 3. Check for Orphan Records in Child Tables
SELECT '3. ORPHAN RECORD CHECKS:' AS section;
SELECT 'resumes without user' as check_name, COUNT(*) as orphans FROM resumes WHERE user_id NOT IN (SELECT id FROM users);
SELECT 'certifications without resume' as check_name, COUNT(*) as orphans FROM certifications WHERE resume_id NOT IN (SELECT id FROM resumes);
SELECT 'education without resume' as check_name, COUNT(*) as orphans FROM education WHERE resume_id NOT IN (SELECT id FROM resumes);
SELECT 'experience without resume' as check_name, COUNT(*) as orphans FROM experience WHERE resume_id NOT IN (SELECT id FROM resumes);
SELECT 'projects without resume' as check_name, COUNT(*) as orphans FROM projects WHERE resume_id NOT IN (SELECT id FROM resumes);
SELECT 'resume_skills without resume' as check_name, COUNT(*) as orphans FROM resume_skills WHERE resume_id NOT IN (SELECT id FROM resumes);
SELECT 'job_descriptions without user' as check_name, COUNT(*) as orphans FROM job_descriptions WHERE user_id NOT IN (SELECT id FROM users);
SELECT 'job_required_skills without job_description' as check_name, COUNT(*) as orphans FROM job_required_skills WHERE job_description_id NOT IN (SELECT id FROM job_descriptions);
SELECT 'analysis_results without user' as check_name, COUNT(*) as orphans FROM analysis_results WHERE user_id NOT IN (SELECT id FROM users);
SELECT 'analysis_results without resume' as check_name, COUNT(*) as orphans FROM analysis_results WHERE resume_id NOT IN (SELECT id FROM resumes);
SELECT 'analysis_results without job_description' as check_name, COUNT(*) as orphans FROM analysis_results WHERE job_description_id NOT IN (SELECT id FROM job_descriptions);
SELECT 'skill_gaps without analysis_result' as check_name, COUNT(*) as orphans FROM skill_gaps WHERE analysis_id NOT IN (SELECT id FROM analysis_results);
SELECT 'recommendations without analysis_result' as check_name, COUNT(*) as orphans FROM recommendations WHERE analysis_id NOT IN (SELECT id FROM analysis_results);
SELECT 'user_roles without user' as check_name, COUNT(*) as orphans FROM user_roles WHERE user_id NOT IN (SELECT id FROM users);
SELECT 'user_roles without role' as check_name, COUNT(*) as orphans FROM user_roles WHERE role_id NOT IN (SELECT id FROM roles);

-- 4. Check for Duplicate Records on Unique Fields
SELECT '4. DUPLICATE UNIQUE CONSTRAINTS CHECK:' AS section;
SELECT 'duplicate emails' as check_name, COUNT(*) as duplicates FROM (SELECT email, COUNT(*) FROM users GROUP BY email HAVING COUNT(*) > 1) as t;
SELECT 'duplicate skills' as check_name, COUNT(*) as duplicates FROM (SELECT name, COUNT(*) FROM skills GROUP BY name HAVING COUNT(*) > 1) as t;
SELECT 'duplicate roles' as check_name, COUNT(*) as duplicates FROM (SELECT name, COUNT(*) FROM roles GROUP BY name HAVING COUNT(*) > 1) as t;
