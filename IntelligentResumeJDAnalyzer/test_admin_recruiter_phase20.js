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

async function runPhase20Tests() {
  console.log('====================================================');
  console.log('PHASE 20: ADMIN & RECRUITER FEATURES TEST SUITE');
  console.log('====================================================\n');

  let results = [];
  function record(name, passed, details) {
    results.push({ name, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark}: ${name}`);
    if (details) console.log(`   ${details}`);
  }

  const ts = Date.now();
  const candidateEmail = `candidate_p20_${ts}@example.com`;
  const recruiterEmail = `recruiter_p20_${ts}@example.com`;
  const adminEmail = `admin_p20_${ts}@example.com`;
  const commonPassword = 'Password@123';

  // 1. REGISTER CANDIDATE (ROLE_USER)
  console.log('--- Step 1: Register Test Users ---');
  const regUserRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Candidate Charlie',
      email: candidateEmail,
      phone: '+1 555-111-2222',
      password: commonPassword,
      confirmPassword: commonPassword,
      role: 'USER'
    })
  });
  const regUserData = await regUserRes.json();
  const userToken = regUserData.data.token;
  const candidateUserId = regUserData.data.userId;
  console.log(`Candidate registered: ID=${candidateUserId}, Email=${candidateEmail}`);

  // 2. REGISTER RECRUITER (ROLE_RECRUITER)
  const regRecruiterRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Rachel Recruiter',
      email: recruiterEmail,
      phone: '+1 555-333-4444',
      password: commonPassword,
      confirmPassword: commonPassword,
      role: 'RECRUITER'
    })
  });
  const regRecruiterData = await regRecruiterRes.json();
  const recruiterToken = regRecruiterData.data.token;
  const recruiterUserId = regRecruiterData.data.userId;
  console.log(`Recruiter registered: ID=${recruiterUserId}, Email=${recruiterEmail}`);

  // 3. REGISTER & PROMOTE ADMIN (ROLE_ADMIN)
  const regAdminRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Adam Administrator',
      email: adminEmail,
      phone: '+1 555-555-6666',
      password: commonPassword,
      confirmPassword: commonPassword,
      role: 'USER'
    })
  });
  const regAdminData = await regAdminRes.json();
  const adminUserId = regAdminData.data.userId;

  // Elevate to ADMIN in database
  executeSql(`UPDATE user_roles SET role_id = (SELECT id FROM roles WHERE name = 'ADMIN') WHERE user_id = ${adminUserId};`);

  // Login as ADMIN to get fresh JWT with ROLE_ADMIN
  const loginAdminRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: adminEmail, password: commonPassword })
  });
  const loginAdminData = await loginAdminRes.json();
  const adminToken = loginAdminData.data.token;
  console.log(`Admin registered & promoted: ID=${adminUserId}, Email=${adminEmail}\n`);

  // =========================================================================
  // TEST 1: UNAUTHENTICATED ACCESS
  // =========================================================================
  console.log('--- TEST 1: Unauthenticated Access ---');
  try {
    const unauthAdminStats = await fetch(`${BASE_URL}/admin/stats`);
    const unauthAdminUsers = await fetch(`${BASE_URL}/admin/users`);
    const unauthRecruiterStats = await fetch(`${BASE_URL}/recruiter/stats`);
    const unauthRecruiterCandidates = await fetch(`${BASE_URL}/recruiter/candidates`);

    const passed = unauthAdminStats.status === 401 &&
                   unauthAdminUsers.status === 401 &&
                   unauthRecruiterStats.status === 401 &&
                   unauthRecruiterCandidates.status === 401;

    record('1. Unauthenticated Requests Denied (HTTP 401)', passed,
      `AdminStats=${unauthAdminStats.status}, AdminUsers=${unauthAdminUsers.status}, RecruiterStats=${unauthRecruiterStats.status}, RecruiterCandidates=${unauthRecruiterCandidates.status}`);
  } catch (e) {
    record('1. Unauthenticated Requests Denied', false, e.message);
  }

  // =========================================================================
  // TEST 2: USER (CANDIDATE) ACCESS DENIED TO ADMIN & RECRUITER APIS
  // =========================================================================
  console.log('\n--- TEST 2: Normal Candidate USER Denied (HTTP 403) ---');
  try {
    const userAdminStats = await fetch(`${BASE_URL}/admin/stats`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const userAdminUsers = await fetch(`${BASE_URL}/admin/users`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const userAdminSkills = await fetch(`${BASE_URL}/admin/skills`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${userToken}`
      },
      body: JSON.stringify({ name: 'Hacking Skill', category: 'Security' })
    });
    const userRecruiterStats = await fetch(`${BASE_URL}/recruiter/stats`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });
    const userRecruiterCandidates = await fetch(`${BASE_URL}/recruiter/candidates`, {
      headers: { 'Authorization': `Bearer ${userToken}` }
    });

    const passed = userAdminStats.status === 403 &&
                   userAdminUsers.status === 403 &&
                   userAdminSkills.status === 403 &&
                   userRecruiterStats.status === 403 &&
                   userRecruiterCandidates.status === 403;

    record('2. Candidate USER Denied Admin & Recruiter APIs (HTTP 403 Forbidden)', passed,
      `AdminStats=${userAdminStats.status}, AdminUsers=${userAdminUsers.status}, AdminSkills=${userAdminSkills.status}, RecruiterStats=${userRecruiterStats.status}, RecruiterCandidates=${userRecruiterCandidates.status}`);
  } catch (e) {
    record('2. Candidate USER Denied', false, e.message);
  }

  // =========================================================================
  // TEST 3: CROSS-ROLE ACCESS (RECRUITER DENIED ADMIN APIS)
  // =========================================================================
  console.log('\n--- TEST 3: Cross-Role Access (RECRUITER Denied Admin Endpoints) ---');
  try {
    const recAdminStats = await fetch(`${BASE_URL}/admin/stats`, {
      headers: { 'Authorization': `Bearer ${recruiterToken}` }
    });
    const recAdminUsers = await fetch(`${BASE_URL}/admin/users`, {
      headers: { 'Authorization': `Bearer ${recruiterToken}` }
    });
    const recAdminStatus = await fetch(`${BASE_URL}/admin/users/${candidateUserId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${recruiterToken}`
      },
      body: JSON.stringify({ status: 'SUSPENDED' })
    });
    const recAdminSkillCreate = await fetch(`${BASE_URL}/admin/skills`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${recruiterToken}`
      },
      body: JSON.stringify({ name: 'Recruiter Skill', category: 'HR' })
    });

    const passed = recAdminStats.status === 403 &&
                   recAdminUsers.status === 403 &&
                   recAdminStatus.status === 403 &&
                   recAdminSkillCreate.status === 403;

    record('3. RECRUITER Denied Admin Endpoints (HTTP 403 Forbidden)', passed,
      `AdminStats=${recAdminStats.status}, AdminUsers=${recAdminUsers.status}, AdminStatus=${recAdminStatus.status}, AdminSkillCreate=${recAdminSkillCreate.status}`);
  } catch (e) {
    record('3. RECRUITER Denied Admin Endpoints', false, e.message);
  }

  // =========================================================================
  // TEST 4: RECRUITER ACCESS (AUTHORIZED SCOPE)
  // =========================================================================
  console.log('\n--- TEST 4: RECRUITER Access to Recruiter Portal ---');
  try {
    // 4a. Recruiter stats
    const recStatsRes = await fetch(`${BASE_URL}/recruiter/stats`, {
      headers: { 'Authorization': `Bearer ${recruiterToken}` }
    });
    const recStatsData = await recStatsRes.json();

    // 4b. Recruiter creates a job description
    const createJdRes = await fetch(`${BASE_URL}/job-descriptions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${recruiterToken}`
      },
      body: JSON.stringify({
        jobTitle: 'Senior Cloud Architect',
        company: 'Cloud Innovators Corp',
        description: 'Looking for a Senior Cloud Architect with expertise in AWS, Kubernetes, Terraform, and Python.'
      })
    });
    const createJdData = await createJdRes.json();
    const recruiterJdId = createJdData.data?.id;

    // 4c. Recruiter fetches their job descriptions via recruiter endpoint
    const recJdsRes = await fetch(`${BASE_URL}/recruiter/job-descriptions`, {
      headers: { 'Authorization': `Bearer ${recruiterToken}` }
    });
    const recJdsData = await recJdsRes.json();
    const hasMyJd = recJdsData.data?.some(j => j.id === recruiterJdId);

    // 4d. Recruiter fetches candidate views
    const recCandidatesRes = await fetch(`${BASE_URL}/recruiter/candidates`, {
      headers: { 'Authorization': `Bearer ${recruiterToken}` }
    });
    const recCandidatesData = await recCandidatesRes.json();

    // Verify privacy: candidate views must never expose password or secret tokens
    const candidateList = recCandidatesData.data || [];
    const noPasswordsExposed = candidateList.every(c => !('password' in c) && !('token' in c));

    const passed = recStatsRes.status === 200 && recStatsData.success &&
                   createJdRes.status === 201 &&
                   recJdsRes.status === 200 && hasMyJd &&
                   recCandidatesRes.status === 200 && noPasswordsExposed;

    record('4. RECRUITER Access to Authorized Features & Candidate Privacy', passed,
      `Stats HTTP=${recStatsRes.status}, Post JD HTTP=${createJdRes.status}, JD List HTTP=${recJdsRes.status}, Candidate List HTTP=${recCandidatesRes.status}, Privacy Preserved=${noPasswordsExposed}`);
  } catch (e) {
    record('4. RECRUITER Access', false, e.message);
  }

  // =========================================================================
  // TEST 5: ADMIN ACCESS (SYSTEM STATS, USER OVERVIEW, STATUS & SKILLS)
  // =========================================================================
  console.log('\n--- TEST 5: ADMIN Access (Full System Oversight) ---');
  let testSkillId = null;
  try {
    // 5a. Admin stats
    const adminStatsRes = await fetch(`${BASE_URL}/admin/stats`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const adminStatsData = await adminStatsRes.json();
    const hasStats = adminStatsData.data?.totalUsers >= 3 &&
                     adminStatsData.data?.systemStatus === 'OPERATIONAL';

    // 5b. Admin user overview
    const adminUsersRes = await fetch(`${BASE_URL}/admin/users`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const adminUsersData = await adminUsersRes.json();
    const usersList = adminUsersData.data || [];
    const containsAllUsers = usersList.some(u => u.id === candidateUserId) &&
                             usersList.some(u => u.id === recruiterUserId) &&
                             usersList.some(u => u.id === adminUserId);
    const noPasswordsInUsers = usersList.every(u => !('password' in u));

    // 5c. Admin Account Status Management: Suspend Candidate
    const suspendRes = await fetch(`${BASE_URL}/admin/users/${candidateUserId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({ status: 'SUSPENDED' })
    });
    const suspendData = await suspendRes.json();
    const candidateSuspended = suspendRes.status === 200 && suspendData.data?.status === 'SUSPENDED';

    // Reactivate Candidate
    const activateRes = await fetch(`${BASE_URL}/admin/users/${candidateUserId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({ status: 'ACTIVE' })
    });
    const activateData = await activateRes.json();
    const candidateReactivated = activateRes.status === 200 && activateData.data?.status === 'ACTIVE';

    // 5d. Admin Skill Management (Create, Update, Delete)
    const skillName = `TestSkill_P20_${ts}`;
    const createSkillRes = await fetch(`${BASE_URL}/admin/skills`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        name: skillName,
        category: 'Cloud Architecture',
        status: 'ACTIVE'
      })
    });
    const createSkillData = await createSkillRes.json();
    testSkillId = createSkillData.data?.id;
    const skillCreated = createSkillRes.status === 201 && createSkillData.data?.name === skillName;

    // Update Skill
    const updateSkillRes = await fetch(`${BASE_URL}/admin/skills/${testSkillId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${adminToken}`
      },
      body: JSON.stringify({
        name: `${skillName}_Updated`,
        category: 'Enterprise Cloud'
      })
    });
    const updateSkillData = await updateSkillRes.json();
    const skillUpdated = updateSkillRes.status === 200 && updateSkillData.data?.name === `${skillName}_Updated`;

    // Delete Skill
    const deleteSkillRes = await fetch(`${BASE_URL}/admin/skills/${testSkillId}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const skillDeleted = deleteSkillRes.status === 200;

    // 5e. Admin access to recruiter stats (supervisory role)
    const adminRecruiterStats = await fetch(`${BASE_URL}/recruiter/stats`, {
      headers: { 'Authorization': `Bearer ${adminToken}` }
    });
    const adminSuperAccess = adminRecruiterStats.status === 200;

    const passed = adminStatsRes.status === 200 && hasStats &&
                   adminUsersRes.status === 200 && containsAllUsers && noPasswordsInUsers &&
                   candidateSuspended && candidateReactivated &&
                   skillCreated && skillUpdated && skillDeleted &&
                   adminSuperAccess;

    record('5. ADMIN Full Functionality (Stats, Users, Status, Skills, Super-Access)', passed,
      `Stats=${hasStats}, Users=${containsAllUsers}, PasswordsHidden=${noPasswordsInUsers}, Suspend/Reactivate=${candidateSuspended && candidateReactivated}, SkillCRUD=${skillCreated && skillUpdated && skillDeleted}, SuperAccess=${adminSuperAccess}`);
  } catch (e) {
    record('5. ADMIN Full Functionality', false, e.message);
  }

  // =========================================================================
  // SUMMARY
  // =========================================================================
  console.log('\n====================================================');
  console.log('PHASE 20 TEST SUMMARY');
  console.log('====================================================');
  const allPassed = results.every(r => r.passed);
  console.log(`Total Tests : ${results.length}`);
  console.log(`Passed      : ${results.filter(r => r.passed).length}`);
  console.log(`Failed      : ${results.filter(r => !r.passed).length}`);
  console.log(`Status      : ${allPassed ? 'ALL TESTS PASSED ✅' : 'FAILURES ENCOUNTERED ❌'}`);
  console.log('====================================================\n');

  if (!allPassed) {
    process.exit(1);
  }
}

runPhase20Tests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
