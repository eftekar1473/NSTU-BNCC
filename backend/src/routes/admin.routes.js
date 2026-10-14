/**
 * NSTU BNCC — Protected Admin Routes
 * Conforms to Section 12.3 of SRS
 */

const express = require('express');
const router = express.Router();
const db = require('../config/db');
const { verifyToken, requireRole } = require('../middleware/auth');
const upload = require('../middleware/upload');

// Apply verifyToken to all admin routes
router.use(verifyToken);

// PATCH /api/v1/admin/site-settings (Hero media & site settings)
router.patch('/site-settings', (req, res) => {
  const store = db.getStore();
  const updates = req.body;

  // Merge allowed settings
  const allowedKeys = [
    'hero_heading',
    'hero_description',
    'primary_cta_label',
    'primary_cta_url',
    'secondary_cta_label',
    'secondary_cta_url',
    'video_enabled',
    'video_asset_path',
    'poster_asset_path',
    'overlay_preset'
  ];

  allowedKeys.forEach((key) => {
    if (updates[key] !== undefined) {
      store.site_settings[key] = updates[key];
    }
  });

  // Log in audit log
  store.audit_logs.push({
    id: store.audit_logs.length + 1,
    actor: req.user.email,
    action: 'UPDATE_HERO_SETTINGS',
    entity_type: 'site_settings',
    details: 'Homepage hero parameters updated',
    created_at: new Date().toISOString()
  });

  res.json({
    success: true,
    message: 'Site & Hero settings updated successfully.',
    data: store.site_settings
  });
});

// POST /api/v1/admin/news
router.post('/news', (req, res) => {
  const { title, summary, body, category, status } = req.body;

  if (!title || !summary || !body) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Title, summary, and body are required.' }
    });
  }

  const store = db.getStore();
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  const newArticle = {
    id: store.news.length + 1,
    title: title.trim(),
    slug,
    summary: summary.trim(),
    body: body.trim(),
    category: category || 'general',
    status: status || 'published',
    published_at: new Date().toISOString().split('T')[0]
  };

  store.news.push(newArticle);

  res.status(201).json({
    success: true,
    message: 'News article created successfully.',
    data: newArticle
  });
});

// DELETE /api/v1/admin/news/:id
router.delete('/news/:id', (req, res) => {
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
  res.json({
    success: true,
    message: 'Article deleted successfully.'
  });
});

// POST /api/v1/admin/notices
router.post('/notices', (req, res) => {
  const { title, description, ref_no } = req.body;

  if (!title || !description) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Notice title and description are required.' }
    });
  }

  const store = db.getStore();
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-');

  const newNotice = {
    id: store.notices.length + 1,
    title: title.trim(),
    slug,
    description: description.trim(),
    ref_no: ref_no || `BNCC/NSTU/${new Date().getFullYear()}/${store.notices.length + 1}`,
    status: 'published',
    published_at: new Date().toISOString().split('T')[0]
  };

  store.notices.push(newNotice);

  res.status(201).json({
    success: true,
    message: 'Notice circular issued successfully.',
    data: newNotice
  });
});

// POST /api/v1/admin/media (Upload endpoint)
router.post('/media', upload.single('media_file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      error: { code: 'FILE_MISSING', message: 'No media file provided.' }
    });
  }

  res.status(201).json({
    success: true,
    message: 'Media asset uploaded and validated successfully.',
    data: {
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
      path: `uploads/${req.file.filename}`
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
