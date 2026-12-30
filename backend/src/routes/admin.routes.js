/**
 * NSTU BNCC — Protected Admin Routes
 * Conforms to Section 12.3 of SRS
 */

const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');
const eventService = require('../services/event.service');
const achievementService = require('../services/achievement.service');
const achievementSubmissionService = require('../services/achievementSubmission.service');
const siteService = require('../services/site.service');
const activityService = require('../services/activity.service');
const platoonSubmissionService = require('../services/platoonSubmission.service');

// Apply verifyToken to all admin routes
router.use(verifyToken);

// Bump public data version whenever any admin mutation succeeds
router.use((req, res, next) => {
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
    res.on('finish', () => {
      if (res.statusCode < 400 && typeof db.bumpDataVersion === 'function') {
        db.bumpDataVersion();
      }
    });
  }
  next();
});

// GET /api/v1/admin/site-settings
router.get('/site-settings', (req, res) => {
  res.json({
    success: true,
    data: siteService.getHeroSettings()
  });
});

// PATCH /api/v1/admin/site-settings (Hero media & site settings)
router.patch('/site-settings', async (req, res) => {
  const updated = await siteService.updateHeroSettings(req.body);
  const store = db.getStore();

  if (store && store.audit_logs) {
    store.audit_logs.push({
      id: store.audit_logs.length + 1,
      actor: req.user?.email || 'admin',
      action: 'UPDATE_HERO_SETTINGS',
      entity_type: 'site_settings',
      details: 'Homepage hero parameters updated',
      created_at: new Date().toISOString()
    });
  }

  res.json({
    success: true,
    message: 'Site & Hero settings updated successfully.',
    data: updated
  });
});

// GET /api/v1/admin/platoons
router.get('/platoons', (req, res) => {
  res.json({
    success: true,
    data: siteService.getPlatoonSettings()
  });
});

// PATCH /api/v1/admin/platoons
router.patch('/platoons', async (req, res) => {
  const updated = await siteService.updatePlatoonSettings(req.body);
  const store = db.getStore();

  if (store && store.audit_logs) {
    store.audit_logs.push({
      id: store.audit_logs.length + 1,
      actor: req.user?.email || 'admin',
      action: 'UPDATE_PLATOONS_SETTINGS',
      entity_type: 'platoon_settings',
      details: 'Homepage platoon section parameters updated',
      created_at: new Date().toISOString()
    });
  }

  res.json({
    success: true,
    message: 'Platoon section settings updated successfully.',
    data: updated
  });
});

// GET /api/v1/admin/about-settings
router.get('/about-settings', (req, res) => {
  res.json({
    success: true,
    data: siteService.getAboutSettings()
  });
});

// PATCH /api/v1/admin/about-settings
router.patch('/about-settings', async (req, res) => {
  const updated = await siteService.updateAboutSettings(req.body);
  res.json({
    success: true,
    message: 'About page leadership & spirit settings updated successfully.',
    data: updated
  });
});

// GET /api/v1/admin/developer-settings (Read-only hardcoded profile)
router.get('/developer-settings', (req, res) => {
  res.json({
    success: true,
    locked: true,
    data: siteService.getDeveloperSettings()
  });
});

// PATCH /api/v1/admin/developer-settings (Locked — hardcoded edit only)
router.patch('/developer-settings', (req, res) => {
  return res.status(403).json({
    success: false,
    error: {
      code: 'DEVELOPER_PROFILE_LOCKED',
      message: 'Footer developer profile is hardcoded and cannot be edited from the backend.'
    }
  });
});

// --- Cadet Batches & Platoon Hierarchy Admin Endpoints ---

