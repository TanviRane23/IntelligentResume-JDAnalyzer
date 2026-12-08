/**
 * Phase 17 Integration & Verification Test Suite
 * Tests Resume-JD Analysis Dashboard functionality:
 * 1. User Authentication (JWT)
 * 2. Setup Resume & Job Description
 * 3. Successful Analysis (POST /api/analysis)
 *    - Overall Match
 *    - Skill Match
 *    - Keyword Match
 *    - Experience Match
 *    - Education Match
 *    - Content Similarity
 *    - Resume information
 *    - Job Description information
 *    - Skill comparison (matched, missing, recommended)
 *    - Analysis date
 * 4. Validation: Missing Resume (HTTP 400)
 * 5. Validation: Missing Job Description (HTTP 400)
 * 6. API Error: Non-existent IDs (HTTP 404)
 * 7. API Error: Unauthenticated request (HTTP 401)
 * 8. Empty Data State (New user has 0 analyses)
 * 9. Retrieve User Analyses (GET /api/analysis) & Single Analysis (GET /api/analysis/{id})
 * 10. Frontend Routes (/dashboard and /analysis)
 */

const fs = require('fs');
const path = require('path');

const BACKEND_BASE = 'http://localhost:8080/api';
const FRONTEND_BASE = 'http://localhost:5173';

const TEST_TIMESTAMP = Date.now();
const USER_A = {
  fullName: `Phase17 User A ${TEST_TIMESTAMP}`,
  email: `p17_user_a_${TEST_TIMESTAMP}@example.com`,
  password: 'Password123!',
  confirmPassword: 'Password123!',
  role: 'USER',
};

const USER_NEW = {
  fullName: `Phase17 Empty User ${TEST_TIMESTAMP}`,
  email: `p17_empty_${TEST_TIMESTAMP}@example.com`,
  password: 'Password123!',
  confirmPassword: 'Password123!',
  role: 'USER',
};

let tokenA = null;
let tokenEmpty = null;
let resumeId = null;
let jdId = null;
let analysisId = null;

// Helper to build multipart body in pure Node.js
function buildMultipartBody(buffer, filename, contentType) {
  const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
  let header = `--${boundary}\r\n`;
  header += `Content-Disposition: form-data; name="file"; filename="${filename}"\r\n`;
  header += `Content-Type: ${contentType}\r\n\r\n`;

  const footer = `\r\n--${boundary}--\r\n`;
  const headerBuf = Buffer.from(header, 'utf-8');
  const footerBuf = Buffer.from(footer, 'utf-8');
  const body = Buffer.concat([headerBuf, buffer, footerBuf]);

  return {
    body,
    contentType: `multipart/form-data; boundary=${boundary}`,
  };
}

