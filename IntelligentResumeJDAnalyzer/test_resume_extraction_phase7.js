const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BASE_URL = 'http://localhost:8080/api';
const DOCS_DIR = path.join(__dirname, 'backend', 'test_documents');

async function runTests() {
  console.log('====================================================');
  console.log('PHASE 7: RESUME DATA EXTRACTION & SKILL IDENTIFICATION');
  console.log('====================================================\n');

  let results = [];

  // 1. Register & Login Candidate User A
  const emailA = 'phase7_candidate_' + Date.now() + '@example.com';
  const regARes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Aarav Sharma',
      email: emailA,
      phone: '9876543220',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regAData = await regARes.json();
  const tokenA = regAData.data.token;
  const userAId = regAData.data.userId;

  // 2. Register & Login Cross-User B
  const emailB = 'phase7_cross_' + Date.now() + '@example.com';
  const regBRes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Bhavna Attacker',
      email: emailB,
      phone: '9876543221',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regBData = await regBRes.json();
  const tokenB = regBData.data.token;

  // Helper to upload a file from buffer
  async function uploadFile(buffer, filename, contentType, token) {
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    let header = `--${boundary}\r\n`;
    header += `Content-Disposition: form-data; name="file"; filename="${filename}"\r\n`;
    header += `Content-Type: ${contentType}\r\n\r\n`;
    const footer = `\r\n--${boundary}--\r\n`;

    const bodyBuf = Buffer.concat([Buffer.from(header), buffer, Buffer.from(footer)]);
    const res = await fetch(BASE_URL + '/resumes/upload', {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': bodyBuf.length,
        'Authorization': `Bearer ${token}`
      },
      body: bodyBuf
    });
    return await res.json();
  }

  // ----------------------------------------------------
  // TEST 1: Full Resume Extraction (All Sections Populated)
  // ----------------------------------------------------
  console.log('Testing Test 1: Full Resume Extraction...');
  const fullPdfBuf = fs.readFileSync(path.join(DOCS_DIR, 'phase7_full_resume.pdf'));
  const uploadFullRes = await uploadFile(fullPdfBuf, 'phase7_full_resume.pdf', 'application/pdf', tokenA);
  const fullResumeId = uploadFullRes.data.id;

  // Parse resume (triggers automatic extraction)
  const parseFullRes = await fetch(`${BASE_URL}/resumes/${fullResumeId}/parse`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const parseFullData = await parseFullRes.json();

  // Get full structured details
  const detailsFullRes = await fetch(`${BASE_URL}/resumes/${fullResumeId}/details`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const detailsFullData = await detailsFullRes.json();
  const details = detailsFullData.data;

  const hasSkills = details.skills.length >= 8 &&
    details.skills.some(s => s.name === 'Java') &&
    details.skills.some(s => s.name === 'Spring Boot') &&
    details.skills.some(s => s.name === 'MySQL') &&
    details.skills.some(s => s.name === 'Docker') &&
    details.skills.some(s => s.name === 'React');

  const hasEdu = details.education.length > 0 &&
    details.education[0].degree.includes('Bachelor of Technology') &&
    details.education[0].institution.includes('Indian Institute of Technology') &&
    details.education[0].graduationYear === 2018;

  const hasExp = details.experience.length >= 2 &&
    details.experience.some(e => e.company.includes('TechCorp') && e.jobTitle.includes('Senior Software Engineer')) &&
    details.experience.some(e => e.company.includes('Infosys') && e.endDate !== null);

  const hasProjects = details.projects.length > 0 &&
    details.projects[0].projectName.includes('Intelligent Resume Analyzer') &&
    details.projects[0].technologies.includes('Spring Boot') &&
    details.projects[0].projectUrl.includes('github.com');

  const hasCerts = details.certifications.length > 0 &&
    details.certifications[0].certificationName.includes('AWS Certified Solutions Architect') &&
    details.certifications[0].issuingOrganization.includes('Amazon Web Services') &&
    details.certifications[0].credentialId.includes('AWS-789012');

  const test1Pass = parseFullRes.status === 200 && detailsFullRes.status === 200 &&
    hasSkills && hasEdu && hasExp && hasProjects && hasCerts;

  results.push({
    id: 1,
    name: 'Full Structured Extraction (Skills, Edu, Exp, Proj, Certs)',
    expected: 'All 5 sections extracted with accurate structured fields',
    actual: `Skills=${details.skills.length}, Edu=${details.education.length}, Exp=${details.experience.length}, Proj=${details.projects.length}, Certs=${details.certifications.length}`,
    pass: test1Pass
  });

  // ----------------------------------------------------
  // TEST 2: Skill Variation & Alias Mapping (JS, TS, ReactJS, SpringBoot, K8s, Postgres, Tailwind)
  // ----------------------------------------------------
  console.log('Testing Test 2: Skill Variation & Alias Mapping...');
  const varPdfBuf = fs.readFileSync(path.join(DOCS_DIR, 'phase7_variations_resume.pdf'));
  const uploadVarRes = await uploadFile(varPdfBuf, 'phase7_variations_resume.pdf', 'application/pdf', tokenA);
  const varResumeId = uploadVarRes.data.id;

  const extractVarRes = await fetch(`${BASE_URL}/resumes/${varResumeId}/extract`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const extractVarData = await extractVarRes.json();
  const varSkills = extractVarData.data.skills.map(s => s.name);

  const aliasChecks = [
    varSkills.includes('JavaScript'), // from JS
    varSkills.includes('TypeScript'), // from TS
    varSkills.includes('React'),      // from ReactJS
    varSkills.includes('Spring Boot'),// from SpringBoot
    varSkills.includes('Kubernetes'), // from K8s
    varSkills.includes('PostgreSQL'), // from Postgres
    varSkills.includes('CI/CD'),      // from CI/CD
    varSkills.includes('Tailwind CSS')// from Tailwind
  ];
  const allAliasesResolved = aliasChecks.every(Boolean);

  results.push({
    id: 2,
    name: 'Skill Variation & Alias Resolution (JS, TS, ReactJS, K8s, etc.)',
    expected: 'Mapped to canonical DB skill names without inventing skills',
    actual: `Extracted: [${varSkills.join(', ')}]`,
    pass: extractVarRes.status === 200 && allAliasesResolved
  });

  // ----------------------------------------------------
  // TEST 3: Key-Value Formatted Resume Extraction
  // ----------------------------------------------------
  console.log('Testing Test 3: Key-Value Structured Resume Extraction...');
  const kvPdfBuf = fs.readFileSync(path.join(DOCS_DIR, 'phase7_keyvalue_resume.pdf'));
  const uploadKvRes = await uploadFile(kvPdfBuf, 'phase7_keyvalue_resume.pdf', 'application/pdf', tokenA);
  const kvResumeId = uploadKvRes.data.id;

  const extractKvRes = await fetch(`${BASE_URL}/resumes/${kvResumeId}/extract`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const extractKvData = await extractKvRes.json();
  const kvDetails = extractKvData.data;

  const kvEduPass = kvDetails.education.length > 0 &&
    kvDetails.education[0].degree === 'MCA' &&
    kvDetails.education[0].institution === 'Delhi University' &&
    kvDetails.education[0].graduationYear === 2020;

  const kvExpPass = kvDetails.experience.length > 0 &&
    kvDetails.experience[0].company === 'Amazon India' &&
    kvDetails.experience[0].jobTitle.includes('Software Development Engineer') &&
    kvDetails.experience[0].startDate.startsWith('2020-01');

  const kvProjPass = kvDetails.projects.length > 0 &&
    kvDetails.projects[0].projectName === 'Cloud Telemetry Agent' &&
    kvDetails.projects[0].technologies.includes('Python');

  const kvCertPass = kvDetails.certifications.length > 0 &&
    kvDetails.certifications[0].certificationName === 'Certified Kubernetes Administrator' &&
    kvDetails.certifications[0].issuingOrganization === 'CNCF' &&
    kvDetails.certifications[0].credentialId === 'CKA-112233';

  results.push({
    id: 3,
    name: 'Key-Value Structured Resume Extraction',
    expected: 'Exact Key: Value parsing for Degree, Company, Project, Cert',
    actual: `Edu=${kvEduPass}, Exp=${kvExpPass}, Proj=${kvProjPass}, Cert=${kvCertPass}`,
    pass: extractKvRes.status === 200 && kvEduPass && kvExpPass && kvProjPass && kvCertPass
  });

  // ----------------------------------------------------
  // TEST 4: Missing Sections Resilience (Graceful Partial Extraction)
  // ----------------------------------------------------
  console.log('Testing Test 4: Missing Sections Resilience...');
  const missingDocxBuf = fs.readFileSync(path.join(DOCS_DIR, 'phase7_missing_sections.docx'));
  const uploadMissingRes = await uploadFile(missingDocxBuf, 'phase7_missing_sections.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', tokenA);
  const missingResumeId = uploadMissingRes.data.id;

  const extractMissingRes = await fetch(`${BASE_URL}/resumes/${missingResumeId}/extract`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const extractMissingData = await extractMissingRes.json();
  const missingDetails = extractMissingData.data;

  const test4Pass = extractMissingRes.status === 200 &&
    missingDetails.skills.length >= 3 &&
    missingDetails.education.length > 0 &&
    missingDetails.experience.length === 0 &&
    missingDetails.projects.length === 0 &&
    missingDetails.certifications.length === 0;

  results.push({
    id: 4,
    name: 'Missing Sections Resilience (Graceful Partial Extraction)',
    expected: 'Skills & Edu extracted, empty Exp/Proj/Certs with no crashes',
    actual: `Skills=${missingDetails.skills.length}, Edu=${missingDetails.education.length}, Exp=${missingDetails.experience.length}, Proj=${missingDetails.projects.length}, Certs=${missingDetails.certifications.length}`,
    pass: test4Pass
  });

  // ----------------------------------------------------
  // TEST 5: Duplicate Prevention on Repeated Parsing / Extraction
  // ----------------------------------------------------
  console.log('Testing Test 5: Duplicate Prevention on Repeated Extraction...');
  const initialEduCount = details.education.length;
  const initialExpCount = details.experience.length;
  const initialProjCount = details.projects.length;
  const initialCertCount = details.certifications.length;
  const initialSkillCount = details.skills.length;

  // Run explicit extraction a 2nd time
  await fetch(`${BASE_URL}/resumes/${fullResumeId}/extract`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });

  // Run parse a 3rd time
  await fetch(`${BASE_URL}/resumes/${fullResumeId}/parse`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });

  // Fetch details after repeated parsing
  const recheckRes = await fetch(`${BASE_URL}/resumes/${fullResumeId}/details`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const recheckData = await recheckRes.json();
  const recheck = recheckData.data;

  const test5Pass = recheck.education.length === initialEduCount &&
    recheck.experience.length === initialExpCount &&
    recheck.projects.length === initialProjCount &&
    recheck.certifications.length === initialCertCount &&
    recheck.skills.length === initialSkillCount;

  results.push({
    id: 5,
    name: 'Duplicate Extraction Prevention on Repeated Parsing',
    expected: `Counts remain identical (${initialEduCount}, ${initialExpCount}, ${initialProjCount}, ${initialCertCount}, ${initialSkillCount})`,
    actual: `Counts: Edu=${recheck.education.length}, Exp=${recheck.experience.length}, Proj=${recheck.projects.length}, Certs=${recheck.certifications.length}, Skills=${recheck.skills.length}`,
    pass: test5Pass
  });

  // ----------------------------------------------------
  // TEST 6: Ownership & Cross-User Security (HTTP 403 Forbidden)
  // ----------------------------------------------------
  console.log('Testing Test 6: Ownership & Cross-User Protection...');
  // User B tries to extract User A's resume
  const crossExtractRes = await fetch(`${BASE_URL}/resumes/${fullResumeId}/extract`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenB}` }
  });
  const crossExtractData = await crossExtractRes.json();

  // User B tries to read User A's resume details
  const crossDetailsRes = await fetch(`${BASE_URL}/resumes/${fullResumeId}/details`, {
    headers: { 'Authorization': `Bearer ${tokenB}` }
  });
  const crossDetailsData = await crossDetailsRes.json();

  // Unauthenticated user attempt
  const unauthRes = await fetch(`${BASE_URL}/resumes/${fullResumeId}/details`);

  const test6Pass = crossExtractRes.status === 403 &&
    crossDetailsRes.status === 403 &&
    unauthRes.status === 401;

  results.push({
    id: 6,
    name: 'Ownership & Data Safety (Cross-User 403 Forbidden)',
    expected: 'HTTP 403 Forbidden for cross-user, HTTP 401 for unauth',
    actual: `CrossExtract=${crossExtractRes.status}, CrossDetails=${crossDetailsRes.status}, Unauth=${unauthRes.status}`,
    pass: test6Pass
  });

  // ----------------------------------------------------
  // TEST 7: Direct MySQL Database Verification
  // ----------------------------------------------------
  console.log('Testing Test 7: Direct MySQL Database Table Persistence...');
  let dbEduRows = 0, dbExpRows = 0, dbProjRows = 0, dbCertRows = 0, dbSkillRows = 0;
  try {
    const query = `SELECT 'education' as tbl, count(*) as cnt FROM education WHERE resume_id=${fullResumeId} UNION ALL SELECT 'experience', count(*) FROM experience WHERE resume_id=${fullResumeId} UNION ALL SELECT 'projects', count(*) FROM projects WHERE resume_id=${fullResumeId} UNION ALL SELECT 'certifications', count(*) FROM certifications WHERE resume_id=${fullResumeId} UNION ALL SELECT 'resume_skills', count(*) FROM resume_skills WHERE resume_id=${fullResumeId};`;
    const mysqlBin = fs.existsSync('C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe')
      ? '"C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe"'
      : 'mysql';
    const sqlCmd = `${mysqlBin} -u root -pTanvi@212323 intelligent_resume_analyzer -e "${query}"`;
    const output = execSync(sqlCmd, { encoding: 'utf-8' });
    console.log('MySQL Direct Table Counts for Resume ID ' + fullResumeId + ':\n' + output);

    const lines = output.trim().split('\n').slice(1);
    for (const l of lines) {
      const [tbl, cnt] = l.trim().split(/\s+/);
      const count = parseInt(cnt, 10);
      if (tbl === 'education') dbEduRows = count;
      if (tbl === 'experience') dbExpRows = count;
      if (tbl === 'projects') dbProjRows = count;
      if (tbl === 'certifications') dbCertRows = count;
      if (tbl === 'resume_skills') dbSkillRows = count;
    }
  } catch (err) {
    console.warn('MySQL command check warning:', err.message);
  }

  const test7Pass = dbEduRows >= 1 && dbExpRows >= 2 && dbProjRows >= 1 && dbCertRows >= 1 && dbSkillRows >= 8;
  results.push({
    id: 7,
    name: 'Direct MySQL Table Records Verification',
    expected: 'All 5 tables populated with Foreign Keys in MySQL',
    actual: `education=${dbEduRows}, experience=${dbExpRows}, projects=${dbProjRows}, certifications=${dbCertRows}, resume_skills=${dbSkillRows}`,
    pass: test7Pass
  });

  // ----------------------------------------------------
  // Summary
  // ----------------------------------------------------
  console.log('\n====================================================');
  console.log('PHASE 7 TEST RESULTS SUMMARY');
  console.log('====================================================');
  let allPassed = true;
  for (const r of results) {
    const status = r.pass ? 'PASS [OK]' : 'FAIL [X]';
    if (!r.pass) allPassed = false;
    console.log(`[${status}] Test ${r.id}: ${r.name}`);
    console.log(`       Expected: ${r.expected}`);
    console.log(`       Actual:   ${r.actual}`);
  }

  console.log('====================================================');
  console.log(`OVERALL RESULT: ${allPassed ? 'ALL TESTS PASSED (100%)' : 'SOME TESTS FAILED'}`);
  console.log('====================================================\n');
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