function buildDefaultBatchStructure(batchId, batchName, session) {
  const sectionSizes = [4, 4, 4]; // 1 Sgt + 3*(1 Cpl + 1 LCpl) + 12 Cadets = 19 per platoon
  let offsets = [0, 4, 8];
  const makeSections = () => sectionSizes.map((count, idx) => ({
    number: idx + 1,
    title: `Section-${idx + 1}`,
    corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
    lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
    cadets: Array.from({ length: count }, (_, i) => ({
      name: `Cadet Name ${offsets[idx] + i + 1}`,
      role: 'Cadet',
      photo: '',
      rank: 'cadet'
    }))
  }));
  return {
    id: batchId,
    name: batchName,
    academicSession: session || '2025–2026',
    status: 'Operational Batch',
    cuo: { name: 'Cadet Under Officer Name', role: 'Cadet Under Officer (CUO)', photo: '', rank: 'cuo' },
    platoon1: {
      title: 'Platoon 1 (Male Cadets)',
      badge: 'PLATOON — 01',
      sergeant: { name: 'Cadet Sergeant Name', role: 'Platoon Sergeant', photo: '', rank: 'sgt' },
      sections: makeSections()
    },
    platoon2: {
      title: 'Platoon 2 (Female Cadets)',
      badge: 'PLATOON — 02',
      sergeant: { name: 'Cadet Sergeant Name', role: 'Platoon Sergeant', photo: '', rank: 'sgt' },
      sections: makeSections()
    }
  };
}

// GET /api/v1/admin/batches (List all batches)
router.get('/batches', async (req, res) => {
  const store = db.getStore();
  if (db.hasDatabase()) {
    try {
      const saved = await db.getSetting('platoon_batches');
      if (saved.found && Array.isArray(saved.value)) {
        store.platoon_batches = saved.value;
      }
    } catch (err) {
      console.warn('[Admin Batches Query Fallback]:', err.message);
    }
  }
  res.json({
    success: true,
    data: store.platoon_batches || []
  });
});

// POST /api/v1/admin/batches (Create new batch)
router.post('/batches', async (req, res) => {
  const store = db.getStore();
  if (!store.platoon_batches) store.platoon_batches = [];

  const { name, academicSession, template } = req.body;
  if (!name) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Batch name is required (e.g. "3rd Batch").' }
    });
  }

  const batchCount = store.platoon_batches.length + 1;
  const batchId = `batch-${batchCount}`;

  const newBatch = template && typeof template === 'object'
    ? { ...template, id: batchId, name, academicSession: academicSession || template.academicSession }
    : buildDefaultBatchStructure(batchId, name, academicSession);

  store.platoon_batches.push(newBatch);
  db.persistStore();
  await db.syncSetting('platoon_batches', store.platoon_batches);

  store.audit_logs.push({
    id: store.audit_logs.length + 1,
    actor: req.user?.email || 'admin',
    action: 'CREATE_CADET_BATCH',
    entity_type: 'platoon_batches',
    details: `Added new cadet batch: ${name}`,
    created_at: new Date().toISOString()
  });

  res.status(201).json({
    success: true,
    message: `Batch "${name}" created successfully.`,
    data: newBatch
  });
});

// GET /api/v1/admin/batches/:id (Get specific batch details)
router.get('/batches/:id', (req, res) => {
  const store = db.getStore();
  const batch = (store.platoon_batches || []).find(b => b.id === req.params.id);
  if (!batch) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Batch ${req.params.id} not found.` }
    });
  }
  res.json({ success: true, data: batch });
});

// PUT /api/v1/admin/batches/:id (Update entire batch structure, commanders, or cadets)
router.put('/batches/:id', async (req, res) => {
  const store = db.getStore();
  const index = (store.platoon_batches || []).findIndex(b => b.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Batch ${req.params.id} not found.` }
    });
  }

  store.platoon_batches[index] = { ...store.platoon_batches[index], ...req.body, id: req.params.id };
  db.persistStore();
  await db.syncSetting('platoon_batches', store.platoon_batches);

  res.json({
    success: true,
    message: `Batch ${req.params.id} updated successfully.`,
    data: store.platoon_batches[index]
  });
});

