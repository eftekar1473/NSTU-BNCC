/**
 * NSTU BNCC — Public API Endpoints
 * Conforms to REST API Specification (Section 12.1)
 */

const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const eventService = require('../services/event.service');
const achievementService = require('../services/achievement.service');
const siteService = require('../services/site.service');
const activityService = require('../services/activity.service');
const cloudinaryConfig = require('../config/cloudinary');
const { JWT_SECRET } = require('../config/security');

// Ensure all public API responses are never cached by browsers/proxies so admin updates reflect instantly
router.use((req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate, proxy-revalidate');
  res.setHeader('Pragma', 'no-cache');
  res.setHeader('Expires', '0');
  next();
});

// GET /api/v1/health
router.get('/health', async (req, res) => {
  const dbStatus = await db.checkConnection();
  const isCloudinary = cloudinaryConfig.isConfigured();
  const details = cloudinaryConfig.getConfigDetails();
  res.json({
    success: true,
    version: '2.1.2',
    database: dbStatus,
    storage: {
      provider: isCloudinary ? `Cloudinary CDN (${details?.cloud_name || 'Active'})` : 'Local Disk (Ephemeral fallback)',
      is_permanent: isCloudinary
    },
    timestamp: new Date().toISOString()
  });
});

// GET /api/v1/site-settings
router.get('/site-settings', (req, res) => {
  res.json({
    success: true,
    message: 'Site settings retrieved successfully',
    data: siteService.getHeroSettings()
  });
});

// GET /api/v1/about-settings
router.get('/about-settings', (req, res) => {
  res.json({
    success: true,
    data: siteService.getAboutSettings()
  });
});

// GET /api/v1/developer-settings
router.get('/developer-settings', (req, res) => {
  res.json({
    success: true,
    data: siteService.getDeveloperSettings()
  });
});

// GET /api/v1/news
router.get('/news', (req, res) => {
  const store = db.getStore();
  const publishedNews = store.news.filter((item) => item.status === 'published');
  res.json({
    success: true,
    data: publishedNews
  });
});

// GET /api/v1/news/:slug
router.get('/news/:slug', (req, res) => {
  const store = db.getStore();
  const article = store.news.find((item) => item.slug === req.params.slug && item.status === 'published');
  if (!article) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Requested article was not found.' }
    });
  }
  res.json({ success: true, data: article });
});

// GET /api/v1/notices
router.get('/notices', (req, res) => {
  const store = db.getStore();
  res.json({
    success: true,
    data: store.notices
  });
});

// GET /api/v1/notices/:slug
router.get('/notices/:slug', (req, res) => {
  const store = db.getStore();
  const notice = store.notices.find((item) => item.slug === req.params.slug);
  if (!notice) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Requested notice was not found.' }
    });
  }
  res.json({ success: true, data: notice });
});

// GET /api/v1/events (Public dynamic event listings - FR-14)
router.get('/events', (req, res) => {
  const store = db.getStore();
  const dynamicEvents = eventService.getAllEvents({ publishedOnly: true });

  // Map dynamic events to ensure backward compatibility for starts_at and description
  const combined = dynamicEvents.map(ev => ({
    ...ev,
    starts_at: ev.event_date || ev.starts_at,
    description: ev.short_description || ev.description
  }));

  // If dynamic events is empty, fallback to calendar events
  const data = combined.length > 0 ? combined : store.events;

  res.json({
    success: true,
    data,
    calendar: store.events
  });
});

// GET /api/v1/events/:slug (Public dynamic event details - FR-15)
router.get('/events/:slug', (req, res) => {
  const event = eventService.getEventBySlug(req.params.slug);

  if (!event) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Requested event article was not found.' }
    });
  }

  // If unpublished, check if requester is an authorized admin previewing
  if (event.status !== 'published') {
    let isAuthorized = false;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        jwt.verify(authHeader.split(' ')[1], JWT_SECRET);
        isAuthorized = true;
      } catch (e) {}
    }

    if (!isAuthorized) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'This event is currently in draft or unpublished status.' }
      });
    }
  }

  res.json({
    success: true,
    data: event
  });
});

// GET /api/v1/activities (Public regimental activity cards)
router.get('/activities', (req, res) => {
  const { category, search } = req.query;
  const data = activityService.getAll({
    category,
    search,
    status: 'published'
  });

  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.json({
    success: true,
    count: data.length,
    data,
    meta: {
      categories: activityService.getCategories()
    }
  });
});

// GET /api/v1/activities/categories
router.get('/activities/categories', (req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.json({
    success: true,
    data: activityService.getCategories()
  });
});

