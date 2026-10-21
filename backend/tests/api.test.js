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

    // --- Dynamic Event Builder & Publications Tests (FR-01 through FR-26) ---

    // Test 9: Public Dynamic Events Listing (FR-14)
    const pubEventsRes = await makeRequest('/api/v1/events');
    assert(pubEventsRes.status === 200 && Array.isArray(pubEventsRes.data.data), 'GET /api/v1/events returns published dynamic events');
    const campEvent = pubEventsRes.data.data.find(e => e.slug === 'battalion-camp-2025');
    assert(campEvent !== undefined, 'Pre-seeded "ব্যাটালিয়ন ক্যাম্প – ২০২৫" event exists in public listings');
    assert(campEvent && campEvent.category === 'Camp', 'Pre-seeded event category is "Camp"');
    assert(campEvent && campEvent.cover_image_url && campEvent.cover_image_url.includes('camp2025'), 'Event cover image is separated and valid');
    assert(campEvent && campEvent.page_count === 5, 'Pre-seeded event contains 5 pages matching sample PDF');

    // Test 10: Dynamic Event Detail Route & Acknowledgement Section (FR-15 & FR-16)
    const detailRes = await makeRequest('/api/v1/events/battalion-camp-2025');
    assert(detailRes.status === 200 && detailRes.data.success, 'GET /api/v1/events/battalion-camp-2025 returns 200 with full document');
    const detailEvent = detailRes.data.data;
    assert(detailEvent.pages && detailEvent.pages.length === 5, 'Event contains 5 full pages');
    const page5 = detailEvent.pages[4];
    const ackBlock = page5.blocks.find(b => b.type === 'acknowledgement');
    assert(ackBlock !== undefined, 'Page 5 contains dedicated কৃতজ্ঞতা (Acknowledgement) section');
    assert(ackBlock && ackBlock.content.contributor === 'মাঈশা মালিহা', 'Acknowledgement contributor matches reference PDF ("মাঈশা মালিহা")');
    assert(ackBlock && ackBlock.content.rank === 'ক্যাডেট কর্পোরাল', 'Acknowledgement rank matches reference PDF ("ক্যাডেট কর্পোরাল")');

    // Test 11: Admin Events Security (FR-01)
    const unauthGetEvents = await makeRequest('/api/v1/admin/events');
    assert(unauthGetEvents.status === 401, 'GET /api/v1/admin/events rejects unauthenticated requests with 401');

    const unauthPostEvent = await makeRequest('/api/v1/admin/events', { method: 'POST' }, { title: 'Hack' });
    assert(unauthPostEvent.status === 401, 'POST /api/v1/admin/events rejects unauthenticated requests with 401');

    const unauthPutEvent = await makeRequest('/api/v1/admin/events/1', { method: 'PUT' }, { title: 'Hack' });
    assert(unauthPutEvent.status === 401, 'PUT /api/v1/admin/events/1 rejects unauthenticated requests with 401');

    const unauthDeleteEvent = await makeRequest('/api/v1/admin/events/1', { method: 'DELETE' });
    assert(unauthDeleteEvent.status === 401, 'DELETE /api/v1/admin/events/1 rejects unauthenticated requests with 401');

    // Test 12: Admin Starter Templates API (FR-05)
    const templatesRes = await makeRequest('/api/v1/admin/events/templates', {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert(templatesRes.status === 200 && Array.isArray(templatesRes.data.data), 'GET /api/v1/admin/events/templates returns starter templates list');
    const templateKeys = templatesRes.data.data.map(t => t.key);
    assert(templateKeys.includes('camp_diary'), 'Starter templates includes "camp_diary"');
    assert(templateKeys.includes('editorial'), 'Starter templates includes "editorial"');
    assert(templateKeys.includes('photo_story'), 'Starter templates includes "photo_story"');
    assert(templateKeys.includes('report'), 'Starter templates includes "report"');
    assert(templateKeys.includes('blank'), 'Starter templates includes "blank"');

    // Test 13: Create New Dynamic Event with Starter Template (FR-03 & FR-05)
    const newEventRes = await makeRequest('/api/v1/admin/events', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    }, {
      title: 'Winter Orientation Camp 2026',
      category: 'Training',
      event_date: 'Jan 20 – Jan 25, 2026',
      venue: 'NSTU Campus Grounds',
      short_description: 'Annual orientation and stamina training camp for new recruits.',
      template_key: 'editorial',
      status: 'draft'
    });
    assert(newEventRes.status === 201 && newEventRes.data.success, 'POST /api/v1/admin/events creates new event successfully');
    const createdEvent = newEventRes.data.data;
    const testEventId = createdEvent.id;
    const testEventSlug = createdEvent.slug;
    assert(createdEvent.status === 'draft', 'Newly created event initial status is "draft"');
    assert(createdEvent.pages && createdEvent.pages.length === 2, 'Editorial template generated 2 initial pages');

    // Test 14: Update Event Multi-Page Content & Blocks (FR-06, FR-07, FR-08)
    const updatedPages = [...createdEvent.pages, {
      id: 'page_custom_3',
      title: 'Page 3: Awards Ceremony',
      settings: { theme: 'slate', showHeader: true, showFooter: true },
      blocks: [
        {
          id: 'b_custom_1',
          type: 'heading',
          content: { title: 'Awards and Recognition', level: 2, align: 'center' }
        },
        {
          id: 'b_custom_2',
          type: 'acknowledgement',
          content: {
            title: 'কৃতজ্ঞতা',
            contributor: 'PUO Md Mahbubul Alam',
            rank: 'Platoon Commander',
            unit: 'Platoon-1',
            note: 'Supervision and tactical drill instruction.'
          }
        }
      ]
    }];

    const updateRes = await makeRequest(`/api/v1/admin/events/${testEventId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    }, {
      title: 'Winter Orientation Camp 2026 (Updated)',
      pages: updatedPages
    });
    assert(updateRes.status === 200 && updateRes.data.success, 'PUT /api/v1/admin/events/:id updates multi-page content');
    assert(updateRes.data.data.pages.length === 3, 'Event now contains 3 pages after adding new page');

    // Test 15: Draft vs Publish Visibility Workflow (FR-13)
    // While in draft status, unauthenticated visitors should receive 404
    const draftPublicRes = await makeRequest(`/api/v1/events/${testEventSlug}`);
    assert(draftPublicRes.status === 404, 'Public visitor cannot access draft event (returns 404)');

    // Authorized admin previewing draft event should succeed
    const draftAdminPreviewRes = await makeRequest(`/api/v1/events/${testEventSlug}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert(draftAdminPreviewRes.status === 200, 'Authorized admin can preview draft event with token');

    // Publish event
    const publishRes = await makeRequest(`/api/v1/admin/events/${testEventId}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` }
    }, { status: 'published' });
    assert(publishRes.status === 200 && publishRes.data.data.status === 'published', 'Admin can publish event');

    // Now public visitor CAN access the published event
    const publishedPublicRes = await makeRequest(`/api/v1/events/${testEventSlug}`);
    assert(publishedPublicRes.status === 200, 'Public visitor can access event after publishing');

    // Unpublish event
    const unpublishRes = await makeRequest(`/api/v1/admin/events/${testEventId}/publish`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` }
    }, { status: 'unpublished' });
    assert(unpublishRes.status === 200 && unpublishRes.data.data.status === 'unpublished', 'Admin can unpublish event');

    // After unpublishing, public visitor receives 404
    const unpublishedPublicRes = await makeRequest(`/api/v1/events/${testEventSlug}`);
    assert(unpublishedPublicRes.status === 404, 'Public visitor cannot access unpublished event (returns 404)');

    // Test 16: Event Deletion and Cleanup (FR-23)
    const deleteRes = await makeRequest(`/api/v1/admin/events/${testEventId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    assert(deleteRes.status === 200 && deleteRes.data.success, 'Admin can delete event');

    const checkDeletedRes = await makeRequest(`/api/v1/admin/events/${testEventId}`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    assert(checkDeletedRes.status === 404, 'Deleted event is no longer accessible via admin endpoints');

    // --- Achievements API Tests ---
    // Test 17: Public Achievements Listing & Date Ordering
    const achieveRes = await makeRequest('/api/v1/achievements');
    assert(achieveRes.status === 200 && achieveRes.data.success, 'GET /api/v1/achievements returns 200');
    assert(Array.isArray(achieveRes.data.data) && achieveRes.data.data.length >= 5, 'Public achievements contains pre-seeded honors');
    
    // Check serial by date (descending order)
    const list = achieveRes.data.data;
    let isDescending = true;
    for (let i = 0; i < list.length - 1; i++) {
      if (new Date(list[i].date).getTime() < new Date(list[i + 1].date).getTime()) {
        isDescending = false;
        break;
      }
    }
    assert(isDescending, 'Achievements list is ordered serially with recent dates on top (descending order)');

    // Verify Sanjida Akter Military Coin card
    const militaryCoin = list.find(a => a.award_name === 'MILITARY COIN');
    assert(militaryCoin && militaryCoin.recipient_name === 'SANJIDA AKTER', 'Sanjida Akter Military Coin achievement is present');
    assert(militaryCoin.camp_name.includes('Central Camping'), 'Military Coin camp name matches Central Camping (02) – 2025');

    // Test 18: Filter by Camp Name & Category
    const campFilterRes = await makeRequest('/api/v1/achievements?camp=Central');
    assert(campFilterRes.status === 200 && campFilterRes.data.data.length >= 1, 'Filter by camp name returns matching records');

    const catFilterRes = await makeRequest('/api/v1/achievements?category=Quiz');
    assert(catFilterRes.status === 200 && catFilterRes.data.data.length >= 1, 'Filter by category (Quiz) returns matching records');

    // Test 19: Admin Achievements CRUD
    const newAchieveRes = await makeRequest('/api/v1/admin/achievements', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    }, {
      award_name: 'TEST EXCELLENCE MEDAL',
      award_for: 'FOR TOP TEST PERFORMER',
      recipient_name: 'TEST CADET',
      recipient_rank: 'Cadet Sergeant',
      camp_name: 'Mainamati Test Camp 2026',
      date: '2026-10-20',
      category: 'Quiz',
      description: 'Test description for unit testing honors system.',
      status: 'published'
    });
    assert(newAchieveRes.status === 201 && newAchieveRes.data.success, 'POST /api/v1/admin/achievements creates new achievement');
    const createdAchieveId = newAchieveRes.data.data.id;

    // Update achievement
    const updateAchieveRes = await makeRequest(`/api/v1/admin/achievements/${createdAchieveId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    }, {
      award_name: 'UPDATED EXCELLENCE MEDAL'
    });
    assert(updateAchieveRes.status === 200 && updateAchieveRes.data.data.award_name === 'UPDATED EXCELLENCE MEDAL', 'PUT /api/v1/admin/achievements/:id updates achievement');

    // Delete test achievement
    const delAchieveRes = await makeRequest(`/api/v1/admin/achievements/${createdAchieveId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    assert(delAchieveRes.status === 200 && delAchieveRes.data.success, 'DELETE /api/v1/admin/achievements/:id deletes achievement');

    // Test 20: Public Activities API
    const activitiesRes = await makeRequest('/api/v1/activities');
    assert(activitiesRes.status === 200 && Array.isArray(activitiesRes.data.data), 'GET /api/v1/activities returns list of activities');
    const guardOfHonor = activitiesRes.data.data.find(a => a.title.toLowerCase().includes('guard of honor'));
    assert(!!guardOfHonor && guardOfHonor.category === 'Ceremonial', 'Public activities contains "Guard of honor" in "Ceremonial" category');

    // Test 21: Category Filtering
    const ceremonialRes = await makeRequest('/api/v1/activities?category=Ceremonial');
    assert(ceremonialRes.status === 200 && ceremonialRes.data.data.every(a => a.category.toLowerCase() === 'ceremonial'), 'GET /api/v1/activities?category=Ceremonial filters accurately');

    // Test 22: Admin Activities CRUD
    const newActRes = await makeRequest('/api/v1/admin/activities', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    }, {
      title: 'Test Tactical Firing Exercise',
      category: 'Military Training',
      short_description: 'Annual firing simulation and marksmanship drill conducted under military supervision.',
      wallpaper_url: 'uploads/activities/guard-of-honor.jpg',
      frequency: 'Annual',
      status: 'published'
    });
    assert(newActRes.status === 201 && newActRes.data.success, 'POST /api/v1/admin/activities creates new activity card');
    const testActId = newActRes.data.data.id;

    // Update activity
    const updateActRes = await makeRequest(`/api/v1/admin/activities/${testActId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` }
    }, {
      title: 'Updated Tactical Marksmanship Exercise'
    });
    assert(updateActRes.status === 200 && updateActRes.data.data.title === 'Updated Tactical Marksmanship Exercise', 'PUT /api/v1/admin/activities/:id updates activity');

    // Toggle status
    const toggleActRes = await makeRequest(`/api/v1/admin/activities/${testActId}/toggle`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` }
    });
    assert(toggleActRes.status === 200 && toggleActRes.data.data.status === 'draft', 'PATCH /api/v1/admin/activities/:id/toggle toggles status to draft');

    // Delete test activity
    const delActRes = await makeRequest(`/api/v1/admin/activities/${testActId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` }
    });
    assert(delActRes.status === 200 && delActRes.data.success, 'DELETE /api/v1/admin/activities/:id deletes activity');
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
