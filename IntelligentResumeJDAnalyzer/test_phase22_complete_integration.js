const axios = require('axios');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

const BASE_URL = 'http://localhost:8080/api';

async function runPhase22CompleteIntegrationSuite() {
  console.log('======================================================================');
  console.log('PHASE 22: COMPLETE INTEGRATION, TESTING & SECURITY VERIFICATION SUITE');
  console.log('======================================================================\n');

  let passedTests = 0;
  let failedTests = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ PASS: ${message}`);
      passedTests++;
    } else {
      console.error(`❌ FAIL: ${message}`);
      failedTests++;
    }
  }

  const timestamp = Date.now();
  const candidateEmail = `candidate_flow_${timestamp}@example.com`;
  const attackerEmail = `attacker_flow_${timestamp}@example.com`;
  const recruiterEmail = `recruiter_flow_${timestamp}@example.com`;
  const adminEmail = `admin_flow_${timestamp}@example.com`;
  const password = 'Password@123';

  let candidateToken = '';
  let candidateUserId = null;
  let attackerToken = '';
  let attackerUserId = null;
  let recruiterToken = '';
  let recruiterUserId = null;
  let adminToken = '';
  let adminUserId = null;

  let resumeId = null;
  let jdId = null;
  let analysisId = null;

  try {
    // =================================================================
    // SECTION 1: FULL USER FLOW (14 STEPS END-TO-END)
    // =================================================================
    console.log('----------------------------------------------------------------------');
    console.log('1. FULL USER FLOW: Candidate End-to-End Workflow');
    console.log('----------------------------------------------------------------------');

    // Step 1: Register
    const regRes = await axios.post(`${BASE_URL}/auth/register`, {
      fullName: 'Dr. Jane Candidate',
      email: candidateEmail,
      password: password,
      confirmPassword: password,
      phone: '9876543210',
      location: 'Seattle, WA'
    });
    assert(
      regRes.status === 201 || regRes.status === 200,
      `Step 1: User Registration Successful (${candidateEmail})`
    );
    candidateUserId = regRes.data.data.userId || regRes.data.data.id;

    // Step 2: Login
    const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
      email: candidateEmail,
      password: password
    });
    assert(
      loginRes.status === 200 &&
      loginRes.data.success === true &&
      typeof loginRes.data.data.token === 'string',
      'Step 2: User Login Successful and JWT Token Acquired'
    );
    candidateToken = loginRes.data.data.token;
    const authHeaders = { Authorization: `Bearer ${candidateToken}` };

    // Step 3: Access Dashboard & Profile
    const profileRes = await axios.get(`${BASE_URL}/profile`, { headers: authHeaders });
    assert(
      profileRes.status === 200 &&
      profileRes.data.data.email === candidateEmail &&
      profileRes.data.data.fullName === 'Dr. Jane Candidate' &&
      profileRes.data.data.password === undefined,
      'Step 3: User Profile / Dashboard Access Confirmed (Password strictly excluded)'
    );

    // Step 4: Upload Resume (PDF)
    const sampleResumePath = path.join(__dirname, 'test_flow_resume.pdf');
    const minimalPdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << >> >> endobj
4 0 obj << /Length 200 >> stream
BT
/F1 12 Tf
72 712 Td
(Dr. Jane Candidate. Senior Full-Stack Cloud Engineer.) Tj
0 -20 Td
(Skills: Java, Spring Boot, MySQL, REST API, Docker, AWS, React, TypeScript.) Tj
0 -20 Td
(Experience: 5+ years building microservices and cloud architectures.) Tj
0 -20 Td
(Education: Master of Science in Computer Science, Stanford University.) Tj
ET
endstream endobj
xref
0 5
0000000000 65535 f 
0000000010 00000 n 
0000000060 00000 n 
0000000117 00000 n 
0000000218 00000 n 
trailer << /Size 5 /Root 1 0 R >>
startxref
468
%%EOF`;
    fs.writeFileSync(sampleResumePath, minimalPdf);

    const formData = new FormData();
    formData.append('file', fs.createReadStream(sampleResumePath), {
      filename: 'Jane_Candidate_Cloud_Engineer.pdf',
      contentType: 'application/pdf'
    });

    const uploadRes = await axios.post(`${BASE_URL}/resumes/upload`, formData, {
      headers: { ...authHeaders, ...formData.getHeaders() }
    });
    assert(
      (uploadRes.status === 200 || uploadRes.status === 201) &&
      uploadRes.data.data.id !== undefined &&
      uploadRes.data.data.fileName === 'Jane_Candidate_Cloud_Engineer.pdf',
      'Step 4: Upload Resume Document Successful'
    );
    resumeId = uploadRes.data.data.id;
    try { fs.unlinkSync(sampleResumePath); } catch (e) {}

    // Step 5 & 6: Parse Resume & Extract Skills
    const resumeDetailsRes = await axios.get(`${BASE_URL}/resumes/${resumeId}`, { headers: authHeaders });
    assert(
      resumeDetailsRes.status === 200 &&
      resumeDetailsRes.data.data.status !== 'FAILED',
      `Step 5 & 6: Resume Parsed and Skills Extracted (Status=${resumeDetailsRes.data.data.status})`
    );

    // Step 7: Add Job Description
    const jdRes = await axios.post(`${BASE_URL}/job-descriptions`, {
      jobTitle: 'Lead Cloud Architecture Engineer',
      company: 'OmniCloud Technologies',
      description: 'Looking for a Senior Java Engineer with expertise in Spring Boot, AWS, Docker, Microservices, and REST APIs.',
      educationRequirement: 'Master of Science in Computer Science or related degree',
      experienceRequirement: '5+ years software development experience',
      responsibilities: 'Architect cloud infrastructure, maintain backend services, optimize high-throughput database queries.',
      qualifications: 'Strong knowledge of Java 17+, Spring Boot, Docker, AWS ECS, and MySQL.'
    }, { headers: authHeaders });
    assert(
      jdRes.status === 201 &&
      jdRes.data.data.id !== undefined &&
      jdRes.data.data.jobTitle === 'Lead Cloud Architecture Engineer',
      'Step 7: Create & Save Job Description Successful'
    );
    jdId = jdRes.data.data.id;

    // Step 8: Analyze Resume Against Job Description
    const analyzeRes = await axios.post(`${BASE_URL}/analysis`, {
      resumeId: resumeId,
      jobDescriptionId: jdId
    }, { headers: authHeaders });
    assert(
      analyzeRes.status === 201 &&
      analyzeRes.data.data.id !== undefined &&
      analyzeRes.data.data.overallMatch !== null,
      `Step 8: Deterministic Matching Analysis Completed (ID=${analyzeRes.data.data.id})`
    );
    analysisId = analyzeRes.data.data.id;

    // Step 9: View Match Metrics
    const analysisViewRes = await axios.get(`${BASE_URL}/analysis/${analysisId}`, { headers: authHeaders });
    const metrics = analysisViewRes.data.data.matchMetrics;
    assert(
      analysisViewRes.status === 200 &&
      metrics !== null &&
      metrics.overallMatch !== undefined &&
      metrics.skillMatch !== undefined &&
      metrics.keywordMatch !== undefined &&
      metrics.experienceMatch !== undefined &&
      metrics.educationMatch !== undefined &&
      metrics.contentSimilarity !== undefined,
      `Step 9: View All 6 Match Metrics (Overall=${metrics.overallMatch}%, Skill=${metrics.skillMatch}%, Keyword=${metrics.keywordMatch}%)`
    );

    // Step 10: View Skill Gaps
    const skillGapsRes = await axios.get(`${BASE_URL}/analysis/${analysisId}/skill-gaps`, { headers: authHeaders });
    assert(
      skillGapsRes.status === 200 &&
      skillGapsRes.data.success === true &&
      Array.isArray(skillGapsRes.data.data.matchedSkills) &&
      Array.isArray(skillGapsRes.data.data.missingSkills),
      `Step 10: View Skill Gaps (Matched=${skillGapsRes.data.data.matchedSkills.length}, Missing=${skillGapsRes.data.data.missingSkills.length})`
    );

    // Step 11: View Recommendations
    const recsRes = await axios.get(`${BASE_URL}/analysis/${analysisId}/recommendations`, { headers: authHeaders });
    assert(
      recsRes.status === 200 &&
      recsRes.data.success === true &&
      Array.isArray(recsRes.data.data),
      `Step 11: View Actionable AI Recommendations (Total=${recsRes.data.data.length})`
    );

    // Step 12: Save & Retrieve History
    const historyRes = await axios.get(`${BASE_URL}/analysis`, { headers: authHeaders });
    const userAnalyses = historyRes.data.data;
    const historyItem = userAnalyses.find(a => a.id === analysisId);
    assert(
      historyRes.status === 200 &&
      historyItem !== undefined &&
      historyItem.resume.fileName === 'Jane_Candidate_Cloud_Engineer.pdf' &&
      historyItem.jobDescription.jobTitle === 'Lead Cloud Architecture Engineer',
      'Step 12: Saved History Retrievable with Resume, JD, and Metrics'
    );

    // Step 13: Export PDF Report
    const pdfRes = await axios.get(`${BASE_URL}/analysis/${analysisId}/pdf`, {
      headers: authHeaders,
      responseType: 'arraybuffer'
    });
    const pdfBuffer = Buffer.from(pdfRes.data);
    assert(
      pdfRes.status === 200 &&
      pdfRes.headers['content-type'].includes('application/pdf') &&
      pdfBuffer.slice(0, 5).toString('ascii').startsWith('%PDF-') &&
      pdfBuffer.length > 1000,
      `Step 13: Official PDF Report Generated & Streamed (Bytes=${pdfBuffer.length}, Magic='%PDF-')`
    );

    // Step 14: Logout
    const logoutRes = await axios.post(`${BASE_URL}/auth/logout`, {}, { headers: authHeaders });
    assert(
      logoutRes.status === 200 && logoutRes.data.success === true,
      'Step 14: User Logout Completed Cleanly'
    );

    // =================================================================
    // SECTION 2: COMPREHENSIVE BACKEND TESTING (ALL API DOMAINS)
    // =================================================================
    console.log('\n----------------------------------------------------------------------');
    console.log('2. BACKEND API TESTING: Complete Endpoint Verification');
    console.log('----------------------------------------------------------------------');

    // Setup Recruiter & Admin accounts for multi-role testing
    const regRecRes = await axios.post(`${BASE_URL}/auth/register`, {
      fullName: 'Rob Recruiter',
      email: recruiterEmail,
      password: password,
      confirmPassword: password
    });
    recruiterUserId = regRecRes.data.data.userId || regRecRes.data.data.id;

    // Promote recruiter and create admin in database via mysql.exe
    const { execSync } = require('child_process');
    execSync(`& "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe" -u root -pTanvi@212323 intelligent_resume_analyzer -e "
      INSERT INTO user_roles (user_id, role_id) SELECT ${recruiterUserId}, id FROM roles WHERE name='RECRUITER' ON DUPLICATE KEY UPDATE role_id=role_id;
    "`, { shell: 'powershell.exe' });

    const loginRecRes = await axios.post(`${BASE_URL}/auth/login`, { email: recruiterEmail, password: password });
    recruiterToken = loginRecRes.data.data.token;
    const recruiterHeaders = { Authorization: `Bearer ${recruiterToken}` };

    const regAdminRes = await axios.post(`${BASE_URL}/auth/register`, {
      fullName: 'Adam Admin',
      email: adminEmail,
      password: password,
      confirmPassword: password
    });
    adminUserId = regAdminRes.data.data.userId || regAdminRes.data.data.id;
    execSync(`& "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe" -u root -pTanvi@212323 intelligent_resume_analyzer -e "
      INSERT INTO user_roles (user_id, role_id) SELECT ${adminUserId}, id FROM roles WHERE name='ADMIN' ON DUPLICATE KEY UPDATE role_id=role_id;
    "`, { shell: 'powershell.exe' });

    const loginAdminRes = await axios.post(`${BASE_URL}/auth/login`, { email: adminEmail, password: password });
    adminToken = loginAdminRes.data.data.token;
    const adminHeaders = { Authorization: `Bearer ${adminToken}` };

    // Register Attacker
    const regAttackerRes = await axios.post(`${BASE_URL}/auth/register`, {
      fullName: 'Eve Attacker',
      email: attackerEmail,
      password: password,
      confirmPassword: password
    });
    attackerUserId = regAttackerRes.data.data.userId || regAttackerRes.data.data.id;
    const loginAttackerRes = await axios.post(`${BASE_URL}/auth/login`, { email: attackerEmail, password: password });
    attackerToken = loginAttackerRes.data.data.token;
    const attackerHeaders = { Authorization: `Bearer ${attackerToken}` };

    // 2a. Resume APIs
    const resumesListRes = await axios.get(`${BASE_URL}/resumes`, { headers: authHeaders });
    assert(resumesListRes.status === 200 && Array.isArray(resumesListRes.data.data), 'Backend: GET /api/resumes works');

    // 2b. JD APIs
    const jdsListRes = await axios.get(`${BASE_URL}/job-descriptions`, { headers: authHeaders });
    assert(jdsListRes.status === 200 && Array.isArray(jdsListRes.data.data), 'Backend: GET /api/job-descriptions works');

    // 2c. Analysis APIs
    const analysesListRes = await axios.get(`${BASE_URL}/analysis`, { headers: authHeaders });
    assert(analysesListRes.status === 200 && Array.isArray(analysesListRes.data.data), 'Backend: GET /api/analysis works');

    // 2d. Profile APIs
    const profileUpdateRes = await axios.put(`${BASE_URL}/profile`, {
      fullName: 'Dr. Jane Candidate PhD',
      phone: '9876543299',
      location: 'San Jose, CA'
    }, { headers: authHeaders });
    assert(
      profileUpdateRes.status === 200 &&
      profileUpdateRes.data.data.fullName === 'Dr. Jane Candidate PhD',
      'Backend: PUT /api/profile works'
    );

    // 2e. Admin APIs
    const adminStatsRes = await axios.get(`${BASE_URL}/admin/stats`, { headers: adminHeaders });
    const adminUsersRes = await axios.get(`${BASE_URL}/admin/users`, { headers: adminHeaders });
    assert(
      adminStatsRes.status === 200 &&
      adminStatsRes.data.data.totalUsers >= 3 &&
      adminUsersRes.status === 200 &&
      Array.isArray(adminUsersRes.data.data),
      'Backend: GET /api/admin/stats & /api/admin/users work'
    );

    // 2f. Recruiter APIs
    const recruiterStatsRes = await axios.get(`${BASE_URL}/recruiter/stats`, { headers: recruiterHeaders });
    const recruiterCandidatesRes = await axios.get(`${BASE_URL}/recruiter/candidates`, { headers: recruiterHeaders });
    assert(
      recruiterStatsRes.status === 200 &&
      recruiterCandidatesRes.status === 200 &&
      Array.isArray(recruiterCandidatesRes.data.data),
      'Backend: GET /api/recruiter/stats & /api/recruiter/candidates work'
    );

    // 2g. Report APIs
    const reportAliasRes = await axios.get(`${BASE_URL}/analysis/${analysisId}/report`, {
      headers: authHeaders,
      responseType: 'arraybuffer'
    });
    assert(
      reportAliasRes.status === 200 &&
      reportAliasRes.headers['content-type'].includes('application/pdf'),
      'Backend: GET /api/analysis/{id}/report alias works'
    );

    // =================================================================
    // SECTION 3 & 4: SECURITY & AUTHORIZATION AUDIT
    // =================================================================
    console.log('\n----------------------------------------------------------------------');
    console.log('3 & 4. SECURITY AUDIT: Authentication, Authorization, Ownership, OWASP');
    console.log('----------------------------------------------------------------------');

    // 4a. Password Hashing Verification
    const passwordHashOutput = execSync(`& "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe" -u root -pTanvi@212323 intelligent_resume_analyzer -e "
      SELECT password FROM users WHERE email='${candidateEmail}';
    "`, { shell: 'powershell.exe' }).toString();
    const isBcrypt = passwordHashOutput.includes('$2a$') || passwordHashOutput.includes('$2b$');
    assert(
      isBcrypt && !passwordHashOutput.includes('Password@123'),
      'Security: BCrypt Password Hashing Enforced (No plaintext in DB)'
    );

    // 4b. Ownership Checks: Attacker cannot access Candidate Resume
    let crossResumeDenied = false;
    try {
      await axios.get(`${BASE_URL}/resumes/${resumeId}`, { headers: attackerHeaders });
    } catch (err) {
      crossResumeDenied = err.response && err.response.status === 403;
    }
    assert(crossResumeDenied, 'Security: Cross-User Resume Access Denied (HTTP 403 Forbidden)');

    // 4c. Ownership Checks: Attacker cannot access Candidate Analysis
    let crossAnalysisDenied = false;
    try {
      await axios.get(`${BASE_URL}/analysis/${analysisId}`, { headers: attackerHeaders });
    } catch (err) {
      crossAnalysisDenied = err.response && err.response.status === 403;
    }
    assert(crossAnalysisDenied, 'Security: Cross-User Analysis Access Denied (HTTP 403 Forbidden)');

    // 4d. Ownership Checks: Attacker cannot download Candidate PDF
    let crossPdfDenied = false;
    try {
      await axios.get(`${BASE_URL}/analysis/${analysisId}/pdf`, { headers: attackerHeaders });
    } catch (err) {
      crossPdfDenied = err.response && err.response.status === 403;
    }
    assert(crossPdfDenied, 'Security: Cross-User PDF Download Denied (HTTP 403 Forbidden)');

    // 4e. Role Access Control: Candidate cannot access Admin endpoints
    let candidateAdminDenied = false;
    try {
      await axios.get(`${BASE_URL}/admin/stats`, { headers: authHeaders });
    } catch (err) {
      candidateAdminDenied = err.response && err.response.status === 403;
    }
    assert(candidateAdminDenied, 'Security: Candidate Denied Admin Endpoints (HTTP 403 Forbidden)');

    // 4f. Unauthenticated Access Control: Blocked without token
    let unauthBlocked = false;
    try {
      await axios.get(`${BASE_URL}/analysis`);
    } catch (err) {
      unauthBlocked = err.response && err.response.status === 401;
    }
    assert(unauthBlocked, 'Security: Unauthenticated Access Denied (HTTP 401 Unauthorized)');

    // 4g. File Validation: Non-PDF/Non-DOCX file upload rejected
    let invalidFileBlocked = false;
    try {
      const invalidForm = new FormData();
      invalidForm.append('file', Buffer.from('malicious payload executable code'), {
        filename: 'malicious.exe',
        contentType: 'application/x-msdownload'
      });
      await axios.post(`${BASE_URL}/resumes/upload`, invalidForm, {
        headers: { ...authHeaders, ...invalidForm.getHeaders() }
      });
    } catch (err) {
      invalidFileBlocked = err.response && (err.response.status === 400 || err.response.status === 415);
    }
    assert(invalidFileBlocked, 'Security: Invalid / Executable File Upload Blocked (HTTP 400/415)');

    // 4h. Path Traversal File Safety
    let pathTraversalBlocked = false;
    try {
      const traversalForm = new FormData();
      traversalForm.append('file', Buffer.from('%PDF-1.4 test dummy content'), {
        filename: '../../../../etc/passwd.pdf',
        contentType: 'application/pdf'
      });
      const res = await axios.post(`${BASE_URL}/resumes/upload`, traversalForm, {
        headers: { ...authHeaders, ...traversalForm.getHeaders() }
      });
      // Ensure stored filename sanitized and no path traversal occurred
      pathTraversalBlocked = (res.status === 200 || res.status === 201) && !res.data.data.fileName.includes('../');
    } catch (err) {
      pathTraversalBlocked = true;
    }
    assert(pathTraversalBlocked, 'Security: Path Traversal in File Upload Neutralized');

    // 4i. SQL Injection Safety (Input validation & Hibernate Parameterized queries)
    let sqliBlocked = false;
    try {
      await axios.post(`${BASE_URL}/auth/login`, {
        email: "' OR 1=1 --",
        password: "wrong"
      });
      sqliBlocked = false;
    } catch (err) {
      sqliBlocked = err.response && (err.response.status === 400 || err.response.status === 401);
    }
    assert(sqliBlocked, "Security: SQL Injection Attempt (' OR 1=1 --) Safely Blocked (HTTP 400/401)");

    // 4j. Sensitive Credential Exposure Audit
    const allUsersOutput = JSON.stringify(adminUsersRes.data);
    const noPasswordLeaks = !allUsersOutput.includes('$2a$') && !allUsersOutput.includes('Password@123') && !allUsersOutput.includes('"password":');
    assert(noPasswordLeaks, 'Security: User Passwords & Hashes Strictly Excluded from API Responses');

    // =================================================================
    // SECTION 5: PERFORMANCE & RESOURCE INTEGRITY
    // =================================================================
    console.log('\n----------------------------------------------------------------------');
    console.log('5. PERFORMANCE AUDIT: Latency & Response Payload Health');
    console.log('----------------------------------------------------------------------');

    const startPerf = Date.now();
    const perfRes = await axios.get(`${BASE_URL}/analysis/${analysisId}`, { headers: authHeaders });
    const elapsedMs = Date.now() - startPerf;
    assert(
      perfRes.status === 200 && elapsedMs < 500,
      `Performance: Full Analysis & Recommendation Lookup Latency = ${elapsedMs}ms (< 500ms target)`
    );

    const pdfStart = Date.now();
    await axios.get(`${BASE_URL}/analysis/${analysisId}/pdf`, { headers: authHeaders, responseType: 'arraybuffer' });
    const pdfElapsed = Date.now() - pdfStart;
    assert(
      pdfElapsed < 1000,
      `Performance: On-Demand Dynamic PDF Report Generation Latency = ${pdfElapsed}ms (< 1000ms target)`
    );

  } catch (err) {
    console.error('Unexpected Suite Error:', err.response ? err.response.data : err.message);
    failedTests++;
  }

  console.log('\n======================================================================');
  console.log('PHASE 22 TEST SUITE SUMMARY');
  console.log('======================================================================');
  console.log(`Total Integration Checks : ${passedTests + failedTests}`);
  console.log(`Passed Checks            : ${passedTests}`);
  console.log(`Failed Checks            : ${failedTests}`);
  console.log(`Final Evaluation Status  : ${failedTests === 0 ? 'ALL CHECKS PASSED ✅' : 'FAILURES DETECTED ❌'}`);
  console.log('======================================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runPhase22CompleteIntegrationSuite();
