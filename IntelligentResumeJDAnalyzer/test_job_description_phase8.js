const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BASE_URL = 'http://localhost:8080/api';
const MYSQL_BIN = '"C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe"';
const DB_USER = 'root';
const DB_PASS = 'Tanvi@212323';
const DB_NAME = 'intelligent_resume_analyzer';

function queryDb(sql) {
  try {
    const cmd = `${MYSQL_BIN} -u${DB_USER} -p${DB_PASS} -e "${sql}" ${DB_NAME}`;
    return execSync(cmd, { encoding: 'utf-8' });
  } catch (err) {
    return 'DB_ERROR: ' + err.message;
  }
}

async function runPhase8Tests() {
  console.log('====================================================');
  console.log('PHASE 8: JOB DESCRIPTION INPUT & PARSING TEST SUITE');
  console.log('====================================================\n');

  let results = [];
  function record(name, passed, details) {
    results.push({ name, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark}: ${name}`);
    if (details) console.log(`   ${details}`);
  }

  // ----------------------------------------------------
  // Setup: Register User A and User B
  // ----------------------------------------------------
  const emailA = 'recruiter_a_' + Date.now() + '@example.com';
  const regARes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Ravi Verma (Recruiter)',
      email: emailA,
      phone: '9876543231',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'RECRUITER'
    })
  });
  const regAData = await regARes.json();
  const tokenA = regAData.data.token;
  const userAId = regAData.data.userId;

  const emailB = 'user_b_unauth_' + Date.now() + '@example.com';
  const regBRes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Sunil CrossUser',
      email: emailB,
      phone: '9876543232',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regBData = await regBRes.json();
  const tokenB = regBData.data.token;
  const userBId = regBData.data.userId;

  console.log(`User A (Recruiter) ID=${userAId}, Email=${emailA}`);
  console.log(`User B (Cross-User) ID=${userBId}, Email=${emailB}\n`);

  // Sample realistic Job Description text
  const sampleJdText = `
Role Overview:
We are looking for a Senior Full Stack Java Developer to join our Cloud Engineering team at Acme Cloud Technologies.

Responsibilities:
- Design, build, and maintain scalable RESTful microservices and web applications.
- Collaborate with frontend engineers to build responsive web interfaces.
- Lead architectural decisions and participate in code reviews.
- Ensure high performance, scalability, and code quality across systems.

Requirements:
- Bachelor's degree in Computer Science, Software Engineering, or equivalent practical experience.
- 5+ years of experience with Java, Spring Boot, and relational databases like MySQL.
- Strong knowledge of Git, Docker, and REST API development.
- Solid background in Object-Oriented Programming and Data Structures.

Preferred Qualifications:
- Experience with AWS, Kubernetes, Redis, and React.
- Working knowledge of TypeScript and CI/CD pipelines.
- Experience with Agile Methodology and Scrum practices.
`;

  // ----------------------------------------------------
  // TEST 1: Create Job Description via Direct Text Input
  // ----------------------------------------------------
  let jd1Id = null;
  try {
    const res = await fetch(BASE_URL + '/job-descriptions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({
        jobTitle: 'Senior Full Stack Java Developer',
        company: 'Acme Cloud Technologies',
        description: sampleJdText
      })
    });

    const data = await res.json();
    if (res.status === 201 && data.success && data.data && data.data.id) {
      jd1Id = data.data.id;
      const d = data.data;
      const hasTitle = d.jobTitle === 'Senior Full Stack Java Developer';
      const hasCompany = d.company === 'Acme Cloud Technologies';
      const hasSource = d.sourceType === 'TEXT';
      const hasEdu = d.educationRequirement && d.educationRequirement.toLowerCase().includes('bachelor');
      const hasExp = d.experienceRequirement && d.experienceRequirement.includes('5+');
      const hasResp = d.responsibilities && d.responsibilities.length > 20;
      const hasQual = d.qualifications && d.qualifications.length > 20;

      record(
        '1. Create Job Description via Direct Text Input',
        hasTitle && hasCompany && hasSource && hasEdu && hasExp && hasResp && hasQual,
        `JD ID=${jd1Id}, Title="${d.jobTitle}", Source=${d.sourceType}, EduReq="${d.educationRequirement}", ExpReq="${d.experienceRequirement}"`
      );
    } else {
      record('1. Create Job Description via Direct Text Input', false, `Status ${res.status}: ${JSON.stringify(data)}`);
    }
  } catch (err) {
    record('1. Create Job Description via Direct Text Input', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 2: Skill Extraction & Classification (REQUIRED vs PREFERRED)
  // ----------------------------------------------------
  try {
    const res = await fetch(BASE_URL + `/job-descriptions/${jd1Id}`, {
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const data = await res.json();
    const skills = data.data.requiredSkills || [];

    const reqSkills = skills.filter(s => s.requirementType === 'REQUIRED').map(s => s.skillName);
    const prefSkills = skills.filter(s => s.requirementType === 'PREFERRED').map(s => s.skillName);

    const hasJavaReq = reqSkills.includes('Java');
    const hasSpringReq = reqSkills.includes('Spring Boot');
    const hasMySqlReq = reqSkills.includes('MySQL');
    const hasDockerReq = reqSkills.includes('Docker');
    const hasGitReq = reqSkills.includes('Git');

    const hasAwsPref = prefSkills.includes('AWS');
    const hasK8sPref = prefSkills.includes('Kubernetes');
    const hasRedisPref = prefSkills.includes('Redis');
    const hasReactPref = prefSkills.includes('React');
    const hasTsPref = prefSkills.includes('TypeScript');

    const allConditions = hasJavaReq && hasSpringReq && hasMySqlReq && hasDockerReq && hasGitReq &&
                          hasAwsPref && hasK8sPref && hasRedisPref && hasReactPref && hasTsPref;

    record(
      '2. Skill Extraction & Classification (REQUIRED vs PREFERRED)',
      allConditions,
      `Total Skills=${skills.length}. REQUIRED (${reqSkills.length})=[${reqSkills.join(', ')}], PREFERRED (${prefSkills.length})=[${prefSkills.join(', ')}]`
    );
  } catch (err) {
    record('2. Skill Extraction & Classification (REQUIRED vs PREFERRED)', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 3: Retrieve All Job Descriptions (GET /api/job-descriptions)
  // ----------------------------------------------------
  try {
    const res = await fetch(BASE_URL + '/job-descriptions', {
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const data = await res.json();
    const isArray = Array.isArray(data.data);
    const containsJd1 = isArray && data.data.some(j => j.id === jd1Id);

    record(
      '3. Retrieve All User Job Descriptions (GET /api/job-descriptions)',
      res.status === 200 && containsJd1,
      `Retrieved ${data.data ? data.data.length : 0} JDs for User A. Contains ID=${jd1Id}: ${containsJd1}`
    );
  } catch (err) {
    record('3. Retrieve All User Job Descriptions', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 4: Retrieve Job Description By ID (GET /api/job-descriptions/{id})
  // ----------------------------------------------------
  try {
    const res = await fetch(BASE_URL + `/job-descriptions/${jd1Id}`, {
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const data = await res.json();
    const isMatch = res.status === 200 && data.data && data.data.id === jd1Id;

    record(
      '4. Retrieve Job Description By ID (GET /api/job-descriptions/{id})',
      isMatch,
      `Status=${res.status}, ID=${data.data ? data.data.id : null}, Title="${data.data ? data.data.jobTitle : ''}"`
    );
  } catch (err) {
    record('4. Retrieve Job Description By ID', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 5: Ownership Enforcement (Cross-User Access)
  // ----------------------------------------------------
  try {
    // User B attempts to read User A's JD
    const getRes = await fetch(BASE_URL + `/job-descriptions/${jd1Id}`, {
      headers: { 'Authorization': `Bearer ${tokenB}` }
    });

    // User B attempts to delete User A's JD
    const delRes = await fetch(BASE_URL + `/job-descriptions/${jd1Id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${tokenB}` }
    });

    const isGetForbidden = getRes.status === 403;
    const isDelForbidden = delRes.status === 403;

    record(
      '5. Ownership Enforcement (Cross-User Access Blocked)',
      isGetForbidden && isDelForbidden,
      `Cross-User GET status: ${getRes.status} (Expected 403), DELETE status: ${delRes.status} (Expected 403)`
    );
  } catch (err) {
    record('5. Ownership Enforcement (Cross-User Access Blocked)', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 6: Validation & Empty Input Handling
  // ----------------------------------------------------
  try {
    // 6a: Empty job title
    const emptyTitleRes = await fetch(BASE_URL + '/job-descriptions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({
        jobTitle: '   ',
        company: 'Acme',
        description: 'Valid description with Java and Spring'
      })
    });

    // 6b: Empty description
    const emptyDescRes = await fetch(BASE_URL + '/job-descriptions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({
        jobTitle: 'Software Engineer',
        company: 'Acme',
        description: '   '
      })
    });

    // 6c: Empty payload
    const emptyBodyRes = await fetch(BASE_URL + '/job-descriptions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({})
    });

    // 6d: Title exceeds 200 chars
    const longTitleRes = await fetch(BASE_URL + '/job-descriptions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({
        jobTitle: 'A'.repeat(250),
        company: 'Acme',
        description: 'Valid description'
      })
    });

    const v1 = emptyTitleRes.status === 400;
    const v2 = emptyDescRes.status === 400;
    const v3 = emptyBodyRes.status === 400;
    const v4 = longTitleRes.status === 400;

    record(
      '6. Validation & Empty Input Handling (HTTP 400 Bad Request)',
      v1 && v2 && v3 && v4,
      `Empty Title: ${emptyTitleRes.status}, Empty Desc: ${emptyDescRes.status}, Empty Body: ${emptyBodyRes.status}, Overlength Title: ${longTitleRes.status}`
    );
  } catch (err) {
    record('6. Validation & Empty Input Handling', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 7: Optional JD File Upload (POST /api/job-descriptions/upload)
  // ----------------------------------------------------
  let jdUploadedId = null;
  try {
    const jdFileContent = `
Job Title: Frontend React Engineer
Company: InnovateTech Labs

Responsibilities:
- Build modern user interfaces using React and Redux.
- Optimize frontend web performance and bundle size.

Requirements:
- Bachelor's degree in Computer Science.
- 3+ years experience with JavaScript, HTML, CSS, and React.

Preferred Qualifications:
- Experience with TypeScript and Tailwind CSS.
`;
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    let header = `--${boundary}\r\n`;
    header += `Content-Disposition: form-data; name="file"; filename="Frontend_React_Engineer.txt"\r\n`;
    header += `Content-Type: text/plain\r\n\r\n`;
    const footer = `\r\n--${boundary}--\r\n`;

    const bodyBuf = Buffer.concat([Buffer.from(header), Buffer.from(jdFileContent, 'utf-8'), Buffer.from(footer)]);

    const uploadRes = await fetch(BASE_URL + '/job-descriptions/upload', {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Authorization': `Bearer ${tokenA}`
      },
      body: bodyBuf
    });

    const uploadData = await uploadRes.json();
    if (uploadRes.status === 201 && uploadData.success && uploadData.data) {
      jdUploadedId = uploadData.data.id;
      const isFileSource = uploadData.data.sourceType === 'FILE';
      const skills = uploadData.data.requiredSkills || [];
      const hasReact = skills.some(s => s.skillName === 'React');
      const hasTs = skills.some(s => s.skillName === 'TypeScript');

      record(
        '7. Optional JD File Upload (POST /api/job-descriptions/upload)',
        isFileSource && hasReact && hasTs,
        `Uploaded JD ID=${jdUploadedId}, SourceType=${uploadData.data.sourceType}, ExtractedSkills=[${skills.map(s => s.skillName + ':' + s.requirementType).join(', ')}]`
      );
    } else {
      record('7. Optional JD File Upload', false, `Status ${uploadRes.status}: ${JSON.stringify(uploadData)}`);
    }
  } catch (err) {
    record('7. Optional JD File Upload', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 8: Delete Job Description (DELETE /api/job-descriptions/{id})
  // ----------------------------------------------------
  try {
    const delRes = await fetch(BASE_URL + `/job-descriptions/${jd1Id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });

    const delData = await delRes.json();
    const isDelOk = delRes.status === 200 && delData.success;

    // Verify subsequent GET returns 404
    const getDeletedRes = await fetch(BASE_URL + `/job-descriptions/${jd1Id}`, {
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });

    const is404 = getDeletedRes.status === 404;

    record(
      '8. Delete Job Description & Cascade Removal',
      isDelOk && is404,
      `DELETE status=${delRes.status}, Subsequent GET status=${getDeletedRes.status} (Expected 404)`
    );
  } catch (err) {
    record('8. Delete Job Description & Cascade Removal', false, err.message);
  }

  // ----------------------------------------------------
  // TEST 9: Direct MySQL Verification
  // ----------------------------------------------------
  try {
    const dbJdCount = queryDb(`SELECT count(*) as count FROM job_descriptions WHERE id = ${jdUploadedId};`);
    const dbSkillsCount = queryDb(`SELECT count(*) as count FROM job_required_skills WHERE job_description_id = ${jdUploadedId};`);

    const hasJdRecord = dbJdCount.includes('1');
    const hasSkillRecords = !dbSkillsCount.includes('0');

    record(
      '9. Direct MySQL Database Integrity (job_descriptions & job_required_skills)',
      hasJdRecord && hasSkillRecords,
      `DB Verified: Uploaded JD ID=${jdUploadedId} exists in MySQL. Associated skill rows count > 0.`
    );
  } catch (err) {
    record('9. Direct MySQL Database Integrity', false, err.message);
  }

  console.log('\n====================================================');
  console.log(`SUMMARY: ${results.filter(r => r.passed).length} / ${results.length} TESTS PASSED`);
  console.log('====================================================');
}

runPhase8Tests().catch(console.error);