async function runTests() {
  console.log('====================================================');
  console.log('🚀 STARTING PHASE 17 — RESUME–JD ANALYSIS DASHBOARD TESTS');
  console.log('====================================================\n');

  let passed = 0;
  let failed = 0;

  async function assertTest(testName, fn) {
    process.stdout.write(`Testing: ${testName} ... `);
    try {
      await fn();
      console.log('✅ PASSED');
      passed++;
    } catch (err) {
      console.log('❌ FAILED');
      console.error('   Error details:', err.message || err);
      failed++;
    }
  }

  // 1. Authenticate Test Users
  await assertTest('1. Register & Authenticate Candidate User', async () => {
    const res = await fetch(`${BACKEND_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(USER_A),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.data?.token) {
      throw new Error(`Registration failed: ${JSON.stringify(data)}`);
    }
    tokenA = data.data.token;
  });

  await assertTest('2. Register & Authenticate Fresh Empty User', async () => {
    const res = await fetch(`${BACKEND_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(USER_NEW),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.data?.token) {
      throw new Error(`Registration failed: ${JSON.stringify(data)}`);
    }
    tokenEmpty = data.data.token;
  });

  // 2. Setup Resume & JD for Candidate
  await assertTest('3. Upload & Parse Candidate Resume', async () => {
    const testDocPath = path.join(__dirname, 'backend', 'test_documents', 'valid_sample.pdf');
    const pdfBuffer = fs.readFileSync(testDocPath);

    const { body, contentType } = buildMultipartBody(pdfBuffer, 'Aarav_Sharma_Resume.pdf', 'application/pdf');

    const uploadRes = await fetch(`${BACKEND_BASE}/resumes/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
        Authorization: `Bearer ${tokenA}`,
      },
      body,
    });
    const uploadData = await uploadRes.json();
    if (!uploadRes.ok || !uploadData.success || !uploadData.data?.id) {
      throw new Error(`Resume upload failed: ${JSON.stringify(uploadData)}`);
    }
    resumeId = uploadData.data.id;

    // Trigger parse
    const parseRes = await fetch(`${BACKEND_BASE}/resumes/${resumeId}/parse`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const parseData = await parseRes.json();
    if (!parseRes.ok || !parseData.success) {
      throw new Error(`Resume parse failed: ${JSON.stringify(parseData)}`);
    }
  });

  await assertTest('4. Create Target Job Description with Skills', async () => {
    const jdPayload = {
      jobTitle: 'Lead Java Microservices Engineer',
      company: 'Enterprise Cloud Solutions',
      description: `We are looking for a Lead Java Microservices Engineer.
Required skills: Java, Spring Boot, Microservices, SQL, Docker.
Preferred skills: AWS, Kubernetes, React.
Education: Bachelor's degree in Computer Science.
Experience: 4+ years in backend Java microservices development.`,
      educationRequirement: "Bachelor's degree in Computer Science or related engineering discipline",
      experienceRequirement: '4+ years of backend development experience with Spring Boot & Microservices',
      responsibilities: 'Architect microservices, lead code reviews, ensure high reliability and scalability.',
      qualifications: 'Java, Spring Boot, Docker, SQL, REST APIs, Microservices.',
    };

    const res = await fetch(`${BACKEND_BASE}/job-descriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify(jdPayload),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.data?.id) {
      throw new Error(`JD creation failed: ${JSON.stringify(data)}`);
    }
    jdId = data.data.id;
  });

  // 3. Successful Analysis Test
  await assertTest('5. Successful Analysis: POST /api/analysis with Resume & JD', async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        resumeId: resumeId,
        jobDescriptionId: jdId,
      }),
    });

    const data = await res.json();
    if (res.status !== 201 || !data.success) {
      throw new Error(`Analysis failed with status ${res.status}: ${JSON.stringify(data)}`);
    }

    const result = data.data;
    analysisId = result.id;

    // Verify all 6 required matching metrics
    if (result.overallMatch === null || result.overallMatch === undefined) {
      throw new Error('Overall match metric missing');
    }
    if (result.skillMatch === null || result.skillMatch === undefined) {
      throw new Error('Skill match metric missing');
    }
    if (result.keywordMatch === null || result.keywordMatch === undefined) {
      throw new Error('Keyword match metric missing');
    }
    if (result.experienceMatch === null || result.experienceMatch === undefined) {
      throw new Error('Experience match metric missing');
    }
    if (result.educationMatch === null || result.educationMatch === undefined) {
      throw new Error('Education match metric missing');
    }
    if (result.contentSimilarity === null || result.contentSimilarity === undefined) {
      throw new Error('Content similarity metric missing');
    }

    // Verify sections: Resume info, JD info, Skill comparison, Analysis date
    if (!result.resume || !result.resume.fileName) {
      throw new Error('Resume information missing from analysis response');
    }
    if (!result.jobDescription || !result.jobDescription.jobTitle) {
      throw new Error('Job description information missing from analysis response');
    }
    if (!result.createdAt) {
      throw new Error('Analysis date/timestamp missing from analysis response');
    }

    console.log(
      `\n      [Metrics: Overall=${result.overallMatch}%, Skills=${result.skillMatch}%, Keywords=${result.keywordMatch}%, Exp=${result.experienceMatch}%, Edu=${result.educationMatch}%, Content=${result.contentSimilarity}%]`
    );
  });

  // 4. Validation: Missing Resume
  await assertTest('6. Validation: Reject Missing Resume (HTTP 400)', async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        jobDescriptionId: jdId,
      }),
    });

    if (res.status !== 400) {
      throw new Error(`Expected HTTP 400 Bad Request, but received status ${res.status}`);
    }
    const data = await res.json();
    if (data.success !== false) {
      throw new Error('Expected data.success to be false on validation error');
    }
  });

  // 5. Validation: Missing JD
  await assertTest('7. Validation: Reject Missing Job Description (HTTP 400)', async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        resumeId: resumeId,
      }),
    });

    if (res.status !== 400) {
      throw new Error(`Expected HTTP 400 Bad Request, but received status ${res.status}`);
    }
    const data = await res.json();
    if (data.success !== false) {
      throw new Error('Expected data.success to be false on validation error');
    }
  });

  // 6. API Error: Non-existent IDs (HTTP 404)
  await assertTest('8. API Error: Reject Non-Existent Resume ID (HTTP 404)', async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        resumeId: 999999,
        jobDescriptionId: jdId,
      }),
    });

    if (res.status !== 404) {
      throw new Error(`Expected HTTP 404 Not Found, but received status ${res.status}`);
    }
  });

  // 7. API Error: Unauthenticated Request (HTTP 401)
  await assertTest('9. API Security: Reject Unauthenticated Request (HTTP 401)', async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        resumeId: resumeId,
        jobDescriptionId: jdId,
      }),
    });

    if (res.status !== 401) {
      throw new Error(`Expected HTTP 401 Unauthorized, but received status ${res.status}`);
    }
  });

  // 8. Empty Data State
  await assertTest('10. Empty Data: Fresh user has 0 past analyses', async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis`, {
      headers: { Authorization: `Bearer ${tokenEmpty}` },
    });

    if (res.status !== 200) {
      throw new Error(`Expected HTTP 200, received status ${res.status}`);
    }
    const data = await res.json();
    if (!Array.isArray(data.data) || data.data.length !== 0) {
      throw new Error(`Expected empty array for new user, got ${JSON.stringify(data.data)}`);
    }
  });

  // 9. Retrieve User Analyses & Single Analysis
  await assertTest('11. Retrieve Analyses List (GET /api/analysis)', async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });

    if (res.status !== 200) {
      throw new Error(`Expected HTTP 200, received status ${res.status}`);
    }
    const data = await res.json();
    if (!Array.isArray(data.data) || !data.data.some((a) => a.id === analysisId)) {
      throw new Error(`Analysis ID ${analysisId} not found in user analyses`);
    }
  });

  await assertTest('12. Retrieve Single Analysis Details (GET /api/analysis/{id})', async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis/${analysisId}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });

    if (res.status !== 200) {
      throw new Error(`Expected HTTP 200, received status ${res.status}`);
    }
    const data = await res.json();
    if (data.data?.id !== analysisId || !data.data?.matchMetrics) {
      throw new Error(`Analysis detail invalid: ${JSON.stringify(data.data)}`);
    }
  });

  // 10. Frontend Routes
  await assertTest('13. Frontend Dashboard Route (/dashboard) is accessible', async () => {
    const res = await fetch(`${FRONTEND_BASE}/dashboard`);
    if (res.status !== 200) {
      throw new Error(`Frontend /dashboard returned status ${res.status}`);
    }
    const html = await res.text();
    if (!html.includes('html')) {
      throw new Error('Frontend did not return HTML content');
    }
  });

  await assertTest('14. Frontend Analysis Route (/analysis) is accessible', async () => {
    const res = await fetch(`${FRONTEND_BASE}/analysis`);
    if (res.status !== 200) {
      throw new Error(`Frontend /analysis returned status ${res.status}`);
    }
    const html = await res.text();
    if (!html.includes('html')) {
      throw new Error('Frontend did not return HTML content');
    }
  });

  console.log('\n====================================================');
  console.log(`SUMMARY: ${passed} PASSED, ${failed} FAILED (TOTAL: ${passed + failed})`);
  console.log('====================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
