// test_phase2_subscription_limit.js
// Automated verification suite for Phase 2: Enforce Free Analysis Limit & Subscription Quotas

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BASE_URL = 'http://localhost:8080/api';

async function runPhase2Tests() {
  console.log('======================================================================');
  console.log('PHASE 2: FREE ANALYSIS LIMIT & PREMIUM UNLIMITED TEST SUITE');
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
  const freeEmail = `free_user_${timestamp}@example.com`;
  const premiumEmail = `premium_user_${timestamp}@example.com`;
  const password = 'Password@123';

  // Helper to create and upload sample resume
  async function uploadResumeForUser(token, applicantName, filename) {
    const samplePdfPath = path.join(__dirname, `temp_resume_${Date.now()}.pdf`);
    const minimalPdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << >> >> endobj
4 0 obj << /Length 250 >> stream
BT
/F1 12 Tf
72 712 Td
(${applicantName}. Senior Software Developer.) Tj
0 -20 Td
(Skills: Java, Spring Boot, MySQL, REST API, Docker, React, TypeScript.) Tj
0 -20 Td
(Experience: 5+ years of software design and development.) Tj
0 -20 Td
(Education: Bachelor of Science in Information Technology.) Tj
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
    fs.writeFileSync(samplePdfPath, minimalPdf);

    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    const fileContent = fs.readFileSync(samplePdfPath);
    const prefix = Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="${filename}"\r\nContent-Type: application/pdf\r\n\r\n`
    );
    const suffix = Buffer.from(`\r\n--${boundary}--\r\n`);
    const multipartBody = Buffer.concat([prefix, fileContent, suffix]);

    const res = await fetch(`${BASE_URL}/resumes/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': `multipart/form-data; boundary=${boundary}`
      },
      body: multipartBody
    });
    try { fs.unlinkSync(samplePdfPath); } catch (e) {}
    const data = await res.json();
    return data.data?.id;
  }

  // Helper to create job description
  async function createJobDescription(token, title, skills) {
    const res = await fetch(`${BASE_URL}/job-descriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        jobTitle: title,
        company: 'Tech Solutions Global',
        description: `Looking for talented developers proficient in ${skills}. Must have strong coding skills.`,
        educationRequirement: 'Bachelor in Computer Science or related',
        experienceRequirement: '3+ years experience',
        responsibilities: 'Build scalable APIs and applications.',
        qualifications: `Proficient with ${skills}.`
      })
    });
    const data = await res.json();
    return data.data?.id;
  }

  try {
    // ==================================================================
    // PART 1: FREE USER FLOW (MAX 3 ANALYSES PER MONTH)
    // ==================================================================
    console.log('----------------------------------------------------------------------');
    console.log('PART 1: FREE USER ENFORCEMENT (1st, 2nd, 3rd allowed; 4th blocked)');
    console.log('----------------------------------------------------------------------');

    // 1. Register Free User
    const regFreeRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Free Plan Tester',
        email: freeEmail,
        password: password,
        confirmPassword: password,
        phone: '9811122233',
        role: 'USER'
      })
    });
    const regFreeData = await regFreeRes.json();
    assert(regFreeRes.status === 201 && regFreeData.data?.token, 'Free user registered successfully');
    const freeToken = regFreeData.data.token;
    const freeUserId = regFreeData.data.userId;

    const freeHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${freeToken}`
    };

    // 2. Check initial subscription details
    const initSubRes = await fetch(`${BASE_URL}/subscriptions/me`, { method: 'GET', headers: freeHeaders });
    const initSubData = await initSubRes.json();
    assert(initSubRes.status === 200, 'Initial subscription retrieved successfully');
    assert(initSubData.data.planType === 'FREE', 'Plan is FREE');
    assert(initSubData.data.monthlyLimit === 3, 'monthlyLimit is 3');
    assert(initSubData.data.analysesUsedThisMonth === 0, 'analysesUsedThisMonth is initially 0');
    assert(initSubData.data.analysesRemaining === 3, 'analysesRemaining is initially 3');
    assert(initSubData.data.unlimitedAnalyses === false, 'unlimitedAnalyses is false');

    // 3. Upload resume & create JDs
    const freeResumeId = await uploadResumeForUser(freeToken, 'Free Plan Tester', 'free_tester_resume.pdf');
    assert(freeResumeId !== undefined, `Free user uploaded resume (ID: ${freeResumeId})`);

    const jd1 = await createJobDescription(freeToken, 'Java Developer', 'Java, Spring Boot, MySQL');
    const jd2 = await createJobDescription(freeToken, 'Full Stack Developer', 'React, TypeScript, Node.js');
    const jd3 = await createJobDescription(freeToken, 'Cloud Engineer', 'Docker, AWS, REST API');
    const jd4 = await createJobDescription(freeToken, 'Backend Engineer', 'Java, Microservices, MySQL');
    assert(jd1 && jd2 && jd3 && jd4, 'Created 4 distinct job descriptions for quota testing');

    // 4. Analysis #1 -> MUST SUCCEED
    console.log('\n--- Executing Free Analysis #1 ---');
    const a1Res = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: freeHeaders,
      body: JSON.stringify({ resumeId: freeResumeId, jobDescriptionId: jd1 })
    });
    const a1Data = await a1Res.json();
    assert(a1Res.status === 201 && a1Data.data?.id, 'Free Analysis #1 succeeded (HTTP 201)');

    const subAfter1Res = await fetch(`${BASE_URL}/subscriptions/me`, { method: 'GET', headers: freeHeaders });
    const subAfter1Data = await subAfter1Res.json();
    assert(subAfter1Data.data.analysesUsedThisMonth === 1, 'analysesUsedThisMonth is now 1');
    assert(subAfter1Data.data.analysesRemaining === 2, 'analysesRemaining is now 2');

    // 5. Analysis #2 -> MUST SUCCEED
    console.log('\n--- Executing Free Analysis #2 ---');
    const a2Res = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: freeHeaders,
      body: JSON.stringify({ resumeId: freeResumeId, jobDescriptionId: jd2 })
    });
    const a2Data = await a2Res.json();
    assert(a2Res.status === 201 && a2Data.data?.id, 'Free Analysis #2 succeeded (HTTP 201)');

    const subAfter2Res = await fetch(`${BASE_URL}/subscriptions/me`, { method: 'GET', headers: freeHeaders });
    const subAfter2Data = await subAfter2Res.json();
    assert(subAfter2Data.data.analysesUsedThisMonth === 2, 'analysesUsedThisMonth is now 2');
    assert(subAfter2Data.data.analysesRemaining === 1, 'analysesRemaining is now 1');

    // 6. Analysis #3 -> MUST SUCCEED
    console.log('\n--- Executing Free Analysis #3 ---');
    const a3Res = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: freeHeaders,
      body: JSON.stringify({ resumeId: freeResumeId, jobDescriptionId: jd3 })
    });
    const a3Data = await a3Res.json();
    assert(a3Res.status === 201 && a3Data.data?.id, 'Free Analysis #3 succeeded (HTTP 201)');

    const subAfter3Res = await fetch(`${BASE_URL}/subscriptions/me`, { method: 'GET', headers: freeHeaders });
    const subAfter3Data = await subAfter3Res.json();
    assert(subAfter3Data.data.analysesUsedThisMonth === 3, 'analysesUsedThisMonth is now 3');
    assert(subAfter3Data.data.analysesRemaining === 0, 'analysesRemaining is now 0');

    // 7. Analysis #4 -> MUST BE BLOCKED (HTTP 403 Forbidden, NOT 500)
    console.log('\n--- Executing Free Analysis #4 (Quota Limit Check) ---');
    const a4Res = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: freeHeaders,
      body: JSON.stringify({ resumeId: freeResumeId, jobDescriptionId: jd4 })
    });
    const a4Data = await a4Res.json();
    assert(a4Res.status === 403, `Analysis #4 blocked with HTTP 403 Forbidden (got: ${a4Res.status})`);
    assert(a4Res.status !== 500, 'Analysis #4 did NOT return HTTP 500');
    assert(a4Data.success === false, 'API response success flag is false');
    assert(
      a4Data.message && a4Data.message.includes('Free plan monthly analysis limit reached'),
      `Accurate error message returned: "${a4Data.message}"`
    );

    // 8. Verify database state for free user
    const userAnalysesRes = await fetch(`${BASE_URL}/analysis`, { method: 'GET', headers: freeHeaders });
    const userAnalysesData = await userAnalysesRes.json();
    assert(
      Array.isArray(userAnalysesData.data) && userAnalysesData.data.length === 3,
      `Database strictly contains 3 analysis records for free user (got: ${userAnalysesData.data?.length})`
    );

    // ==================================================================
    // PART 2: PREMIUM USER FLOW (UNLIMITED ANALYSES)
    // ==================================================================
    console.log('\n----------------------------------------------------------------------');
    console.log('PART 2: PREMIUM USER (UNLIMITED ANALYSES)');
    console.log('----------------------------------------------------------------------');

    // 1. Register Premium User
    const regPremRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Premium Plan Tester',
        email: premiumEmail,
        password: password,
        confirmPassword: password,
        phone: '9844455566',
        role: 'USER'
      })
    });
    const regPremData = await regPremRes.json();
    const premToken = regPremData.data.token;
    const premUserId = regPremData.data.userId;

    const premHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${premToken}`
    };

    // 2. Safely upgrade test user to PREMIUM directly in database (test-only mechanism)
    console.log(`Setting user ID ${premUserId} subscription to PREMIUM in MySQL...`);
    execSync(
      `& "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe" -u root -pTanvi@212323 -e "UPDATE subscriptions SET plan_type = 'PREMIUM' WHERE user_id = ${premUserId};" intelligent_resume_analyzer`,
      { shell: 'powershell.exe' }
    );

    // 3. Check Premium subscription response
    const premSubRes = await fetch(`${BASE_URL}/subscriptions/me`, { method: 'GET', headers: premHeaders });
    const premSubData = await premSubRes.json();
    assert(premSubRes.status === 200, 'Premium subscription retrieved successfully');
    assert(premSubData.data.planType === 'PREMIUM', 'Plan is PREMIUM');
    assert(premSubData.data.monthlyLimit === null, 'monthlyLimit is null for PREMIUM');
    assert(premSubData.data.analysesRemaining === null, 'analysesRemaining is null for PREMIUM');
    assert(premSubData.data.unlimitedAnalyses === true, 'unlimitedAnalyses is true for PREMIUM');

    // 4. Upload resume & create JDs for Premium User
    const premResumeId = await uploadResumeForUser(premToken, 'Premium Plan Tester', 'premium_tester_resume.pdf');
    const premJd1 = await createJobDescription(premToken, 'Senior Architect', 'Java, Spring Boot, Microservices');
    const premJd2 = await createJobDescription(premToken, 'Lead Frontend', 'React, TypeScript, CSS');
    const premJd3 = await createJobDescription(premToken, 'DevOps Lead', 'Docker, Kubernetes, AWS');
    const premJd4 = await createJobDescription(premToken, 'Database Specialist', 'MySQL, PostgreSQL, Redis');
    const premJd5 = await createJobDescription(premToken, 'Security Engineer', 'Spring Security, JWT, OAuth');

    // 5. Execute 5 analyses in a row - ALL MUST SUCCEED
    console.log('\n--- Executing 5 Sequential Analyses for Premium User ---');
    for (let i = 1; i <= 5; i++) {
      const jd = [premJd1, premJd2, premJd3, premJd4, premJd5][i - 1];
      const pRes = await fetch(`${BASE_URL}/analysis`, {
        method: 'POST',
        headers: premHeaders,
        body: JSON.stringify({ resumeId: premResumeId, jobDescriptionId: jd })
      });
      const pData = await pRes.json();
      assert(
        pRes.status === 201 && pData.data?.id,
        `Premium Analysis #${i} succeeded (HTTP 201, Analysis ID: ${pData.data?.id})`
      );
    }

    // 6. Verify Premium subscription usage count
    const premSubAfterRes = await fetch(`${BASE_URL}/subscriptions/me`, { method: 'GET', headers: premHeaders });
    const premSubAfterData = await premSubAfterRes.json();
    assert(premSubAfterData.data.analysesUsedThisMonth === 5, 'Premium user analysesUsedThisMonth is 5');
    assert(premSubAfterData.data.monthlyLimit === null, 'Premium user monthlyLimit remains null');
    assert(premSubAfterData.data.analysesRemaining === null, 'Premium user analysesRemaining remains null');
    assert(premSubAfterData.data.unlimitedAnalyses === true, 'Premium user unlimitedAnalyses remains true');

    // ==================================================================
    // PART 3: SECURITY & EDGE CASES
    // ==================================================================
    console.log('\n----------------------------------------------------------------------');
    console.log('PART 3: SECURITY & INTEGRATION CHECKS');
    console.log('----------------------------------------------------------------------');

    // 1. Unauthenticated analysis request
    const unauthAnalysisRes = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ resumeId: freeResumeId, jobDescriptionId: jd1 })
    });
    assert(unauthAnalysisRes.status === 401, 'Unauthenticated analysis request blocked with HTTP 401');

    // 2. Cross-user ownership protection: Premium user attempting to analyze Free user's resume
    const crossAnalysisRes = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: premHeaders,
      body: JSON.stringify({ resumeId: freeResumeId, jobDescriptionId: premJd1 })
    });
    assert(crossAnalysisRes.status === 403, 'Cross-user resource analysis blocked with HTTP 403 Forbidden');

    // 3. Existing scoring & recommendation integrity check
    const sampleAnalysisRes = await fetch(`${BASE_URL}/analysis/${a1Data.data.id}`, {
      method: 'GET',
      headers: freeHeaders
    });
    const sampleAnalysisData = await sampleAnalysisRes.json();
    const metrics = sampleAnalysisData.data?.matchMetrics;
    assert(
      sampleAnalysisRes.status === 200 &&
      metrics?.overallMatch !== undefined &&
      metrics?.skillMatch !== undefined &&
      metrics?.keywordMatch !== undefined,
      `MatchingEngine score calculations preserved intact (Overall: ${metrics?.overallMatch}%, Skill: ${metrics?.skillMatch}%)`
    );

    // 4. Skill gap check
    const gapsRes = await fetch(`${BASE_URL}/analysis/${a1Data.data.id}/skill-gaps`, {
      method: 'GET',
      headers: freeHeaders
    });
    const gapsData = await gapsRes.json();
    assert(gapsRes.status === 200 && gapsData.data?.matchedSkills !== undefined, 'Skill gaps intact');

    // 5. Recommendations check
    const recsRes = await fetch(`${BASE_URL}/analysis/${a1Data.data.id}/recommendations`, {
      method: 'GET',
      headers: freeHeaders
    });
    const recsData = await recsRes.json();
    assert(recsRes.status === 200 && Array.isArray(recsData.data), 'Recommendations intact');

  } catch (error) {
    console.error('Unexpected test execution failure:', error);
    failedTests++;
  }

  console.log('\n======================================================================');
  console.log(`PHASE 2 TEST RESULTS: ${passedTests} PASSED, ${failedTests} FAILED`);
  console.log('======================================================================');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runPhase2Tests();
