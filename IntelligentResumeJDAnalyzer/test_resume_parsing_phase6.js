const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BASE_URL = 'http://localhost:8080/api';
const DOCS_DIR = path.join(__dirname, 'backend', 'test_documents');

async function runTests() {
  console.log('====================================================');
  console.log('PHASE 6: RESUME TEXT EXTRACTION & PARSING AUTOMATED TESTS');
  console.log('====================================================\n');

  let results = [];

  // Register & Login User A (Primary candidate)
  const emailA = 'parser_tester_a_' + Date.now() + '@example.com';
  const regARes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Aarav Parser Tester',
      email: emailA,
      phone: '9876543210',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regAData = await regARes.json();
  const tokenA = regAData.data.token;
  const userAId = regAData.data.userId;

  // Register & Login User B (Cross-user ownership tester)
  const emailB = 'parser_tester_b_' + Date.now() + '@example.com';
  const regBRes = await fetch(BASE_URL + '/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fullName: 'Bhavna Cross Tester',
      email: emailB,
      phone: '9876543211',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    })
  });
  const regBData = await regBRes.json();
  const tokenB = regBData.data.token;
  const userBId = regBData.data.userId;

  // Helper to upload a file from buffer
  async function uploadFile(buffer, filename, contentType, token) {
    const boundary = '----WebKitFormBoundary' + Math.random().toString(36).substring(2);
    let header = `--${boundary}\r\n`;
    header += `Content-Disposition: form-data; name="file"; filename="${filename}"\r\n`;
    header += `Content-Type: ${contentType}\r\n\r\n`;
    const footer = `\r\n--${boundary}--\r\n`;

    const bodyBuf = Buffer.concat([Buffer.from(header), buffer, Buffer.from(footer)]);
    const res = await fetch(BASE_URL + '/resumes/upload', {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/form-data; boundary=${boundary}`,
        'Content-Length': bodyBuf.length,
        'Authorization': `Bearer ${token}`
      },
      body: bodyBuf
    });
    return await res.json();
  }

  // ----------------------------------------------------
  // TEST 1: PDF Resume Text Extraction (Apache PDFBox)
  // ----------------------------------------------------
  const pdfBuffer = fs.readFileSync(path.join(DOCS_DIR, 'valid_sample.pdf'));
  const uploadPdfRes = await uploadFile(pdfBuffer, 'valid_sample.pdf', 'application/pdf', tokenA);
  const pdfResumeId = uploadPdfRes.data.id;

  const parsePdfRes = await fetch(`${BASE_URL}/resumes/${pdfResumeId}/parse`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const parsePdfData = await parsePdfRes.json();
  const test1Pass = parsePdfRes.status === 200 &&
    parsePdfData.success &&
    parsePdfData.data.status === 'PROCESSED' &&
    parsePdfData.data.parsedText.includes('Aarav Sharma') &&
    parsePdfData.data.parsedText.includes('Spring Boot');

  results.push({
    id: 1,
    name: 'Standard PDF Text Extraction (PDFBox)',
    expected: 'PROCESSED with extracted text',
    actual: parsePdfData.data?.status || `HTTP ${parsePdfRes.status}`,
    pass: test1Pass
  });

  // ----------------------------------------------------
  // TEST 2: DOCX Resume Text Extraction (Apache POI)
  // ----------------------------------------------------
  const docxBuffer = fs.readFileSync(path.join(DOCS_DIR, 'valid_sample.docx'));
  const uploadDocxRes = await uploadFile(docxBuffer, 'valid_sample.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', tokenA);
  const docxResumeId = uploadDocxRes.data.id;

  const parseDocxRes = await fetch(`${BASE_URL}/resumes/${docxResumeId}/parse`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const parseDocxData = await parseDocxRes.json();
  const test2Pass = parseDocxRes.status === 200 &&
    parseDocxData.success &&
    parseDocxData.data.status === 'PROCESSED' &&
    parseDocxData.data.parsedText.includes('Priya Recruiter') &&
    parseDocxData.data.parsedText.includes('Tech Global');

  results.push({
    id: 2,
    name: 'DOCX Paragraph & Table Extraction (Apache POI)',
    expected: 'PROCESSED with paragraph & table text',
    actual: parseDocxData.data?.status || `HTTP ${parseDocxRes.status}`,
    pass: test2Pass
  });

  // ----------------------------------------------------
  // TEST 3: Multi-page PDF Text Extraction
  // ----------------------------------------------------
  const multiPdfBuffer = fs.readFileSync(path.join(DOCS_DIR, 'multipage_sample.pdf'));
  const uploadMultiRes = await uploadFile(multiPdfBuffer, 'multipage_sample.pdf', 'application/pdf', tokenA);
  const multiResumeId = uploadMultiRes.data.id;

  const parseMultiRes = await fetch(`${BASE_URL}/resumes/${multiResumeId}/parse`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const parseMultiData = await parseMultiRes.json();
  const test3Pass = parseMultiRes.status === 200 &&
    parseMultiData.success &&
    parseMultiData.data.status === 'PROCESSED' &&
    parseMultiData.data.parsedText.includes('Page 1') &&
    parseMultiData.data.parsedText.includes('Page 2') &&
    parseMultiData.data.parsedText.includes('Computer Science');

  results.push({
    id: 3,
    name: 'Multi-Page PDF Parsing (All pages concatenated)',
    expected: 'PROCESSED (Page 1 & 2 content)',
    actual: parseMultiData.data?.status || `HTTP ${parseMultiRes.status}`,
    pass: test3Pass
  });

  // ----------------------------------------------------
  // TEST 4: Empty / Image-only Document Handling
  // ----------------------------------------------------
  const blankPdfBuffer = fs.readFileSync(path.join(DOCS_DIR, 'blank_sample.pdf'));
  const uploadBlankRes = await uploadFile(blankPdfBuffer, 'blank_sample.pdf', 'application/pdf', tokenA);
  const blankResumeId = uploadBlankRes.data.id;

  const parseBlankRes = await fetch(`${BASE_URL}/resumes/${blankResumeId}/parse`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const parseBlankData = await parseBlankRes.json();
  // Expect HTTP 400 Bad Request indicating image-only/blank text
  const test4Pass = parseBlankRes.status === 400 && !parseBlankData.success;

  // Verify status in DB transitioned to FAILED
  const checkBlankRes = await fetch(`${BASE_URL}/resumes/${blankResumeId}`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const checkBlankData = await checkBlankRes.json();
  const statusFailedPass = checkBlankData.data?.status === 'FAILED';

  results.push({
    id: 4,
    name: 'Empty/Blank Document Handling (Status -> FAILED)',
    expected: 'HTTP 400 & status=FAILED',
    actual: `HTTP ${parseBlankRes.status} / status=${checkBlankData.data?.status}`,
    pass: test4Pass && statusFailedPass
  });

  // ----------------------------------------------------
  // TEST 5: Corrupted Document Handling
  // ----------------------------------------------------
  const corruptedBuffer = Buffer.from('%PDF-1.4\n%%Corrupted PDF bytes with missing EOF and invalid xref table garbage junk', 'utf-8');
  const uploadCorruptRes = await uploadFile(corruptedBuffer, 'corrupted_sample.pdf', 'application/pdf', tokenA);
  const corruptResumeId = uploadCorruptRes.data.id;

  const parseCorruptRes = await fetch(`${BASE_URL}/resumes/${corruptResumeId}/parse`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const parseCorruptData = await parseCorruptRes.json();
  const test5Pass = parseCorruptRes.status === 400 && !parseCorruptData.success;

  results.push({
    id: 5,
    name: 'Corrupted File Protection (No Crash, Handled Gracefully)',
    expected: 'HTTP 400 Bad Request',
    actual: `HTTP ${parseCorruptRes.status}`,
    pass: test5Pass
  });

  // ----------------------------------------------------
  // TEST 6: Ownership Protection - User B cannot parse User A's resume
  // ----------------------------------------------------
  const crossParseRes = await fetch(`${BASE_URL}/resumes/${pdfResumeId}/parse`, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${tokenB}` }
  });
  const test6Pass = crossParseRes.status === 403;
  results.push({
    id: 6,
    name: 'Cross-User Parsing Blocked (403 Forbidden)',
    expected: 'HTTP 403',
    actual: `HTTP ${crossParseRes.status}`,
    pass: test6Pass
  });

  // ----------------------------------------------------
  // TEST 7: Ownership Protection - User B cannot read User A's parsed text
  // ----------------------------------------------------
  const crossTextRes = await fetch(`${BASE_URL}/resumes/${pdfResumeId}/text`, {
    headers: { 'Authorization': `Bearer ${tokenB}` }
  });
  const test7Pass = crossTextRes.status === 403;
  results.push({
    id: 7,
    name: 'Cross-User Text Read Blocked (403 Forbidden)',
    expected: 'HTTP 403',
    actual: `HTTP ${crossTextRes.status}`,
    pass: test7Pass
  });

  // ----------------------------------------------------
  // TEST 8: Unauthenticated Access Blocked
  // ----------------------------------------------------
  const unauthParseRes = await fetch(`${BASE_URL}/resumes/${pdfResumeId}/parse`, {
    method: 'POST'
  });
  const test8Pass = unauthParseRes.status === 401;
  results.push({
    id: 8,
    name: 'Unauthenticated Parse Request (401 Unauthorized)',
    expected: 'HTTP 401',
    actual: `HTTP ${unauthParseRes.status}`,
    pass: test8Pass
  });

  // ----------------------------------------------------
  // TEST 9: Parsed Text Retrieval API (GET /api/resumes/{id}/text)
  // ----------------------------------------------------
  const getTextRes = await fetch(`${BASE_URL}/resumes/${pdfResumeId}/text`, {
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });
  const getTextData = await getTextRes.json();
  const test9Pass = getTextRes.status === 200 && getTextData.success && getTextData.data.includes('Aarav Sharma');
  results.push({
    id: 9,
    name: 'Parsed Text Retrieval API (/api/resumes/{id}/text)',
    expected: 'HTTP 200 with text',
    actual: `HTTP ${getTextRes.status}`,
    pass: test9Pass
  });

  // ----------------------------------------------------
  // TEST 10: Database Verification in MySQL (resumes.parsed_text and status=PROCESSED)
  // ----------------------------------------------------
  let test10Pass = false;
  try {
    const sqlCmd = `USE intelligent_resume_analyzer; SELECT id, status, LENGTH(parsed_text) AS text_len FROM resumes WHERE id = ${pdfResumeId};`;
    const dbOut = execSync(`powershell -Command "Set-Content -Path 'verify_parse.sql' -Value '${sqlCmd}'; Get-Content verify_parse.sql | & 'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe' -u root -pTanvi@212323; Remove-Item 'verify_parse.sql'"`, { encoding: 'utf-8' });
    test10Pass = dbOut.includes('PROCESSED') && !dbOut.includes('NULL');
  } catch (e) {
    console.error('Database query error:', e.message);
  }
  results.push({
    id: 10,
    name: 'MySQL Persistence (status=PROCESSED & parsed_text in DB)',
    expected: 'PROCESSED & text_len > 0',
    actual: test10Pass ? 'Verified in MySQL' : 'DB Check Failed',
    pass: test10Pass
  });

  // Summary output
  console.log('----------------------------------------------------');
  results.forEach(r => {
    const mark = r.pass ? '✓ PASS' : '✗ FAIL';
    console.log(`[${mark}] TEST ${r.id}: ${r.name} (Expected: ${r.expected} / Actual: ${r.actual})`);
  });
  console.log('----------------------------------------------------');

  const allPassed = results.every(r => r.pass);
  console.log(`\nOVERALL RESULT: ${allPassed ? 'ALL PHASE 6 TESTS PASSED SUCCESSFULLY!' : 'SOME TESTS FAILED.'}`);
}

runTests().catch(console.error);
