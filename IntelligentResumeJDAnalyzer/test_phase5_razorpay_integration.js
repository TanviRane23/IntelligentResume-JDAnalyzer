// test_phase5_razorpay_integration.js
// Automated verification suite for Phase 5: Razorpay TEST MODE Integration & Security Verification

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BASE_URL = 'http://localhost:8080/api';

async function runPhase5Tests() {
  console.log('======================================================================');
  console.log('PHASE 5: RAZORPAY TEST MODE PAYMENT INTEGRATION TEST SUITE');
  console.log('======================================================================\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${message}`);
      failed++;
    }
  }

  const timestamp = Date.now();
  const testCandidateEmail = `p5_candidate_${timestamp}@example.com`;
  const attackerEmail = `p5_attacker_${timestamp}@example.com`;
  const password = 'Password@123';

  let candidateToken = '';
  let candidateUserId = null;
  let attackerToken = '';
  let attackerUserId = null;

  try {
    // ------------------------------------------------------------------
    // STEP 1: VERIFY CODEBASE ARCHITECTURAL CONSTRAINTS & SECRETS PRIVACY
    // ------------------------------------------------------------------
    console.log('------------------------------------------------------------------');
    console.log('1. Architectural Security & Secret Isolation Checks');
    console.log('------------------------------------------------------------------');

    const appProps = fs.readFileSync(path.join(__dirname, 'backend/src/main/resources/application.properties'), 'utf8');
    assert(
      appProps.includes('${RAZORPAY_KEY_ID:}') || appProps.includes('${RAZORPAY_KEY_ID'),
      'application.properties maps razorpay.key.id to environment variable RAZORPAY_KEY_ID'
    );
    assert(
      appProps.includes('${RAZORPAY_KEY_SECRET:}') || appProps.includes('${RAZORPAY_KEY_SECRET'),
      'application.properties maps razorpay.key.secret to environment variable RAZORPAY_KEY_SECRET'
    );
    assert(
      !appProps.includes('rzp_live_'),
      'application.properties does NOT use or contain Razorpay Live mode keys'
    );
    assert(
      appProps.includes('19900'),
      'application.properties configures backend-determined Premium price as 19900 paise (₹199)'
    );

    // Verify React frontend never references or bundles RAZORPAY_KEY_SECRET
    const paymentServiceFile = fs.readFileSync(path.join(__dirname, 'frontend/src/services/paymentService.js'), 'utf8');
    assert(
      !paymentServiceFile.includes('KEY_SECRET') && !paymentServiceFile.includes('key_secret'),
      'Frontend paymentService.js does NOT contain or request Razorpay Key Secret'
    );
    assert(
      paymentServiceFile.includes('createOrder') && paymentServiceFile.includes('verifyPayment'),
      'Frontend paymentService.js exposes createOrder and verifyPayment methods'
    );
    assert(
      paymentServiceFile.includes('loadRazorpayScript'),
      'Frontend paymentService.js dynamically loads Razorpay checkout script'
    );

    // ------------------------------------------------------------------
    // STEP 2: USER REGISTRATION & INITIAL SUBSCRIPTION STATUS
    // ------------------------------------------------------------------
    console.log('\n------------------------------------------------------------------');
    console.log('2. User Registration & Baseline FREE Subscription Verification');
    console.log('------------------------------------------------------------------');

    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Phase 5 Candidate',
        email: testCandidateEmail,
        password: password,
        confirmPassword: password,
        role: 'USER'
      })
    });
    const regData = await regRes.json();
    assert(regRes.status === 201 && regData.success, 'New candidate registered successfully');
    candidateToken = regData.data.token;
    candidateUserId = regData.data.userId;

    const candidateHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${candidateToken}`
    };

    // Verify user starts as FREE
    const subRes = await fetch(`${BASE_URL}/subscriptions/me`, { headers: candidateHeaders });
    const subData = await subRes.json();
    assert(subRes.status === 200 && subData.data.planType === 'FREE', 'New candidate has active FREE plan');

    // ------------------------------------------------------------------
    // STEP 3: API AUTHENTICATION & SECURITY ENFORCEMENT
    // ------------------------------------------------------------------
    console.log('\n------------------------------------------------------------------');
    console.log('3. Unauthenticated Access Protection');
    console.log('------------------------------------------------------------------');

    const unauthOrderRes = await fetch(`${BASE_URL}/payments/create-order`, { method: 'POST' });
    assert(
      unauthOrderRes.status === 401,
      `Unauthenticated POST /api/payments/create-order blocked with HTTP 401 (got: ${unauthOrderRes.status})`
    );

    const unauthVerifyRes = await fetch(`${BASE_URL}/payments/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        razorpayOrderId: 'order_fake',
        razorpayPaymentId: 'pay_fake',
        razorpaySignature: 'sig_fake'
      })
    });
    assert(
      unauthVerifyRes.status === 401,
      `Unauthenticated POST /api/payments/verify blocked with HTTP 401 (got: ${unauthVerifyRes.status})`
    );

    // ------------------------------------------------------------------
    // STEP 4: PAYMENT CONFIGURATION ENDPOINT (SECRET PRIVACY)
    // ------------------------------------------------------------------
    console.log('\n------------------------------------------------------------------');
    console.log('4. GET /api/payments/config Contract & Secret Isolation');
    console.log('------------------------------------------------------------------');

    const configRes = await fetch(`${BASE_URL}/payments/config`, { headers: candidateHeaders });
    const configData = await configRes.json();
    assert(configRes.status === 200 && configData.success, 'GET /api/payments/config returns HTTP 200');
    assert(configData.data.currency === 'INR', 'Currency is INR');
    assert(configData.data.planAmountPaise === 19900, 'planAmountPaise is 19900');
    assert(configData.data.planAmountRupees === 199, 'planAmountRupees is 199');
    assert(
      configData.data.keySecret === undefined && configData.data.secret === undefined,
      'Razorpay Key Secret is NEVER returned by config endpoint'
    );

    // ------------------------------------------------------------------
    // STEP 5: ATTEMPT TO CREATE ORDER BEFORE ENV VAR CONFIGURATION
    // ------------------------------------------------------------------
    console.log('\n------------------------------------------------------------------');
    console.log('5. Order Creation Safety & Validation Handling');
    console.log('------------------------------------------------------------------');

    const orderRes = await fetch(`${BASE_URL}/payments/create-order`, {
      method: 'POST',
      headers: candidateHeaders
    });
    const orderData = await orderRes.json();

    if (orderRes.status === 400 || orderRes.status === 500) {
      assert(
        orderData.message.includes('credentials are not configured') || orderData.message.includes('RAZORPAY_KEY_ID'),
        `Proper informative message returned when environment variables are not yet configured: "${orderData.message}"`
      );
    } else if (orderRes.status === 200) {
      assert(orderData.data.amount === 19900, 'Order amount strictly set by backend as 19900 paise (₹199)');
      assert(orderData.data.currency === 'INR', 'Order currency is INR');
      assert(orderData.data.keyId && orderData.data.keyId.startsWith('rzp_test_'), 'Order returns test Key ID (rzp_test_*)');
      assert(orderData.data.keySecret === undefined, 'Order does NOT expose Key Secret');
    }

    // ------------------------------------------------------------------
    // STEP 6: FRAUD / INVALID SIGNATURE PROTECTION
    // ------------------------------------------------------------------
    console.log('\n------------------------------------------------------------------');
    console.log('6. Tamper & Invalid Signature Protection (Must NOT upgrade to Premium)');
    console.log('------------------------------------------------------------------');

    // Attempt to verify forged payment signature
    const forgedVerifyRes = await fetch(`${BASE_URL}/payments/verify`, {
      method: 'POST',
      headers: candidateHeaders,
      body: JSON.stringify({
        razorpayOrderId: 'order_tampered_attempt_' + timestamp,
        razorpayPaymentId: 'pay_tampered_' + timestamp,
        razorpaySignature: 'invalid_sha256_fake_signature_abc123'
      })
    });
    assert(
      forgedVerifyRes.status === 400 || forgedVerifyRes.status === 404,
      `Forged payment verification rejected with HTTP 400/404 (got: ${forgedVerifyRes.status})`
    );

    // CRITICAL REQUIREMENT: Candidate MUST still be FREE
    const checkSubRes = await fetch(`${BASE_URL}/subscriptions/me`, { headers: candidateHeaders });
    const checkSubData = await checkSubRes.json();
    assert(
      checkSubData.data.planType === 'FREE',
      'Candidate plan remains strictly FREE after failed/tampered verification'
    );

    // ------------------------------------------------------------------
    // STEP 7: DATABASE PAYMENTS TABLE INTEGRITY
    // ------------------------------------------------------------------
    console.log('\n------------------------------------------------------------------');
    console.log('7. MySQL Database Payments Table Verification');
    console.log('------------------------------------------------------------------');

    try {
      const mysqlCheck = execSync(
        `& "C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe" -u root -pTanvi@212323 -e "DESCRIBE payments;" intelligent_resume_analyzer`,
        { shell: 'powershell.exe' }
      ).toString();

      assert(mysqlCheck.includes('razorpay_order_id'), 'payments table has razorpay_order_id column');
      assert(mysqlCheck.includes('razorpay_payment_id'), 'payments table has razorpay_payment_id column');
      assert(mysqlCheck.includes('razorpay_signature'), 'payments table has razorpay_signature column');
      assert(mysqlCheck.includes('amount'), 'payments table has amount column');
      assert(mysqlCheck.includes('status'), 'payments table has status column');
    } catch (dbErr) {
      console.error('MySQL inspection error:', dbErr.message);
      assert(false, 'Failed to inspect MySQL payments table');
    }

    console.log('\n======================================================================');
    console.log(`PHASE 5 TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('======================================================================');

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err) {
    console.error('Fatal test error:', err);
    process.exit(1);
  }
}

runPhase5Tests();
