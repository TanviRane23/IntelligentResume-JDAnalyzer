const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:8080/api';

// Multipart FormData builder in pure Node.js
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
    contentType: `multipart/form-data; boundary=${boundary}`
  };
}

async function runPhase19Tests() {
  console.log('====================================================');
  console.log('PHASE 19: PROFILE & RESUME MANAGEMENT TEST SUITE');
  console.log('====================================================\n');

  let results = [];
  function record(name, passed, details) {
    results.push({ name, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark}: ${name}`);
    if (details) console.log(`   ${details}`);
  }

  const ts = Date.now();
  const userAEmail = `usera_phase19_${ts}@example.com`;
  const userBEmail = `userb_phase19_${ts}@example.com`;
  const userAPass = 'Password@123';
  const userBPass = 'Password@123';

  // 1. REGISTER USERS
  console.log('--- Step 1: Register Test Users ---');
  const regARes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Alice Candidate',
      email: userAEmail,
      phone: '+1 555-123-4567',
      password: userAPass,
      confirmPassword: userAPass,
      role: 'USER'
    })
  });
  const regAData = await regARes.json();
  let tokenA = regAData.data.token;
  const userAId = regAData.data.userId;
  console.log(`User A registered: ID=${userAId}, Email=${userAEmail}`);

  const regBRes = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Bob Candidate',
      email: userBEmail,
      phone: '+1 555-987-6543',
      password: userBPass,
      confirmPassword: userBPass,
      role: 'USER'
    })
  });
  const regBData = await regBRes.json();
  const tokenB = regBData.data.token;
  const userBId = regBData.data.userId;
  console.log(`User B registered: ID=${userBId}, Email=${userBEmail}\n`);

  // 2. PROFILE RETRIEVAL TEST
  console.log('--- Step 2: Profile Retrieval Test ---');
  try {
    const profRes = await fetch(`${BASE_URL}/profile`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const profData = await profRes.json();

    const noPassword = profData.data && !('password' in profData.data);
    const hasFields = profData.data?.fullName === 'Alice Candidate' &&
                      profData.data?.email?.toLowerCase() === userAEmail.toLowerCase() &&
                      profData.data?.phone === '+1 555-123-4567';

    record('Profile Retrieval (/api/profile)',
      profRes.status === 200 && profData.success && hasFields && noPassword,
      `Retrieved: Name="${profData.data?.fullName}", Email="${profData.data?.email}", Password exposed=${!noPassword}`
    );
  } catch (e) {
    record('Profile Retrieval (/api/profile)', false, e.message);
  }

  // 3. PROFILE UPDATE TEST (name, phone, location, email)
  console.log('\n--- Step 3: Profile Update Test ---');
  const updatedEmailA = `alicedev_updated_${ts}@example.com`;
  try {
    const updateRes = await fetch(`${BASE_URL}/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({
        fullName: 'Alice Developer',
        email: updatedEmailA,
        phone: '+91 98765 43210',
        location: 'Bengaluru, India'
      })
    });
    const updateData = await updateRes.json();

    const updatedNoPassword = updateData.data && !('password' in updateData.data);
    const fieldsMatch = updateData.data?.fullName === 'Alice Developer' &&
                        updateData.data?.email === updatedEmailA &&
                        updateData.data?.phone === '+91 98765 43210' &&
                        updateData.data?.location === 'Bengaluru, India';

    // Verify persistence via GET
    const getUpdatedRes = await fetch(`${BASE_URL}/profile`, {
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const getUpdatedData = await getUpdatedRes.json();
    const persisted = getUpdatedData.data?.email === updatedEmailA &&
                      getUpdatedData.data?.location === 'Bengaluru, India';

    // Re-authenticate with new credentials to verify login works with updated email
    const loginNewRes = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: updatedEmailA, password: userAPass })
    });
    const loginNewData = await loginNewRes.json();
    if (loginNewData.success && loginNewData.data?.token) {
      tokenA = loginNewData.data.token;
    }

    record('Profile Update (name, phone, location, email without password exposure)',
      updateRes.status === 200 && updateData.success && fieldsMatch && updatedNoPassword && persisted && loginNewRes.status === 200,
      `Updated: Name="${updateData.data?.fullName}", Email="${updateData.data?.email}", Location="${updateData.data?.location}"`
    );
  } catch (e) {
    record('Profile Update', false, e.message);
  }

  // 4. VALIDATION & BACKEND ERROR HANDLING TEST
  console.log('\n--- Step 4: Profile Validation & Error Handling ---');
  // 4a. Invalid email format
  try {
    const invalidEmailRes = await fetch(`${BASE_URL}/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({
        fullName: 'Alice Developer',
        email: 'invalid-email-format'
      })
    });
    record('Validation: Reject Invalid Email Format',
      invalidEmailRes.status === 400,
      `Expected status 400, received ${invalidEmailRes.status}`
    );
  } catch (e) {
    record('Validation: Reject Invalid Email Format', false, e.message);
  }

  // 4b. Duplicate email conflict (User A tries to take User B's email)
  try {
    const dupEmailRes = await fetch(`${BASE_URL}/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${tokenA}`
      },
      body: JSON.stringify({
        fullName: 'Alice Developer',
        email: userBEmail
      })
    });
    const dupData = await dupEmailRes.json();
    record('Validation: Reject Duplicate Email Address Conflict',
      dupEmailRes.status === 400 && !dupData.success,
      `Backend message: "${dupData.message}"`
    );
  } catch (e) {
    record('Validation: Reject Duplicate Email Address Conflict', false, e.message);
  }

  // 5. RESUME UPLOAD & LIST TEST
  console.log('\n--- Step 5: Resume Upload & List Test ---');
  let resumeA1Id = null;
  let resumeA2Id = null;
  let resumeA1Path = null;
  let resumeBId = null;

  try {
    const pdfPath = path.join(__dirname, 'backend', 'test_documents', 'valid_sample.pdf');
    let pdfBuffer;
    if (fs.existsSync(pdfPath)) {
      pdfBuffer = fs.readFileSync(pdfPath);
    } else {
      pdfBuffer = Buffer.from(
        '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R >>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n164\n%%EOF',
        'utf-8'
      );
    }

    // User A uploads Resume 1
    const upload1 = buildMultipartBody(pdfBuffer, 'Alice_Backend_Resume.pdf', 'application/pdf');
    const up1Res = await fetch(`${BASE_URL}/resumes/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': upload1.contentType,
        'Authorization': `Bearer ${tokenA}`
      },
      body: upload1.body
    });
    const up1Data = await up1Res.json();
    resumeA1Id = up1Data.data?.id;
    resumeA1Path = up1Data.data?.filePath;

    // User A uploads Resume 2
    const upload2 = buildMultipartBody(pdfBuffer, 'Alice_FullStack_Resume.pdf', 'application/pdf');
    const up2Res = await fetch(`${BASE_URL}/resumes/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': upload2.contentType,
        'Authorization': `Bearer ${tokenA}`
      },
      body: upload2.body
    });
    const up2Data = await up2Res.json();
    resumeA2Id = up2Data.data?.id;

    // User B uploads Resume 3
    const upload3 = buildMultipartBody(pdfBuffer, 'Bob_DataScience_Resume.pdf', 'application/pdf');
    const up3Res = await fetch(`${BASE_URL}/resumes/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': upload3.contentType,
        'Authorization': `Bearer ${tokenB}`
      },
      body: upload3.body
    });
    const up3Data = await up3Res.json();
    resumeBId = up3Data.data?.id;

    // User A fetches their resume list
    const listRes = await fetch(`${BASE_URL}/resumes`, {
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const listData = await listRes.json();
    const resumesA = listData.data || [];

    const containsOwnResumes = resumesA.some(r => r.id === resumeA1Id) &&
                               resumesA.some(r => r.id === resumeA2Id);
    const excludesOtherResumes = !resumesA.some(r => r.id === resumeBId);
    const hasProcessingStatus = resumesA.length > 0 && resumesA.every(r => ['UPLOADED', 'PROCESSING', 'PROCESSED', 'FAILED'].includes(r.status));

    record('Resume List & Status Verification (/api/resumes)',
      listRes.status === 200 && containsOwnResumes && excludesOtherResumes && hasProcessingStatus,
      `User A has ${resumesA.length} resumes. Statuses: [${resumesA.map(r => r.status).join(', ')}]`
    );
  } catch (e) {
    record('Resume List & Status Verification', false, e.message);
  }

  // 6. RESUME DELETION TEST
  console.log('\n--- Step 6: Resume Deletion Test ---');
  try {
    const delRes = await fetch(`${BASE_URL}/resumes/${resumeA1Id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const delData = await delRes.json();

    // Verify User A's list no longer contains Resume 1
    const listAfterDelRes = await fetch(`${BASE_URL}/resumes`, {
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const listAfterDelData = await listAfterDelRes.json();
    const resumesAfterDel = listAfterDelData.data || [];
    const isGoneFromList = !resumesAfterDel.some(r => r.id === resumeA1Id);
    const resume2StillPresent = resumesAfterDel.some(r => r.id === resumeA2Id);

    // Verify physical file was deleted from disk
    let fileStillExists = false;
    if (resumeA1Path && fs.existsSync(resumeA1Path)) {
      fileStillExists = true;
    }

    record('Resume Deletion (/api/resumes/{id})',
      delRes.status === 200 && delData.success && isGoneFromList && resume2StillPresent && !fileStillExists,
      `Resume ID=${resumeA1Id} deleted. In list: ${!isGoneFromList}, Physical file exists: ${fileStillExists}`
    );
  } catch (e) {
    record('Resume Deletion', false, e.message);
  }

  // 7. OWNERSHIP ENFORCEMENT TEST (Do not delete/access files belonging to another user)
  console.log('\n--- Step 7: Ownership Enforcement Test ---');
  try {
    // 7a. User B tries to DELETE User A's remaining Resume 2
    const unauthorizedDelRes = await fetch(`${BASE_URL}/resumes/${resumeA2Id}`, {
      method: 'DELETE',
      headers: { 'Authorization': `Bearer ${tokenB}` }
    });
    const unauthorizedDelData = await unauthorizedDelRes.json();

    // 7b. User B tries to GET User A's Resume 2
    const unauthorizedGetRes = await fetch(`${BASE_URL}/resumes/${resumeA2Id}`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenB}` }
    });

    // 7c. User B tries to download User A's Resume 2
    const unauthorizedDownloadRes = await fetch(`${BASE_URL}/resumes/${resumeA2Id}/download`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenB}` }
    });

    // Verify User A's resume is STILL safe and alive
    const verifySafeRes = await fetch(`${BASE_URL}/resumes/${resumeA2Id}`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${tokenA}` }
    });
    const verifySafeData = await verifySafeRes.json();
    const isStillIntact = verifySafeRes.status === 200 && verifySafeData.data?.id === resumeA2Id;

    record('Ownership Enforcement: Cross-User Delete Blocked (HTTP 403)',
      unauthorizedDelRes.status === 403 && !unauthorizedDelData.success && isStillIntact,
      `User B DELETE User A's resume returned HTTP ${unauthorizedDelRes.status}. Resume still intact: ${isStillIntact}`
    );

    record('Ownership Enforcement: Cross-User Access Blocked (HTTP 403)',
      unauthorizedGetRes.status === 403 && unauthorizedDownloadRes.status === 403,
      `User B GET returned HTTP ${unauthorizedGetRes.status}, Download returned HTTP ${unauthorizedDownloadRes.status}`
    );
  } catch (e) {
    record('Ownership Enforcement', false, e.message);
  }

  // 8. SUMMARY
  console.log('\n====================================================');
  console.log('PHASE 19 TEST SUMMARY');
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

runPhase19Tests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
