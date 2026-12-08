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

async function runPhase13Tests() {
  console.log('====================================================');
  console.log('PHASE 13: AUTHENTICATION INTEGRATION & PROTECTED APIS');
  console.log('====================================================\n');

  let results = [];
  function record(name, passed, details) {
    results.push({ name, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark}: ${name}`);
    if (details) console.log(`   ${details}`);
  }

  // 1. Unauthenticated Requests
  console.log('--- TEST 1: Unauthenticated Requests ---');
  try {
    const unauthResume = await fetch(`${BASE_URL}/resumes/my-resumes`);
    const unauthJd = await fetch(`${BASE_URL}/job-descriptions`);
    const unauthAnalysis = await fetch(`${BASE_URL}/analysis`);
    const unauthProfile = await fetch(`${BASE_URL}/profile`);
    const unauthUsersProfile = await fetch(`${BASE_URL}/users/profile`);
    const unauthMe = await fetch(`${BASE_URL}/auth/me`);
    const publicHealth = await fetch(`${BASE_URL}/health`);
    const publicTest = await fetch(`${BASE_URL}/test`);

    const passed = unauthResume.status === 401 &&
                   unauthJd.status === 401 &&
                   unauthAnalysis.status === 401 &&
                   unauthProfile.status === 401 &&
                   unauthUsersProfile.status === 401 &&
                   unauthMe.status === 401 &&
                   publicHealth.status === 200 &&
                   publicTest.status === 200;

    record('1. Unauthenticated Requests Rejected (HTTP 401) & Public Endpoints Allowed (HTTP 200)', passed,
      `Resumes=${unauthResume.status}, JD=${unauthJd.status}, Analysis=${unauthAnalysis.status}, Profile=${unauthProfile.status}, UsersProfile=${unauthUsersProfile.status}, AuthMe=${unauthMe.status}, Health=${publicHealth.status}, Test=${publicTest.status}`);
  } catch (err) {
    record('1. Unauthenticated Requests Rejected (HTTP 401)', false, err.message);
  }

  // 2. Register & Login Valid USER (User A) and User B
  console.log('\n--- TEST 2: Registration & Valid Token Generation ---');
  const emailA = 'phase13_user_a_' + Date.now() + '@example.com';
  const regARes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Aarav Sharma',
      email: emailA,
      phone: '9876543310',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regAData = await regARes.json();
  const tokenA = regAData.data.token;
  const userAId = regAData.data.userId;

  const emailB = 'phase13_user_b_' + Date.now() + '@example.com';
  const regBRes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Pooja Nair',
      email: emailB,
      phone: '9876543311',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regBData = await regBRes.json();
  const tokenB = regBData.data.token;
  const userBId = regBData.data.userId;

  // Create ADMIN User: register as USER then update user_roles to ADMIN (role_id=3)
  const emailAdmin = 'phase13_admin_' + Date.now() + '@example.com';
  const regAdminRes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'System Administrator',
      email: emailAdmin,
      phone: '9876543399',
      password: 'AdminPassword@123',
      confirmPassword: 'AdminPassword@123',
      role: 'USER'
    })
  });
  const regAdminData = await regAdminRes.json();
  const adminUserId = regAdminData.data.userId;

  // Promote to ADMIN in MySQL
  executeSql(`UPDATE user_roles SET role_id = (SELECT id FROM roles WHERE name = 'ADMIN') WHERE user_id = ${adminUserId};`);

  // Login as ADMIN to get fresh JWT with ROLE_ADMIN
  const loginAdminRes = await fetch(BASE_URL + '/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: emailAdmin,
      password: 'AdminPassword@123'
    })
  });
  const loginAdminData = await loginAdminRes.json();
  const tokenAdmin = loginAdminData.data.token;

  record('2. Valid Token Generation (User A, User B, and Seeded Admin)', !!tokenA && !!tokenB && !!tokenAdmin,
    `UserA ID=${userAId}, UserB ID=${userBId}, Admin ID=${adminUserId}`);

  // 3. Invalid Token Handling
  console.log('\n--- TEST 3: Invalid Token Handling ---');
  try {
    const invalidToken = 'Bearer completely.invalid.and.malformed.token';
    const invProfile = await fetch(`${BASE_URL}/profile`, { headers: { 'Authorization': invalidToken } });
    const invResume = await fetch(`${BASE_URL}/resumes/my-resumes`, { headers: { 'Authorization': invalidToken } });
    const invJd = await fetch(`${BASE_URL}/job-descriptions`, { headers: { 'Authorization': invalidToken } });
    const invAnalysis = await fetch(`${BASE_URL}/analysis`, { headers: { 'Authorization': invalidToken } });

    const passed = invProfile.status === 401 && invResume.status === 401 && invJd.status === 401 && invAnalysis.status === 401;
    record('3. Invalid Token Rejection (HTTP 401 Across Protected APIs)', passed,
      `Profile=${invProfile.status}, Resumes=${invResume.status}, JD=${invJd.status}, Analysis=${invAnalysis.status}`);
  } catch (err) {
    record('3. Invalid Token Rejection', false, err.message);
  }

  // 4. Expired Token Handling
  console.log('\n--- TEST 4: Expired Token Handling ---');
  try {
    const expTokenRes = await fetch(`${BASE_URL}/test/expired-token`);
    const expTokenData = await expTokenRes.json();
    const expiredToken = `Bearer ${expTokenData.data}`;

    const expProfile = await fetch(`${BASE_URL}/profile`, { headers: { 'Authorization': expiredToken } });
    const expResume = await fetch(`${BASE_URL}/resumes/my-resumes`, { headers: { 'Authorization': expiredToken } });
    const expJd = await fetch(`${BASE_URL}/job-descriptions`, { headers: { 'Authorization': expiredToken } });
    const expAnalysis = await fetch(`${BASE_URL}/analysis`, { headers: { 'Authorization': expiredToken } });

    const passed = expProfile.status === 401 && expResume.status === 401 && expJd.status === 401 && expAnalysis.status === 401;
    record('4. Expired Token Rejection (HTTP 401 Handled Gracefully Without Crash)', passed,
      `Profile=${expProfile.status}, Resumes=${expResume.status}, JD=${expJd.status}, Analysis=${expAnalysis.status}`);
  } catch (err) {
    record('4. Expired Token Rejection', false, err.message);
  }

  // 5. USER Access & Profile Lifecycle
  console.log('\n--- TEST 5: USER Access & Profile Lifecycle ---');
  try {
    // Read Profile
    const profileRes = await fetch(`${BASE_URL}/profile`, { headers: { 'Authorization': `Bearer ${tokenA}` } });
    const profileData = await profileRes.json();

    // Update Profile
    const updateRes = await fetch(`${BASE_URL}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenA}` },
      body: JSON.stringify({
        fullName: 'Aarav Sharma Updated',
        phone: '9988776655',
        location: 'Mumbai, India'
      })
    });
    const updateData = await updateRes.json();

    // Read via /api/users/profile
    const usersProfileRes = await fetch(`${BASE_URL}/users/profile`, { headers: { 'Authorization': `Bearer ${tokenA}` } });
    const usersProfileData = await usersProfileRes.json();

    // Read via /api/auth/me
    const meRes = await fetch(`${BASE_URL}/auth/me`, { headers: { 'Authorization': `Bearer ${tokenA}` } });
    const meData = await meRes.json();

    const passed = profileRes.status === 200 &&
                   updateRes.status === 200 && updateData.data.fullName === 'Aarav Sharma Updated' &&
                   usersProfileRes.status === 200 && usersProfileData.data.phone === '9988776655' &&
                   meRes.status === 200 && meData.data.location === 'Mumbai, India';

    record('5. USER Profile Access & Update (GET/PUT /api/profile, /api/users/profile, /api/auth/me)', passed,
      `GetStatus=${profileRes.status}, UpdateStatus=${updateRes.status}, NewName="${updateData.data.fullName}", Location="${updateData.data.location}"`);
  } catch (err) {
    record('5. USER Profile Access & Update', false, err.message);
  }

  // Helper SQL functions to create test resume and JD
  function getSkillId(skillName) {
    const out = executeSql(`SELECT id FROM skills WHERE name = '${skillName.replace(/'/g, "\\'")}';`);
    const lines = out.trim().split('\n');
    if (lines.length > 1) {
      return parseInt(lines[1].trim(), 10);
    }
    return null;
  }

  function createResume(userId, title, skills) {
    const insertResSql = `
      INSERT INTO resumes (user_id, file_name, file_type, file_path, status, parsed_text, uploaded_at, created_at, updated_at)
      VALUES (${userId}, '${title}.pdf', 'PDF', 'uploads/${title}.pdf', 'PROCESSED', 'Resume text for ${title}', NOW(), NOW(), NOW());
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

  function createJobDescription(userId, title, reqSkills) {
    const insertJdSql = `
      INSERT INTO job_descriptions (user_id, job_title, company, description, source_type, created_at, updated_at)
      VALUES (${userId}, '${title}', 'Tech Innovations', 'Job Description content for ${title}', 'TEXT', NOW(), NOW());
      SELECT LAST_INSERT_ID() AS id;
    `;
    const jdOut = executeSql(insertJdSql);
    const jdId = parseInt(jdOut.trim().split('\n').pop().trim(), 10);

    for (const sName of reqSkills) {
      const sId = getSkillId(sName);
      if (sId) {
        executeSql(`INSERT IGNORE INTO job_required_skills (job_description_id, skill_id, requirement_type) VALUES (${jdId}, ${sId}, 'REQUIRED');`);
      }
    }
    return jdId;
  }

  // 6. USER Access to Own Domain Resources (Resume, JD, Analysis)
  console.log('\n--- TEST 6: USER Access to Own Domain Resources ---');
  let resumeAId, jdAId, analysisAId;
  try {
    resumeAId = createResume(userAId, 'Aarav_Resume', ['Java', 'Spring Boot', 'MySQL']);
    jdAId = createJobDescription(userAId, 'Backend Developer', ['Java', 'Spring Boot']);

    // User A creates Analysis
    const createAnalysisRes = await fetch(`${BASE_URL}/analysis`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenA}` },
      body: JSON.stringify({ resumeId: resumeAId, jobDescriptionId: jdAId })
    });
    const createAnalysisData = await createAnalysisRes.json();
    analysisAId = createAnalysisData.data.id;

    // User A reads their own resources
    const readResumeRes = await fetch(`${BASE_URL}/resumes/${resumeAId}`, { headers: { 'Authorization': `Bearer ${tokenA}` } });
    const readJdRes = await fetch(`${BASE_URL}/job-descriptions/${jdAId}`, { headers: { 'Authorization': `Bearer ${tokenA}` } });
    const readAnalysisRes = await fetch(`${BASE_URL}/analysis/${analysisAId}`, { headers: { 'Authorization': `Bearer ${tokenA}` } });
    const readGapsRes = await fetch(`${BASE_URL}/analysis/${analysisAId}/skill-gaps`, { headers: { 'Authorization': `Bearer ${tokenA}` } });
    const readRecsRes = await fetch(`${BASE_URL}/analysis/${analysisAId}/recommendations`, { headers: { 'Authorization': `Bearer ${tokenA}` } });

    // User A attempting access to ADMIN endpoint
    const userAdminCheck = await fetch(`${BASE_URL}/admin/check`, { headers: { 'Authorization': `Bearer ${tokenA}` } });
    // User A attempting access to RECRUITER endpoint
    const userRecruiterCheck = await fetch(`${BASE_URL}/recruiter/check`, { headers: { 'Authorization': `Bearer ${tokenA}` } });

    const passed = readResumeRes.status === 200 &&
                   readJdRes.status === 200 &&
                   readAnalysisRes.status === 200 &&
                   readGapsRes.status === 200 &&
                   readRecsRes.status === 200 &&
                   userAdminCheck.status === 403 &&
                   userRecruiterCheck.status === 403;

    record('6. USER Resource Access (Own Resumes, JDs, Analysis Allowed; Admin/Recruiter APIs Blocked with HTTP 403)', passed,
      `Resume=${readResumeRes.status}, JD=${readJdRes.status}, Analysis=${readAnalysisRes.status}, AdminCheck=${userAdminCheck.status} (Expected 403), RecruiterCheck=${userRecruiterCheck.status} (Expected 403)`);
  } catch (err) {
    record('6. USER Resource Access', false, err.message);
  }

  // 7. Cross-User Access Blocked (User B accessing User A resources)
  console.log('\n--- TEST 7: Cross-User Access Blocked (HTTP 403 Forbidden) ---');
  try {
    const crossResume = await fetch(`${BASE_URL}/resumes/${resumeAId}`, { headers: { 'Authorization': `Bearer ${tokenB}` } });
    const crossResumeText = await fetch(`${BASE_URL}/resumes/${resumeAId}/text`, { headers: { 'Authorization': `Bearer ${tokenB}` } });
    const crossJd = await fetch(`${BASE_URL}/job-descriptions/${jdAId}`, { headers: { 'Authorization': `Bearer ${tokenB}` } });
    const crossJdDel = await fetch(`${BASE_URL}/job-descriptions/${jdAId}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${tokenB}` } });
    const crossAnalysis = await fetch(`${BASE_URL}/analysis/${analysisAId}`, { headers: { 'Authorization': `Bearer ${tokenB}` } });
    const crossGaps = await fetch(`${BASE_URL}/analysis/${analysisAId}/skill-gaps`, { headers: { 'Authorization': `Bearer ${tokenB}` } });
    const crossRecs = await fetch(`${BASE_URL}/analysis/${analysisAId}/recommendations`, { headers: { 'Authorization': `Bearer ${tokenB}` } });
    const crossDelAnalysis = await fetch(`${BASE_URL}/analysis/${analysisAId}`, { method: 'DELETE', headers: { 'Authorization': `Bearer ${tokenB}` } });
    const crossOwnerCheck = await fetch(`${BASE_URL}/users/${userAId}/ownership-check`, { headers: { 'Authorization': `Bearer ${tokenB}` } });

    const passed = crossResume.status === 403 &&
                   crossResumeText.status === 403 &&
                   crossJd.status === 403 &&
                   crossJdDel.status === 403 &&
                   crossAnalysis.status === 403 &&
                   crossGaps.status === 403 &&
                   crossRecs.status === 403 &&
                   crossDelAnalysis.status === 403 &&
                   crossOwnerCheck.status === 403;

    record('7. Cross-User Access Blocked Across All Domain Endpoints (HTTP 403 Forbidden)', passed,
      `Resume=${crossResume.status}, ResumeText=${crossResumeText.status}, JD=${crossJd.status}, JDDelete=${crossJdDel.status}, Analysis=${crossAnalysis.status}, SkillGaps=${crossGaps.status}, Recs=${crossRecs.status}, Delete=${crossDelAnalysis.status}, OwnershipCheck=${crossOwnerCheck.status}`);
  } catch (err) {
    record('7. Cross-User Access Blocked', false, err.message);
  }

  // 8. ADMIN Access (Administrative Functions & Elevated Resource Visibility)
  console.log('\n--- TEST 8: ADMIN Access ---');
  try {
    // Admin check endpoint
    const adminCheckRes = await fetch(`${BASE_URL}/admin/check`, { headers: { 'Authorization': `Bearer ${tokenAdmin}` } });
    const adminCheckData = await adminCheckRes.json();

    // Recruiter check endpoint (Admin has elevated recruiter access)
    const adminRecruiterCheck = await fetch(`${BASE_URL}/recruiter/check`, { headers: { 'Authorization': `Bearer ${tokenAdmin}` } });

    // User dashboard check endpoint
    const adminUserCheck = await fetch(`${BASE_URL}/user/dashboard-check`, { headers: { 'Authorization': `Bearer ${tokenAdmin}` } });

    // Admin accessing User A's Resume
    const adminGetResume = await fetch(`${BASE_URL}/resumes/${resumeAId}`, { headers: { 'Authorization': `Bearer ${tokenAdmin}` } });

    // Admin accessing User A's JD
    const adminGetJd = await fetch(`${BASE_URL}/job-descriptions/${jdAId}`, { headers: { 'Authorization': `Bearer ${tokenAdmin}` } });

    // Admin accessing User A's Analysis
    const adminGetAnalysis = await fetch(`${BASE_URL}/analysis/${analysisAId}`, { headers: { 'Authorization': `Bearer ${tokenAdmin}` } });

    // Admin ownership check bypass
    const adminOwnerCheck = await fetch(`${BASE_URL}/users/${userAId}/ownership-check`, { headers: { 'Authorization': `Bearer ${tokenAdmin}` } });

    const passed = adminCheckRes.status === 200 && adminCheckData.data.access === 'ADMIN_LEVEL' &&
                   adminRecruiterCheck.status === 200 &&
                   adminUserCheck.status === 200 &&
                   adminGetResume.status === 200 &&
                   adminGetJd.status === 200 &&
                   adminGetAnalysis.status === 200 &&
                   adminOwnerCheck.status === 200;

    record('8. ADMIN Access (Administrative Endpoints, Elevated Visibility & Ownership Bypass Allowed)', passed,
      `AdminCheck=${adminCheckRes.status}, RecruiterCheck=${adminRecruiterCheck.status}, UserCheck=${adminUserCheck.status}, AdminGetResume=${adminGetResume.status}, AdminGetJd=${adminGetJd.status}, AdminGetAnalysis=${adminGetAnalysis.status}, AdminOwnerCheck=${adminOwnerCheck.status}`);
  } catch (err) {
    record('8. ADMIN Access', false, err.message);
  }

  // 9. Password Hashing Verification (BCrypt in Database, No Plaintext)
  console.log('\n--- TEST 9: Password Hashing Verification ---');
  try {
    const sqlOut = executeSql(`SELECT password FROM users WHERE id = ${userAId};`);
    const lines = sqlOut.trim().split('\n');
    const storedHash = lines.pop().trim();

    const isBcrypt = storedHash.startsWith('$2a$') || storedHash.startsWith('$2b$') || storedHash.startsWith('$2y$');
    const notPlaintext = storedHash !== 'Password@123';

    record('9. Password Hashing Verification (BCrypt Hashed, Plaintext Never Stored)', isBcrypt && notPlaintext,
      `StoredHashPrefix="${storedHash.substring(0, 7)}...", Length=${storedHash.length}`);
  } catch (err) {
    record('9. Password Hashing Verification', false, err.message);
  }

  // 10. User Context Security (Frontend User ID Spoofing Ignored)
  console.log('\n--- TEST 10: Authenticated User Context Integrity ---');
  try {
    // When updating profile, even if frontend tries to pass another ID in payload (if any), only authenticated user A is updated
    const spoofRes = await fetch(`${BASE_URL}/profile`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenA}` },
      body: JSON.stringify({
        fullName: 'Aarav Authentic',
        phone: '1122334455',
        location: 'Pune, India',
        userId: userBId // Malicious spoof attempt in payload
      })
    });
    const spoofData = await spoofRes.json();

    // Verify user B's name in DB was NOT changed
    const userBSql = executeSql(`SELECT full_name FROM users WHERE id = ${userBId};`);
    const userBName = userBSql.trim().split('\n').pop().trim();

    const passed = spoofRes.status === 200 &&
                   spoofData.data.id === userAId && // Returned profile is still User A
                   spoofData.data.fullName === 'Aarav Authentic' &&
                   userBName === 'Pooja Nair'; // User B untouched

    record('10. User Context Integrity (Frontend User ID Spoofing Prevented, Authenticated Identity Enforced)', passed,
      `UpdatedUserId=${spoofData.data.id} (User A), TargetedUserBName="${userBName}" (Untouched)`);
  } catch (err) {
    record('10. User Context Integrity', false, err.message);
  }

  console.log('\n====================================================');
  const allPassed = results.every(r => r.passed);
  const passedCount = results.filter(r => r.passed).length;
  console.log(`SUMMARY: ${passedCount} / ${results.length} TESTS PASSED`);
  console.log('====================================================\n');

  if (!allPassed) {
    process.exit(1);
  }
}

runPhase13Tests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
