const http = require('http');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BASE_URL = 'http://localhost:8080/api';
const MYSQL_BIN = '"C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe"';
const DB_USER = 'root';
const DB_PASS = 'Tanvi@212323';
const DB_NAME = 'intelligent_resume_analyzer';

function executeSql(sql) {
  const tmpDir = path.join(__dirname, 'backend', 'scratch');
  fs.mkdirSync(tmpDir, { recursive: true });
  const tmpFile = path.join(tmpDir, `query_${Date.now()}_${Math.random().toString(36).substring(2)}.sql`);
  fs.writeFileSync(tmpFile, sql, 'utf8');
  try {
    const cmd = `${MYSQL_BIN} -u${DB_USER} -p${DB_PASS} ${DB_NAME} < "${tmpFile}"`;
    return execSync(cmd, { encoding: 'utf-8' });
  } finally {
    try { fs.unlinkSync(tmpFile); } catch (e) {}
  }
}

// Global Mock Server state
let mockServerMode = 'AI_AVAILABLE'; // 'AI_AVAILABLE', 'AI_UNAVAILABLE', 'API_TIMEOUT', 'INVALID_RESPONSE'

const mockServer = http.createServer((req, res) => {
  let body = '';
  req.on('data', chunk => { body += chunk; });
  req.on('end', () => {
    if (mockServerMode === 'AI_AVAILABLE') {
      const aiResponse = {
        id: 'chatcmpl-mock-123',
        object: 'chat.completion',
        created: Math.floor(Date.now() / 1000),
        model: 'gpt-3.5-turbo',
        choices: [
          {
            index: 0,
            message: {
              role: 'assistant',
              content: JSON.stringify([
                {
                  title: 'AI: Cloud Infrastructure Migration Project',
                  description: 'Design and deploy a Kubernetes-based microservices architecture using Docker.',
                  category: 'PROJECT',
                  priority: 'HIGH'
                },
                {
                  title: 'AI: Distributed Caching with Redis',
                  description: 'Deepen understanding of Redis in-memory data structures and distributed locks.',
                  category: 'SKILL',
                  priority: 'MEDIUM'
                },
                {
                  title: 'AI: Resume Metric Enhancement',
                  description: 'Include concrete throughput, latency, and business impact numbers in experience.',
                  category: 'RESUME',
                  priority: 'HIGH'
                },
                {
                  title: 'AI: Advanced System Design Curriculum',
                  description: 'Study high-concurrency event-driven patterns and CAP theorem tradeoffs.',
                  category: 'LEARNING',
                  priority: 'LOW'
                }
              ])
            },
            finish_reason: 'stop'
          }
        ]
      };
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(aiResponse));
    } else if (mockServerMode === 'AI_UNAVAILABLE') {
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: { message: 'Service Temporarily Unavailable' } }));
    } else if (mockServerMode === 'API_TIMEOUT') {
      // Delay response by 2500ms to trigger backend 1000ms timeout
      setTimeout(() => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ choices: [] }));
      }, 2500);
    } else if (mockServerMode === 'INVALID_RESPONSE') {
      // Return non-JSON / corrupt response
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end('<html><head><title>Bad Gateway</title></head><body>502 Bad Gateway Server Error</body></html>');
    }
  });
});

