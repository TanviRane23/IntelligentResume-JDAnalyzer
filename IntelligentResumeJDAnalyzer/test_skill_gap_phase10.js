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

async function runPhase10Tests() {
  console.log('====================================================');
  console.log('PHASE 10: SKILL GAP ANALYSIS AUTOMATED TEST SUITE');
  console.log('====================================================\n');

  let results = [];
  function record(name, passed, details) {
    results.push({ name, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark}: ${name}`);
    if (details) console.log(`   ${details}`);
  }

  // 1. Register User A & User B
  const emailA = 'phase10_user_a_' + Date.now() + '@example.com';
  const regARes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Siddharth Rao (Applicant)',
      email: emailA,
      phone: '9876543201',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regAData = await regARes.json();
  const tokenA = regAData.data.token;
  const userAId = regAData.data.userId;

  const emailB = 'phase10_user_b_' + Date.now() + '@example.com';
  const regBRes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'CrossUser Unauthorized',
      email: emailB,
      phone: '9876543202',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regBData = await regBRes.json();
  const tokenB = regBData.data.token;

  console.log(`User A ID=${userAId}, Email=${emailA}`);
  console.log(`User B ID=${regBData.data.userId}, Email=${emailB}\n`);

  // Helper to resolve skill IDs
  function getSkillId(skillName) {
    const out = executeSql(`SELECT id FROM skills WHERE name = '${skillName.replace(/'/g, "\\'")}';`);
    const lines = out.trim().split('\n');
    if (lines.length > 1) {
      return parseInt(lines[1].trim(), 10);
    }
    return null;
  }

  // Helper to create a Resume with specific skills
  function createResumeWithSkills(title, skillNames) {
    const insertResSql = `
      INSERT INTO resumes (user_id, file_name, file_type, file_path, status, parsed_text, uploaded_at, created_at, updated_at)
      VALUES (${userAId}, '${title}.pdf', 'PDF', 'uploads/${title}.pdf', 'PROCESSED', 'Resume for ${title}', NOW(), NOW(), NOW());
      SELECT LAST_INSERT_ID() AS id;
    `;
    const resOut = executeSql(insertResSql);
    const resumeId = parseInt(resOut.trim().split('\n').pop().trim(), 10);

    for (const sName of skillNames) {
      const sId = getSkillId(sName);
      if (sId) {
        executeSql(`INSERT IGNORE INTO resume_skills (resume_id, skill_id) VALUES (${resumeId}, ${sId});`);
      }
    }
    return resumeId;
  }

  // Helper to create a Job Description with specific REQUIRED and PREFERRED skills
  async function createJdWithSkills(title, reqSkillNames, prefSkillNames = []) {
    const insertJdSql = `
      INSERT INTO job_descriptions (user_id, job_title, company, description, source_type)
      VALUES (${userAId}, '${title}', 'Tech Corp', 'Looking for skilled professional with expertise in technical domain.', 'TEXT');
      SELECT LAST_INSERT_ID();
    `;
    const jdOut = executeSql(insertJdSql);
    const jdId = parseInt(jdOut.trim().split('\n').pop().trim(), 10);

    for (const sName of reqSkillNames) {
      const sId = getSkillId(sName);
      if (sId) {
        executeSql(`INSERT INTO job_required_skills (job_description_id, skill_id, requirement_type) VALUES (${jdId}, ${sId}, 'REQUIRED');`);
      }
    }
    for (const sName of prefSkillNames) {
      const sId = getSkillId(sName);
      if (sId) {
        executeSql(`INSERT INTO job_required_skills (job_description_id, skill_id, requirement_type) VALUES (${jdId}, ${sId}, 'PREFERRED');`);
      }
    }
    return jdId;
  }

  // Helper to execute analysis
  async function runAnalysis(resumeId, jdId, token = tokenA) {
    const res = await fetch(BASE_URL + '/analysis', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ resumeId, jobDescriptionId: jdId })
    });
    return { status: res.status, body: await res.json() };
  }

  // Helper to fetch skill gaps
  async function getSkillGaps(analysisId, token = tokenA) {
    const headers = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(`${BASE_URL}/analysis/${analysisId}/skill-gaps`, {
      method: 'GET',
      headers
    });
    return { status: res.status, body: await res.json() };
  }

  // =========================================================================
  // TEST 1: ALL MATCHED
  // =========================================================================
  try {
    const skills = ['Java', 'Spring Boot', 'MySQL'];
    const resumeId = await createResumeWithSkills('AllMatchedResume', skills);
    const jdId = await createJdWithSkills('AllMatchedJD', skills);

    const analysisRes = await runAnalysis(resumeId, jdId);
    const analysisId = analysisRes.body.data.id;

    const gapRes = await getSkillGaps(analysisId);
    const data = gapRes.body.data;

    const matchedNames = data.matchedSkills.map(s => s.skillName);
    const missingNames = data.missingSkills.map(s => s.skillName);

    const isMatchCorrect = skills.every(s => matchedNames.includes(s));
    const isMissingEmpty = data.missingSkills.length === 0;
    const allHaveMatchedType = data.matchedSkills.every(s => s.gapType === 'MATCHED');

    const pass = gapRes.status === 200 && gapRes.body.success && isMatchCorrect && isMissingEmpty && allHaveMatchedType;
    record('1. All Matched Skills (100% Match, 0 Missing)', pass,
      `Matched=[${matchedNames.join(', ')}], Missing=[${missingNames.join(', ')}], TotalMatched=${data.totalMatched}, TotalMissing=${data.totalMissing}`);
  } catch (err) {
    record('1. All Matched Skills', false, err.message);
  }

  // =========================================================================
  // TEST 2: ALL MISSING
  // =========================================================================
  try {
    const jdSkills = ['Java', 'Spring Boot', 'MySQL'];
    const resumeSkills = ['HTML', 'CSS', 'Tailwind CSS']; // Completely unrelated
    const resumeId = await createResumeWithSkills('AllMissingResume', resumeSkills);
    const jdId = await createJdWithSkills('AllMissingJD', jdSkills);

    const analysisRes = await runAnalysis(resumeId, jdId);
    const analysisId = analysisRes.body.data.id;

    const gapRes = await getSkillGaps(analysisId);
    const data = gapRes.body.data;

    const matchedNames = data.matchedSkills.map(s => s.skillName);
    const missingNames = data.missingSkills.map(s => s.skillName);

    const isMatchedEmpty = data.matchedSkills.length === 0;
    const isMissingCorrect = jdSkills.every(s => missingNames.includes(s));
    const allMissingAreHigh = data.missingSkills.every(s => s.gapType === 'MISSING' && s.importance === 'HIGH');

    const pass = gapRes.status === 200 && isMatchedEmpty && isMissingCorrect && allMissingAreHigh;
    record('2. All Missing Skills (0 Matched, All Required Flagged as HIGH Missing)', pass,
      `Matched=[${matchedNames.join(', ')}], Missing=[${missingNames.join(', ')}], TotalMissing=${data.totalMissing}`);
  } catch (err) {
    record('2. All Missing Skills', false, err.message);
  }

  // =========================================================================
  // TEST 3: PARTIAL MATCH
  // =========================================================================
  try {
    const jdRequired = ['Java', 'Spring Boot', 'Docker', 'Git'];
    const resumeSkills = ['Java', 'Git']; // Partial match: 2 present, 2 missing
    const resumeId = await createResumeWithSkills('PartialResume', resumeSkills);
    const jdId = await createJdWithSkills('PartialJD', jdRequired);

    const analysisRes = await runAnalysis(resumeId, jdId);
    const analysisId = analysisRes.body.data.id;

    const gapRes = await getSkillGaps(analysisId);
    const data = gapRes.body.data;

    const matchedNames = data.matchedSkills.map(s => s.skillName);
    const missingNames = data.missingSkills.map(s => s.skillName);

    const matchCheck = matchedNames.includes('Java') && matchedNames.includes('Git') && data.matchedSkills.length === 2;
    const missCheck = missingNames.includes('Spring Boot') && missingNames.includes('Docker') && data.missingSkills.length === 2;

    const pass = gapRes.status === 200 && matchCheck && missCheck;
    record('3. Partial Match (Accurate Partitioning into Matched vs Missing)', pass,
      `Matched=[${matchedNames.join(', ')}], Missing=[${missingNames.join(', ')}]`);
  } catch (err) {
    record('3. Partial Match', false, err.message);
  }

  // =========================================================================
  // TEST 4: REQUIRED VS PREFERRED (IMPORTANCE HIGH, MEDIUM, LOW & RECOMMENDED)
  // =========================================================================
  try {
    const jdRequired = ['Java', 'Spring Boot'];
    const jdPreferred = ['AWS', 'Kubernetes'];
    const resumeSkills = ['Java', 'AWS']; // Has 1 req (Java), 1 pref (AWS). Missing 1 req (Spring Boot), 1 pref (Kubernetes).
    const resumeId = await createResumeWithSkills('ReqVsPrefResume', resumeSkills);
    const jdId = await createJdWithSkills('ReqVsPrefJD', jdRequired, jdPreferred);

    const analysisRes = await runAnalysis(resumeId, jdId);
    const analysisId = analysisRes.body.data.id;

    const gapRes = await getSkillGaps(analysisId);
    const data = gapRes.body.data;

    const javaSkill = data.matchedSkills.find(s => s.skillName === 'Java');
    const awsSkill = data.matchedSkills.find(s => s.skillName === 'AWS');
    const springSkill = data.missingSkills.find(s => s.skillName === 'Spring Boot');
    const k8sSkill = data.recommendedSkills.find(s => s.skillName === 'Kubernetes');

    const javaOk = javaSkill && javaSkill.gapType === 'MATCHED' && javaSkill.importance === 'HIGH';
    const awsOk = awsSkill && awsSkill.gapType === 'MATCHED' && awsSkill.importance === 'MEDIUM';
    const springOk = springSkill && springSkill.gapType === 'MISSING' && springSkill.importance === 'HIGH';
    const k8sOk = k8sSkill && k8sSkill.gapType === 'RECOMMENDED' && k8sSkill.importance === 'MEDIUM';

    const pass = gapRes.status === 200 && javaOk && awsOk && springOk && k8sOk;
    record('4. Required vs Preferred Importance Rules & Recommended Classification', pass,
      `Java(Req->Matched): ${javaSkill?.importance}, AWS(Pref->Matched): ${awsSkill?.importance}, SpringBoot(Req->Missing): ${springSkill?.importance}, Kubernetes(Pref->Recommended): ${k8sSkill?.importance}`);
  } catch (err) {
    record('4. Required vs Preferred Importance Rules', false, err.message);
  }

  // =========================================================================
  // TEST 5: DUPLICATE PREVENTION & IDEMPOTENCY
  // =========================================================================
  try {
    const jdRequired = ['Java', 'MySQL', 'Docker'];
    const jdPreferred = ['Redis', 'PostgreSQL'];
    const resumeSkills = ['Java', 'PostgreSQL'];
    const resumeId = await createResumeWithSkills('DupTestResume', resumeSkills);
    const jdId = await createJdWithSkills('DupTestJD', jdRequired, jdPreferred);

    const analysisRes = await runAnalysis(resumeId, jdId);
    const analysisId = analysisRes.body.data.id;

    // Fetch skill gaps 3 times sequentially
    const call1 = await getSkillGaps(analysisId);
    const call2 = await getSkillGaps(analysisId);
    const call3 = await getSkillGaps(analysisId);

    const d1 = call1.body.data;
    const d2 = call2.body.data;
    const d3 = call3.body.data;

    // Verify all 3 responses have identical counts
    const countsMatch = (d1.totalSkillsAnalyzed === d2.totalSkillsAnalyzed) && (d2.totalSkillsAnalyzed === d3.totalSkillsAnalyzed);

    // Verify mutually exclusive skill sets (no skill in more than one category)
    const allSkillIds = new Set();
    let hasCrossCategoryDuplicates = false;
    for (const s of [...d1.matchedSkills, ...d1.missingSkills, ...d1.recommendedSkills]) {
      if (allSkillIds.has(s.skillId)) {
        hasCrossCategoryDuplicates = true;
        break;
      }
      allSkillIds.add(s.skillId);
    }

    // Direct MySQL database count check
    const countSql = `SELECT COUNT(*) AS cnt FROM skill_gaps WHERE analysis_id = ${analysisId};`;
    const countOut = executeSql(countSql);
    const dbCount = parseInt(countOut.trim().split('\n').pop().trim(), 10);

    const pass = countsMatch && !hasCrossCategoryDuplicates && dbCount === d1.totalSkillsAnalyzed;
    record('5. Duplicate Prevention (Mutually Exclusive Sets & Database Idempotency)', pass,
      `Call1 Total=${d1.totalSkillsAnalyzed}, Call3 Total=${d3.totalSkillsAnalyzed}, MySQL Row Count=${dbCount}, HasDuplicates=${hasCrossCategoryDuplicates}`);
  } catch (err) {
    record('5. Duplicate Prevention', false, err.message);
  }

  // =========================================================================
  // TEST 6: CROSS-USER ACCESS CONTROL (HTTP 403 FORBIDDEN)
  // =========================================================================
  try {
    const jdRequired = ['Java', 'Spring Boot'];
    const resumeSkills = ['Java'];
    const resumeId = await createResumeWithSkills('AuthResResume', resumeSkills);
    const jdId = await createJdWithSkills('AuthResJD', jdRequired);

    const analysisRes = await runAnalysis(resumeId, jdId);
    const analysisId = analysisRes.body.data.id;

    // User B attempts to access User A's skill gaps
    const crossRes = await getSkillGaps(analysisId, tokenB);

    const pass = crossRes.status === 403;
    record('6. Cross-User Access Blocked (HTTP 403 Forbidden)', pass,
      `User B accessing User A Analysis ID=${analysisId}, Status=${crossRes.status} (Expected 403)`);
  } catch (err) {
    record('6. Cross-User Access Blocked', false, err.message);
  }

  // =========================================================================
  // TEST 7: UNAUTHENTICATED REQUEST (HTTP 401 UNAUTHORIZED)
  // =========================================================================
  try {
    const unauthRes = await getSkillGaps(999, null);
    const pass = unauthRes.status === 401;
    record('7. Unauthenticated Request Blocked (HTTP 401 Unauthorized)', pass,
      `Status=${unauthRes.status} (Expected 401)`);
  } catch (err) {
    record('7. Unauthenticated Request Blocked', false, err.message);
  }

  // =========================================================================
  // TEST 8: DIRECT MYSQL DATABASE PERSISTENCE VERIFICATION
  // =========================================================================
  try {
    const checkSql = `
      SELECT 
        sg.gap_type,
        sg.importance,
        COUNT(*) AS total_records
      FROM skill_gaps sg
      GROUP BY sg.gap_type, sg.importance
      ORDER BY sg.gap_type, sg.importance;
    `;
    const checkOut = executeSql(checkSql);
    const lines = checkOut.trim().split('\n').filter(l => l && !l.startsWith('gap_type') && !l.includes('Warning'));
    const hasRecords = lines.length > 0;

    const pass = hasRecords;
    record('8. Direct MySQL Database Persistence Verification (skill_gaps table)', pass,
      `Verified distinct (gap_type, importance) groupings in MySQL:\n${checkOut.trim()}`);
  } catch (err) {
    record('8. Direct MySQL Database Persistence Verification', false, err.message);
  }

  console.log('\n====================================================');
  const totalPassed = results.filter(r => r.passed).length;
  console.log(`SUMMARY: ${totalPassed} / ${results.length} TESTS PASSED`);
  console.log('====================================================\n');

  if (totalPassed !== results.length) {
    process.exit(1);
  }
}

runPhase10Tests().catch(err => {
  console.error('Fatal error during Phase 10 test execution:', err);
  process.exit(1);
});
