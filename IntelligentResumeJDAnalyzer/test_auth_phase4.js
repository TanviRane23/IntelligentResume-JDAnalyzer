const BASE_URL = 'http://localhost:8080/api';

async function runTests() {
  console.log('====================================================');
  console.log('PHASE 4: AUTHENTICATION & AUTHORIZATION AUTOMATED TESTS');
  console.log('====================================================\n');

  let results = [];

  // Helper fetch function
  async function api(path, options = {}) {
    const url = BASE_URL + path;
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });
    let data;
    try {
      data = await res.json();
    } catch(e) {
      data = null;
    }
    return { status: res.status, data };
  }

  // TEST 1: Successful Registration (Candidate User)
  const candidateEmail = 'candidate_' + Date.now() + '@example.com';
  const candidatePayload = {
    fullName: 'Test Candidate',
    email: candidateEmail,
    phone: '9876543210',
    password: 'Password@123',
    confirmPassword: 'Password@123',
    role: 'USER'
  };

  const regRes = await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify(candidatePayload)
  });

  const test1Pass = regRes.status === 201 && regRes.data.success && regRes.data.data.token;
  const candidateToken = test1Pass ? regRes.data.data.token : null;
  const candidateId = test1Pass ? regRes.data.data.userId : null;
  results.push({ id: 1, name: 'Successful User Registration', expected: 201, actual: regRes.status, pass: test1Pass });

  // TEST 2: Duplicate Email Registration (Must return 409 Conflict)
  const dupRes = await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify(candidatePayload)
  });
  const test2Pass = dupRes.status === 409 && !dupRes.data.success;
  results.push({ id: 2, name: 'Duplicate Email Conflict Check', expected: 409, actual: dupRes.status, pass: test2Pass });

  // TEST 3: Invalid Email Format (Must return 400 Bad Request)
  const invalidEmailRes = await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      ...candidatePayload,
      email: 'not-an-email'
    })
  });
  const test3Pass = invalidEmailRes.status === 400 && !invalidEmailRes.data.success;
  results.push({ id: 3, name: 'Invalid Email Validation Check', expected: 400, actual: invalidEmailRes.status, pass: test3Pass });

  // TEST 4: Weak / Short Password (Must return 400 Bad Request)
  const weakPwRes = await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      ...candidatePayload,
      email: 'weak_' + Date.now() + '@example.com',
      password: '123',
      confirmPassword: '123'
    })
  });
  const test4Pass = weakPwRes.status === 400 && !weakPwRes.data.success;
  results.push({ id: 4, name: 'Weak Password (< 6 chars) Validation', expected: 400, actual: weakPwRes.status, pass: test4Pass });

  // TEST 4b: Direct Admin Registration Prohibition (Must return 400 Bad Request)
  const adminRegRes = await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      ...candidatePayload,
      email: 'admin_try_' + Date.now() + '@example.com',
      role: 'ADMIN'
    })
  });
  const test4bPass = adminRegRes.status === 400 && !adminRegRes.data.success;
  results.push({ id: '4b', name: 'Direct ADMIN Registration Restriction', expected: 400, actual: adminRegRes.status, pass: test4bPass });

  // TEST 5: Wrong Password Login (Must return 401 Unauthorized)
  const wrongLoginRes = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: candidateEmail,
      password: 'WrongPassword@999'
    })
  });
  const test5Pass = wrongLoginRes.status === 401 && !wrongLoginRes.data.success;
  results.push({ id: 5, name: 'Wrong Password Login Authentication', expected: 401, actual: wrongLoginRes.status, pass: test5Pass });

  // TEST 6: Correct Login (Must return 200 OK + JWT Token)
  const loginRes = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: candidateEmail,
      password: 'Password@123'
    })
  });
  const test6Pass = loginRes.status === 200 && loginRes.data.success && loginRes.data.data.token;
  results.push({ id: 6, name: 'Correct Credentials Login', expected: 200, actual: loginRes.status, pass: test6Pass });

  // TEST 7: USER Authorization on User Endpoint (Must return 200 OK)
  const userCheckRes = await api('/user/dashboard-check', {
    headers: { 'Authorization': 'Bearer ' + candidateToken }
  });
  const test7Pass = userCheckRes.status === 200 && userCheckRes.data.success;
  results.push({ id: 7, name: 'USER Access to User Endpoint', expected: 200, actual: userCheckRes.status, pass: test7Pass });

  // TEST 8a: Normal USER accessing ADMIN Endpoint (Must return 403 Forbidden)
  const userToAdminRes = await api('/admin/check', {
    headers: { 'Authorization': 'Bearer ' + candidateToken }
  });
  const test8aPass = userToAdminRes.status === 403 && !userToAdminRes.data.success;
  results.push({ id: '8a', name: 'USER Denied on ADMIN Endpoint', expected: 403, actual: userToAdminRes.status, pass: test8aPass });

  // TEST 8b: ADMIN Authorization on ADMIN Endpoint (Must return 200 OK)
  const adminEmail = 'admin_user_' + Date.now() + '@example.com';
  const adminUserRegRes = await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'System Administrator',
      email: adminEmail,
      phone: '9000000000',
      password: 'AdminPassword@123',
      confirmPassword: 'AdminPassword@123',
      role: 'USER'
    })
  });
  const createdAdminId = adminUserRegRes.data?.data?.userId;
  // Promote to ADMIN in DB
  const { execSync } = require('child_process');
  try {
    const sqlCmd = `USE intelligent_resume_analyzer; INSERT INTO user_roles (user_id, role_id) VALUES (${createdAdminId}, 3);`;
    execSync(`powershell -Command "Set-Content -Path 'grant_admin.sql' -Value '${sqlCmd}'; Get-Content grant_admin.sql | & 'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe' -u root -pTanvi@212323; Remove-Item 'grant_admin.sql'"`, { stdio: 'ignore' });
  } catch(e) {}
  // Login as Admin to get fresh token with ADMIN role
  const adminLoginRes = await api('/auth/login', {
    method: 'POST',
    body: JSON.stringify({
      email: adminEmail,
      password: 'AdminPassword@123'
    })
  });
  const adminToken = adminLoginRes.data?.data?.token;
  const adminCheckRes = await api('/admin/check', {
    headers: { 'Authorization': 'Bearer ' + adminToken }
  });
  const test8bPass = adminCheckRes.status === 200 && adminCheckRes.data.success;
  results.push({ id: '8b', name: 'ADMIN Access to ADMIN Endpoint', expected: 200, actual: adminCheckRes.status, pass: test8bPass });

  // TEST 9a: Successful Recruiter Registration & Access
  const recruiterEmail = 'recruiter_' + Date.now() + '@example.com';
  const recruiterRegRes = await api('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName: 'Test Recruiter',
      email: recruiterEmail,
      phone: '9123456780',
      password: 'Recruiter@123',
      confirmPassword: 'Recruiter@123',
      role: 'RECRUITER'
    })
  });
  const recruiterToken = recruiterRegRes.data?.data?.token;
  const recruiterCheckRes = await api('/recruiter/check', {
    headers: { 'Authorization': 'Bearer ' + recruiterToken }
  });
  const test9aPass = recruiterCheckRes.status === 200 && recruiterCheckRes.data.success;
  results.push({ id: '9a', name: 'RECRUITER Access to Recruiter Endpoint', expected: 200, actual: recruiterCheckRes.status, pass: test9aPass });

  // TEST 9b: Normal USER accessing RECRUITER Endpoint (Must return 403 Forbidden)
  const userToRecruiterRes = await api('/recruiter/check', {
    headers: { 'Authorization': 'Bearer ' + candidateToken }
  });
  const test9bPass = userToRecruiterRes.status === 403 && !userToRecruiterRes.data.success;
  results.push({ id: '9b', name: 'USER Denied on RECRUITER Endpoint', expected: 403, actual: userToRecruiterRes.status, pass: test9bPass });

  // TEST 10: Unauthorized Endpoint Access (No Token, Must return 401 Unauthorized)
  const unauthRes = await api('/auth/me');
  const test10Pass = unauthRes.status === 401 && !unauthRes.data.success;
  results.push({ id: 10, name: 'Unauthorized Endpoint Access (No Token)', expected: 401, actual: unauthRes.status, pass: test10Pass });

  // TEST 11a: Authenticated User accessing Own Data (Ownership PASS - 200 OK)
  const ownRes = await api(`/users/${candidateId}/ownership-check`, {
    headers: { 'Authorization': 'Bearer ' + candidateToken }
  });
  const test11aPass = ownRes.status === 200 && ownRes.data.success;
  results.push({ id: '11a', name: 'Resource Ownership Access (Self)', expected: 200, actual: ownRes.status, pass: test11aPass });

  // TEST 11b: Authenticated User accessing Another User's Data (Ownership FAIL - 403 Forbidden)
  const otherUserId = candidateId + 9999;
  const otherRes = await api(`/users/${otherUserId}/ownership-check`, {
    headers: { 'Authorization': 'Bearer ' + candidateToken }
  });
  const test11bPass = otherRes.status === 403 && !otherRes.data.success;
  results.push({ id: '11b', name: 'Cross-User Resource Ownership Block (Other)', expected: 403, actual: otherRes.status, pass: test11bPass });

  // TEST 12: Profile endpoint (/api/auth/me) with valid token (Must return 200 OK and NO password)
  const profileRes = await api('/auth/me', {
    headers: { 'Authorization': 'Bearer ' + candidateToken }
  });
  const profileHasNoPassword = profileRes.data?.data && profileRes.data.data.password === undefined;
  const test12Pass = profileRes.status === 200 && profileHasNoPassword;
  results.push({ id: 12, name: 'Profile API (/api/auth/me) Password Sanitization', expected: 200, actual: profileRes.status, pass: test12Pass });

  // Summary output
  console.log('----------------------------------------------------');
  results.forEach(r => {
    const mark = r.pass ? '✓ PASS' : '✗ FAIL';
    console.log(`[${mark}] TEST ${r.id}: ${r.name} (HTTP ${r.actual} / expected ${r.expected})`);
  });
  console.log('----------------------------------------------------');

  const allPassed = results.every(r => r.pass);
  console.log(`\nOVERALL RESULT: ${allPassed ? 'ALL TESTS PASSED SUCCESSFULLY!' : 'SOME TESTS FAILED.'}`);
}

runTests().catch(console.error);
