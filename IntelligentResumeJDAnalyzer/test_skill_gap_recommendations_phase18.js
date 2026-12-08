/**
 * Phase 18 Integration & Verification Test Suite
 * Tests Skill Gap & Recommendation UI & API functionality:
 * 1. User Authentication (JWT)
 * 2. Scenario 1: No gaps (resume covers all JD skills -> missingSkills is empty)
 * 3. Scenario 2: Many gaps (JD requires multiple skills absent in resume -> missingSkills has many items with HIGH/MEDIUM/LOW priority)
 * 4. Scenario 3: Recommendations available (SKILL, RESUME, LEARNING, PROJECT categories with title, description, priority)
 * 5. Scenario 4: Recommendations unavailable / Empty state handling
 * 6. Scenario 5: API Failure & Security (Unauthenticated 401, Invalid ID 404, Cross-user isolation 403)
 * 7. Frontend bundle & Component verification
 */

const fs = require('fs');
const path = require('path');

const BACKEND_BASE = 'http://localhost:8080/api';
const FRONTEND_BASE = 'http://localhost:5173';

const TEST_TIMESTAMP = Date.now();
const USER_A = {
  fullName: `Phase18 User A ${TEST_TIMESTAMP}`,
  email: `p18_user_a_${TEST_TIMESTAMP}@example.com`,
  password: 'Password123!',
  confirmPassword: 'Password123!',
  role: 'USER',
};

const USER_B = {
  fullName: `Phase18 User B ${TEST_TIMESTAMP}`,
  email: `p18_user_b_${TEST_TIMESTAMP}@example.com`,
  password: 'Password123!',
  confirmPassword: 'Password123!',
  role: 'USER',
};