// DELETE /api/v1/admin/batches/:id (Delete batch)
router.delete('/batches/:id', async (req, res) => {
  const store = db.getStore();
  const index = (store.platoon_batches || []).findIndex(b => b.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Batch ${req.params.id} not found.` }
    });
  }

  const removed = store.platoon_batches.splice(index, 1)[0];
  db.persistStore();
  await db.syncSetting('platoon_batches', store.platoon_batches);

  res.json({
    success: true,
    message: `Batch ${req.params.id} deleted successfully.`,
    data: removed
  });
});

// --- Cadet Roster Submissions (Pending Admin Approval) ---

// GET /api/v1/admin/platoon-submissions
router.get('/platoon-submissions', async (req, res) => {
  try {
    const { status, batch_id } = req.query;
    const result = await platoonSubmissionService.listSubmissions({ status, batch_id });
    res.json({
      success: true,
      counts: result.counts,
      data: result.data
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: { code: 'FETCH_FAILED', message: err.message }
    });
  }
});

// POST /api/v1/admin/platoon-submissions/:id/approve
router.post('/platoon-submissions/:id/approve', async (req, res) => {
  try {
    const result = await platoonSubmissionService.approveSubmission(
      req.params.id,
      req.body || {},
      req.user?.email || 'admin'
    );
    if (result.error) {
      return res.status(result.status || 400).json({
        success: false,
        error: { code: 'APPROVE_FAILED', message: result.error }
      });
    }
    res.json({
      success: true,
      message: `Approved "${result.data.updated_member.name}" and updated ${result.data.submission.placement_label} live.`,
      data: result.data
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: { code: 'APPROVE_FAILED', message: err.message }
    });
  }
});

// POST /api/v1/admin/platoon-submissions/:id/reject
router.post('/platoon-submissions/:id/reject', async (req, res) => {
  try {
    const result = await platoonSubmissionService.rejectSubmission(
      req.params.id,
      req.body?.admin_note || '',
      req.user?.email || 'admin'
    );
    if (result.error) {
      return res.status(result.status || 400).json({
        success: false,
        error: { code: 'REJECT_FAILED', message: result.error }
      });
    }
    res.json({
      success: true,
      message: `Rejected submission for "${result.data.name}".`,
      data: result.data
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: { code: 'REJECT_FAILED', message: err.message }
    });
  }
});

// DELETE /api/v1/admin/platoon-submissions/:id
router.delete('/platoon-submissions/:id', async (req, res) => {
  try {
    const result = await platoonSubmissionService.deleteSubmission(
      req.params.id,
      req.user?.email || 'admin'
    );
    if (result.error) {
      return res.status(result.status || 404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: result.error }
      });
    }
    res.json({
      success: true,
      message: 'Submission record deleted.',
      data: result.data
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: { code: 'DELETE_FAILED', message: err.message }
    });
  }
});

// POST /api/v1/admin/news
router.post('/news', async (req, res) => {
  const { title, summary, body, category, status } = req.body;

  if (!title || !summary || !body) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Title, summary, and body are required.' }
    });
  }

  const store = db.getStore();
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const nextId = store.news.reduce((max, item) => Math.max(max, item.id || 0), 0) + 1;

  const newArticle = {
    id: nextId,
    title: title.trim(),
    slug,
    summary: summary.trim(),
    body: body.trim(),
    category: category || 'general',
    status: status || 'published',
    published_at: new Date().toISOString().split('T')[0]
  };

  store.news.push(newArticle);
  db.persistStore();
  await db.syncSetting('news_items', store.news);

  res.status(201).json({
    success: true,
    message: 'News article created successfully.',
    data: newArticle
  });
});

// DELETE /api/v1/admin/news/:id
router.delete('/news/:id', async (req, res) => {
  const store = db.getStore();
  const id = parseInt(req.params.id, 10);
  const idx = store.news.findIndex((n) => n.id === id);

  if (idx === -1) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Article not found.' }
    });
  }

  store.news.splice(idx, 1);
  db.persistStore();
  await db.syncSetting('news_items', store.news);
  res.json({
    success: true,
    message: 'Article deleted successfully.'
  });
});

// POST /api/v1/admin/notices
router.post('/notices', async (req, res) => {
  const { title, description, ref_no } = req.body;

  if (!title || !description) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Notice title and description are required.' }
    });
  }

  const store = db.getStore();
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const nextId = store.notices.reduce((max, item) => Math.max(max, item.id || 0), 0) + 1;

  const newNotice = {
    id: nextId,
    title: title.trim(),
    slug,
    description: description.trim(),
    ref_no: ref_no || `BNCC/NSTU/${new Date().getFullYear()}/${nextId}`,
    status: 'published',
    published_at: new Date().toISOString().split('T')[0]
  };

  store.notices.push(newNotice);
  db.persistStore();
  await db.syncSetting('notice_items', store.notices);

  res.status(201).json({
    success: true,
    message: 'Notice circular issued successfully.',
    data: newNotice
  });
});

// DELETE /api/v1/admin/notices/:id
router.delete('/notices/:id', async (req, res) => {
  const store = db.getStore();
  const id = parseInt(req.params.id, 10);
  const idx = store.notices.findIndex((n) => n.id === id);

  if (idx === -1) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Notice not found.' }
    });
  }

  store.notices.splice(idx, 1);
  db.persistStore();
  await db.syncSetting('notice_items', store.notices);
  res.json({
    success: true,
    message: 'Notice deleted successfully.'
  });
});

// --- Dynamic Event Builder Admin Endpoints (FR-01, FR-02, FR-03, FR-05, FR-06, FR-13, FR-20, FR-23) ---

// GET /api/v1/admin/events/templates (Get starter templates)
router.get('/events/templates', (req, res) => {
  res.json({
    success: true,
    data: eventService.getTemplates()
  });
});

// GET /api/v1/admin/events (List all events with search, category, status filters)
router.get('/events', (req, res) => {
  const { search, category, status } = req.query;
  const events = eventService.getAllEvents({ search, category, status });
  res.json({
    success: true,
    data: events
  });
});

// GET /api/v1/admin/events/:id (Get complete event with pages and blocks)
router.get('/events/:id', (req, res) => {
  const event = eventService.getEventById(req.params.id);
  if (!event) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Event ${req.params.id} not found.` }
    });
  }
  res.json({
    success: true,
    data: event
  });
});

