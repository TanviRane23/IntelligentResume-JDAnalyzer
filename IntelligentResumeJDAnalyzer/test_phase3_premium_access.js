// test_phase3_premium_access.js
// Automated verification suite for Phase 3: Premium Feature Access Control

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BASE_URL = 'http://localhost:8080/api';

async function runPhase3Tests() {
  console.log('======================================================================');
  console.log('PHASE 3: PREMIUM FEATURE ACCESS CONTROL TEST SUITE');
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
  const freeEmail = `phase3_free_${timestamp}@example.com`;
  const premEmail = `phase3_prem_${timestamp}@example.com`;
  const otherUserEmail = `phase3_other_${timestamp}@example.com`;
  const password = 'Password@123';

  // Helper to upload resume
  async function uploadResume(token, applicantName) {
    const samplePdfPath = path.join(__dirname, `temp_p3_resume_${Date.now()}.pdf`);
    const minimalPdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << >> >> endobj
4 0 obj << /Length 260 >> stream
BT
/F1 12 Tf
72 712 Td
(${applicantName}. Senior Cloud Architect.) Tj
0 -20 Td
(Skills: Java, Spring Boot, MySQL, REST API, Docker, Kubernetes, AWS, React.) Tj
0 -20 Td
(Experience: 6+ years designing resilient cloud architectures.) Tj
0 -20 Td
(Education: Master of Science in Computer Engineering.) Tj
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
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="candidate.pdf"\r\nContent-Type: application/pdf\r\n\r\n`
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
  async function createJD(token, title) {
    const res = await fetch(`${BASE_URL}/job-descriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        jobTitle: title,
        company: 'Apex Enterprise Systems',
        description: 'Seeking Senior Engineer with expertise in Java, Spring Boot, MySQL, and Docker.',
        educationRequirement: 'B.S. or M.S. in Computer Science',
        experienceRequirement: '4+ years development experience',
        responsibilities: 'Build scalable backend services.',
        qualifications: 'Java, Spring Boot, MySQL, REST APIs.'
      })
    });
    const data = await res.json();
    return data.data?.id;
  }

  try {
    // ==================================================================
    // 1. FREE USER SETUP & FEATURE METADATA API
    // ==================================================================
    console.log('----------------------------------------------------------------------');
    console.log('1. FREE USER: Feature Matrix & Basic Analysis Access');
    console.log('----------------------------------------------------------------------');

    const regFreeRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Free Tier User',
        email: freeEmail,
        password: password,
        confirmPassword: password,
        role: 'USER'
      })
    });
    const regFreeData = await regFreeRes.json();
    const freeToken = regFreeData.data.token;
    const freeUserId = regFreeData.data.userId;
    const freeHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${freeToken}`
    };

    // 1a. Test GET /api/subscriptions/features for Free User
    const freeFeaturesRes = await fetch(`${BASE_URL}/subscriptions/features`, { method: 'GET', headers: freeHeaders });
    const freeFeaturesData = await freeFeaturesRes.json();
    assert(freeFeaturesRes.status === 200, 'GET /api/subscriptions/features returned HTTP 200');
    assert(freeFeaturesData.data.planType === 'FREE', 'planType is FREE');
    assert(freeFeaturesData.data.premium === false, 'premium is false for Free user');
    assert(freeFeaturesData.data.features.unlimitedAnalysis === false, 'unlimitedAnalysis is false');
    assert(freeFeaturesData.data.features.detailedPdfReport === false, 'detailedPdfReport is false');
    assert(freeFeaturesData.data.features.detailedAnalysis === false, 'detailedAnalysis is false');
    assert(freeFeaturesData.data.features.aiResumeImprovement === false, 'aiResumeImprovement is false');
    assert(
      freeFeaturesData.data.featureMatrix.aiResumeImprovement.availableInPlan === false &&
      freeFeaturesData.data.featureMatrix.aiResumeImprovement.implemented === false,
      'Future AI feature marked availableInPlan=false, implemented=false for Free user'
    );

    // 1b. Free user performs basic analysis
    const freeResumeId = await uploadResume(freeToken, 'Free Tier User');
    const freeJdId1 = await createJD(freeToken, 'Java Engineer 1');
    const freeJdId2 = await createJD(freeToken, 'Java Engineer 2');
    const freeJdId3 = await createJD(freeToken, 'Java Engineer 3');

    const a1Res = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: freeHeaders,
      body: JSON.stringify({ resumeId: freeResumeId, jobDescriptionId: freeJdId1 })
    });
    const a1Data = await a1Res.json();
    const freeAnalysisId = a1Data.data?.id;
    assert(a1Res.status === 201 && freeAnalysisId, 'Free user basic analysis succeeded (HTTP 201)');

    // 1c. Verify Free user can access basic match metrics, skill gaps, and recommendations
    const metricsRes = await fetch(`${BASE_URL}/analysis/${freeAnalysisId}`, { method: 'GET', headers: freeHeaders });
    const metricsData = await metricsRes.json();
    assert(
      metricsRes.status === 200 && metricsData.data?.matchMetrics?.overallMatch !== undefined,
      'Free user can view basic match metrics'
    );

    const gapsRes = await fetch(`${BASE_URL}/analysis/${freeAnalysisId}/skill-gaps`, { method: 'GET', headers: freeHeaders });
    assert(gapsRes.status === 200, 'Free user can view basic skill gaps');

    const recsRes = await fetch(`${BASE_URL}/analysis/${freeAnalysisId}/recommendations`, { method: 'GET', headers: freeHeaders });
    assert(recsRes.status === 200, 'Free user can view basic recommendations');

    // ==================================================================
    // 2. FREE USER ATTEMPTING PREMIUM FEATURES (MUST BE BLOCKED)
    // ==================================================================
    console.log('\n----------------------------------------------------------------------');
    console.log('2. FREE USER BLOCKED FROM PREMIUM FEATURES (Expected 403 Forbidden)');
    console.log('----------------------------------------------------------------------');

    // 2a. Free user attempts to download Detailed PDF Report
    const pdfFreeRes = await fetch(`${BASE_URL}/analysis/${freeAnalysisId}/pdf`, { method: 'GET', headers: freeHeaders });
    assert(pdfFreeRes.status === 403, `Free user PDF download blocked with HTTP 403 Forbidden (got: ${pdfFreeRes.status})`);
    const pdfFreeData = await pdfFreeRes.json();
    assert(
      pdfFreeData.message === 'This feature requires a Premium subscription.',
      `Accurate error message returned: "${pdfFreeData.message}"`
    );

    // 2b. Free user attempts alias endpoint /api/analysis/{id}/report
    const reportFreeRes = await fetch(`${BASE_URL}/analysis/${freeAnalysisId}/report`, { method: 'GET', headers: freeHeaders });
    assert(reportFreeRes.status === 403, `Free user /report alias blocked with HTTP 403 Forbidden (got: ${reportFreeRes.status})`);

    // ==================================================================
    // 3. ANALYSIS HISTORY RESTRICTION (FREE capped at 3, PREMIUM uncapped)
    // ==================================================================
    console.log('\n----------------------------------------------------------------------');
    console.log('3. ANALYSIS HISTORY RESTRICTION (Free capped to latest 3 records)');
    console.log('----------------------------------------------------------------------');

    // Create analyses #2 and #3 for Free user
    await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: freeHeaders,
      body: JSON.stringify({ resumeId: freeResumeId, jobDescriptionId: freeJdId2 })
    });
    await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: freeHeaders,
      body: JSON.stringify({ resumeId: freeResumeId, jobDescriptionId: freeJdId3 })
    });

    const freeHistoryRes = await fetch(`${BASE_URL}/analysis`, { method: 'GET', headers: freeHeaders });
    const freeHistoryData = await freeHistoryRes.json();
    assert(
      freeHistoryRes.status === 200 && freeHistoryData.data?.length === 3,
      `Free user history correctly returns latest 3 records (got: ${freeHistoryData.data?.length})`
    );

    // ==================================================================
    // 4. PREMIUM USER ACCESS (PDF allowed, full history, feature matrix)
    // ==================================================================
    console.log('\n----------------------------------------------------------------------');
    console.log('4. PREMIUM USER: Access to Detailed PDF Report & Full Features');
    console.log('----------------------------------------------------------------------');

    const regPremRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Premium VIP User',
        email: premEmail,
        password: password,
        confirmPassword: password,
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

    // Safely upgrade to PREMIUM in DB
    console.log(`Upgrading user ID ${premUserId} to ACTIVE PREMIUM in MySQL...`);
    execSync(
      `& "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe" -u root -pTanvi@212323 -e "UPDATE subscriptions SET plan_type = 'PREMIUM', status = 'ACTIVE', end_date = NULL WHERE user_id = ${premUserId};" intelligent_resume_analyzer`,
      { shell: 'powershell.exe' }
    );

    // 4a. Check Premium Feature Matrix
    const premFeaturesRes = await fetch(`${BASE_URL}/subscriptions/features`, { method: 'GET', headers: premHeaders });
    const premFeaturesData = await premFeaturesRes.json();
    assert(premFeaturesData.data.planType === 'PREMIUM', 'Premium user planType is PREMIUM');
    assert(premFeaturesData.data.premium === true, 'premium is true for Premium user');
    assert(premFeaturesData.data.features.unlimitedAnalysis === true, 'unlimitedAnalysis is true for Premium user');
    assert(premFeaturesData.data.features.detailedPdfReport === true, 'detailedPdfReport is true for Premium user');
    assert(premFeaturesData.data.features.detailedAnalysis === true, 'detailedAnalysis is true for Premium user');
    assert(
      premFeaturesData.data.features.aiResumeImprovement === false,
      'aiResumeImprovement feature boolean is false because implemented=false'
    );
    assert(
      premFeaturesData.data.featureMatrix.aiResumeImprovement.availableInPlan === true &&
      premFeaturesData.data.featureMatrix.aiResumeImprovement.implemented === false,
      'Future AI feature distinguishes availableInPlan=true from implemented=false'
    );

    // 4b. Premium user creates 4 analyses and tests history
    const premResumeId = await uploadResume(premToken, 'Premium VIP User');
    const pJd1 = await createJD(premToken, 'Architect 1');
    const pJd2 = await createJD(premToken, 'Architect 2');
    const pJd3 = await createJD(premToken, 'Architect 3');
    const pJd4 = await createJD(premToken, 'Architect 4');

    const pA1 = await (await fetch(`${BASE_URL}/analysis`, { method: 'POST', headers: premHeaders, body: JSON.stringify({ resumeId: premResumeId, jobDescriptionId: pJd1 }) })).json();
    await fetch(`${BASE_URL}/analysis`, { method: 'POST', headers: premHeaders, body: JSON.stringify({ resumeId: premResumeId, jobDescriptionId: pJd2 }) });
    await fetch(`${BASE_URL}/analysis`, { method: 'POST', headers: premHeaders, body: JSON.stringify({ resumeId: premResumeId, jobDescriptionId: pJd3 }) });
    await fetch(`${BASE_URL}/analysis`, { method: 'POST', headers: premHeaders, body: JSON.stringify({ resumeId: premResumeId, jobDescriptionId: pJd4 }) });

    const premAnalysisId = pA1.data?.id;

    // Premium user can access full history (>3 records)
    const premHistoryRes = await fetch(`${BASE_URL}/analysis`, { method: 'GET', headers: premHeaders });
    const premHistoryData = await premHistoryRes.json();
    assert(
      premHistoryData.data?.length === 4,
      `Premium user history returns all 4 records without Free cap (got: ${premHistoryData.data?.length})`
    );

    // 4c. Premium user downloads Detailed PDF Report
    console.log('\n--- Downloading PDF as Premium User ---');
    const pdfPremRes = await fetch(`${BASE_URL}/analysis/${premAnalysisId}/pdf`, { method: 'GET', headers: premHeaders });
    assert(pdfPremRes.status === 200, 'Premium user PDF download succeeded (HTTP 200)');
    const contentType = pdfPremRes.headers.get('content-type');
    assert(contentType && contentType.includes('application/pdf'), `Content-Type is application/pdf (got: ${contentType})`);
    const pdfBuffer = await pdfPremRes.arrayBuffer();
    assert(pdfBuffer.byteLength > 1000, `Valid non-empty PDF binary received (${pdfBuffer.byteLength} bytes)`);

    // ==================================================================
    // 5. SUBSCRIPTION STATUS & EXPIRATION CHECKS (Requirement 10)
    // ==================================================================
    console.log('\n----------------------------------------------------------------------');
    console.log('5. SUBSCRIPTION STATUS & EXPIRATION PROTECTION');
    console.log('----------------------------------------------------------------------');

    // 5a. Test Expired Premium User
    console.log(`Setting user ID ${premUserId} subscription to EXPIRED in MySQL...`);
    execSync(
      `& "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe" -u root -pTanvi@212323 -e "UPDATE subscriptions SET end_date = '2026-01-01 00:00:00' WHERE user_id = ${premUserId};" intelligent_resume_analyzer`,
      { shell: 'powershell.exe' }
    );
    const expiredPdfRes = await fetch(`${BASE_URL}/analysis/${premAnalysisId}/pdf`, { method: 'GET', headers: premHeaders });
    assert(
      expiredPdfRes.status === 403,
      `Expired Premium user blocked from PDF download (HTTP 403 Forbidden, got: ${expiredPdfRes.status})`
    );

    // 5b. Test Cancelled Premium User
    console.log(`Setting user ID ${premUserId} subscription to CANCELLED in MySQL...`);
    execSync(
      `& "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe" -u root -pTanvi@212323 -e "UPDATE subscriptions SET status = 'CANCELLED', end_date = NULL WHERE user_id = ${premUserId};" intelligent_resume_analyzer`,
      { shell: 'powershell.exe' }
    );
    const cancelledPdfRes = await fetch(`${BASE_URL}/analysis/${premAnalysisId}/pdf`, { method: 'GET', headers: premHeaders });
    assert(
      cancelledPdfRes.status === 403,
      `Cancelled Premium user blocked from PDF download (HTTP 403 Forbidden, got: ${cancelledPdfRes.status})`
    );

    // Restore Premium status for remaining checks
    execSync(
      `& "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe" -u root -pTanvi@212323 -e "UPDATE subscriptions SET status = 'ACTIVE', end_date = NULL WHERE user_id = ${premUserId};" intelligent_resume_analyzer`,
      { shell: 'powershell.exe' }
    );

    // ==================================================================
    // 6. SECURITY & OWNERSHIP CHECKS
    // ==================================================================
    console.log('\n----------------------------------------------------------------------');
    console.log('6. SECURITY & OWNERSHIP ENFORCEMENT');
    console.log('----------------------------------------------------------------------');

    // 6a. Unauthenticated access blocked
    const unauthPdfRes = await fetch(`${BASE_URL}/analysis/${premAnalysisId}/pdf`, { method: 'GET' });
    assert(unauthPdfRes.status === 401, 'Unauthenticated PDF download blocked with HTTP 401');

    const unauthFeaturesRes = await fetch(`${BASE_URL}/subscriptions/features`, { method: 'GET' });
    assert(unauthFeaturesRes.status === 401, 'Unauthenticated features endpoint blocked with HTTP 401');

    // 6b. Cross-user access blocked: User C attempting to download Premium User's report
    const regOtherRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Other User',
        email: otherUserEmail,
        password: password,
        confirmPassword: password,
        role: 'USER'
      })
    });
    const regOtherData = await regOtherRes.json();
    const otherToken = regOtherData.data.token;
    const otherUserId = regOtherData.data.userId;
    // Upgrade other user to Premium so they have plan permission, but NOT ownership
    execSync(
      `& "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe" -u root -pTanvi@212323 -e "UPDATE subscriptions SET plan_type = 'PREMIUM', status = 'ACTIVE' WHERE user_id = ${otherUserId};" intelligent_resume_analyzer`,
      { shell: 'powershell.exe' }
    );

    const crossPdfRes = await fetch(`${BASE_URL}/analysis/${premAnalysisId}/pdf`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${otherToken}` }
    });
    assert(
      crossPdfRes.status === 403,
      `Cross-user PDF access blocked with HTTP 403 Forbidden even if caller is Premium (got: ${crossPdfRes.status})`
    );

  } catch (error) {
    console.error('Unexpected test error:', error);
    failedTests++;
  }

  console.log('\n======================================================================');
  console.log(`PHASE 3 TEST RESULTS: ${passedTests} PASSED, ${failedTests} FAILED`);
  console.log('======================================================================');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runPhase3Tests();