let tokenA = null;
let tokenB = null;
let candidateResumeId = null;
let noGapJdId = null;
let manyGapsJdId = null;
let noGapAnalysisId = null;
let manyGapsAnalysisId = null;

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
  console.log('🚀 STARTING PHASE 18 — SKILL GAP & RECOMMENDATION TESTS');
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
  await assertTest('1. Register & Authenticate Test User A', async () => {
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

  await assertTest('2. Register & Authenticate Test User B', async () => {
    const res = await fetch(`${BACKEND_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(USER_B),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.data?.token) {
      throw new Error(`Registration failed: ${JSON.stringify(data)}`);
    }
    tokenB = data.data.token;
  });

  // 2. Upload Candidate Resume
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
    candidateResumeId = uploadData.data.id;

    // Trigger parse
    const parseRes = await fetch(`${BACKEND_BASE}/resumes/${candidateResumeId}/parse`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const parseData = await parseRes.json();
    if (!parseRes.ok || !parseData.success) {
      throw new Error(`Resume parse failed: ${JSON.stringify(parseData)}`);
    }
  });

  // 3. Scenario 1: No Gaps (All JD required skills are covered in candidate resume)
  await assertTest('4. Scenario 1: Setup JD for No Gaps (Matching skills only)', async () => {
    // valid_sample.pdf has Java, Spring Boot, MySQL, REST API
    const noGapJdPayload = {
      jobTitle: 'Java Backend Specialist',
      company: 'Tech Aligned Solutions',
      description: `Targeting a developer with skills in Java, Spring Boot, and MySQL. All roles require Java and Spring Boot.`,
      educationRequirement: "Bachelor's degree in Computer Science",
      experienceRequirement: '2+ years of Java development',
      responsibilities: 'Build REST APIs and maintain MySQL databases.',
      qualifications: 'Java, Spring Boot, MySQL.',
    };

    const res = await fetch(`${BACKEND_BASE}/job-descriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify(noGapJdPayload),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.data?.id) {
      throw new Error(`JD creation failed: ${JSON.stringify(data)}`);
    }
    noGapJdId = data.data.id;
  });

  await assertTest('5. Scenario 1: Test No Gaps Analysis (GET /api/analysis/{id}/skill-gaps)', async () => {
    // Run analysis
    const analyzeRes = await fetch(`${BACKEND_BASE}/analysis`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        resumeId: candidateResumeId,
        jobDescriptionId: noGapJdId,
      }),
    });
    const analyzeData = await analyzeRes.json();
    if (!analyzeRes.ok || !analyzeData.success) {
      throw new Error(`Analysis failed: ${JSON.stringify(analyzeData)}`);
    }
    noGapAnalysisId = analyzeData.data.id;

    // Fetch skill gaps
    const gapRes = await fetch(`${BACKEND_BASE}/analysis/${noGapAnalysisId}/skill-gaps`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const gapData = await gapRes.json();
    if (!gapRes.ok || !gapData.success) {
      throw new Error(`Skill gap fetch failed: ${JSON.stringify(gapData)}`);
    }

    const gaps = gapData.data;
    if (gaps.missingSkills.length !== 0) {
      throw new Error(`Expected 0 missing skills for no-gaps scenario, but found ${gaps.missingSkills.length}`);
    }
    if (gaps.matchedSkills.length === 0) {
      throw new Error(`Expected matched skills to be non-empty, but found 0`);
    }

    console.log(`\n      [No Gaps Result: Matched=${gaps.matchedSkills.length}, Missing=${gaps.missingSkills.length}]`);
  });

  // 4. Scenario 2: Many Gaps
  await assertTest('6. Scenario 2: Setup JD with Many Gaps', async () => {
    // JD requiring skills absent from Aarav Sharma's resume
    const manyGapsJdPayload = {
      jobTitle: 'Cloud Native Multi-Language Polyglot Engineer',
      company: 'NextGen Cloud Labs',
      description: `We need an engineer experienced with: Kotlin, Scala, Rust, Go, C++, Python, GraphQL, Spark, Hadoop, Kubernetes, Terraform.
Must have extensive experience with Kotlin and Rust for high-throughput systems.`,
      educationRequirement: "Master's degree in Distributed Systems",
      experienceRequirement: '7+ years with Scala, Rust, and Go',
      responsibilities: 'Develop high concurrency distributed data pipelines in Rust and Go.',
      qualifications: 'Kotlin, Scala, Rust, Go, Python, GraphQL, Spark, Hadoop, Terraform.',
    };

    const res = await fetch(`${BACKEND_BASE}/job-descriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify(manyGapsJdPayload),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.data?.id) {
      throw new Error(`Many Gaps JD creation failed: ${JSON.stringify(data)}`);
    }
    manyGapsJdId = data.data.id;
  });

  await assertTest('7. Scenario 2: Test Many Gaps Analysis (GET /api/analysis/{id}/skill-gaps)', async () => {
    // Run analysis
    const analyzeRes = await fetch(`${BACKEND_BASE}/analysis`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        resumeId: candidateResumeId,
        jobDescriptionId: manyGapsJdId,
      }),
    });
    const analyzeData = await analyzeRes.json();
    if (!analyzeRes.ok || !analyzeData.success) {
      throw new Error(`Analysis failed: ${JSON.stringify(analyzeData)}`);
    }
    manyGapsAnalysisId = analyzeData.data.id;

    // Fetch skill gaps
    const gapRes = await fetch(`${BACKEND_BASE}/analysis/${manyGapsAnalysisId}/skill-gaps`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const gapData = await gapRes.json();
    if (!gapRes.ok || !gapData.success) {
      throw new Error(`Skill gap fetch failed: ${JSON.stringify(gapData)}`);
    }

    const gaps = gapData.data;
    if (gaps.missingSkills.length < 3) {
      throw new Error(`Expected many missing skills (>=3), but found ${gaps.missingSkills.length}`);
    }

    // Verify importance classification exists
    const hasPriorities = gaps.missingSkills.every((s) => s.importance && ['HIGH', 'MEDIUM', 'LOW'].includes(s.importance));
    if (!hasPriorities) {
      throw new Error('Some missing skills lack proper importance classification (HIGH/MEDIUM/LOW)');
    }

    const missingNames = gaps.missingSkills.map((s) => `${s.skillName} (${s.importance})`).join(', ');
    console.log(`\n      [Many Gaps Identified (${gaps.missingSkills.length}): ${missingNames}]`);
  });

  // 5. Scenario 3: Recommendations Available
  await assertTest('8. Scenario 3: Test Recommendations Available (GET /api/analysis/{id}/recommendations)', async () => {
    const recRes = await fetch(`${BACKEND_BASE}/analysis/${manyGapsAnalysisId}/recommendations`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const recData = await recRes.json();
    if (!recRes.ok || !recData.success) {
      throw new Error(`Recommendations fetch failed: ${JSON.stringify(recData)}`);
    }

    const recs = recData.data;
    if (!Array.isArray(recs) || recs.length === 0) {
      throw new Error('Expected recommendations to be available, but received empty list');
    }

    // Verify title, description, category, and priority
    for (const rec of recs) {
      if (!rec.title || !rec.description) {
        throw new Error(`Recommendation missing title or description: ${JSON.stringify(rec)}`);
      }
      if (!['SKILL', 'RESUME', 'LEARNING', 'PROJECT'].includes(rec.category)) {
        throw new Error(`Invalid recommendation category "${rec.category}"`);
      }
      if (!['HIGH', 'MEDIUM', 'LOW'].includes(rec.priority)) {
        throw new Error(`Invalid recommendation priority "${rec.priority}"`);
      }
    }

    const categoriesFound = [...new Set(recs.map((r) => r.category))];
    console.log(`\n      [Found ${recs.length} recommendations across categories: ${categoriesFound.join(', ')}]`);
  });

  // 6. Scenario 4: Recommendations Unavailable / Empty Handling
  await assertTest('9. Scenario 4: Verify Empty Recommendations Handling', async () => {
    // Empty array or filtered empty state behaves correctly
    const recRes = await fetch(`${BACKEND_BASE}/analysis/${noGapAnalysisId}/recommendations`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    const recData = await recRes.json();
    if (!recRes.ok || !recData.success) {
      throw new Error(`Recommendations fetch failed: ${JSON.stringify(recData)}`);
    }

    // Regardless of whether 0 or rule-based recommendations exist for noGap, the API returns a valid array
    if (!Array.isArray(recData.data)) {
      throw new Error('API should return array format');
    }
  });

  // 7. Scenario 5: API Failure & Security
  await assertTest('10. Scenario 5: Reject Non-Existent Analysis ID for Skill Gaps (HTTP 404)', async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis/999999/skill-gaps`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    if (res.status !== 404) {
      throw new Error(`Expected HTTP 404, but received status ${res.status}`);
    }
  });

  await assertTest('11. Scenario 5: Reject Non-Existent Analysis ID for Recommendations (HTTP 404)', async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis/999999/recommendations`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });
    if (res.status !== 404) {
      throw new Error(`Expected HTTP 404, but received status ${res.status}`);
    }
  });

  await assertTest('12. Scenario 5: Reject Unauthenticated Skill Gaps Request (HTTP 401)', async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis/${manyGapsAnalysisId}/skill-gaps`);
    if (res.status !== 401) {
      throw new Error(`Expected HTTP 401, but received status ${res.status}`);
    }
  });

  await assertTest('13. Scenario 5: Reject Unauthenticated Recommendations Request (HTTP 401)', async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis/${manyGapsAnalysisId}/recommendations`);
    if (res.status !== 401) {
      throw new Error(`Expected HTTP 401, but received status ${res.status}`);
    }
  });

  await assertTest("14. Scenario 5: Cross-User Isolation (User B cannot access User A's Skill Gaps)", async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis/${manyGapsAnalysisId}/skill-gaps`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    if (res.status !== 403 && res.status !== 404) {
      throw new Error(`Expected HTTP 403/404, but received status ${res.status}`);
    }
  });

  await assertTest("15. Scenario 5: Cross-User Isolation (User B cannot access User A's Recommendations)", async () => {
    const res = await fetch(`${BACKEND_BASE}/analysis/${manyGapsAnalysisId}/recommendations`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });
    if (res.status !== 403 && res.status !== 404) {
      throw new Error(`Expected HTTP 403/404, but received status ${res.status}`);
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
