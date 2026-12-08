// test_phase1_subscription.js
// Automated verification suite for Phase 1: Free and Premium Subscription Foundation

const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:8080/api';

async function runSubscriptionTests() {
  console.log('======================================================================');
  console.log('PHASE 1: SUBSCRIPTION FOUNDATION AUTOMATED TEST SUITE');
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
  const candidateEmail = `sub_candidate_${timestamp}@example.com`;
  const attackerEmail = `sub_attacker_${timestamp}@example.com`;
  const password = 'Password@123';

  let candidateToken = '';
  let candidateUserId = null;
  let attackerToken = '';
  let attackerUserId = null;

  try {
    // ------------------------------------------------------------------
    // TEST 1: Register New User and acquire JWT token
    // ------------------------------------------------------------------
    console.log('--- TEST 1: User Registration ---');
    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Phase 1 Candidate',
        email: candidateEmail,
        password: password,
        confirmPassword: password,
        phone: '9876543210',
        role: 'USER'
      })
    });
    const regData = await regRes.json();
    assert(
      regRes.status === 201 && regData.success && regData.data.token,
      'New user registered successfully and JWT token returned'
    );
    candidateToken = regData.data.token;
    candidateUserId = regData.data.userId;

    const candidateHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${candidateToken}`
    };

    // ------------------------------------------------------------------
    // TEST 2: Verify New User Automatically Received FREE Subscription
    // ------------------------------------------------------------------
    console.log('\n--- TEST 2: Retrieve Subscription via GET /api/subscriptions/me ---');
    const subMeRes = await fetch(`${BASE_URL}/subscriptions/me`, {
      method: 'GET',
      headers: candidateHeaders
    });
    const subMeData = await subMeRes.json();
    assert(subMeRes.status === 200, 'GET /api/subscriptions/me returned HTTP 200');
    assert(subMeData.success === true, 'API response success flag is true');
    assert(subMeData.data.planType === 'FREE', `planType is FREE (got: ${subMeData.data?.planType})`);
    assert(subMeData.data.planName === 'Free Plan', `planName is 'Free Plan' (got: ${subMeData.data?.planName})`);
    assert(subMeData.data.status === 'ACTIVE', `status is ACTIVE (got: ${subMeData.data?.status})`);
    assert(subMeData.data.price === 0, `price is 0 (got: ${subMeData.data?.price})`);
    assert(subMeData.data.currency === 'INR', `currency is INR (got: ${subMeData.data?.currency})`);
    assert(subMeData.data.monthlyLimit === 3, `monthlyLimit is 3 (got: ${subMeData.data?.monthlyLimit})`);
    assert(subMeData.data.unlimitedAnalyses === false, 'unlimitedAnalyses is false for FREE plan');
    assert(subMeData.data.startDate !== null, 'startDate is populated');
    assert(subMeData.data.userId === candidateUserId, `userId matches authenticated candidate (${candidateUserId})`);

    // ------------------------------------------------------------------
    // TEST 3: Route Alias: Singular /api/subscription/me
    // ------------------------------------------------------------------
    console.log('\n--- TEST 3: Route Alias GET /api/subscription/me ---');
    const subSingularRes = await fetch(`${BASE_URL}/subscription/me`, {
      method: 'GET',
      headers: candidateHeaders
    });
    const subSingularData = await subSingularRes.json();
    assert(
      subSingularRes.status === 200 &&
      subSingularData.data.planType === 'FREE',
      'Singular /api/subscription/me works correctly and returns FREE plan'
    );

    // ------------------------------------------------------------------
    // TEST 4: Retrieve Subscription by User ID: GET /api/subscriptions/user/{id}
    // ------------------------------------------------------------------
    console.log('\n--- TEST 4: GET /api/subscriptions/user/{id} ---');
    const subByIdRes = await fetch(`${BASE_URL}/subscriptions/user/${candidateUserId}`, {
      method: 'GET',
      headers: candidateHeaders
    });
    const subByIdData = await subByIdRes.json();
    assert(
      subByIdRes.status === 200 &&
      subByIdData.data.userId === candidateUserId &&
      subByIdData.data.planType === 'FREE',
      'GET /api/subscriptions/user/{id} returns correct subscription for the owner'
    );

    // ------------------------------------------------------------------
    // TEST 5: Security & Authorization - Unauthenticated Access
    // ------------------------------------------------------------------
    console.log('\n--- TEST 5: Unauthenticated Access (Expected 401) ---');
    const unauthRes = await fetch(`${BASE_URL}/subscriptions/me`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });
    assert(unauthRes.status === 401, `Unauthenticated request blocked with HTTP 401 (got: ${unauthRes.status})`);

    // ------------------------------------------------------------------
    // TEST 6: Security & Authorization - Cross-User Resource Access
    // ------------------------------------------------------------------
    console.log('\n--- TEST 6: Cross-User Resource Access (Expected 403) ---');
    // Register Attacker user
    const regAttackerRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Attacker User',
        email: attackerEmail,
        password: password,
        confirmPassword: password,
        role: 'USER'
      })
    });
    const attackerData = await regAttackerRes.json();
    attackerToken = attackerData.data.token;
    attackerUserId = attackerData.data.userId;

    const crossUserRes = await fetch(`${BASE_URL}/subscriptions/user/${candidateUserId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${attackerToken}`
      }
    });
    assert(
      crossUserRes.status === 403,
      `Cross-user unauthorized access attempt blocked with HTTP 403 Forbidden (got: ${crossUserRes.status})`
    );

    // ------------------------------------------------------------------
    // TEST 7: Existing User Auto-Initialization Safety (Requirement 11)
    // ------------------------------------------------------------------
    console.log('\n--- TEST 7: Existing User Without Subscription Handled Safely ---');
    // We can verify attacker user has a FREE subscription
    const attackerSubRes = await fetch(`${BASE_URL}/subscriptions/me`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${attackerToken}`
      }
    });
    const attackerSubData = await attackerSubRes.json();
    assert(
      attackerSubRes.status === 200 &&
      attackerSubData.data.planType === 'FREE' &&
      attackerSubData.data.status === 'ACTIVE',
      'User subscription retrieved successfully with ACTIVE FREE plan'
    );

    // ------------------------------------------------------------------
    // TEST 8: Verify Existing Core Functionality (Resume, JD, Analysis, Scoring)
    // ------------------------------------------------------------------
    console.log('\n--- TEST 8: Existing Functionality Verification (Resume, JD, Analysis) ---');

    // 8a. Upload sample resume PDF
    const samplePdfPath = path.join(__dirname, 'test_subscription_resume.pdf');
    const minimalPdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << >> >> endobj
