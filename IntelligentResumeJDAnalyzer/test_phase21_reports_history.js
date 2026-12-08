const axios = require('axios');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

const BASE_URL = 'http://localhost:8080/api';

async function runPhase21Tests() {
  console.log('====================================================');
  console.log('PHASE 21: REPORTS, PDF EXPORT & ANALYSIS HISTORY TEST');
  console.log('====================================================\n');

  let passedTests = 0;
  let failedTests = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ PASS: ${message}`);
      passedTests++;
    } else {
      console.error(`❌ FAIL: ${message}`);
      failedTests++;
    }
  }

  const timestamp = Date.now();
  const user1Email = `candidate_p21_${timestamp}@example.com`;
  const user2Email = `unauthorized_p21_${timestamp}@example.com`;
  const password = 'Password@123';

  let token1 = '';
  let token2 = '';
  let user1Id = null;
  let user2Id = null;
  let resume1Id = null;
  let jd1Id = null;
  let analysis1Id = null;

  try {
    // -------------------------------------------------------------
    // Step 1: Register and login User 1
    // -------------------------------------------------------------
    console.log('--- Step 1: Register User 1 & User 2 ---');
    const reg1Res = await axios.post(`${BASE_URL}/auth/register`, {
      fullName: 'Alice Candidate P21',
      email: user1Email,
      password: password,
      confirmPassword: password,
      phone: '9876543210',
      location: 'San Francisco, CA'
    });
    user1Id = reg1Res.data.data.id;
    console.log(`User 1 registered: ID=${user1Id}, Email=${user1Email}`);

    const login1Res = await axios.post(`${BASE_URL}/auth/login`, {
      email: user1Email,
      password: password
    });
    token1 = login1Res.data.data.token;

    // Register User 2 (for unauthorized cross-user testing)
    const reg2Res = await axios.post(`${BASE_URL}/auth/register`, {
      fullName: 'Bob Attacker P21',
      email: user2Email,
      password: password,
      confirmPassword: password,
      phone: '9876543211',
      location: 'New York, NY'
    });
    user2Id = reg2Res.data.data.id;
    console.log(`User 2 registered: ID=${user2Id}, Email=${user2Email}`);

    const login2Res = await axios.post(`${BASE_URL}/auth/login`, {
      email: user2Email,
      password: password
    });
    token2 = login2Res.data.data.token;

    const authHeaders1 = { Authorization: `Bearer ${token1}` };
    const authHeaders2 = { Authorization: `Bearer ${token2}` };

    // -------------------------------------------------------------
    // TEST 1: Empty History
    // -------------------------------------------------------------
    console.log('\n--- TEST 1: Empty History for New User ---');
    const emptyHistoryRes = await axios.get(`${BASE_URL}/analysis`, { headers: authHeaders1 });
    assert(
      emptyHistoryRes.status === 200 &&
      emptyHistoryRes.data.success === true &&
      Array.isArray(emptyHistoryRes.data.data) &&
      emptyHistoryRes.data.data.length === 0,
      '1. New user has empty analysis history (HTTP 200, length=0)'
    );

    // -------------------------------------------------------------
    // Step 2: Upload Resume & Create JD for User 1
    // -------------------------------------------------------------
    console.log('\n--- Step 2: Setup Resume & Job Description for User 1 ---');
    const sampleResumePath = path.join(__dirname, 'test_sample_resume_p21.pdf');
    // Minimal valid PDF content
    const minimalPdf = `%PDF-1.4
1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj
2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj
3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << >> >> endobj
4 0 obj << /Length 120 >> stream
BT
/F1 12 Tf
72 712 Td
(Alice Candidate - Senior Java Engineer with Spring Boot, Microservices, MySQL, REST API experience) Tj
ET
endstream endobj
xref
0 5
0000000000 65535 f 
0000000010 00000 n 
0000000060 00000 n 
0000000117 00000 n 
0000000218 00000 n 
trailer << /Size 5 /Root 1 0 R >>
startxref
388
%%EOF`;
    fs.writeFileSync(sampleResumePath, minimalPdf);

    const formData = new FormData();
    formData.append('file', fs.createReadStream(sampleResumePath), {
      filename: 'Alice_Senior_Java_Engineer.pdf',
      contentType: 'application/pdf'
    });

    const uploadRes = await axios.post(`${BASE_URL}/resumes/upload`, formData, {
      headers: { ...authHeaders1, ...formData.getHeaders() }
    });
    resume1Id = uploadRes.data.data.id;
    console.log(`Resume uploaded for User 1: ID=${resume1Id}, File=${uploadRes.data.data.fileName}`);

    // Clean up temp file
    try { fs.unlinkSync(sampleResumePath); } catch (e) {}

    // Create Job Description
    const jdRes = await axios.post(`${BASE_URL}/job-descriptions`, {
      jobTitle: 'Senior Java Backend Engineer',
      company: 'CloudTech Innovations',
      description: 'Looking for a Senior Java Developer with experience in Spring Boot, REST APIs, Microservices, and MySQL database management.',
      educationRequirement: "Bachelor's Degree in Computer Science",
      experienceRequirement: '4+ years of hands-on Java development',
      responsibilities: 'Design and implement scalable microservices, optimize database queries, write automated tests.',
      qualifications: 'Strong proficiency in Java 17+, Spring Boot, Docker, MySQL, and Kubernetes.'
    }, { headers: authHeaders1 });
    jd1Id = jdRes.data.data.id;
    console.log(`Job Description created for User 1: ID=${jd1Id}, Title=${jdRes.data.data.jobTitle}`);

    // Trigger Analysis
    const analysisRes = await axios.post(`${BASE_URL}/analysis`, {
      resumeId: resume1Id,
      jobDescriptionId: jd1Id
    }, { headers: authHeaders1 });
    analysis1Id = analysisRes.data.data.id;
    console.log(`Analysis executed for User 1: ID=${analysis1Id}, OverallMatch=${analysisRes.data.data.overallMatch}%`);

    // -------------------------------------------------------------
    // TEST 2: History Retrieval
    // -------------------------------------------------------------
    console.log('\n--- TEST 2: Analysis History Retrieval ---');
    const historyRes = await axios.get(`${BASE_URL}/analysis`, { headers: authHeaders1 });
    const userAnalyses = historyRes.data.data;
    const foundAnalysis = userAnalyses.find(a => a.id === analysis1Id);

    assert(
      historyRes.status === 200 &&
      foundAnalysis !== undefined &&
      foundAnalysis.resume !== null &&
      foundAnalysis.resume.fileName === 'Alice_Senior_Java_Engineer.pdf' &&
      foundAnalysis.jobDescription !== null &&
      foundAnalysis.jobDescription.jobTitle === 'Senior Java Backend Engineer' &&
      foundAnalysis.matchMetrics !== null &&
      foundAnalysis.matchMetrics.overallMatch !== null &&
      foundAnalysis.createdAt !== null,
      '2. History contains complete analysis record with resume, JD, match metrics, and createdAt date'
    );

    // -------------------------------------------------------------
    // TEST 3: View Single Analysis
    // -------------------------------------------------------------
    console.log('\n--- TEST 3: View Specific Analysis Result ---');
    const viewRes = await axios.get(`${BASE_URL}/analysis/${analysis1Id}`, { headers: authHeaders1 });
    assert(
      viewRes.status === 200 &&
      viewRes.data.success === true &&
      viewRes.data.data.id === analysis1Id &&
      viewRes.data.data.overallMatch !== undefined &&
      viewRes.data.data.skillMatch !== undefined &&
      viewRes.data.data.keywordMatch !== undefined,
      '3. View Analysis by ID retrieves accurate metrics and details'
    );

    // -------------------------------------------------------------
    // TEST 4: Download PDF Report
    // -------------------------------------------------------------
    console.log('\n--- TEST 4: Download PDF Analysis Report ---');
    const pdfRes = await axios.get(`${BASE_URL}/analysis/${analysis1Id}/pdf`, {
      headers: authHeaders1,
      responseType: 'arraybuffer'
    });

    const isPdfContent = pdfRes.headers['content-type'] && pdfRes.headers['content-type'].includes('application/pdf');
    const contentDisposition = pdfRes.headers['content-disposition'] || '';
    const hasAttachment = contentDisposition.includes('attachment') && contentDisposition.includes('.pdf');
    const buffer = Buffer.from(pdfRes.data);
    const pdfHeader = buffer.slice(0, 5).toString('ascii'); // %PDF-
    const isValidPdfHeader = pdfHeader.startsWith('%PDF-');
    const pdfSize = buffer.length;

    assert(
      pdfRes.status === 200 &&
      isPdfContent &&
      hasAttachment &&
      isValidPdfHeader &&
      pdfSize > 1000,
      `4. Download PDF returns valid binary PDF report (HTTP 200, Magic='%PDF-', Size=${pdfSize} bytes, Disposition='${contentDisposition}')`
    );

    // Also test /report alias
    const reportAliasRes = await axios.get(`${BASE_URL}/analysis/${analysis1Id}/report`, {
      headers: authHeaders1,
      responseType: 'arraybuffer'
    });
    assert(
      reportAliasRes.status === 200 &&
      reportAliasRes.headers['content-type'].includes('application/pdf') &&
      Buffer.from(reportAliasRes.data).slice(0, 5).toString('ascii').startsWith('%PDF-'),
      '4b. Report alias /report also serves valid PDF stream'
    );

    // -------------------------------------------------------------
    // TEST 5: Invalid Analysis ID Handling
    // -------------------------------------------------------------
    console.log('\n--- TEST 5: Invalid Analysis ID Handling ---');
    let invalidAnalysis404 = false;
    try {
      await axios.get(`${BASE_URL}/analysis/9999999`, { headers: authHeaders1 });
    } catch (err) {
      invalidAnalysis404 = err.response && err.response.status === 404;
    }

    let invalidPdf404 = false;
    try {
      await axios.get(`${BASE_URL}/analysis/9999999/pdf`, { headers: authHeaders1 });
    } catch (err) {
      invalidPdf404 = err.response && err.response.status === 404;
    }

    assert(
      invalidAnalysis404 && invalidPdf404,
      '5. Non-existent analysis ID returns HTTP 404 Not Found for both view and PDF download'
    );

    // -------------------------------------------------------------
    // TEST 6: Unauthorized Access & Privacy Isolation
    // -------------------------------------------------------------
    console.log('\n--- TEST 6: Unauthorized Access & Strict Privacy Isolation ---');
    // User 2 tries to view User 1's analysis
    let crossView403 = false;
    try {
      await axios.get(`${BASE_URL}/analysis/${analysis1Id}`, { headers: authHeaders2 });
    } catch (err) {
      crossView403 = err.response && err.response.status === 403;
    }

    // User 2 tries to download User 1's PDF report
    let crossPdf403 = false;
    try {
      await axios.get(`${BASE_URL}/analysis/${analysis1Id}/pdf`, { headers: authHeaders2 });
    } catch (err) {
      crossPdf403 = err.response && err.response.status === 403;
    }

    // User 2 tries to delete User 1's analysis
    let crossDelete403 = false;
    try {
      await axios.delete(`${BASE_URL}/analysis/${analysis1Id}`, { headers: authHeaders2 });
    } catch (err) {
      crossDelete403 = err.response && err.response.status === 403;
    }

    assert(
      crossView403 && crossPdf403 && crossDelete403,
      '6. Cross-user access denied with HTTP 403 Forbidden (View 403, PDF 403, Delete 403)'
    );

    // -------------------------------------------------------------
    // TEST 7: Unauthenticated Access Blocked
    // -------------------------------------------------------------
    console.log('\n--- TEST 7: Unauthenticated Access Blocked ---');
    let unauthHistory401 = false;
    try {
      await axios.get(`${BASE_URL}/analysis`);
    } catch (err) {
      unauthHistory401 = err.response && err.response.status === 401;
    }

    let unauthPdf401 = false;
    try {
      await axios.get(`${BASE_URL}/analysis/${analysis1Id}/pdf`);
    } catch (err) {
      unauthPdf401 = err.response && err.response.status === 401;
    }

    assert(
      unauthHistory401 && unauthPdf401,
      '7. Unauthenticated requests to history and PDF download return HTTP 401 Unauthorized'
    );

  } catch (err) {
    console.error('Unexpected test error:', err.response ? err.response.data : err.message);
    failedTests++;
  }

  console.log('\n====================================================');
  console.log('PHASE 21 TEST SUMMARY');
  console.log('====================================================');
  console.log(`Total Tests : ${passedTests + failedTests}`);
  console.log(`Passed      : ${passedTests}`);
  console.log(`Failed      : ${failedTests}`);
  console.log(`Status      : ${failedTests === 0 ? 'ALL TESTS PASSED ✅' : 'SOME TESTS FAILED ❌'}`);
  console.log('====================================================\n');

  if (failedTests > 0) {
    process.exit(1);
  }
}

runPhase21Tests();
