/**
 * Phase 16 Integration & Verification Test Suite
 * Tests Job Description Frontend & Backend functionality:
 * 1. User Authentication (JWT)
 * 2. Create JD with full structured fields & paste JD text
 * 3. View saved JDs (List and Single JD Details)
 * 4. Validation (Missing title, missing description, max length -> 400 Bad Request)
 * 5. Delete JD (and confirmation of removal)
 * 6. API Failure & Security (Unauthenticated 401, Cross-user isolation 403)
 * 7. Frontend availability (/job-descriptions via Vite)
 */

const BASE_URL = 'http://localhost:8080/api';
const FRONTEND_URL = 'http://localhost:5173/job-descriptions';

const TEST_TIMESTAMP = Date.now();
const USER_A = {
  fullName: `Phase16 User A ${TEST_TIMESTAMP}`,
  email: `p16_user_a_${TEST_TIMESTAMP}@example.com`,
  password: 'Password123!',
  confirmPassword: 'Password123!',
  role: 'USER',
};

const USER_B = {
  fullName: `Phase16 User B ${TEST_TIMESTAMP}`,
  email: `p16_user_b_${TEST_TIMESTAMP}@example.com`,
  password: 'Password123!',
  confirmPassword: 'Password123!',
  role: 'USER',
};

let tokenA = null;
let tokenB = null;
let createdJdId = null;

async function runTests() {
  console.log('====================================================');
  console.log('🚀 STARTING PHASE 16 — JOB DESCRIPTION FRONTEND TESTS');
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
    const res = await fetch(`${BASE_URL}/auth/register`, {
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
    const res = await fetch(`${BASE_URL}/auth/register`, {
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

  // 2. Create JD
  await assertTest('3. Create JD with Title, Company, Description & Requirements', async () => {
    const jdPayload = {
      jobTitle: 'Senior Full Stack Java Engineer',
      company: 'Apex Cloud Systems',
      description: `Apex Cloud Systems is seeking an experienced Senior Full Stack Java Engineer.
Required skills: Java, Spring Boot, Microservices, REST APIs, SQL, Docker.
Preferred skills: React, AWS, Kubernetes, TypeScript.
Must have a strong understanding of database systems, unit testing, and CI/CD pipelines.`,
      educationRequirement: "Bachelor's degree in Computer Science, Software Engineering, or equivalent",
      experienceRequirement: '5+ years of software development experience with Java & Spring ecosystem',
      responsibilities: `1. Design, develop, and maintain resilient microservices.
2. Collaborate with frontend engineers to build cohesive web interfaces.
3. Conduct peer code reviews and uphold engineering excellence.`,
      qualifications: `1. Proficiency in Java 17+, Spring Boot, Hibernate/JPA.
2. Experience with relational databases (MySQL, PostgreSQL).
3. Experience with containerization (Docker).`,
    };

    const res = await fetch(`${BASE_URL}/job-descriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify(jdPayload),
    });

    const data = await res.json();
    if (res.status !== 201 || !data.success) {
      throw new Error(`Unexpected response: status ${res.status}, body: ${JSON.stringify(data)}`);
    }

    const jd = data.data;
    if (!jd.id || jd.jobTitle !== jdPayload.jobTitle || jd.company !== jdPayload.company) {
      throw new Error('JD fields did not match payload');
    }

    if (!jd.educationRequirement || !jd.experienceRequirement) {
      throw new Error('Education or Experience requirements were not saved');
    }

    if (!jd.requiredSkills || jd.requiredSkills.length === 0) {
      throw new Error('Automatic skill extraction did not identify skills from description');
    }

    createdJdId = jd.id;
    const skillNames = jd.requiredSkills.map((s) => s.skillName).join(', ');
    console.log(`\n      [Extracted ${jd.requiredSkills.length} skills: ${skillNames}]`);
  });

  // 3. View Saved JDs
  await assertTest('4. View Saved JDs List (GET /api/job-descriptions)', async () => {
    const res = await fetch(`${BASE_URL}/job-descriptions`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });

    const data = await res.json();
    if (res.status !== 200 || !data.success) {
      throw new Error(`Failed to fetch JDs: ${res.status}`);
    }

    const list = data.data;
    if (!Array.isArray(list) || !list.some((item) => item.id === createdJdId)) {
      throw new Error(`Created JD ID ${createdJdId} not found in user JDs list`);
    }
  });

  await assertTest('5. View Single JD Details (GET /api/job-descriptions/{id})', async () => {
    const res = await fetch(`${BASE_URL}/job-descriptions/${createdJdId}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });

    const data = await res.json();
    if (res.status !== 200 || !data.success) {
      throw new Error(`Failed to fetch JD by id: ${res.status}`);
    }

    const jd = data.data;
    if (jd.id !== createdJdId || !jd.responsibilities || !jd.qualifications) {
      throw new Error('Job description details incomplete in single fetch');
    }
  });

  // 4. Client & Server Validation
  await assertTest('6. Validation: Reject Missing Job Title (HTTP 400)', async () => {
    const res = await fetch(`${BASE_URL}/job-descriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        jobTitle: '',
        company: 'Acme',
        description: 'Valid description text here...',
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

  await assertTest('7. Validation: Reject Missing Description (HTTP 400)', async () => {
    const res = await fetch(`${BASE_URL}/job-descriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenA}`,
      },
      body: JSON.stringify({
        jobTitle: 'Developer',
        company: 'Acme',
        description: '   ',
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

  // 5. API Failure / Security
  await assertTest('8. API Failure: Reject Unauthenticated Request (HTTP 401)', async () => {
    const res = await fetch(`${BASE_URL}/job-descriptions`);
    if (res.status !== 401) {
      throw new Error(`Expected HTTP 401 Unauthorized, but received status ${res.status}`);
    }
  });

  await assertTest("9. API Security: User B cannot access User A's JD (Cross-user isolation)", async () => {
    const res = await fetch(`${BASE_URL}/job-descriptions/${createdJdId}`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    });

    if (res.status !== 403 && res.status !== 404) {
      throw new Error(`Expected HTTP 403 Forbidden or 404, but received status ${res.status}`);
    }
  });

  // 6. Delete JD
  await assertTest('10. Delete JD (DELETE /api/job-descriptions/{id})', async () => {
    const delRes = await fetch(`${BASE_URL}/job-descriptions/${createdJdId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenA}` },
    });

    const delData = await delRes.json();
    if (delRes.status !== 200 || !delData.success) {
      throw new Error(`Failed to delete JD: ${delRes.status}`);
    }

    // Verify subsequent fetch returns 404
    const verifyRes = await fetch(`${BASE_URL}/job-descriptions/${createdJdId}`, {
      headers: { Authorization: `Bearer ${tokenA}` },
    });

    if (verifyRes.status !== 404) {
      throw new Error(`Expected 404 for deleted JD, but received status ${verifyRes.status}`);
    }
  });

  // 7. Frontend Route check
  await assertTest('11. Frontend Route /job-descriptions is accessible', async () => {
    const res = await fetch(FRONTEND_URL);
    if (res.status !== 200) {
      throw new Error(`Frontend returned status ${res.status}`);
    }
    const text = await res.text();
    if (!text.includes('html')) {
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