// POST /api/v1/admin/events (Create event with starter template or blank canvas)
router.post('/events', async (req, res) => {
  const { title, venue, starts_at, event_date } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Event title is required.' }
    });
  }

  try {
    const payload = {
      ...req.body,
      event_date: event_date || starts_at || req.body.eventDate || '',
      venue: venue || req.body.location || 'NSTU'
    };

    const newEvent = await eventService.createEvent(payload, req.user?.email || 'admin');

    // Also mirror to store.events for backward compatibility
    const store = db.getStore();
    store.events.push({
      id: newEvent.id,
      title: newEvent.title,
      slug: newEvent.slug,
      venue: newEvent.venue,
      starts_at: newEvent.event_date || 'Scheduled',
      ends_at: newEvent.event_date || 'Scheduled',
      description: newEvent.short_description,
      status: newEvent.status
    });

    store.audit_logs.push({
      id: store.audit_logs.length + 1,
      actor: req.user?.email || 'admin',
      action: 'CREATE_EVENT',
      entity_type: 'event_article',
      entity_id: String(newEvent.id),
      details: `Created event article: ${newEvent.title} (Template: ${newEvent.template_key})`,
      created_at: new Date().toISOString()
    });

    res.status(201).json({
      success: true,
      message: 'Event created successfully.',
      data: newEvent
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      error: { code: 'EVENT_CREATE_FAILED', message: err.message }
    });
  }
});

