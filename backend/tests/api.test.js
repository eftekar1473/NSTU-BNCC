/**
 * NSTU BNCC — Automated Integration Test Suite
 * Conforms to Requirement FR-PUB-01..09, FR-CMS-01..08, and Section 16
 */

const http = require('http');
const crypto = require('crypto');

process.env.ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@nstu.edu.bd';
process.env.ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || crypto.randomBytes(32).toString('hex');
process.env.JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

const TEST_ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const TEST_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
const app = require('../src/app');

let server;
const TEST_PORT = 5099;
const BASE_URL = `http://localhost:${TEST_PORT}`;

function makeRequest(path, options = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const reqOptions = {
      method: options.method || 'GET',
      headers: options.headers || {}
    };

    if (body) {
      reqOptions.headers['Content-Type'] = 'application/json';
    }

    const req = http.request(url, reqOptions, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        let parsed = null;
        try {
          parsed = JSON.parse(data);
        } catch (e) {
          parsed = data;
        }
        resolve({ status: res.statusCode, data: parsed, headers: res.headers });
      });
    });

    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('--- Starting NSTU BNCC Automated Test Suite ---');
  let passed = 0;
  let failed = 0;

  function assert(condition, testName) {
    if (condition) {
      console.log(`  ✔️ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      failed++;
    }
  }

  // Start test server
  await new Promise((resolve) => {
    server = app.listen(TEST_PORT, resolve);
  });

  try {
    // Test 1: Static Homepage Serving & Hero Video Presence
    const homeRes = await makeRequest('/index.html');
    assert(homeRes.status === 200, 'Static homepage loads with status 200');
    assert(
      typeof homeRes.data === 'string' && homeRes.data.includes('nstu-bncc-hero.mp4'),
      'Homepage HTML contains hero video asset reference'
    );
    assert(
      typeof homeRes.data === 'string' && homeRes.data.includes('nstu-bncc-hero-poster.webp'),
      'Homepage HTML contains hero fallback poster'
    );

    // Test 2: Public Site Settings API
    const settingsRes = await makeRequest('/api/v1/site-settings');
    assert(settingsRes.status === 200, 'GET /api/v1/site-settings returns 200');
    assert(settingsRes.data.data.hero_heading === 'NSTU BNCC', 'Hero heading matches configured default');
    assert(settingsRes.data.data.video_enabled === true, 'Hero video playback is enabled by default');

    // Test 3: Public News & Notices
    const newsRes = await makeRequest('/api/v1/news');
    assert(newsRes.status === 200 && Array.isArray(newsRes.data.data), 'GET /api/v1/news returns articles array');

    const noticesRes = await makeRequest('/api/v1/notices');
    assert(noticesRes.status === 200 && Array.isArray(noticesRes.data.data), 'GET /api/v1/notices returns notices array');

    // Test 4: Contact Form Validation
    const emptyContact = await makeRequest('/api/v1/contact', { method: 'POST' }, {});
    assert(emptyContact.status === 400, 'POST /api/v1/contact without data returns status 400');

    const validContact = await makeRequest('/api/v1/contact', { method: 'POST' }, {
      sender_name: 'Test Cadet',
      sender_email: 'cadet@nstu.edu.bd',
      subject: 'Drill Schedule Inquiry',
      message: 'Requesting confirmation on morning muster timing.'
    });
    assert(validContact.status === 201 && validContact.data.success === true, 'POST /api/v1/contact with valid fields returns status 201');

    // Test 5: Authentication & Security
    const badLogin = await makeRequest('/api/v1/auth/login', { method: 'POST' }, {
      email: 'admin@nstu.edu.bd',
      password: 'WrongPassword999'
    });
    assert(badLogin.status === 401, 'POST /api/v1/auth/login with wrong password returns 401');

    const goodLogin = await makeRequest('/api/v1/auth/login', { method: 'POST' }, {
      email: TEST_ADMIN_EMAIL,
      password: TEST_ADMIN_PASSWORD
    });
    assert(goodLogin.status === 200 && goodLogin.data.data.token, 'POST /api/v1/auth/login generates secure JWT token');
    const token = goodLogin.data.data ? goodLogin.data.data.token : null;

    // Test 6: Protected Admin Settings Route
    const unauthAdmin = await makeRequest('/api/v1/admin/site-settings', { method: 'PATCH' }, { hero_heading: 'Hacked' });
    assert(unauthAdmin.status === 401, 'Admin routes reject unauthenticated requests with 401');

    const invalidTokenAdmin = await makeRequest('/api/v1/admin/site-settings', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${crypto.randomBytes(32).toString('hex')}` }
    }, { hero_heading: 'Hacked' });
    assert(invalidTokenAdmin.status === 401, 'Admin routes reject invalid tokens with 401');

    const authAdmin = await makeRequest('/api/v1/admin/site-settings', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` }
    }, {
      hero_heading: 'NSTU BNCC — Verified Army Wing'
    });
    assert(authAdmin.status === 200 && authAdmin.data.data.hero_heading === 'NSTU BNCC — Verified Army Wing', 'Authorized Admin can update live hero settings');

    // Test 7: Verify Settings Persistence in Public API
    const updatedSettings = await makeRequest('/api/v1/site-settings');
    assert(updatedSettings.data.data.hero_heading === 'NSTU BNCC — Verified Army Wing', 'Public API immediately reflects admin updates');

    // Reset heading back to standard
    await makeRequest('/api/v1/admin/site-settings', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` }
    }, { hero_heading: 'NSTU BNCC' });

    // Test 8: Platoon Public & Admin Endpoints
    const platoonsRes = await makeRequest('/api/v1/platoons');
    assert(platoonsRes.status === 200 && platoonsRes.data.data, 'GET /api/v1/platoons returns 200 with platoon data');
    assert(platoonsRes.data.data.platoon1_name === 'PUO Md Mahbubul Alam', 'Platoon 1 commander name matches default');
    assert(platoonsRes.data.data.platoon2_name === 'PUO Smarnima Gosh jui', 'Platoon 2 commander name matches default');

    const unauthPlatoonAdmin = await makeRequest('/api/v1/admin/platoons', { method: 'PATCH' }, { title: 'Hacked' });
    assert(unauthPlatoonAdmin.status === 401, 'PATCH /api/v1/admin/platoons rejects unauthenticated requests with 401');

    const authPlatoonAdmin = await makeRequest('/api/v1/admin/platoons', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` }
    }, {
      title: 'Platoon 1 & Platoon 2 — Elite Contingents'
    });
    assert(authPlatoonAdmin.status === 200 && authPlatoonAdmin.data.data.title === 'Platoon 1 & Platoon 2 — Elite Contingents', 'Authorized Admin can update platoon settings');

    const updatedPlatoons = await makeRequest('/api/v1/platoons');
    assert(updatedPlatoons.data.data.title === 'Platoon 1 & Platoon 2 — Elite Contingents', 'Public platoons API reflects admin updates');

    // Reset platoon title back to standard
    await makeRequest('/api/v1/admin/platoons', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` }
    }, { title: 'Platoon 1 & Platoon 2' });

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  } finally {
    server.close();
  }

  console.log('------------------------------------------------');
  console.log(`Test Results: ${passed} Passed, ${failed} Failed`);
  console.log('------------------------------------------------');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
