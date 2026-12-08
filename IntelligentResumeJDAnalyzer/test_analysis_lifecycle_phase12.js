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

async function runPhase12Tests() {
  console.log('====================================================');
  console.log('PHASE 12: ANALYSIS RESULT LIFECYCLE APIS TEST SUITE');
  console.log('====================================================\n');

  let results = [];
  function record(name, passed, details) {
    results.push({ name, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark}: ${name}`);
    if (details) console.log(`   ${details}`);
  }

  // 1. Register User A & User B
  const emailA = 'phase12_user_a_' + Date.now() + '@example.com';
  const regARes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Ananya Deshmukh (User A)',
      email: emailA,
      phone: '9876543221',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regAData = await regARes.json();
  const tokenA = regAData.data.token;
  const userAId = regAData.data.userId;

  const emailB = 'phase12_user_b_' + Date.now() + '@example.com';
  const regBRes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Rohan Unauthorized (User B)',
      email: emailB,
      phone: '9876543222',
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

  function createResume(title, skills) {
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
    return resumeId;
  }

  function createJd(title, reqSkills, prefSkills = []) {
    const insertJdSql = `
      INSERT INTO job_descriptions (user_id, job_title, company, description, experience_requirement, education_requirement, source_type, created_at, updated_at)
      VALUES (${userAId}, '${title}', 'Enterprise Technologies', 'Seeking proficient developer with full-stack skills.', '3 years', 'Bachelor Degree', 'TEXT', NOW(), NOW());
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

  // =========================================================================
  // TEST 1: POST /api/analysis (Create Analysis & Verify Clean DTO Structure)
  // =========================================================================
  let createdAnalysisId = null;
  try {
    const resumeId = createResume('LifecycleResume', ['Java', 'Spring Boot', 'MySQL']);
    const jdId = createJd('LifecycleJD', ['Java', 'Spring Boot', 'MySQL', 'Docker'], ['AWS']);

    const postRes = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({ resumeId, jobDescriptionId: jdId })
    });

    const postData = await postRes.json();
    createdAnalysisId = postData.data?.id;

    // Verify Clean DTO structure
    const data = postData.data;
    const hasId = data.id > 0;
    const hasResumeDto = data.resume && data.resume.id === resumeId && data.resume.fileName.includes('LifecycleResume');
    const hasJdDto = data.jobDescription && data.jobDescription.id === jdId && data.jobDescription.jobTitle.includes('LifecycleJD');
    const hasMatchMetrics = data.matchMetrics && data.matchMetrics.overallMatch != null && data.matchMetrics.skillMatch != null;
    const hasSkillGaps = data.skillGaps && Array.isArray(data.skillGaps.matchedSkills) && Array.isArray(data.skillGaps.missingSkills);
    const hasRecs = data.recommendations && Array.isArray(data.recommendations) && data.recommendations.length > 0;
    const hasCreatedAt = !!data.createdAt;

    const pass = postRes.status === 201 && postData.success && hasId && hasResumeDto && hasJdDto && hasMatchMetrics && hasSkillGaps && hasRecs && hasCreatedAt;
    record('1. POST /api/analysis (Create & Verify Complete Clean DTO Serialization)', pass,
      `Status=${postRes.status}, ID=${createdAnalysisId}, ResumeDto=${!!data.resume}, JdDto=${!!data.jobDescription}, MetricsDto=${!!data.matchMetrics}, SkillGapsDto=${!!data.skillGaps}, RecsCount=${data.recommendations?.length}`);
  } catch (err) {
    record('1. POST /api/analysis', false, err.message);
  }

  // =========================================================================
  // TEST 2: GET /api/analysis (Retrieve User Analysis History with Clean DTOs)
  // =========================================================================
  try {
    const listRes = await fetch(`${BASE_URL}/analysis`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const listData = await listRes.json();
    const list = listData.data;

    const containsCreated = Array.isArray(list) && list.some(a => a.id === createdAnalysisId);
    const firstItem = list.find(a => a.id === createdAnalysisId);
    const hasCleanDtos = firstItem && firstItem.resume && firstItem.jobDescription && firstItem.matchMetrics;

    const pass = listRes.status === 200 && listData.success && containsCreated && hasCleanDtos;
    record('2. GET /api/analysis (Retrieve User Analyses with Complete Clean DTOs)', pass,
      `Status=${listRes.status}, TotalCount=${list.length}, ContainsTargetID=${containsCreated}, HasCleanDTOs=${!!hasCleanDtos}`);
  } catch (err) {
    record('2. GET /api/analysis', false, err.message);
  }

  // =========================================================================
  // TEST 3: GET /api/analysis/{id} (Retrieve Single Analysis by ID)
  // =========================================================================
  try {
    const getRes = await fetch(`${BASE_URL}/analysis/${createdAnalysisId}`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const getData = await getRes.json();
    const item = getData.data;

    const idMatches = item.id === createdAnalysisId;
    const hasResume = item.resume && item.resume.id > 0;
    const hasJd = item.jobDescription && item.jobDescription.id > 0;
    const hasMetrics = item.matchMetrics && item.matchMetrics.overallMatch != null;
    const hasSkillGaps = item.skillGaps && item.skillGaps.matchedSkills.length > 0;
    const hasRecs = item.recommendations && item.recommendations.length > 0;

    const pass = getRes.status === 200 && getData.success && idMatches && hasResume && hasJd && hasMetrics && hasSkillGaps && hasRecs;
    record('3. GET /api/analysis/{id} (Retrieve Full Analysis Clean DTO by ID)', pass,
      `Status=${getRes.status}, ID=${item.id}, OverallMatch=${item.overallMatch}%, MatchedSkillsCount=${item.skillGaps?.matchedSkills?.length}, RecsCount=${item.recommendations?.length}`);
  } catch (err) {
    record('3. GET /api/analysis/{id}', false, err.message);
  }

  // =========================================================================
  // TEST 4: GET /api/analysis/{id}/skill-gaps
  // =========================================================================
  try {
    const gapRes = await fetch(`${BASE_URL}/analysis/${createdAnalysisId}/skill-gaps`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const gapData = await gapRes.json();
    const gaps = gapData.data;

    const hasMatched = Array.isArray(gaps.matchedSkills) && gaps.matchedSkills.length > 0;
    const hasMissing = Array.isArray(gaps.missingSkills);
    const hasRec = Array.isArray(gaps.recommendedSkills);

    const pass = gapRes.status === 200 && gapData.success && hasMatched && hasMissing && hasRec;
    record('4. GET /api/analysis/{id}/skill-gaps (Retrieve Grouped Skill Gaps)', pass,
      `Status=${gapRes.status}, Matched=${gaps.matchedSkills?.length}, Missing=${gaps.missingSkills?.length}, Recommended=${gaps.recommendedSkills?.length}`);
  } catch (err) {
    record('4. GET /api/analysis/{id}/skill-gaps', false, err.message);
  }

  // =========================================================================
  // TEST 5: GET /api/analysis/{id}/recommendations
  // =========================================================================
  try {
    const recRes = await fetch(`${BASE_URL}/analysis/${createdAnalysisId}/recommendations`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const recData = await recRes.json();
    const recs = recData.data;

    const isList = Array.isArray(recs) && recs.length > 0;
    const categories = new Set(recs.map(r => r.category));
    const all4Categories = ['SKILL', 'RESUME', 'LEARNING', 'PROJECT'].every(c => categories.has(c));

    const pass = recRes.status === 200 && recData.success && isList && all4Categories;
    record('5. GET /api/analysis/{id}/recommendations (Retrieve All Categories)', pass,
      `Status=${recRes.status}, Count=${recs.length}, Categories=[${[...categories].join(', ')}]`);
  } catch (err) {
    record('5. GET /api/analysis/{id}/recommendations', false, err.message);
  }

  // =========================================================================
  // TEST 6: DELETE /api/analysis/{id} (Delete & Verify Cascade Removal)
  // =========================================================================
  try {
    // Delete target analysis
    const delRes = await fetch(`${BASE_URL}/analysis/${createdAnalysisId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const delData = await delRes.json();

    // Verify subsequent GET returns 404
    const getAfterDel = await fetch(`${BASE_URL}/analysis/${createdAnalysisId}`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });

    // Verify subsequent GET skill-gaps returns 404
    const gapsAfterDel = await fetch(`${BASE_URL}/analysis/${createdAnalysisId}/skill-gaps`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });

    // Direct MySQL count check (cascade deletion of analysis_results, skill_gaps, recommendations)
    const sqlCheck = `
      SELECT 
        (SELECT COUNT(*) FROM analysis_results WHERE id = ${createdAnalysisId}) AS ar_cnt,
        (SELECT COUNT(*) FROM skill_gaps WHERE analysis_id = ${createdAnalysisId}) AS sg_cnt,
        (SELECT COUNT(*) FROM recommendations WHERE analysis_id = ${createdAnalysisId}) AS rec_cnt;
    `;
    const checkOut = executeSql(sqlCheck);
    const lines = checkOut.trim().split('\n').filter(l => l && !l.includes('Warning') && !l.includes('ar_cnt'));
    const isCleanedInDb = lines.length > 0 && lines[0].trim() === '0\t0\t0';

    const pass = delRes.status === 200 && delData.success && getAfterDel.status === 404 && gapsAfterDel.status === 404 && isCleanedInDb;
    record('6. DELETE /api/analysis/{id} (Cascade Removal & Subsequent 404 Confirmation)', pass,
      `DeleteStatus=${delRes.status}, GetAfterDelete=${getAfterDel.status} (Expected 404), MySQL (AR, SG, REC)=${lines[0]?.replace(/\t/g, ', ')}`);
  } catch (err) {
    record('6. DELETE /api/analysis/{id}', false, err.message);
  }

  // =========================================================================
  // TEST 7: VALIDATION: INVALID ID (NON-NUMERIC & NEGATIVE -> HTTP 400)
  // =========================================================================
  try {
    const nonNumericRes = await fetch(`${BASE_URL}/analysis/invalid_alpha_id`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });

    const negativeRes = await fetch(`${BASE_URL}/analysis/-99`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });

    const deleteInvalidRes = await fetch(`${BASE_URL}/analysis/bad_id`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });

    const pass = nonNumericRes.status === 400 && negativeRes.status === 400 && deleteInvalidRes.status === 400;
    record('7. Validation: Invalid ID (Non-Numeric and Negative Handled with HTTP 400)', pass,
      `NonNumericStatus=${nonNumericRes.status} (Expected 400), NegativeStatus=${negativeRes.status} (Expected 400), DeleteInvalidStatus=${deleteInvalidRes.status} (Expected 400)`);
  } catch (err) {
    record('7. Validation: Invalid ID', false, err.message);
  }

  // =========================================================================
  // TEST 8: VALIDATION: MISSING ANALYSIS (NON-EXISTENT -> HTTP 404)
  // =========================================================================
  try {
    const missingGetRes = await fetch(`${BASE_URL}/analysis/999999`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });

    const missingDelRes = await fetch(`${BASE_URL}/analysis/999999`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });

    const pass = missingGetRes.status === 404 && missingDelRes.status === 404;
    record('8. Validation: Missing Analysis (Non-Existent Handled with HTTP 404)', pass,
      `MissingGetStatus=${missingGetRes.status} (Expected 404), MissingDelStatus=${missingDelRes.status} (Expected 404)`);
  } catch (err) {
    record('8. Validation: Missing Analysis', false, err.message);
  }

  // =========================================================================
  // TEST 9: OWNERSHIP ENFORCEMENT (CROSS-USER ACCESS -> HTTP 403 FORBIDDEN)
  // =========================================================================
  try {
    // Create new analysis under User A
    const resumeId = createResume('OwnerResume', ['Java']);
    const jdId = createJd('OwnerJD', ['Java']);
    const postRes = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({ resumeId, jobDescriptionId: jdId })
    });
    const targetAnalysisId = (await postRes.json()).data.id;

    // User B attempts to GET User A's analysis
    const crossGet = await fetch(`${BASE_URL}/analysis/${targetAnalysisId}`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenB}` }
    });

    // User B attempts to GET User A's skill gaps
    const crossGaps = await fetch(`${BASE_URL}/analysis/${targetAnalysisId}/skill-gaps`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenB}` }
    });

    // User B attempts to GET User A's recommendations
    const crossRecs = await fetch(`${BASE_URL}/analysis/${targetAnalysisId}/recommendations`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenB}` }
    });

    // User B attempts to DELETE User A's analysis
    const crossDel = await fetch(`${BASE_URL}/analysis/${targetAnalysisId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${tokenB}` }
    });

    const pass = crossGet.status === 403 && crossGaps.status === 403 && crossRecs.status === 403 && crossDel.status === 403;
    record('9. Ownership Enforcement (Cross-User Blocked across Read/Delete with HTTP 403)', pass,
      `CrossGET=${crossGet.status}, CrossGaps=${crossGaps.status}, CrossRecs=${crossRecs.status}, CrossDELETE=${crossDel.status} (All Expected 403)`);
  } catch (err) {
    record('9. Ownership Enforcement', false, err.message);
  }

  // =========================================================================
  // TEST 10: UNAUTHENTICATED ACCESS (NO TOKEN -> HTTP 401 UNAUTHORIZED)
  // =========================================================================
  try {
    const unauthGet = await fetch(`${BASE_URL}/analysis/1`, { method: 'GET' });
    const unauthList = await fetch(`${BASE_URL}/analysis`, { method: 'GET' });
    const unauthDel = await fetch(`${BASE_URL}/analysis/1`, { method: 'DELETE' });

    const pass = unauthGet.status === 401 && unauthList.status === 401 && unauthDel.status === 401;
    record('10. Unauthenticated Access Blocked (HTTP 401 Unauthorized)', pass,
      `UnauthGET=${unauthGet.status}, UnauthList=${unauthList.status}, UnauthDELETE=${unauthDel.status} (All Expected 401)`);
  } catch (err) {
    record('10. Unauthenticated Access Blocked', false, err.message);
  }

  console.log('\n====================================================');
  const totalPassed = results.filter(r => r.passed).length;
  console.log(`SUMMARY: ${totalPassed} / ${results.length} TESTS PASSED`);
  console.log('====================================================\n');

  if (totalPassed !== results.length) {
    process.exit(1);
  }
}

runPhase12Tests().catch(err => {
  console.error('Fatal error during Phase 12 test execution:', err);
  process.exit(1);
});
