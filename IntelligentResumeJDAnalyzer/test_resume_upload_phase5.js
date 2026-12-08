const fs = require('fs');
const path = require('path');

const BASE_URL = 'http://localhost:8080/api';

async function runTests() {
  console.log('====================================================');
  console.log('PHASE 5: RESUME UPLOAD & FILE MANAGEMENT AUTOMATED TESTS');
  console.log('====================================================\n');

  let results = [];

  // 0. Register & Login test candidate user A
  const candidateEmailA = 'candidate_upload_a_' + Date.now() + '@example.com';
  const regARes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Resume Tester A',
      email: candidateEmailA,
      phone: '9876543210',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regAData = await regARes.json();
  const tokenA = regAData.data.token;
  const userAId = regAData.data.userId;

  // Register & Login test candidate user B (for cross-user ownership test)
  const candidateEmailB = 'candidate_upload_b_' + Date.now() + '@example.com';
  const regBRes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Resume Tester B',
      email: candidateEmailB,
      phone: '9876543211',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regBData = await regBRes.json();
  const tokenB = regBData.data.token;
  const userBId = regBData.data.userId;

  // Helper to build multipart form-data request
  async function uploadFile(buffer, filename, contentType, token) {
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    
    let header = `--${boundary}\r\n`;
    header += `Content-Disposition: form-data; name="file"; filename="${filename}"\r\n`;
    header += `Content-Type: ${contentType}\r\n\r\n`;

    const footer = `\r\n--${boundary}--\r\n`;

    const headerBuf = Buffer.from(header, 'utf-8');
    const footerBuf = Buffer.from(footer, 'utf-8');
    const bodyBuf = Buffer.concat([headerBuf, buffer, footerBuf]);

    const headers = {
      'Content-Type': `multipart/form-data; boundary=${boundary}`,
      'Content-Length': bodyBuf.length
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(BASE_URL + '/resumes/upload', {
      method: 'POST',
      headers,
      body: bodyBuf
    });

    let data;
    try {
      data = await res.json();
    } catch (e) {
      data = null;
    }
    return { status: res.status, data };
  }

  // ----------------------------------------------------
  // TEST 1: Valid PDF Upload
  // ----------------------------------------------------
  const validPdfContent = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\ntrailer\n<< /Root 1 0 R >>\n%%EOF', 'utf-8');
  const t1 = await uploadFile(validPdfContent, 'John_Doe_Resume.pdf', 'application/pdf', tokenA);
  const test1Pass = t1.status === 201 && t1.data.success && t1.data.data.id && t1.data.data.fileType === 'PDF';
  const resumeAId = test1Pass ? t1.data.data.id : null;
  const storedFilePathA = test1Pass ? t1.data.data.filePath : null;
  results.push({ id: 1, name: 'Valid PDF Upload', expected: 201, actual: t1.status, pass: test1Pass });

  // ----------------------------------------------------
  // TEST 2: Valid DOCX Upload
  // ----------------------------------------------------
  // DOCX files are ZIP packages starting with PK\x03\x04
  const validDocxContent = Buffer.concat([
    Buffer.from([0x50, 0x4B, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00]),
    Buffer.from('dummy docx package content for testing', 'utf-8')
  ]);
  const t2 = await uploadFile(validDocxContent, 'Jane_Doe_CV.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', tokenA);
  const test2Pass = t2.status === 201 && t2.data.success && t2.data.data.fileType === 'DOCX';
  results.push({ id: 2, name: 'Valid DOCX Upload', expected: 201, actual: t2.status, pass: test2Pass });

  // ----------------------------------------------------
  // TEST 3: Invalid File Type (e.g. .txt or executable)
  // ----------------------------------------------------
  const textContent = Buffer.from('Plain text file content', 'utf-8');
  const t3 = await uploadFile(textContent, 'document.txt', 'text/plain', tokenA);
  const test3Pass = t3.status === 400 && !t3.data.success;
  results.push({ id: 3, name: 'Invalid File Type (.txt Rejected)', expected: 400, actual: t3.status, pass: test3Pass });

  // ----------------------------------------------------
  // TEST 4: Empty File (0 bytes)
  // ----------------------------------------------------
  const emptyContent = Buffer.alloc(0);
  const t4 = await uploadFile(emptyContent, 'empty_resume.pdf', 'application/pdf', tokenA);
  const test4Pass = t4.status === 400 && !t4.data.success;
  results.push({ id: 4, name: 'Empty File Validation (0 bytes Rejected)', expected: 400, actual: t4.status, pass: test4Pass });

  // ----------------------------------------------------
  // TEST 5: Oversized File (> 10MB)
  // ----------------------------------------------------
  // Allocate 11MB buffer starting with PDF header
  const oversizedPdf = Buffer.alloc(11 * 1024 * 1024);
  oversizedPdf.write('%PDF-1.4', 0);
  const t5 = await uploadFile(oversizedPdf, 'large_resume.pdf', 'application/pdf', tokenA);
  const test5Pass = t5.status === 400 && !t5.data.success;
  results.push({ id: 5, name: 'Oversized File (>10MB Rejected)', expected: 400, actual: t5.status, pass: test5Pass });

  // ----------------------------------------------------
  // TEST 6: Unauthenticated Request (No Token)
  // ----------------------------------------------------
  const t6 = await uploadFile(validPdfContent, 'unauth.pdf', 'application/pdf', null);
  const test6Pass = t6.status === 401 && !t6.data?.success;
  results.push({ id: 6, name: 'Unauthenticated Request (401 Unauthorized)', expected: 401, actual: t6.status, pass: test6Pass });

  // ----------------------------------------------------
  // TEST 7: Authenticated Upload & Response Structure
  // ----------------------------------------------------
  const t7Pass = test1Pass && t1.data.data.fileName === 'John_Doe_Resume.pdf' && t1.data.data.status === 'UPLOADED';
  results.push({ id: 7, name: 'Authenticated Upload & Status=UPLOADED', expected: 'Valid metadata', actual: t1.data?.data?.status || 'N/A', pass: t7Pass });

  // ----------------------------------------------------
  // TEST 8: Database Record Creation & getMyResumes
  // ----------------------------------------------------
  const myResumesRes = await fetch(BASE_URL + '/resumes/my-resumes', {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const myResumesData = await myResumesRes.json();
  const test8Pass = myResumesRes.status === 200 && Array.isArray(myResumesData.data) && myResumesData.data.some(r => r.id === resumeAId);
  results.push({ id: 8, name: 'Database Record Retrieval (/my-resumes)', expected: 200, actual: myResumesRes.status, pass: test8Pass });

  // ----------------------------------------------------
  // TEST 9a: User Ownership Access (Self Access)
  // ----------------------------------------------------
  const selfAccessRes = await fetch(`${BASE_URL}/resumes/${resumeAId}`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const test9aPass = selfAccessRes.status === 200;
  results.push({ id: '9a', name: 'User Access to Own Resume (200 OK)', expected: 200, actual: selfAccessRes.status, pass: test9aPass });

  // ----------------------------------------------------
  // TEST 9b: User Ownership Protection (Other User Blocked)
  // ----------------------------------------------------
  const otherAccessRes = await fetch(`${BASE_URL}/resumes/${resumeAId}`, {
    headers: { 'Authorization': `Bearer ${tokenB}` }
  });
  const test9bPass = otherAccessRes.status === 403;
  results.push({ id: '9b', name: 'Cross-User Access Blocked (403 Forbidden)', expected: 403, actual: otherAccessRes.status, pass: test9bPass });

  // ----------------------------------------------------
  // TEST 10: Unique Secure Stored Filename
  // ----------------------------------------------------
  // Verify physical stored filename is NOT the original filename
  let test10Pass = false;
  if (storedFilePathA) {
    const storedBasename = path.basename(storedFilePathA);
    test10Pass = storedBasename !== 'John_Doe_Resume.pdf' && fs.existsSync(storedFilePathA);
  }
  results.push({ id: 10, name: 'Unique Stored Filename (Non-identical to original)', expected: 'Unique on Disk', actual: test10Pass ? 'Unique & Exists' : 'Failed', pass: test10Pass });

  // ----------------------------------------------------
  // TEST 11: Path Traversal Protection
  // ----------------------------------------------------
  const maliciousContent = Buffer.from('%PDF-1.4 evil content', 'utf-8');
  const t11 = await uploadFile(maliciousContent, '../../../../etc/passwd.pdf', 'application/pdf', tokenA);
  // Must either be rejected (400) or sanitized so it does not escape directory
  const test11Pass = (t11.status === 400) || (t11.status === 201 && !t11.data.data.filePath.includes('..'));
  results.push({ id: 11, name: 'Path Traversal Protection (../../ sanitized or blocked)', expected: 'Sanitized/Blocked', actual: `HTTP ${t11.status}`, pass: test11Pass });

  // ----------------------------------------------------
  // TEST 12: Resume Download API (/api/resumes/{id}/download)
  // ----------------------------------------------------
  const downloadRes = await fetch(`${BASE_URL}/resumes/${resumeAId}/download`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const downloadedBuf = Buffer.from(await downloadRes.arrayBuffer());
  const test12Pass = downloadRes.status === 200 && downloadedBuf.slice(0, 4).toString('utf-8') === '%PDF';
  results.push({ id: 12, name: 'Resume Download Endpoint (Content-Disposition & Stream)', expected: 'HTTP 200 (%PDF)', actual: `HTTP ${downloadRes.status}`, pass: test12Pass });

  // Summary output
  console.log('----------------------------------------------------');
  results.forEach(r => {
    const mark = r.pass ? '✓ PASS' : '✗ FAIL';
    console.log(`[${mark}] TEST ${r.id}: ${r.name} (Actual: ${r.actual} / Expected: ${r.expected})`);
  });
  console.log('----------------------------------------------------');

  const allPassed = results.every(r => r.pass);
  console.log(`\nOVERALL RESULT: ${allPassed ? 'ALL PHASE 5 TESTS PASSED SUCCESSFULLY!' : 'SOME TESTS FAILED.'}`);
}

runTests().catch(console.error);