// PUT /api/v1/admin/events/:id (Save draft or update event with multi-page blocks)
router.put('/events/:id', async (req, res) => {
  try {
    const updated = await eventService.updateEvent(req.params.id, req.body, req.user?.email || 'admin');

    // Update mirror in store.events
    const store = db.getStore();
    const storeIdx = store.events.findIndex(e => e.id === updated.id);
    if (storeIdx !== -1) {
      store.events[storeIdx] = {
        ...store.events[storeIdx],
        title: updated.title,
        slug: updated.slug,
        venue: updated.venue,
        description: updated.short_description,
        status: updated.status
      };
    }

    store.audit_logs.push({
      id: store.audit_logs.length + 1,
      actor: req.user?.email || 'admin',
      action: 'UPDATE_EVENT',
      entity_type: 'event_article',
      entity_id: String(updated.id),
      details: `Updated event: ${updated.title} (${updated.pages?.length || 0} pages)`,
      created_at: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Event updated and saved successfully.',
      data: updated
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      error: { code: 'EVENT_UPDATE_FAILED', message: err.message }
    });
  }
});

// POST /api/v1/admin/events/:id/auto-format (Rebuild dynamic PDF layout from description and images)
router.post('/events/:id/auto-format', async (req, res) => {
  try {
    const updated = await eventService.autoFormatEvent(req.params.id, req.user?.email || 'admin');
    res.json({
      success: true,
      message: 'Dynamic PDF layout generated successfully.',
      data: updated
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      error: { code: 'AUTO_FORMAT_FAILED', message: err.message }
    });
  }
});

// PATCH /api/v1/admin/events/:id/publish (Toggle or set publish state)
router.patch('/events/:id/publish', async (req, res) => {
  try {
    const targetStatus = req.body.status || 'published';
    const updated = await eventService.setPublishStatus(req.params.id, targetStatus, req.user?.email || 'admin');

    const store = db.getStore();
    store.audit_logs.push({
      id: store.audit_logs.length + 1,
      actor: req.user?.email || 'admin',
      action: targetStatus === 'published' ? 'PUBLISH_EVENT' : 'UNPUBLISH_EVENT',
      entity_type: 'event_article',
      entity_id: String(updated.id),
      details: `Event ${updated.title} marked as ${targetStatus}`,
      created_at: new Date().toISOString()
    });

    res.json({
      success: true,
      message: `Event status updated to "${targetStatus}".`,
      data: updated
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      error: { code: 'PUBLISH_FAILED', message: err.message }
    });
  }
});

// DELETE /api/v1/admin/events/:id
router.delete('/events/:id', async (req, res) => {
  try {
    const removed = await eventService.deleteEvent(req.params.id, req.user?.email || 'admin');

    const store = db.getStore();
    const idx = store.events.findIndex(e => e.id === parseInt(req.params.id, 10));
    if (idx !== -1) store.events.splice(idx, 1);

    store.audit_logs.push({
      id: store.audit_logs.length + 1,
      actor: req.user?.email || 'admin',
      action: 'DELETE_EVENT',
      entity_type: 'event_article',
      entity_id: String(req.params.id),
      details: `Deleted event article: ${removed.title}`,
      created_at: new Date().toISOString()
    });

    res.json({
      success: true,
      message: 'Event deleted successfully.',
      data: removed
    });
  } catch (err) {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: err.message }
    });
  }
});

// POST /api/v1/admin/media (Upload endpoint)
router.post('/media', upload.single('media_file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: { code: 'FILE_MISSING', message: 'No media file provided.' }
    });
  }

  const uploadResult = await upload.handleCloudinaryUpload(req.file);
  const finalPath = uploadResult.url;

  res.status(201).json({
    success: true,
    message: uploadResult.isCloud
      ? 'Media asset uploaded to Cloudinary CDN permanently.'
      : 'Media asset uploaded and validated successfully.',
    data: {
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
      path: finalPath,
      url: finalPath,
      isCloud: uploadResult.isCloud
    }
  });
});

