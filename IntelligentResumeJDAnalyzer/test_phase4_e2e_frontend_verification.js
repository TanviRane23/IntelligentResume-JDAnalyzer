// test_phase4_e2e_frontend_verification.js
// Comprehensive End-to-End Verification for Phase 4: Frontend Free/Premium Subscription UI

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BASE_URL = 'http://localhost:8080/api';
const FRONTEND_URL = 'http://localhost:5173';

async function runPhase4E2ETests() {
  console.log('======================================================================');
  console.log('PHASE 4: FRONTEND SUBSCRIPTION UI & INTEGRATION E2E TEST SUITE');
  console.log('======================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${message}`);
      failed++;
    }
  }

  const timestamp = Date.now();
  const freeEmail = `p4_user_${timestamp}@example.com`;
  const password = 'Password@123';

  // Helper to upload resume
  async function uploadResume(token, applicantName) {
    const samplePdfPath = path.join(__dirname, `temp_p4_resume_${Date.now()}.pdf`);
    const minimalPdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << >> >> endobj
4 0 obj << /Length 260 >> stream
BT
/F1 12 Tf
72 712 Td
(${applicantName}. Lead Systems Architect.) Tj
0 -20 Td
(Skills: Java, Spring Boot, MySQL, REST API, Docker, Kubernetes, React.) Tj
0 -20 Td
(Experience: 5+ years designing cloud microservices.) Tj
0 -20 Td
(Education: Bachelor of Technology in Computer Science.) Tj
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
      `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="p4_candidate.pdf"\r\nContent-Type: application/pdf\r\n\r\n`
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
        company: 'Cloud Innovations Ltd',
        description: 'Looking for a Senior Java Developer with Spring Boot, MySQL, and Docker.',
        educationRequirement: 'B.Tech or M.Tech',
        experienceRequirement: '4+ years development experience',
        responsibilities: 'Build high-performance REST APIs.',
        qualifications: 'Java, Spring Boot, MySQL.'
      })
    });
    const data = await res.json();
    return data.data?.id;
  }

  try {
    // ------------------------------------------------------------------
    // STEP 1: FREE USER REGISTRATION & INITIAL SUBSCRIPTION STATE
    // ------------------------------------------------------------------
    console.log('------------------------------------------------------------------');
    console.log('1. FREE User Registration & Subscription State Contract');
    console.log('------------------------------------------------------------------');

    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Tanvi Phase4',
        email: freeEmail,
        password: password,
        confirmPassword: password,
        role: 'USER'
      })
    });
    const regData = await regRes.json();
    assert(regRes.status === 201 && regData.success, 'Registration succeeded (HTTP 201)');
    const token = regData.data.token;
    const userId = regData.data.userId;
    const authHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };

    // Verify GET /subscriptions/me returns FREE defaults
    const subRes = await fetch(`${BASE_URL}/subscriptions/me`, { method: 'GET', headers: authHeaders });
    const subData = await subRes.json();
    assert(subRes.status === 200, 'GET /subscriptions/me returned 200 OK');
    assert(subData.data.planType === 'FREE', 'planType is FREE');
    assert(subData.data.price === 0, 'Price is ₹0');
    assert(subData.data.monthlyLimit === 3, 'Monthly quota limit is 3');
    assert(subData.data.analysesUsedThisMonth === 0, 'analysesUsedThisMonth is 0');
    assert(subData.data.analysesRemaining === 3, 'analysesRemaining is 3');
    assert(subData.data.unlimitedAnalyses === false, 'unlimitedAnalyses is false');

    // ------------------------------------------------------------------
    // STEP 2: FEATURE MATRIX & COMING SOON VALIDATION
    // ------------------------------------------------------------------
    console.log('\n------------------------------------------------------------------');
    console.log('2. Feature Matrix: Locked Features & Coming Soon AI Features');
    console.log('------------------------------------------------------------------');

    const featRes = await fetch(`${BASE_URL}/subscriptions/features`, { method: 'GET', headers: authHeaders });
    const featData = await featRes.json();
    assert(featRes.status === 200, 'GET /subscriptions/features returned 200 OK');
    assert(featData.data.features.detailedPdfReport === false, 'detailedPdfReport is false for Free user');
    assert(featData.data.features.unlimitedAnalysis === false, 'unlimitedAnalysis is false for Free user');
    
    // Check future AI features: implemented=false
    const aiMatrix = featData.data.featureMatrix;
    assert(aiMatrix.aiResumeImprovement.implemented === false, 'aiResumeImprovement implemented=false (Coming Soon)');
    assert(aiMatrix.resumeTailoring.implemented === false, 'resumeTailoring implemented=false (Coming Soon)');
    assert(aiMatrix.coverLetterGenerator.implemented === false, 'coverLetterGenerator implemented=false (Coming Soon)');
    assert(aiMatrix.interviewQuestionGenerator.implemented === false, 'interviewQuestionGenerator implemented=false (Coming Soon)');

    // ------------------------------------------------------------------
    // STEP 3: RESUME UPLOAD, AUTOMATIC PARSING, AND JD CREATION
    // ------------------------------------------------------------------
    console.log('\n------------------------------------------------------------------');
    console.log('3. Resume Upload, Automatic Parsing & JD Creation');
    console.log('------------------------------------------------------------------');

    const resumeId = await uploadResume(token, 'Tanvi Phase4');
    assert(resumeId !== undefined, `Resume uploaded and auto-parsed (ID: ${resumeId})`);

    const jd1 = await createJD(token, 'Software Engineer 1');
    const jd2 = await createJD(token, 'Software Engineer 2');
    const jd3 = await createJD(token, 'Software Engineer 3');
    const jd4 = await createJD(token, 'Software Engineer 4');
    assert(jd1 && jd2 && jd3 && jd4, 'All 4 Job Descriptions created successfully');

    // ------------------------------------------------------------------
    // STEP 4: FREE ANALYSES (1st, 2nd, 3rd) & REAL-TIME QUOTA TRACKING
    // ------------------------------------------------------------------
    console.log('\n------------------------------------------------------------------');
    console.log('4. Free Analysis Quota Consumption (1/3 -> 2/3 -> 3/3 -> 0 Remaining)');
    console.log('------------------------------------------------------------------');

    // Analysis 1
    const a1 = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ resumeId, jobDescriptionId: jd1 })
    });
    const a1Data = await a1.json();
    assert(a1.status === 201 && a1Data.success, 'Analysis 1 succeeded (HTTP 201)');
    const a1Id = a1Data.data.id;

    let subCheck = await (await fetch(`${BASE_URL}/subscriptions/me`, { headers: authHeaders })).json();
    assert(subCheck.data.analysesUsedThisMonth === 1, 'analysesUsedThisMonth is 1');
    assert(subCheck.data.analysesRemaining === 2, 'analysesRemaining is 2');

    // Verify FREE user attempt to download PDF is blocked with HTTP 403
    const pdfFreeRes = await fetch(`${BASE_URL}/analysis/${a1Id}/pdf`, { method: 'GET', headers: authHeaders });
    assert(pdfFreeRes.status === 403, 'FREE user PDF download blocked with HTTP 403 Forbidden');
    const pdfFreeJson = await pdfFreeRes.json();
    assert(pdfFreeJson.message === 'This feature requires a Premium subscription.', 'Accurate 403 error message received');

    // Analysis 2
    const a2 = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ resumeId, jobDescriptionId: jd2 })
    });
    assert(a2.status === 201, 'Analysis 2 succeeded (HTTP 201)');

    subCheck = await (await fetch(`${BASE_URL}/subscriptions/me`, { headers: authHeaders })).json();
    assert(subCheck.data.analysesUsedThisMonth === 2, 'analysesUsedThisMonth is 2');
    assert(subCheck.data.analysesRemaining === 1, 'analysesRemaining is 1');

    // Analysis 3
    const a3 = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ resumeId, jobDescriptionId: jd3 })
    });
    assert(a3.status === 201, 'Analysis 3 succeeded (HTTP 201)');

    subCheck = await (await fetch(`${BASE_URL}/subscriptions/me`, { headers: authHeaders })).json();
    assert(subCheck.data.analysesUsedThisMonth === 3, 'analysesUsedThisMonth is 3');
    assert(subCheck.data.analysesRemaining === 0, 'analysesRemaining is 0 (Quota reached)');

    // ------------------------------------------------------------------
    // STEP 5: QUOTA EXHAUSTION (4th Analysis Blocked with HTTP 403)
    // ------------------------------------------------------------------
    console.log('\n------------------------------------------------------------------');
    console.log('5. Free Quota Exhaustion Enforcement (4th Analysis Blocked)');
    console.log('------------------------------------------------------------------');

    const a4 = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ resumeId, jobDescriptionId: jd4 })
    });
    assert(a4.status === 403, `4th analysis blocked with HTTP 403 Forbidden (got: ${a4.status})`);
    const a4Data = await a4.json();
    assert(
      a4Data.message === 'Free plan monthly analysis limit reached. Upgrade to Premium for unlimited analyses.',
      'Accurate quota exhaustion message returned'
    );

    // ------------------------------------------------------------------
    // STEP 6: HISTORY UX RESTRICTION FOR FREE USER (Latest 3 records)
    // ------------------------------------------------------------------
    console.log('\n------------------------------------------------------------------');
    console.log('6. Analysis History Capped to Latest 3 Records for Free User');
    console.log('------------------------------------------------------------------');

    const histFreeRes = await fetch(`${BASE_URL}/analysis`, { headers: authHeaders });
    const histFreeData = await histFreeRes.json();
    assert(histFreeData.data.length === 3, `Free user history capped to 3 records (got: ${histFreeData.data.length})`);

    // ------------------------------------------------------------------
    // STEP 7: PREMIUM UPGRADE & UNRESTRICTED ACCESS (Database Safe Upgrade)
    // ------------------------------------------------------------------
    console.log('\n------------------------------------------------------------------');
    console.log('7. Upgrade to PREMIUM in Database: Unlimited Analyses & PDF Reports');
    console.log('------------------------------------------------------------------');

    console.log(`Upgrading user ${userId} to ACTIVE PREMIUM in MySQL...`);
    execSync(
      `& "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe" -u root -pTanvi@212323 -e "UPDATE subscriptions SET plan_type = 'PREMIUM', status = 'ACTIVE', end_date = '2026-12-31 23:59:59' WHERE user_id = ${userId};" intelligent_resume_analyzer`,
      { shell: 'powershell.exe' }
    );

    const premSubRes = await fetch(`${BASE_URL}/subscriptions/me`, { headers: authHeaders });
    const premSubData = await premSubRes.json();
    assert(premSubData.data.planType === 'PREMIUM', 'planType is PREMIUM');
    assert(premSubData.data.unlimitedAnalyses === true, 'unlimitedAnalyses is true');
    assert(premSubData.data.monthlyLimit === null, 'monthlyLimit is null for Premium');
    assert(premSubData.data.analysesRemaining === null, 'analysesRemaining is null for Premium');
    assert(premSubData.data.endDate !== null, `endDate is populated: ${premSubData.data.endDate}`);

    // Premium features endpoint
    const premFeatRes = await fetch(`${BASE_URL}/subscriptions/features`, { headers: authHeaders });
    const premFeatData = await premFeatRes.json();
    assert(premFeatData.data.premium === true, 'premium is true');
    assert(premFeatData.data.features.detailedPdfReport === true, 'detailedPdfReport is true');
    assert(premFeatData.data.features.unlimitedAnalysis === true, 'unlimitedAnalysis is true');
    assert(premFeatData.data.features.aiResumeImprovement === false, 'aiResumeImprovement remains false because implemented=false');

    // Run 4th and 5th analysis as Premium (previously blocked 4th)
    const a4Prem = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: authHeaders,
      body: JSON.stringify({ resumeId, jobDescriptionId: jd4 })
    });
    const a4PremData = await a4Prem.json();
    assert(a4Prem.status === 201 && a4PremData.success, 'Premium 4th analysis allowed successfully (HTTP 201)');

    // PDF Download as Premium
    const pdfPremRes = await fetch(`${BASE_URL}/analysis/${a1Id}/pdf`, { method: 'GET', headers: authHeaders });
    assert(pdfPremRes.status === 200, 'Premium user PDF download succeeded (HTTP 200)');
    const pdfBuffer = await pdfPremRes.arrayBuffer();
    assert(pdfBuffer.byteLength > 1000, `Valid PDF binary received (${pdfBuffer.byteLength} bytes)`);

    // Complete history for Premium
    const histPremRes = await fetch(`${BASE_URL}/analysis`, { headers: authHeaders });
    const histPremData = await histPremRes.json();
    assert(histPremData.data.length === 4, `Premium user sees all 4 history records (got: ${histPremData.data.length})`);

    // ------------------------------------------------------------------
    // STEP 8: FRONTEND FILES & ROUTING INTEGRITY VERIFICATION
    // ------------------------------------------------------------------
    console.log('\n------------------------------------------------------------------');
    console.log('8. Frontend Files & Routing Integrity');
    console.log('------------------------------------------------------------------');

    const pricingFile = fs.readFileSync(path.join(__dirname, 'frontend/src/pages/PricingPage.jsx'), 'utf8');
    assert(pricingFile.includes('Payment integration will be available in the next step'), 'PricingPage contains payment integration modal notice');
    assert(pricingFile.includes('₹') && pricingFile.includes('pricing-amount">0</span>'), 'PricingPage displays ₹0 for Free');
    assert(pricingFile.includes('pricing-amount">199</span>'), 'PricingPage displays ₹199 for Premium');
    assert(pricingFile.includes('Coming Soon'), 'PricingPage displays Coming Soon for future AI features');

    const planBadgeFile = fs.readFileSync(path.join(__dirname, 'frontend/src/components/PlanBadge.jsx'), 'utf8');
    assert(planBadgeFile.includes('👑 PREMIUM'), 'PlanBadge supports 👑 PREMIUM');
    assert(planBadgeFile.includes('FREE'), 'PlanBadge supports FREE');

    const appRoutesFile = fs.readFileSync(path.join(__dirname, 'frontend/src/routes/AppRoutes.jsx'), 'utf8');
    assert(appRoutesFile.includes('/pricing'), 'AppRoutes registers /pricing route');

    console.log('\n======================================================================');
    console.log(`PHASE 4 E2E TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('======================================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  }
}

runPhase4E2ETests();
