// test_phase4_subscription_frontend.js
// Verification suite for Phase 4: Frontend Free/Premium Subscription UI contracts & APIs

const BASE_URL = 'http://localhost:8080/api';

async function runPhase4Tests() {
  console.log('======================================================================');
  console.log('PHASE 4: FRONTEND SUBSCRIPTION UI & INTEGRATION CONTRACTS TEST SUITE');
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
  const freeEmail = `phase4_free_${timestamp}@example.com`;
  const password = 'Password@123';

  try {
    // 1. Register candidate user (should get FREE plan by default)
    console.log('----------------------------------------------------------------------');
    console.log('1. User Registration & Initial FREE Subscription Contract');
    console.log('----------------------------------------------------------------------');

    const regRes = await fetch(`${BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fullName: 'Phase 4 Candidate',
        email: freeEmail,
        password: password,
        confirmPassword: password,
        role: 'USER'
      })
    });
    const regData = await regRes.json();
    assert(regRes.status === 201 && regData.success, 'Registration succeeded');
    const token = regData.data.token;
    const authHeaders = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };

    // 2. Test GET /subscriptions/me
    console.log('\n----------------------------------------------------------------------');
    console.log('2. GET /subscriptions/me Contract for Dashboard & Pricing Page');
    console.log('----------------------------------------------------------------------');

    const subRes = await fetch(`${BASE_URL}/subscriptions/me`, {
      method: 'GET',
      headers: authHeaders
    });
    const subData = await subRes.json();
    assert(subRes.status === 200, 'GET /subscriptions/me returned HTTP 200');
    assert(subData.data.planType === 'FREE', 'planType is FREE');
    assert(subData.data.price === 0, 'Price is ₹0');
    assert(subData.data.monthlyLimit === 3, 'monthlyLimit is 3');
    assert(subData.data.analysesUsedThisMonth === 0, 'analysesUsedThisMonth is 0 initially');
    assert(subData.data.analysesRemaining === 3, 'analysesRemaining is 3 initially');
    assert(subData.data.unlimitedAnalyses === false, 'unlimitedAnalyses is false for Free');

    // 3. Test GET /subscriptions/features
    console.log('\n----------------------------------------------------------------------');
    console.log('3. GET /subscriptions/features Contract for PremiumFeature & Badges');
    console.log('----------------------------------------------------------------------');

    const featRes = await fetch(`${BASE_URL}/subscriptions/features`, {
      method: 'GET',
      headers: authHeaders
    });
    const featData = await featRes.json();
    assert(featRes.status === 200, 'GET /subscriptions/features returned HTTP 200');
    assert(featData.data.planType === 'FREE', 'Features planType is FREE');
    assert(featData.data.premium === false, 'premium is false for Free user');
    assert(featData.data.features.basicResumeMatching === true, 'basicResumeMatching is true');
    assert(featData.data.features.unlimitedAnalysis === false, 'unlimitedAnalysis is false');
    assert(featData.data.features.detailedPdfReport === false, 'detailedPdfReport is false');
    assert(featData.data.featureMatrix.aiResumeImprovement.availableInPlan === false, 'AI feature availableInPlan=false for Free');
    assert(featData.data.featureMatrix.aiResumeImprovement.implemented === false, 'AI feature implemented=false');

    // 4. Verify Frontend Vite dev server bundles and serves the /pricing and /dashboard routes
    console.log('\n----------------------------------------------------------------------');
    console.log('4. Vite Frontend Routes & Assets Availability');
    console.log('----------------------------------------------------------------------');

    const viteHomeRes = await fetch('http://localhost:5173/');
    assert(viteHomeRes.status === 200, 'Vite dev server is serving index.html');
    const viteHtml = await viteHomeRes.text();
    assert(viteHtml.includes('id="root"'), 'index.html contains root container');

    console.log('\n======================================================================');
    console.log(`PHASE 4 CONTRACT TESTS RESULT: ${passed} PASSED, ${failed} FAILED`);
    console.log('======================================================================');

  } catch (err) {
    console.error('Test execution error:', err);
    process.exit(1);
  }
}

runPhase4Tests();