// POST /api/v1/admin/upload-image (Universal image uploader for all site editable images)
router.post('/upload-image', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: { code: 'FILE_MISSING', message: 'No image file uploaded.' }
    });
  }

  const uploadResult = await upload.handleCloudinaryUpload(req.file);
  const finalPath = uploadResult.url;

  res.status(201).json({
    success: true,
    message: uploadResult.isCloud
      ? 'Image uploaded to Cloudinary CDN permanently.'
      : 'Image uploaded and synchronized across all environments successfully.',
    data: {
      url: finalPath,
      path: finalPath,
      filename: req.file.filename,
      size: req.file.size,
      isCloud: uploadResult.isCloud,
      cloudError: uploadResult.error || null
    }
  });
});

// --- Achievements Management Endpoints ---

// GET /api/v1/admin/achievements
router.get('/achievements', (req, res) => {
  const { search, camp, date, year, category, sort, status } = req.query;
  const list = achievementService.getAll({
    search,
    camp,
    date,
    year,
    category,
    sort: sort || 'desc',
    status: status || 'all'
  });
  res.json({
    success: true,
    count: list.length,
    data: list,
    meta: {
      camps: achievementService.getCamps(),
      categories: achievementService.getCategories()
    }
  });
});

// GET /api/v1/admin/achievements/:id
router.get('/achievements/:id', (req, res) => {
  const item = achievementService.getById(req.params.id);
  if (!item) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Achievement record not found.' }
    });
  }
  res.json({ success: true, data: item });
});

// POST /api/v1/admin/achievements
router.post('/achievements', async (req, res) => {
  const {
    award_name,
    award_for,
    recipient_name,
    recipient_rank,
    camp_name,
    date,
    category,
    awarded_by,
    description,
    image_url,
    card_image_url,
    status
  } = req.body;

  if (!award_name || !camp_name) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Award Name and Camp Name are mandatory fields.' }
    });
  }

  const created = await achievementService.create({
    award_name,
    award_for,
    recipient_name,
    recipient_rank,
    camp_name,
    date,
    category,
    awarded_by,
    description,
    image_url,
    card_image_url,
    status
  });

  const store = db.getStore();
  store.audit_logs.push({
    id: store.audit_logs.length + 1,
    actor: req.user.email,
    action: 'CREATE_ACHIEVEMENT',
    entity_type: 'achievement',
    entity_id: String(created.id),
    details: `Added achievement: ${created.award_name} (${created.recipient_name})`,
    created_at: new Date().toISOString()
  });

  res.status(201).json({
    success: true,
    message: 'Achievement published successfully.',
    data: created
  });
});

// PUT /api/v1/admin/achievements/:id
router.put('/achievements/:id', async (req, res) => {
  const updated = await achievementService.update(req.params.id, req.body);
  if (!updated) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Achievement record not found.' }
    });
  }

  const store = db.getStore();
  store.audit_logs.push({
    id: store.audit_logs.length + 1,
    actor: req.user.email,
    action: 'UPDATE_ACHIEVEMENT',
    entity_type: 'achievement',
    entity_id: String(updated.id),
    details: `Updated achievement: ${updated.award_name}`,
    created_at: new Date().toISOString()
  });

  res.json({
    success: true,
    message: 'Achievement updated successfully.',
    data: updated
  });
});

// DELETE /api/v1/admin/achievements/:id
router.delete('/achievements/:id', async (req, res) => {
  const ok = await achievementService.delete(req.params.id);
  if (!ok) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Achievement record not found.' }
    });
  }

  const store = db.getStore();
  store.audit_logs.push({
    id: store.audit_logs.length + 1,
    actor: req.user.email,
    action: 'DELETE_ACHIEVEMENT',
    entity_type: 'achievement',
    entity_id: String(req.params.id),
    details: `Deleted achievement #${req.params.id}`,
    created_at: new Date().toISOString()
  });

  res.json({
    success: true,
    message: 'Achievement record removed successfully.'
  });
});