async function runPhase11Tests() {
  console.log('====================================================');
  console.log('PHASE 11: AI-BASED RECOMMENDATIONS AUTOMATED TESTS');
  console.log('====================================================\n');

  // Start Mock Server on port 8099
  await new Promise((resolve) => {
    mockServer.listen(8099, () => {
      console.log('Mock AI Server listening on port 8099...\n');
      resolve();
    });
  });

  let results = [];
  function record(name, passed, details) {
    results.push({ name, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark}: ${name}`);
    if (details) console.log(`   ${details}`);
  }

  // 1. Register User A & User B
  const emailA = 'phase11_user_a_' + Date.now() + '@example.com';
  const regARes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Gaurav Sharma (Candidate)',
      email: emailA,
      phone: '9876543211',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regAData = await regARes.json();
  const tokenA = regAData.data.token;
  const userAId = regAData.data.userId;

  const emailB = 'phase11_user_b_' + Date.now() + '@example.com';
  const regBRes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Sneha CrossUser',
      email: emailB,
      phone: '9876543212',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regBData = await regBRes.json();
  const tokenB = regBData.data.token;

  console.log(`User A ID=${userAId}, Email=${emailA}`);
  console.log(`User B ID=${regBData.data.userId}, Email=${emailB}\n`);

  function getSkillId(skillName) {
    const out = executeSql(`SELECT id FROM skills WHERE name = '${skillName.replace(/'/g, "\\'")}';`);
    const lines = out.trim().split('\n');
    if (lines.length > 1) {
      return parseInt(lines[1].trim(), 10);
    }
    return null;
  }

  function createResume(title, skills, expYears = 3, degree = "Bachelor Degree") {
    const insertResSql = `
      INSERT INTO resumes (user_id, file_name, file_type, file_path, status, parsed_text, uploaded_at, created_at, updated_at)
      VALUES (${userAId}, '${title}.pdf', 'PDF', 'uploads/${title}.pdf', 'PROCESSED', 'Resume text for ${title}', NOW(), NOW(), NOW());
      SELECT LAST_INSERT_ID() AS id;
    `;
    const resOut = executeSql(insertResSql);
    const resumeId = parseInt(resOut.trim().split('\n').pop().trim(), 10);

    for (const sName of skills) {
      const sId = getSkillId(sName);
      if (sId) {
        executeSql(`INSERT IGNORE INTO resume_skills (resume_id, skill_id) VALUES (${resumeId}, ${sId});`);
      }
    }

    if (degree) {
      const cleanDeg = degree.replace(/'/g, "''");
      executeSql(`
        INSERT INTO education (resume_id, degree, field_of_study, institution, graduation_year, created_at, updated_at)
        VALUES (${resumeId}, '${cleanDeg}', 'Computer Science', 'National University', 2021, NOW(), NOW());
      `);
    }

    if (expYears > 0) {
      const now = new Date();
      const startYear = now.getFullYear() - expYears;
      executeSql(`
        INSERT INTO experience (resume_id, company, job_title, start_date, description, created_at, updated_at)
        VALUES (${resumeId}, 'Tech Corp', 'Software Developer', '${startYear}-01-01', 'Experience developing web applications', NOW(), NOW());
      `);
    }

    return resumeId;
  }

  function createJd(title, reqSkills, prefSkills = [], reqYears = 3, reqDegree = "Bachelor Degree") {
    const cleanReqDeg = reqDegree.replace(/'/g, "''");
    const insertJdSql = `
      INSERT INTO job_descriptions (user_id, job_title, company, description, experience_requirement, education_requirement, source_type, created_at, updated_at)
      VALUES (${userAId}, '${title}', 'Global Tech Corp', 'We are looking for an experienced ${title} with ${reqYears} years experience.', '${reqYears} years', '${cleanReqDeg}', 'TEXT', NOW(), NOW());
      SELECT LAST_INSERT_ID() AS id;
    `;
    const jdOut = executeSql(insertJdSql);
    const jdId = parseInt(jdOut.trim().split('\n').pop().trim(), 10);

    for (const sName of reqSkills) {
      const sId = getSkillId(sName);
      if (sId) {
        executeSql(`INSERT INTO job_required_skills (job_description_id, skill_id, requirement_type) VALUES (${jdId}, ${sId}, 'REQUIRED');`);
      }
    }
    for (const sName of prefSkills) {
      const sId = getSkillId(sName);
      if (sId) {
        executeSql(`INSERT INTO job_required_skills (job_description_id, skill_id, requirement_type) VALUES (${jdId}, ${sId}, 'PREFERRED');`);
      }
    }
    return jdId;
  }

  async function runAnalysis(resumeId, jdId) {
    const res = await fetch(BASE_URL + '/analysis', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({ resumeId, jobDescriptionId: jdId })
    });
    return { status: res.status, body: await res.json() };
  }

  async function getRecommendations(analysisId, token = tokenA) {
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(`${BASE_URL}/analysis/${analysisId}/recommendations`, {
      method: 'GET',
      headers
    });
    return { status: res.status, body: await res.json() };
  }

  // =========================================================================
  // TEST 1: AI AVAILABLE
  // =========================================================================
  try {
    mockServerMode = 'AI_AVAILABLE';
    const resumeId = createResume('AiAvailResume', ['Java', 'Spring Boot']);
    const jdId = createJd('AiAvailJD', ['Java', 'Spring Boot', 'Docker']);

    const analysisRes = await runAnalysis(resumeId, jdId);
    const analysisId = analysisRes.body.data.id;

    const recRes = await getRecommendations(analysisId);
    const recs = recRes.body.data;

    const hasAiTitle = recs.some(r => r.title.startsWith('AI:'));
    const categories = new Set(recs.map(r => r.category));
    const hasRequiredCategories = categories.has('PROJECT') && categories.has('SKILL') && categories.has('RESUME') && categories.has('LEARNING');

    const pass = recRes.status === 200 && recRes.body.success && hasAiTitle && hasRequiredCategories;
    record('1. AI Available (Successfully Generated & Parsed External AI Recommendations)', pass,
      `Count=${recs.length}, HasAiPrefix=${hasAiTitle}, Categories=[${[...categories].join(', ')}]`);
  } catch (err) {
    record('1. AI Available', false, err.message);
  }

  // =========================================================================
  // TEST 2: AI UNAVAILABLE (SEAMLESS RULE-BASED FALLBACK)
  // =========================================================================
  try {
    mockServerMode = 'AI_UNAVAILABLE'; // 503 error
    const resumeId = createResume('AiUnavailResume', ['Java']);
    const jdId = createJd('AiUnavailJD', ['Java', 'Spring Boot', 'MySQL']);

    const analysisRes = await runAnalysis(resumeId, jdId);
    const analysisId = analysisRes.body.data.id;

    const recRes = await getRecommendations(analysisId);
    const recs = recRes.body.data;

    const categories = new Set(recs.map(r => r.category));
    const priorities = new Set(recs.map(r => r.priority));
    const all4CategoriesPresent = ['SKILL', 'RESUME', 'LEARNING', 'PROJECT'].every(c => categories.has(c));

    const pass = recRes.status === 200 && recRes.body.success && all4CategoriesPresent && recs.length >= 4;
    record('2. AI Unavailable (Graceful Fallback to Rule-Based Recommendations)', pass,
      `Count=${recs.length}, Categories=[${[...categories].join(', ')}], Priorities=[${[...priorities].join(', ')}]`);
  } catch (err) {
    record('2. AI Unavailable', false, err.message);
  }

  // =========================================================================
  // TEST 3: API TIMEOUT (BACKEND ENFORCES TIMEOUT AND FALLS BACK)
  // =========================================================================
  try {
    mockServerMode = 'API_TIMEOUT'; // 2500ms delay vs 1000ms timeout
    const resumeId = createResume('TimeoutResume', ['Java', 'Docker']);
    const jdId = createJd('TimeoutJD', ['Java', 'Docker', 'Kubernetes']);

    const startTime = Date.now();
    const analysisRes = await runAnalysis(resumeId, jdId);
    const analysisId = analysisRes.body.data.id;

    const recRes = await getRecommendations(analysisId);
    const durationMs = Date.now() - startTime;
    const recs = recRes.body.data;

    const all4CategoriesPresent = ['SKILL', 'RESUME', 'LEARNING', 'PROJECT'].every(c => recs.some(r => r.category === c));
    const pass = recRes.status === 200 && recRes.body.success && all4CategoriesPresent;
    record('3. API Timeout (Timeout Caught Gracefully, Fallback Triggered Without Crash)', pass,
      `ExecutionDuration=${durationMs}ms, FallbackRecCount=${recs.length}, Status=${recRes.status}`);
  } catch (err) {
    record('3. API Timeout', false, err.message);
  }

  // =========================================================================
  // TEST 4: INVALID AI RESPONSE (MALFORMED NON-JSON HANDLED WITH FALLBACK)
  // =========================================================================
  try {
    mockServerMode = 'INVALID_RESPONSE'; // HTML instead of JSON
    const resumeId = createResume('InvalidAiResume', ['JavaScript', 'React']);
    const jdId = createJd('InvalidAiJD', ['JavaScript', 'React', 'TypeScript']);

    const analysisRes = await runAnalysis(resumeId, jdId);
    const analysisId = analysisRes.body.data.id;

    const recRes = await getRecommendations(analysisId);
    const recs = recRes.body.data;

    const pass = recRes.status === 200 && recRes.body.success && recs.length >= 4;
    record('4. Invalid AI Response (Malformed Response Handled with Fallback)', pass,
      `Status=${recRes.status}, FallbackRecCount=${recs.length}`);
  } catch (err) {
    record('4. Invalid AI Response', false, err.message);
  }

  // =========================================================================
  // TEST 5: EMPTY SKILL GAPS (100% MATCH PROFILE RECOMMENDATIONS)
  // =========================================================================
  try {
    mockServerMode = 'AI_UNAVAILABLE'; // Test rule-based specialization
    const skills = ['Java', 'Spring Boot', 'MySQL'];
    const resumeId = createResume('EmptyGapResume', skills, 5, "Bachelor's Degree");
    const jdId = createJd('EmptyGapJD', skills, [], 5, "Bachelor's Degree");

    const analysisRes = await runAnalysis(resumeId, jdId);
    const analysisId = analysisRes.body.data.id;

    const recRes = await getRecommendations(analysisId);
    const recs = recRes.body.data;

    const skillRec = recs.find(r => r.category === 'SKILL');
    const projectRec = recs.find(r => r.category === 'PROJECT');

    // For a 100% matched profile, recommendations focus on deepening strengths rather than missing basic skills
    const hasDeepeningTitle = skillRec && skillRec.title.toLowerCase().includes('deepen');
    const hasReferenceProject = projectRec && projectRec.title.toLowerCase().includes('reference');

    const pass = recRes.status === 200 && hasDeepeningTitle;
    record('5. Empty Skill Gaps (Tailored Recommendations for Full-Match Candidates)', pass,
      `SkillTitle="${skillRec?.title}", ProjectTitle="${projectRec?.title}"`);
  } catch (err) {
    record('5. Empty Skill Gaps', false, err.message);
  }

  // =========================================================================
  // TEST 6: MULTIPLE MISSING SKILLS (PRIORITIZED TECHNICAL GAP BRIDGING)
  // =========================================================================
  try {
    mockServerMode = 'AI_UNAVAILABLE';
    const resumeSkills = ['HTML'];
    const jdRequired = ['Java', 'Spring Boot', 'MySQL', 'Docker']; // 4 missing skills
    const resumeId = createResume('MultiMissingResume', resumeSkills);
    const jdId = createJd('MultiMissingJD', jdRequired);

    const analysisRes = await runAnalysis(resumeId, jdId);
    const analysisId = analysisRes.body.data.id;

    const recRes = await getRecommendations(analysisId);
    const recs = recRes.body.data;

    const highPriorityRecs = recs.filter(r => r.priority === 'HIGH');
    const hasSkillBridge = recs.some(r => r.category === 'SKILL' && r.title.toLowerCase().includes('acquire'));
    const hasLearningPath = recs.some(r => r.category === 'LEARNING' && r.title.toLowerCase().includes('learning'));

    const pass = recRes.status === 200 && highPriorityRecs.length >= 2 && hasSkillBridge && hasLearningPath;
    record('6. Multiple Missing Skills (High-Priority Skill Bridge and Learning Path)', pass,
      `HighPriorityCount=${highPriorityRecs.length}, HasSkillBridge=${hasSkillBridge}, HasLearningPath=${hasLearningPath}`);
  } catch (err) {
    record('6. Multiple Missing Skills', false, err.message);
  }

  // =========================================================================
  // TEST 7: CROSS-USER ACCESS CONTROL (HTTP 403 FORBIDDEN)
  // =========================================================================
  try {
    const resumeId = createResume('CrossAuthResume', ['Java']);
    const jdId = createJd('CrossAuthJD', ['Java']);

    const analysisRes = await runAnalysis(resumeId, jdId);
    const analysisId = analysisRes.body.data.id;

    // User B tries to view User A's recommendations
    const crossRes = await getRecommendations(analysisId, tokenB);

    const pass = crossRes.status === 403;
    record('7. Cross-User Access Control (HTTP 403 Forbidden)', pass,
      `User B accessing User A Analysis ID=${analysisId}, Status=${crossRes.status} (Expected 403)`);
  } catch (err) {
    record('7. Cross-User Access Control', false, err.message);
  }

  // =========================================================================
  // TEST 8: UNAUTHENTICATED REQUEST (HTTP 401 UNAUTHORIZED)
  // =========================================================================
  try {
    const unauthRes = await getRecommendations(1, null);
    const pass = unauthRes.status === 401;
    record('8. Unauthenticated Access Blocked (HTTP 401 Unauthorized)', pass,
      `Status=${unauthRes.status} (Expected 401)`);
  } catch (err) {
    record('8. Unauthenticated Access Blocked', false, err.message);
  }

  // =========================================================================
  // TEST 9: DIRECT MYSQL DATABASE PERSISTENCE VERIFICATION
  // =========================================================================
  try {
    const checkSql = `
      SELECT 
        category,
        priority,
        COUNT(*) AS total_records
      FROM recommendations
      GROUP BY category, priority
      ORDER BY category, priority;
    `;
    const checkOut = executeSql(checkSql);
    const lines = checkOut.trim().split('\n').filter(l => l && !l.startsWith('category') && !l.includes('Warning'));
    const hasRecords = lines.length > 0;

    const pass = hasRecords;
    record('9. Direct MySQL Database Persistence Verification (recommendations table)', pass,
      `Verified recommendations grouped in MySQL:\n${checkOut.trim()}`);
  } catch (err) {
    record('9. Direct MySQL Database Persistence Verification', false, err.message);
  }

  // Close Mock Server
  mockServer.close();

  console.log('\n====================================================');
  const totalPassed = results.filter(r => r.passed).length;
  console.log(`SUMMARY: ${totalPassed} / ${results.length} TESTS PASSED`);
  console.log('====================================================\n');

  if (totalPassed !== results.length) {
    process.exit(1);
  }
}

runPhase11Tests().catch(err => {
  console.error('Fatal error during Phase 11 test execution:', err);
  try { mockServer.close(); } catch (e) {}
  process.exit(1);
});