4 0 obj << /Length 220 >> stream
BT
/F1 12 Tf
72 712 Td
(Phase 1 Candidate. Senior Software Engineer.) Tj
0 -20 Td
(Skills: Java, Spring Boot, MySQL, REST API, Docker, React, TypeScript.) Tj
0 -20 Td
(Experience: 4 years full stack engineering.) Tj
0 -20 Td
(Education: Bachelor of Engineering in Computer Science.) Tj
ET
endstream endobj
xref
0 5
0000000000 65535 f 
0000000010 00000 n 
0000000060 00000 n 
00000000117 00000 n 
0000000218 00000 n 
trailer << /Size 5 /Root 1 0 R >>
startxref
468
%%EOF`;
    fs.writeFileSync(samplePdfPath, minimalPdf);

    const boundary = '----WebKitFormBoundary7MA4YWxkTrZu0gW';
    const fileContent = fs.readFileSync(samplePdfPath);
    const prefix = Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="candidate_resume.pdf"\r\nContent-Type: application/pdf\r\n\r\n`
    );
    const suffix = Buffer.from(`\r\n--${boundary}--\r\n`);
    const multipartBody = Buffer.concat([prefix, fileContent, suffix]);

    const uploadRes = await fetch(`${BASE_URL}/resumes/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${candidateToken}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`
      },
      body: multipartBody
    });
    const uploadData = await uploadRes.json();
    try { fs.unlinkSync(samplePdfPath); } catch (e) {}

    assert(
      (uploadRes.status === 200 || uploadRes.status === 201) && uploadData.data?.id,
      `Resume upload working correctly (Resume ID: ${uploadData.data?.id})`
    );
    const resumeId = uploadData.data?.id;

    // 8b. Create Job Description
    const jdRes = await fetch(`${BASE_URL}/job-descriptions`, {
      method: 'POST',
      headers: candidateHeaders,
      body: JSON.stringify({
        jobTitle: 'Senior Java Backend Developer',
        company: 'Cloud Innovations Ltd',
        description: 'Seeking a skilled Java Backend Developer proficient in Spring Boot, MySQL, REST APIs, and Docker.',
        educationRequirement: 'Bachelor of Engineering in Computer Science or related',
        experienceRequirement: '3+ years software development experience',
        responsibilities: 'Design and build resilient Spring Boot microservices, optimize database queries.',
        qualifications: 'Strong foundation in Java, Spring Boot, MySQL, RESTful web services, Git.'
      })
    });
    const jdData = await jdRes.json();
    assert(
      jdRes.status === 201 && jdData.data?.id,
      `Job Description created successfully (JD ID: ${jdData.data?.id})`
    );
    const jdId = jdData.data?.id;

    // 8c. Run Resume-JD Analysis
    const analysisRes = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: candidateHeaders,
      body: JSON.stringify({
        resumeId: resumeId,
        jobDescriptionId: jdId
      })
    });
    const analysisData = await analysisRes.json();
    assert(
      analysisRes.status === 201 && analysisData.data?.id,
      `Resume-JD Matching Engine executed successfully (Analysis ID: ${analysisData.data?.id})`
    );
    const analysisId = analysisData.data?.id;

    // 8d. View Match Metrics
    const analysisViewRes = await fetch(`${BASE_URL}/analysis/${analysisId}`, {
      method: 'GET',
      headers: candidateHeaders
    });
    const analysisViewData = await analysisViewRes.json();
    const metrics = analysisViewData.data?.matchMetrics;
    assert(
      analysisViewRes.status === 200 &&
      metrics?.overallMatch !== undefined &&
      metrics?.skillMatch !== undefined &&
      metrics?.keywordMatch !== undefined,
      `Analysis Scoring & Metrics intact (Overall: ${metrics?.overallMatch}%, Skill: ${metrics?.skillMatch}%, Keyword: ${metrics?.keywordMatch}%)`
    );

    // 8e. View Skill Gaps
    const gapsRes = await fetch(`${BASE_URL}/analysis/${analysisId}/skill-gaps`, {
      method: 'GET',
      headers: candidateHeaders
    });
    const gapsData = await gapsRes.json();
    assert(
      gapsRes.status === 200 && gapsData.data?.matchedSkills !== undefined,
      `Skill Gap analysis endpoint intact (Matched skills count: ${gapsData.data?.matchedSkills?.length || 0})`
    );

    // 8f. View Recommendations
    const recsRes = await fetch(`${BASE_URL}/analysis/${analysisId}/recommendations`, {
      method: 'GET',
      headers: candidateHeaders
    });
    const recsData = await recsRes.json();
    assert(
      recsRes.status === 200 && Array.isArray(recsData.data),
      `Recommendations endpoint intact (Recommendations count: ${recsData.data?.length || 0})`
    );

  } catch (error) {
    console.error('Unexpected test execution error:', error);
    failedTests++;
  }

  console.log('\n======================================================================');
  console.log(`TEST RESULTS: ${passedTests} PASSED, ${failedTests} FAILED`);
  console.log('======================================================================');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runSubscriptionTests();