// POST /api/v1/admin/achievements/upload
router.post('/achievements/upload', upload.single('image'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: { code: 'FILE_MISSING', message: 'No image file provided.' }
    });
  }

  const uploadResult = await upload.handleCloudinaryUpload(req.file);
  const finalPath = uploadResult.url;

  res.status(201).json({
    success: true,
    message: uploadResult.isCloud
      ? 'Achievement image uploaded to Cloudinary CDN permanently.'
      : 'Achievement image uploaded successfully.',
    data: {
      url: finalPath,
      path: finalPath,
      filename: req.file.filename,
      size: req.file.size,
      isCloud: uploadResult.isCloud
    }
  });
});

// --- Achievement Submissions (Pending Admin Approval) ---

// GET /api/v1/admin/achievement-submissions
router.get('/achievement-submissions', async (req, res) => {
  try {
    const { status } = req.query;
    const result = await achievementSubmissionService.listSubmissions({ status });
    res.json({
      success: true,
      counts: result.counts,
      data: result.data
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: { code: 'FETCH_FAILED', message: err.message }
    });
  }
});

// POST /api/v1/admin/achievement-submissions/:id/approve
router.post('/achievement-submissions/:id/approve', async (req, res) => {
  try {
    const result = await achievementSubmissionService.approveSubmission(
      req.params.id,
      req.body || {},
      req.user?.email || 'admin'
    );
    if (result.error) {
      return res.status(result.status || 400).json({
        success: false,
        error: { code: 'APPROVE_FAILED', message: result.error }
      });
    }
    res.json({
      success: true,
      message: `Approved "${result.data.achievement.award_name}" (${result.data.achievement.recipient_name}) and added to Achievements.`,
      data: result.data
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: { code: 'APPROVE_FAILED', message: err.message }
    });
  }
});

// POST /api/v1/admin/achievement-submissions/:id/reject
router.post('/achievement-submissions/:id/reject', async (req, res) => {
  try {
    const result = await achievementSubmissionService.rejectSubmission(
      req.params.id,
      req.body?.admin_note || '',
      req.user?.email || 'admin'
    );
    if (result.error) {
      return res.status(result.status || 400).json({
        success: false,
        error: { code: 'REJECT_FAILED', message: result.error }
      });
    }
    res.json({
      success: true,
      message: `Rejected achievement submission "${result.data.award_name}".`,
      data: result.data
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: { code: 'REJECT_FAILED', message: err.message }
    });
  }
});

// DELETE /api/v1/admin/achievement-submissions/:id
router.delete('/achievement-submissions/:id', async (req, res) => {
  try {
    const result = await achievementSubmissionService.deleteSubmission(
      req.params.id,
      req.user?.email || 'admin'
    );
    if (result.error) {
      return res.status(result.status || 404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: result.error }
      });
    }
    res.json({
      success: true,
      message: 'Achievement submission record deleted.',
      data: result.data
    });
  } catch (err) {
    res.status(500).json({
      success: false,
      error: { code: 'DELETE_FAILED', message: err.message }
    });
  }
});

// --- Activities & Programs Management Endpoints ---

// GET /api/v1/admin/activities
router.get('/activities', (req, res) => {
  const { search, category, status } = req.query;
  const list = activityService.getAll({
    search,
    category,
    status: status || 'all'
  });
  res.json({
    success: true,
    count: list.length,
    data: list,
    meta: {
      categories: activityService.getCategories()
    }
  });
});

// GET /api/v1/admin/activities/categories
router.get('/activities/categories', (req, res) => {
  res.json({
    success: true,
    data: activityService.getCategories()
  });
});

// GET /api/v1/admin/activities/:id
router.get('/activities/:id', (req, res) => {
  const item = activityService.getById(req.params.id);
  if (!item) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Activity record not found.' }
    });
  }
  res.json({ success: true, data: item });
});

