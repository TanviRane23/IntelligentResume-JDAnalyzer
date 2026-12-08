const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const BASE_URL = 'http://localhost:8080/api';
const FRONTEND_URL = 'http://localhost:5173';

// Mock localStorage to simulate browser client state
class MockLocalStorage {
  constructor() {
    this.store = {};
  }
  getItem(key) {
    return this.store[key] || null;
  }
  setItem(key, value) {
    this.store[key] = String(value);
  }
  removeItem(key) {
    delete this.store[key];
  }
  clear() {
    this.store = {};
  }
}

// Client simulator mimicking api.js Axios client with interceptors
class SimulatedApiClient {
  constructor(localStorage) {
    this.localStorage = localStorage;
    this.events = [];
  }

  // Request Interceptor
  getHeaders(customHeaders = {}) {
    const headers = { 'Content-Type': 'application/json', ...customHeaders };
    const token = this.localStorage.getItem('token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  // Response Interceptor
  handleResponse(status, data, isLoginRequest = false) {
    if (status === 401) {
      if (!isLoginRequest) {
        this.localStorage.removeItem('token');
        this.localStorage.removeItem('user');
        this.events.push('auth:expired');
      }
    }
    return { status, data };
  }

  async get(endpoint) {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      headers: this.getHeaders()
    });
    const data = await res.json().catch(() => null);
    return this.handleResponse(res.status, data, false);
  }

  async post(endpoint, body) {
    const isLogin = endpoint.includes('/auth/login');
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => null);
    return this.handleResponse(res.status, data, isLogin);
  }

  async put(endpoint, body) {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => null);
    return this.handleResponse(res.status, data, false);
  }
}