// GET /api/v1/activities/:id
router.get('/activities/:id', (req, res) => {
  const item = activityService.getById(req.params.id) || activityService.getBySlug(req.params.id);
  if (!item || item.status !== 'published') {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Activity record not found.' }
    });
  }

  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.json({ success: true, data: item });
});

// GET /api/v1/platoons
router.get('/platoons', (req, res) => {
  res.json({
    success: true,
    data: siteService.getPlatoonSettings(),
    platoons: [
      { id: 1, name: 'Platoon 1', type: 'Male Cadets', status: 'active' },
      { id: 2, name: 'Platoon 2', type: 'Female Cadets', status: 'active' }
    ]
  });
});

// GET /api/v1/platoons/batches
router.get('/platoons/batches', async (req, res) => {
  const store = db.getStore();
  let batches = store.platoon_batches || [];

  if (db.hasDatabase()) {
    try {
      const saved = await db.getSetting('platoon_batches');
      if (saved.found && Array.isArray(saved.value)) {
        batches = saved.value;
        store.platoon_batches = batches;
      }
    } catch (err) {
      console.warn('[Batches Query Fallback]:', err.message);
    }
  }

  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  res.json({
    success: true,
    data: batches
  });
});

// GET /api/v1/platoons/batches/:id
router.get('/platoons/batches/:id', async (req, res) => {
  const store = db.getStore();
  if (db.hasDatabase()) {
    try {
      const saved = await db.getSetting('platoon_batches');
      if (saved.found && Array.isArray(saved.value)) {
        store.platoon_batches = saved.value;
      }
    } catch (err) {
      console.warn('[Batch Query Fallback]:', err.message);
    }
  }
  const batch = (store.platoon_batches || []).find(b => b.id === req.params.id);
  if (!batch) {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Batch ${req.params.id} not found.` }
    });
  }
  res.json({ success: true, data: batch });
});

// GET /api/v1/achievements (Public honors listing, sorted desc by date, filterable)
router.get('/achievements', (req, res) => {
  const { search, camp, date, year, category, sort } = req.query;
  const data = achievementService.getAll({
    search,
    camp,
    date,
    year,
    category,
    sort: sort || 'desc',
    status: 'published'
  });

  res.json({
    success: true,
    count: data.length,
    data,
    meta: {
      camps: achievementService.getCamps(),
      categories: achievementService.getCategories()
    }
  });
});

// GET /api/v1/achievements/:id
router.get('/achievements/:id', (req, res) => {
  const item = achievementService.getById(req.params.id);
  if (!item || item.status !== 'published') {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: 'Achievement record not found.' }
    });
  }
  res.json({ success: true, data: item });
});

// GET /api/v1/albums
router.get('/albums', (req, res) => {
  res.json({
    success: true,
    data: [
      { id: 1, title: 'Platoon Drill Session', count: 12, cover: 'assets/media/nstu-bncc-hero-poster.webp' },
      { id: 2, title: 'Guard of Honour Ceremonial Parade', count: 8, cover: 'assets/media/candidate_frame_1s.jpg' },
      { id: 3, title: 'ATC Camp Field Craft & Briefing', count: 15, cover: 'assets/media/candidate_frame_5s.jpg' }
    ]
  });
});

// GET /api/v1/recruitment
router.get('/recruitment', (req, res) => {
  res.json({
    success: true,
    data: {
      status: 'open',
      session: '2026-2027',
      target: '1st Year Undergraduate Students',
      platoons: ['Platoon 1 (Male)', 'Platoon 2 (Female)']
    }
  });
});

// POST /api/v1/contact
router.post('/contact', async (req, res) => {
  const { sender_name, sender_email, subject, message } = req.body;

  if (!sender_name || !sender_email || !subject || !message) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'All contact fields are mandatory.' }
    });
  }

  // Basic email pattern check
  if (!sender_email.includes('@')) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Invalid email address provided.' }
    });
  }

  const store = db.getStore();
  const nextId = store.contact_messages.reduce((max, item) => Math.max(max, item.id || 0), 0) + 1;
  const newMsg = {
    id: nextId,
    sender_name: sender_name.trim(),
    sender_email: sender_email.trim(),
    subject: subject.trim(),
    message: message.trim(),
    status: 'unread',
    created_at: new Date().toISOString()
  };

  store.contact_messages.push(newMsg);
  db.persistStore();
  await db.syncSetting('contact_messages', store.contact_messages);

  res.status(201).json({
    success: true,
    message: 'Your inquiry has been received by NSTU BNCC Administration.',
    data: { id: newMsg.id }
  });
});

module.exports = router;