// POST /api/v1/admin/activities
router.post('/activities', async (req, res) => {
  const {
    title,
    category,
    short_description,
    description,
    wallpaper_url,
    image_url,
    badge,
    frequency,
    status,
    order_index
  } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Activity Title is mandatory.' }
    });
  }
  if (!category || !category.trim()) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Category is mandatory.' }
    });
  }

  try {
    const created = await activityService.create({
      title,
      category,
      short_description: short_description || description || '',
      wallpaper_url: wallpaper_url || image_url || 'assets/media/nstu-bncc-hero-poster.webp',
      badge,
      frequency,
      status,
      order_index
    });

    const store = db.getStore();
    store.audit_logs.push({
      id: store.audit_logs.length + 1,
      actor: req.user?.email || 'admin',
      action: 'CREATE_ACTIVITY',
      entity_type: 'activity',
      entity_id: String(created.id),
      details: `Added activity: ${created.title} (${created.category})`,
      created_at: new Date().toISOString()
    });

    res.status(201).json({
      success: true,
      message: 'Activity created and published successfully.',
      data: created
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      error: { code: 'ACTIVITY_CREATE_FAILED', message: err.message }
    });
  }
});

// PUT /api/v1/admin/activities/:id
router.put('/activities/:id', async (req, res) => {
  const updated = await activityService.update(req.params.id, req.body);
  if (!updated) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Activity record not found.' }
    });
  }

  const store = db.getStore();
  store.audit_logs.push({
    id: store.audit_logs.length + 1,
    actor: req.user?.email || 'admin',
    action: 'UPDATE_ACTIVITY',
    entity_type: 'activity',
    entity_id: String(updated.id),
    details: `Updated activity: ${updated.title}`,
    created_at: new Date().toISOString()
  });

  res.json({
    success: true,
    message: 'Activity updated successfully.',
    data: updated
  });
});

// PATCH /api/v1/admin/activities/:id/toggle
router.patch('/activities/:id/toggle', async (req, res) => {
  const current = activityService.getById(req.params.id);
  if (!current) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Activity record not found.' }
    });
  }

  const nextStatus = current.status === 'published' ? 'draft' : 'published';
  const updated = await activityService.update(req.params.id, { status: nextStatus });

  res.json({
    success: true,
    message: `Activity marked as ${nextStatus}.`,
    data: updated
  });
});

// DELETE /api/v1/admin/activities/:id
router.delete('/activities/:id', async (req, res) => {
  const ok = await activityService.delete(req.params.id);
  if (!ok) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Activity record not found.' }
    });
  }

  const store = db.getStore();
  store.audit_logs.push({
    id: store.audit_logs.length + 1,
    actor: req.user?.email || 'admin',
    action: 'DELETE_ACTIVITY',
    entity_type: 'activity',
    entity_id: String(req.params.id),
    details: `Deleted activity #${req.params.id}`,
    created_at: new Date().toISOString()
  });

  res.json({
    success: true,
    message: 'Activity record removed successfully.'
  });
});

// POST /api/v1/admin/activities/upload
router.post('/activities/upload', upload.single('wallpaper'), async (req, res) => {
  const file = req.file;
  if (!file) {
    return res.status(400).json({
      success: false,
      error: { code: 'FILE_MISSING', message: 'No wallpaper file uploaded.' }
    });
  }

  const uploadResult = await upload.handleCloudinaryUpload(file);
  const finalPath = uploadResult.url;

  res.status(201).json({
    success: true,
    message: uploadResult.isCloud
      ? 'Wallpaper uploaded to Cloudinary CDN permanently.'
      : 'Wallpaper uploaded successfully.',
    data: {
      url: finalPath,
      path: finalPath,
      filename: file.filename,
      size: file.size,
      isCloud: uploadResult.isCloud
    }
  });
});

// GET /api/v1/admin/contact-messages
router.get('/contact-messages', (req, res) => {
  const store = db.getStore();
  res.json({
    success: true,
    data: store.contact_messages
  });
});

// GET /api/v1/admin/audit-logs
router.get('/audit-logs', (req, res) => {
  const store = db.getStore();
  res.json({
    success: true,
    data: store.audit_logs
  });
});

module.exports = router;
