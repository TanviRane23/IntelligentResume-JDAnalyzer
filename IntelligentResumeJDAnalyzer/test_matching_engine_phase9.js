const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BASE_URL = 'http://localhost:8080/api';
const MYSQL_BIN = '"C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe"';
const DB_USER = 'root';
const DB_PASS = 'Tanvi@212323';
const DB_NAME = 'intelligent_resume_analyzer';

function executeSql(sql) {
  const tmpDir = path.join(__dirname, 'backend', 'scratch');
  fs.mkdirSync(tmpDir, { recursive: true });
  const tmpFile = path.join(tmpDir, `query_${Date.now()}_${Math.random().toString(36).substring(2)}.sql`);
  fs.writeFileSync(tmpFile, sql, 'utf8');
  try {
    const cmd = `${MYSQL_BIN} -u${DB_USER} -p${DB_PASS} ${DB_NAME} < "${tmpFile}"`;
    return execSync(cmd, { encoding: 'utf-8' });
  } finally {
    try { fs.unlinkSync(tmpFile); } catch (e) {}
  }
}

async function runPhase9Tests() {
  console.log('====================================================');
  console.log('PHASE 9: RESUME–JD MATCHING ENGINE AUTOMATED TESTS');
  console.log('====================================================\n');

  let results = [];
  function record(name, passed, details) {
    results.push({ name, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark}: ${name}`);
    if (details) console.log(`   ${details}`);
  }

  // 1. Register User A & User B
  const emailA = 'phase9_user_a_' + Date.now() + '@example.com';
  const regARes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Vikram Joshi (Engineer)',
      email: emailA,
      phone: '9876543241',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regAData = await regARes.json();
  const tokenA = regAData.data.token;
  const userAId = regAData.data.userId;

  const emailB = 'phase9_user_b_' + Date.now() + '@example.com';
  const regBRes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Anita CrossUser',
      email: emailB,
      phone: '9876543242',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regBData = await regBRes.json();
  const tokenB = regBData.data.token;
  const userBId = regBData.data.userId;

  console.log(`User A ID=${userAId}, Email=${emailA}`);
  console.log(`User B ID=${userBId}, Email=${emailB}\n`);

  // Helper to create a JD
  async function createJd(title, company, description, token = tokenA) {
    const res = await fetch(BASE_URL + '/job-descriptions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ jobTitle: title, company: company, description: description })
    });
    const d = await res.json();
    return d.data;
  }

  // Helper to insert mock resume with skills, education, and experience
  function insertMockResume(userId, title, parsedText, skills, eduDegree, eduField, expYears) {
    const cleanTitle = title.replace(/'/g, "''");
    const cleanText = parsedText.replace(/'/g, "''");

    let sql = `
      INSERT INTO resumes (user_id, file_name, file_type, file_path, parsed_text, status, uploaded_at, created_at, updated_at)
      VALUES (${userId}, '${cleanTitle}.pdf', 'PDF', 'uploads/resumes/${cleanTitle}.pdf', '${cleanText}', 'PROCESSED', NOW(), NOW(), NOW());
      SET @res_id = LAST_INSERT_ID();
    `;

    for (const sName of skills) {
      sql += `
        INSERT INTO resume_skills (resume_id, skill_id)
        SELECT @res_id, id FROM skills WHERE name = '${sName.replace(/'/g, "''")}' LIMIT 1;
      `;
    }

    if (eduDegree) {
      sql += `
        INSERT INTO education (resume_id, degree, field_of_study, institution, university, graduation_year, description, created_at, updated_at)
        VALUES (@res_id, '${eduDegree.replace(/'/g, "''")}', '${(eduField || "Computer Science").replace(/'/g, "''")}', 'Tech University', 'State University', '2020', 'Graduate Degree', NOW(), NOW());
      `;
    }

    if (expYears > 0) {
      const now = new Date();
      const startYear = now.getFullYear() - Math.floor(expYears);
      const startMonth = String(now.getMonth() + 1).padStart(2, '0');
      const startDay = String(now.getDate()).padStart(2, '0');
      const startDateStr = `${startYear}-${startMonth}-${startDay}`;

      sql += `
        INSERT INTO experience (resume_id, company, job_title, start_date, end_date, description, created_at, updated_at)
        VALUES (@res_id, 'Tech Global Solutions', 'Senior Software Engineer', '${startDateStr}', NOW(), 'Software engineering role with ${expYears} years of experience', NOW(), NOW());
      `;
    }

    sql += `SELECT @res_id as id;`;

    const out = executeSql(sql);
    const lines = out.trim().split('\n');
    const lastLine = lines[lines.length - 1].trim();
    return lastLine;
  }

  // Common Standard JD: Senior Java Backend Developer
  const standardJdText = `
Role: Senior Java Backend Developer
Company: Enterprise Cloud Solutions

Responsibilities:
- Architect and develop high throughput RESTful microservices.
- Ensure optimal database performance and schema design.
- Participate in code reviews, CI/CD pipeline automation, and Agile sprints.

Requirements:
- Bachelor's degree in Computer Science, Software Engineering or related field.
- 5+ years of experience in Java, Spring Boot, and MySQL development.
- Strong hands-on experience with Docker, Git, and REST API.

Preferred Qualifications:
- Experience with Kubernetes, AWS, Redis, and TypeScript.
`;

  const standardJd = await createJd('Senior Java Backend Developer', 'Enterprise Cloud Solutions', standardJdText);
  const jdId = standardJd.id;
  const allJdSkills = (standardJd.requiredSkills || []).map(s => s.skillName);
  const reqJdSkills = (standardJd.requiredSkills || []).filter(s => s.requirementType === 'REQUIRED').map(s => s.skillName);
  const prefJdSkills = (standardJd.requiredSkills || []).filter(s => s.requirementType === 'PREFERRED').map(s => s.skillName);

  console.log(`Standard JD ID=${jdId}, TotalSkills=${allJdSkills.length}, Req=[${reqJdSkills.join(', ')}], Pref=[${prefJdSkills.join(', ')}]\n`);

  // ----------------------------------------------------
  // TEST 1: Identical / Same Resume and JD Content
  // ----------------------------------------------------
  try {
    const resume1Id = insertMockResume(
      userAId,
      'Identical_Resume',
      standardJdText,
      allJdSkills,
      "Bachelor's degree",
      'Computer Science',
      5.0
    );

    const res = await fetch(BASE_URL + '/analysis', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({ resumeId: Number(resume1Id), jobDescriptionId: jdId })
    });

    const data = await res.json();
    const m = data.data;

    const is100 = m && m.overallMatch === 100.0 && m.skillMatch === 100.0 && m.contentSimilarity === 100.0 && m.keywordMatch === 100.0;
    record(
      '1. Identical / Same Resume and JD Match (100% Score across all metrics)',
      is100,
      `Overall=${m?.overallMatch}%, Skill=${m?.skillMatch}%, ContentSim=${m?.contentSimilarity}%, Keyword=${m?.keywordMatch}%, Exp=${m?.experienceMatch}%, Edu=${m?.educationMatch}%`
    );
  } catch (err) {
    record('1. Identical / Same Resume and JD Match', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 2: High Skill Overlap
  // ----------------------------------------------------
  try {
    const resume2Text = `
Professional Summary:
Passionate Software Engineer with 6 years of experience building Java and Spring Boot applications.
Specialized in relational database management with MySQL, containerization using Docker, and version control via Git.
Proficient in building REST APIs, CI/CD pipelines, and Agile Methodology.

Education:
Bachelor of Technology in Computer Science.

Experience:
6 years as Senior Backend Developer at FinTech Global.
`;
    const resume2Id = insertMockResume(
      userAId,
      'High_Overlap_Resume',
      resume2Text,
      reqJdSkills, // 100% of required skills present
      'Bachelor of Technology',
      'Computer Science',
      6.0
    );

    const res = await fetch(BASE_URL + '/analysis', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({ resumeId: Number(resume2Id), jobDescriptionId: jdId })
    });

    const data = await res.json();
    const m = data.data;

    const isPass = m && m.skillMatch >= 80.0 && m.overallMatch >= 75.0 && m.experienceMatch === 100.0;
    record(
      '2. High Skill Overlap (All Required Skills Present)',
      isPass,
      `SkillMatch=${m?.skillMatch}%, ExpMatch=${m?.experienceMatch}%, OverallMatch=${m?.overallMatch}%`
    );
  } catch (err) {
    record('2. High Skill Overlap', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 3: Partial Matching
  // ----------------------------------------------------
  try {
    const resume3Text = `
Developer with 3 years experience working with Java and MySQL.
Used Git for version control. Some exposure to web development.
Bachelor degree in Engineering.
`;
    // Select half of the required skills
    const halfCount = Math.ceil(reqJdSkills.length / 2);
    const halfSkills = reqJdSkills.slice(0, halfCount);

    const resume3Id = insertMockResume(
      userAId,
      'Partial_Match_Resume',
      resume3Text,
      halfSkills,
      'Bachelor degree',
      'Engineering',
      3.0
    );

    const res = await fetch(BASE_URL + '/analysis', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({ resumeId: Number(resume3Id), jobDescriptionId: jdId })
    });

    const data = await res.json();
    const m = data.data;

    const isPartial = m && m.skillMatch >= 30.0 && m.skillMatch <= 60.0 && m.overallMatch < 75.0;
    record(
      '3. Partial Matching (Half of Required Skills Matched)',
      isPartial,
      `SkillMatch=${m?.skillMatch}% (Matched: ${halfSkills.join(', ')}), OverallMatch=${m?.overallMatch}%`
    );
  } catch (err) {
    record('3. Partial Matching', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 4: No Matching Skills
  // ----------------------------------------------------
  try {
    const resume4Text = `
Creative Graphic Designer and Digital Illustrator with 4 years experience.
Skills in Photoshop, Illustrator, InDesign, Figma, and typography.
`;
    const resume4Id = insertMockResume(
      userAId,
      'No_Skills_Match_Resume',
      resume4Text,
      [],
      'Bachelor in Fine Arts',
      'Design',
      4.0
    );

    const res = await fetch(BASE_URL + '/analysis', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({ resumeId: Number(resume4Id), jobDescriptionId: jdId })
    });

    const data = await res.json();
    const m = data.data;

    const isZero = m && m.skillMatch === 0.0 && m.overallMatch < 45.0;
    record(
      '4. No Matching Skills (SkillMatch = 0.00%)',
      isZero,
      `SkillMatch=${m?.skillMatch}%, OverallMatch=${m?.overallMatch}%`
    );
  } catch (err) {
    record('4. No Matching Skills', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 5: Completely Different Resume and JD
  // ----------------------------------------------------
  try {
    const resume5Text = `
Executive Pastry Chef with 10 years experience running bakery kitchens, menu planning, culinary arts, pastry design, and inventory control.
`;
    const resume5Id = insertMockResume(
      userAId,
      'Culinary_Resume',
      resume5Text,
      [],
      'Culinary Diploma',
      'Pastry Arts',
      10.0
    );

    const res = await fetch(BASE_URL + '/analysis', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({ resumeId: Number(resume5Id), jobDescriptionId: jdId })
    });

    const data = await res.json();
    const m = data.data;

    const isLow = m && m.skillMatch === 0.0 && m.contentSimilarity < 15.0 && m.keywordMatch < 20.0;
    record(
      '5. Completely Different Resume and JD (Low Similarity & Keywords)',
      isLow,
      `SkillMatch=${m?.skillMatch}%, ContentSim=${m?.contentSimilarity}%, KeywordMatch=${m?.keywordMatch}%, OverallMatch=${m?.overallMatch}%`
    );
  } catch (err) {
    record('5. Completely Different Resume and JD', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 6: Missing Education
  // ----------------------------------------------------
  try {
    const resume6Text = `
Self-taught programmer with 5 years experience in Java, Spring Boot, and MySQL.
No college or university education.
`;
    const resume6Id = insertMockResume(
      userAId,
      'No_Education_Resume',
      resume6Text,
      ['Java', 'Spring Boot', 'MySQL'],
      null, // NO EDUCATION
      null,
      5.0
    );

    const res = await fetch(BASE_URL + '/analysis', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({ resumeId: Number(resume6Id), jobDescriptionId: jdId })
    });

    const data = await res.json();
    const m = data.data;

    const isMissingEdu = m && m.educationMatch === 0.0;
    record(
      '6. Missing Education Handling (EducationMatch = 0.00%)',
      isMissingEdu,
      `EducationMatch=${m?.educationMatch}% (Expected 0.00%), SkillMatch=${m?.skillMatch}%`
    );
  } catch (err) {
    record('6. Missing Education Handling', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 7: Different / Deficient Experience
  // ----------------------------------------------------
  try {
    const resume7Text = `
Junior developer with 2 years of professional experience in Java and MySQL.
Bachelor degree in Computer Science.
`;
    const resume7Id = insertMockResume(
      userAId,
      'Junior_Experience_Resume',
      resume7Text,
      ['Java', 'MySQL'],
      'Bachelor of Science',
      'Computer Science',
      2.0
    );

    const res = await fetch(BASE_URL + '/analysis', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({ resumeId: Number(resume7Id), jobDescriptionId: jdId })
    });

    const data = await res.json();
    const m = data.data;

    // 2 years / 5 years = 40.00%
    const isProportional = m && m.experienceMatch >= 38.0 && m.experienceMatch <= 42.0;
    record(
      '7. Different / Deficient Experience (2 yrs vs 5 yrs req = 40%)',
      isProportional,
      `ExperienceMatch=${m?.experienceMatch}% (Expected 40.00%), OverallMatch=${m?.overallMatch}%`
    );
  } catch (err) {
    record('7. Different / Deficient Experience', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 8: Ownership & Cross-User Security Enforcement
  // ----------------------------------------------------
  try {
    const resume8Id = insertMockResume(
      userAId,
      'UserA_Private_Resume',
      'Java developer resume',
      ['Java'],
      'Bachelor',
      'CS',
      3.0
    );

    const unauthorizedRes = await fetch(BASE_URL + '/analysis', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenB}` // User B token
      },
      body: JSON.stringify({ resumeId: Number(resume8Id), jobDescriptionId: jdId })
    });

    const is403 = unauthorizedRes.status === 403;
    record(
      '8. Ownership Enforcement (Cross-User Analysis Blocked with 403)',
      is403,
      `Cross-User POST /api/analysis Status: ${unauthorizedRes.status} (Expected 403)`
    );
  } catch (err) {
    record('8. Ownership Enforcement', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 9: Direct MySQL Database Persistence Verification
  // ----------------------------------------------------
  try {
    const dbCountSql = `SELECT count(*) as count, max(overall_match) as top_score, min(overall_match) as low_score FROM analysis_results WHERE user_id = ${userAId};`;
    const dbOut = executeSql(dbCountSql);

    const lines = dbOut.trim().split('\n');
    const dataLine = lines[lines.length - 1];
    const [count, topScore, lowScore] = dataLine.split('\t').map(s => s.trim());
    const hasRecords = Number(count) > 0 && Number(topScore) >= 90.0;

    record(
      '9. Direct MySQL Database Persistence (analysis_results table)',
      hasRecords,
      `MySQL Verified: analysis_results populated with ${count} records. Top Score=${topScore}%, Low Score=${lowScore}%.`
    );
  } catch (err) {
    record('9. Direct MySQL Database Persistence', false, err.message);
  }

  console.log('\n====================================================');
  console.log(`SUMMARY: ${results.filter(r => r.passed).length} / ${results.length} TESTS PASSED`);
  console.log('====================================================');
}

runPhase9Tests().catch(console.error);