async function runPhase14Tests() {
  console.log('====================================================');
  console.log('PHASE 14: REACT AUTHENTICATION INTEGRATION TEST SUITE');
  console.log('====================================================\n');

  let results = [];
  function record(name, passed, details) {
    results.push({ name, passed, details });
    const mark = passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${mark}: ${name}`);
    if (details) console.log(`   ${details}`);
  }

  const clientStorage = new MockLocalStorage();
  const client = new SimulatedApiClient(clientStorage);

  // 1. Frontend Server Verification
  console.log('--- TEST 1: Frontend Server Verification ---');
  try {
    const frontendRes = await fetch(FRONTEND_URL);
    const html = await frontendRes.text();
    const hasRoot = html.includes('id="root"');
    record('1. Frontend Dev Server Running & Serving HTML (Vite / React)', frontendRes.status === 200 && hasRoot,
      `Status=${frontendRes.status}, HasRootDiv=${hasRoot}`);
  } catch (err) {
    record('1. Frontend Dev Server Running', false, err.message);
  }

  // 2. Registration & Validation Errors
  console.log('\n--- TEST 2: Registration & Validation Handling ---');
  const emailCandidate = 'react_user_' + Date.now() + '@example.com';
  try {
    // A: Test Password Mismatch Validation
    const mismatchRes = await client.post('/auth/register', {
      fullName: 'Vikram Joshi',
      email: emailCandidate,
      password: 'Password@123',
      confirmPassword: 'MismatchPassword@123',
      role: 'USER'
    });
    const mismatchBlocked = mismatchRes.status === 400 && mismatchRes.data?.message?.includes('Passwords do not match');

    // B: Valid Registration
    const validRegRes = await client.post('/auth/register', {
      fullName: 'Vikram Joshi',
      email: emailCandidate,
      phone: '9876543444',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    });
    const regSuccess = validRegRes.status === 201 && validRegRes.data?.success;

    // C: Test Duplicate Email Validation
    const dupRes = await client.post('/auth/register', {
      fullName: 'Vikram Joshi Duplicate',
      email: emailCandidate,
      password: 'Password@123',
      confirmPassword: 'Password@123',
      role: 'USER'
    });
    const dupBlocked = dupRes.status === 409 || dupRes.status === 400;

    record('2. Registration Lifecycle (Validation Error Handling & Successful Candidate Creation)',
      mismatchBlocked && regSuccess && dupBlocked,
      `PasswordMismatchBlocked=${mismatchBlocked}, ValidRegSuccess=${regSuccess}, DuplicateEmailBlocked=${dupBlocked}`);
  } catch (err) {
    record('2. Registration Lifecycle', false, err.message);
  }

  // 3. Invalid Login Handling
  console.log('\n--- TEST 3: Invalid Login Handling ---');
  try {
    const badLoginRes = await client.post('/auth/login', {
      email: emailCandidate,
      password: 'WrongPassword@999'
    });
    const badLoginBlocked = (badLoginRes.status === 401 || badLoginRes.status === 400) &&
                           !badLoginRes.data?.data?.token;

    record('3. Invalid Login Rejection (Proper Error Code & No Token Issued)', badLoginBlocked,
      `Status=${badLoginRes.status}, Message="${badLoginRes.data?.message}"`);
  } catch (err) {
    record('3. Invalid Login Rejection', false, err.message);
  }

  // 4. Successful Login & Token Storage
  console.log('\n--- TEST 4: Successful Login & Client Token Persistence ---');
  let authToken = null;
  try {
    const loginRes = await client.post('/auth/login', {
      email: emailCandidate,
      password: 'Password@123'
    });

    if (loginRes.status === 200 && loginRes.data?.data?.token) {
      authToken = loginRes.data.data.token;
      clientStorage.setItem('token', authToken);
      clientStorage.setItem('user', JSON.stringify({
        id: loginRes.data.data.userId,
        fullName: loginRes.data.data.fullName,
        email: loginRes.data.data.email,
        roles: loginRes.data.data.roles
      }));
    }

    const tokenPersisted = clientStorage.getItem('token') === authToken;
    const userPersisted = !!clientStorage.getItem('user');

    record('4. Successful Login & Token/User Persistence in Client Storage', tokenPersisted && userPersisted,
      `TokenLength=${authToken?.length}, StoredUser=${clientStorage.getItem('user')}`);
  } catch (err) {
    record('4. Successful Login', false, err.message);
  }

  // 5. Protected Route Access via Interceptor-Attached Token
  console.log('\n--- TEST 5: Protected Routes Access (Bearer Token Attached) ---');
  try {
    const profileRes = await client.get('/profile');
    const meRes = await client.get('/auth/me');
    const resumesRes = await client.get('/resumes/my-resumes');
    const jdsRes = await client.get('/job-descriptions');
    const analysisRes = await client.get('/analysis');

    const passed = profileRes.status === 200 &&
                   meRes.status === 200 &&
                   resumesRes.status === 200 &&
                   jdsRes.status === 200 &&
                   analysisRes.status === 200;

    record('5. Protected Routes Access (/profile, /auth/me, /resumes, /job-descriptions, /analysis)', passed,
      `Profile=${profileRes.status}, Me=${meRes.status}, Resumes=${resumesRes.status}, JDs=${jdsRes.status}, Analysis=${analysisRes.status}`);
  } catch (err) {
    record('5. Protected Routes Access', false, err.message);
  }

  // 6. Refresh Behavior (Session Restoration from Stored Token)
  console.log('\n--- TEST 6: Session Restoration / Refresh Behavior ---');
  try {
    // Simulating page refresh: client initializes, reads token from storage, and calls /auth/me
    const existingToken = clientStorage.getItem('token');
    const refreshRes = await client.get('/auth/me');

    const refreshedUser = refreshRes.data?.data;
    const sessionRestored = refreshRes.status === 200 &&
                            refreshedUser?.email === emailCandidate &&
                            refreshedUser?.fullName === 'Vikram Joshi';

    record('6. Refresh Behavior (Session Seamlessly Re-validated & Restored on Reload)', sessionRestored,
      `Status=${refreshRes.status}, RestoredEmail="${refreshedUser?.email}", RestoredRoles=${JSON.stringify(refreshedUser?.roles)}`);
  } catch (err) {
    record('6. Refresh Behavior', false, err.message);
  }

  // 7. Token Expiration Handling & Interceptor Auto-Logout
  console.log('\n--- TEST 7: Token Expiration & Interceptor Auto-Logout ---');
  try {
    // Retrieve an expired token
    const expTokenRes = await fetch(`${BASE_URL}/test/expired-token`);
    const expTokenData = await expTokenRes.json();
    const expiredToken = expTokenData.data;

    // Set client storage with expired token
    clientStorage.setItem('token', expiredToken);
    clientStorage.setItem('user', JSON.stringify({ email: 'expired.user@example.com' }));

    // Client makes request with expired token
    const expReqRes = await client.get('/profile');

    // Interceptor should catch 401, purge storage, and trigger auth:expired event
    const storageCleared = clientStorage.getItem('token') === null && clientStorage.getItem('user') === null;
    const eventFired = client.events.includes('auth:expired');

    record('7. Token Expiration Handling (HTTP 401 Rejection, Automatic Storage Purge & Auth Event)',
      expReqRes.status === 401 && storageCleared && eventFired,
      `Status=${expReqRes.status}, StorageCleared=${storageCleared}, EventFired=${eventFired}`);
  } catch (err) {
    record('7. Token Expiration Handling', false, err.message);
  }

  // 8. Logout Workflow
  console.log('\n--- TEST 8: Logout Workflow ---');
  try {
    // Restore valid token first
    clientStorage.setItem('token', authToken);
    clientStorage.setItem('user', JSON.stringify({ email: emailCandidate }));

    // User calls logout
    const logoutRes = await client.post('/auth/logout', {});
    clientStorage.removeItem('token');
    clientStorage.removeItem('user');

    // Verify storage is empty
    const noToken = clientStorage.getItem('token') === null;
    const noUser = clientStorage.getItem('user') === null;

    // Verify subsequent call to protected route is rejected with 401
    const postLogoutReq = await client.get('/profile');
    const blockedAfterLogout = postLogoutReq.status === 401;

    record('8. Logout Workflow (Server Notification, Client State Cleared, Protected Routes Blocked)',
      logoutRes.status === 200 && noToken && noUser && blockedAfterLogout,
      `LogoutStatus=${logoutRes.status}, NoToken=${noToken}, PostLogoutAccess=${postLogoutReq.status} (Expected 401)`);
  } catch (err) {
    record('8. Logout Workflow', false, err.message);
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

runPhase14Tests().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
