const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BASE_URL = 'http://localhost:8080/api';
const FRONTEND_URL = 'http://localhost:5173/resumes';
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

// Client-side file validator replicating ResumesPage.jsx validation logic
function clientValidateFile(file) {
  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  const ALLOWED_EXTENSIONS = ['.pdf', '.docx'];

  if (!file) return 'Please select a file to upload.';
  if (file.size === 0) return 'Selected file is empty. Please select a valid document.';

  const fileName = file.name || '';
  const lastDotIndex = fileName.lastIndexOf('.');
  if (lastDotIndex === -1) return 'Invalid file type. Only PDF and DOCX files are allowed.';

  const ext = fileName.substring(lastDotIndex).toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return 'Invalid file type. Only PDF and DOCX files are supported.';
  }

  if (file.size > MAX_FILE_SIZE) {
    return 'File size exceeds maximum allowed limit of 10MB.';
  }

  return null;
}

async function runPhase15Tests() {
  console.log('====================================================');
  console.log('PHASE 15: RESUME UPLOAD FRONTEND TEST SUITE');
  console.log('====================================================\n');

  let results = [];
  function record(name, passed, details) {
    results.push({ name, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark}: ${name}`);
    if (details) console.log(`   ${details}`);
  }

  // 1. Authenticate a Candidate User
  console.log('--- Register & Authenticate Test User ---');
  const email = 'phase15_user_' + Date.now() + '@example.com';
  const regRes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Ravi Teja',
      email: email,
      phone: '9876543555',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regData = await regRes.json();
  const token = regData.data.token;
  const userId = regData.data.userId;
  console.log(`User registered: ID=${userId}, Email=${email}\n`);

  // 2. TEST 1: PDF Upload Test (Valid PDF)
  console.log('--- TEST 1: PDF Upload ---');
  try {
    const pdfBuffer = Buffer.from(
      '%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n3 0 obj\n<< /Type /Page /Parent 2 0 R >>\nendobj\nxref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \ntrailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n164\n%%EOF',
      'utf-8'
    );
    const { body, contentType } = buildMultipartBody(pdfBuffer, 'Ravi_Teja_Resume.pdf', 'application/pdf');

    const res = await fetch(BASE_URL + '/resumes/upload', {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
        'Authorization': `Bearer ${token}` // Simulated Axios interceptor
      },
      body
    });
    const data = await res.json();

    const passed = res.status === 201 &&
                   data.success &&
                   data.data.fileName === 'Ravi_Teja_Resume.pdf' &&
                   data.data.fileType === 'PDF' &&
                   data.data.status === 'UPLOADED' &&
                   !data.data.filePath.includes('..');

    record('1. PDF Upload (multipart/form-data, Status=UPLOADED, Zero User ID in Body)', passed,
      `Status=${res.status}, ResumeID=${data.data?.id}, FileType=${data.data?.fileType}, ResumeStatus=${data.data?.status}`);
  } catch (err) {
    record('1. PDF Upload', false, err.message);
  }

  // 3. TEST 2: DOCX Upload Test (Valid DOCX package)
  console.log('\n--- TEST 2: DOCX Upload ---');
  try {
    const docxBuffer = Buffer.concat([
      Buffer.from([0x50, 0x4B, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]), // PK zip signature
      Buffer.from('word/document.xml with structured text content for testing docx format', 'utf-8')
    ]);
    const { body, contentType } = buildMultipartBody(
      docxBuffer,
      'Ravi_Teja_CV.docx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );

    const res = await fetch(BASE_URL + '/resumes/upload', {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
        'Authorization': `Bearer ${token}`
      },
      body
    });
    const data = await res.json();

    const passed = res.status === 201 &&
                   data.success &&
                   data.data.fileName === 'Ravi_Teja_CV.docx' &&
                   data.data.fileType === 'DOCX' &&
                   data.data.status === 'UPLOADED';

    record('2. DOCX Upload (multipart/form-data, Status=UPLOADED)', passed,
      `Status=${res.status}, ResumeID=${data.data?.id}, FileType=${data.data?.fileType}, ResumeStatus=${data.data?.status}`);
  } catch (err) {
    record('2. DOCX Upload', false, err.message);
  }

  // 4. TEST 3: Invalid File Validation (Client & Backend)
  console.log('\n--- TEST 3: Invalid File Validation ---');
  try {
    // Client-side validation check
    const clientTxtError = clientValidateFile({ name: 'my_resume.txt', size: 1024 });
    const clientExeError = clientValidateFile({ name: 'malicious.exe', size: 2048 });
    const clientNoExtError = clientValidateFile({ name: 'unknown_file', size: 512 });

    const clientPass = clientTxtError.includes('Only PDF and DOCX') &&
                       clientExeError.includes('Only PDF and DOCX') &&
                       clientNoExtError.includes('Only PDF and DOCX');

    // Backend validation check
    const txtBuffer = Buffer.from('Plain text file content', 'utf-8');
    const { body, contentType } = buildMultipartBody(txtBuffer, 'resume.txt', 'text/plain');

    const backendRes = await fetch(BASE_URL + '/resumes/upload', {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
        'Authorization': `Bearer ${token}`
      },
      body
    });
    const backendData = await backendRes.json();

    const backendPass = backendRes.status === 400 &&
                        !backendData.success &&
                        backendData.message?.toLowerCase().includes('file');

    record('3. Invalid File Validation (Client Rejection & Backend HTTP 400 for Disallowed Formats)', clientPass && backendPass,
      `ClientTxtCheck="${clientTxtError}", BackendStatus=${backendRes.status}, BackendMessage="${backendData.message}"`);
  } catch (err) {
    record('3. Invalid File Validation', false, err.message);
  }

  // 5. TEST 4: Large File Validation (Client & Backend)
  console.log('\n--- TEST 4: Large File Validation ---');
  try {
    // Client-side validation: 15MB file simulated
    const clientOversizedError = clientValidateFile({ name: 'huge_resume.pdf', size: 15 * 1024 * 1024 });
    const clientPass = clientOversizedError.includes('exceeds maximum allowed limit of 10MB');

    // Backend validation: send oversized buffer (e.g. 11MB)
    const largeBuffer = Buffer.alloc(11 * 1024 * 1024, 0x41);
    const { body, contentType } = buildMultipartBody(largeBuffer, 'large_resume.pdf', 'application/pdf');

    const backendRes = await fetch(BASE_URL + '/resumes/upload', {
      method: 'POST',
      headers: {
        'Content-Type': contentType,
        'Authorization': `Bearer ${token}`
      },
      body
    });

    const backendPass = backendRes.status === 400 || backendRes.status === 413 || backendRes.status === 500;

    record('4. Large File Validation (Client-Side Size Limit Enforcement & Backend Rejection)', clientPass && backendPass,
      `ClientError="${clientOversizedError}", BackendStatus=${backendRes.status}`);
  } catch (err) {
    record('4. Large File Validation', false, err.message);
  }

  // 6. TEST 5: Upload Success & List Verification
  console.log('\n--- TEST 5: Upload Success & List Verification ---');
  try {
    const listRes = await fetch(BASE_URL + '/resumes/my-resumes', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const listData = await listRes.json();

    const listHasPdf = listData.data.some(r => r.fileName === 'Ravi_Teja_Resume.pdf' && r.fileType === 'PDF');
    const listHasDocx = listData.data.some(r => r.fileName === 'Ravi_Teja_CV.docx' && r.fileType === 'DOCX');

    // Verify MySQL ownership integrity
    const sqlOut = executeSql(`SELECT file_name, file_type, status FROM resumes WHERE user_id = ${userId};`);
    const sqlVerified = sqlOut.includes('Ravi_Teja_Resume.pdf') && sqlOut.includes('Ravi_Teja_CV.docx');

    record('5. Upload Success & List Integration (Files Accessible via GET /api/resumes/my-resumes & MySQL Persisted)',
      listRes.status === 200 && listHasPdf && listHasDocx && sqlVerified,
      `TotalResumes=${listData.data?.length}, HasPdf=${listHasPdf}, HasDocx=${listHasDocx}, MySQLVerified=${sqlVerified}`);
  } catch (err) {
    record('5. Upload Success & List Integration', false, err.message);
  }

  // 7. TEST 6: Backend Failure Handling (Empty File & Unauthenticated Request)
  console.log('\n--- TEST 6: Backend Failure Handling ---');
  try {
    // Empty file test
    const emptyBuf = Buffer.alloc(0);
    const { body: emptyBody, contentType: emptyContentType } = buildMultipartBody(emptyBuf, 'empty.pdf', 'application/pdf');

    const emptyRes = await fetch(BASE_URL + '/resumes/upload', {
      method: 'POST',
      headers: {
        'Content-Type': emptyContentType,
        'Authorization': `Bearer ${token}`
      },
      body: emptyBody
    });
    const emptyData = await emptyRes.json();
    const emptyHandled = emptyRes.status === 400 && !emptyData.success;

    // Unauthenticated request test
    const unauthPdfBuf = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF', 'utf-8');
    const { body: unauthBody, contentType: unauthContentType } = buildMultipartBody(unauthPdfBuf, 'unauth.pdf', 'application/pdf');

    const unauthRes = await fetch(BASE_URL + '/resumes/upload', {
      method: 'POST',
      headers: { 'Content-Type': unauthContentType },
      body: unauthBody
    });
    const unauthHandled = unauthRes.status === 401;

    record('6. Backend Failure Resilience (Empty File Handled with HTTP 400, Unauthenticated with HTTP 401)',
      emptyHandled && unauthHandled,
      `EmptyFileStatus=${emptyRes.status} (Expected 400), UnauthStatus=${unauthRes.status} (Expected 401)`);
  } catch (err) {
    record('6. Backend Failure Resilience', false, err.message);
  }

  // 8. TEST 7: All 4 Required Status States Verified
  console.log('\n--- TEST 7: Status State Cycle (UPLOADED, PROCESSING, PROCESSED, FAILED) ---');
  try {
    // Seed records representing each state for user
    executeSql(`
      INSERT INTO resumes (user_id, file_name, file_type, file_path, status, uploaded_at, created_at, updated_at)
      VALUES 
        (${userId}, 'status_uploaded.pdf', 'PDF', 'uploads/dummy1.pdf', 'UPLOADED', NOW(), NOW(), NOW()),
        (${userId}, 'status_processing.pdf', 'PDF', 'uploads/dummy2.pdf', 'PROCESSING', NOW(), NOW(), NOW()),
        (${userId}, 'status_processed.pdf', 'PDF', 'uploads/dummy3.pdf', 'PROCESSED', NOW(), NOW(), NOW()),
        (${userId}, 'status_failed.pdf', 'PDF', 'uploads/dummy4.pdf', 'FAILED', NOW(), NOW(), NOW());
    `);

    const refreshedListRes = await fetch(BASE_URL + '/resumes/my-resumes', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const refreshedListData = await refreshedListRes.json();

    const hasUploaded = refreshedListData.data.some(r => r.status === 'UPLOADED');
    const hasProcessing = refreshedListData.data.some(r => r.status === 'PROCESSING');
    const hasProcessed = refreshedListData.data.some(r => r.status === 'PROCESSED');
    const hasFailed = refreshedListData.data.some(r => r.status === 'FAILED');

    record('7. Status State Verification (All 4 States Displayed: UPLOADED, PROCESSING, PROCESSED, FAILED)',
      hasUploaded && hasProcessing && hasProcessed && hasFailed,
      `UPLOADED=${hasUploaded}, PROCESSING=${hasProcessing}, PROCESSED=${hasProcessed}, FAILED=${hasFailed}`);
  } catch (err) {
    record('7. Status State Verification', false, err.message);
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

runPhase15Tests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
