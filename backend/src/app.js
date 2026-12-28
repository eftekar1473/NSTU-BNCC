/**
 * NSTU BNCC — Express Application
 * Version 2.1
 */

const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');

const publicRoutes = require('./routes/public.routes');
const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const eventService = require('./services/event.service');

const app = express();

// Security & Parsing
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files seamlessly at root
const frontendPath = path.resolve(__dirname, '../../frontend');
const rootPath = path.resolve(__dirname, '../../');
app.use(express.static(frontendPath));
app.use(express.static(rootPath));

// Serve uploaded assets (both root uploads and backend uploads)
const rootUploadsPath = path.resolve(__dirname, '../../uploads');
const backendUploadsPath = path.resolve(__dirname, '../uploads');
app.use('/uploads', express.static(rootUploadsPath));
app.use('/uploads', express.static(backendUploadsPath));

// Dedicated Clean Web Routes (SRS Section 8)
app.get('/events', (req, res) => {
  res.sendFile(path.join(rootPath, 'events.html'));
});

app.get('/events/:slug', (req, res) => {
  const filePath = path.join(rootPath, 'event-detail.html');
  try {
    const event = eventService.getEventBySlug(req.params.slug);
    if (!event || event.status === 'draft') {
      return res.sendFile(filePath);
    }
    fs.readFile(filePath, 'utf8', (err, html) => {
      if (err) return res.sendFile(filePath);
      let rendered = html;
      const baseHost = req.get('host') ? `${req.protocol}://${req.get('host')}` : 'https://nstu-bncc.vercel.app';
      const pageTitle = `${event.title} — NSTU BNCC`;
      const desc = event.short_description || event.subtitle || 'নোয়াখালী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় বিএনসিসি প্লাটুনের অফিসিয়াল প্রকাশনা ও ইভেন্ট বিবরণী।';
      const pageUrl = `${baseHost}/events/${event.slug}`;
      const coverImg = event.cover_image_url
        ? (event.cover_image_url.startsWith('http') ? event.cover_image_url : `${baseHost}${event.cover_image_url.startsWith('/') ? '' : '/'}${event.cover_image_url}`)
        : `${baseHost}/assets/images/og-image.png`;

      rendered = rendered
        .replace(/<title>[\s\S]*?<\/title>/, `<title>${pageTitle}</title>`)
        .replace(/<meta name="title" content="[\s\S]*?">/, `<meta name="title" content="${pageTitle}">`)
        .replace(/<meta name="description" content="[\s\S]*?">/, `<meta name="description" content="${desc}">`)
        .replace(/<meta property="og:title" content="[\s\S]*?">/, `<meta property="og:title" content="${pageTitle}">`)
        .replace(/<meta property="og:description" content="[\s\S]*?">/, `<meta property="og:description" content="${desc}">`)
        .replace(/<meta property="og:url" content="[\s\S]*?">/, `<meta property="og:url" content="${pageUrl}">`)
        .replace(/<meta property="og:image" content="[\s\S]*?">/, `<meta property="og:image" content="${coverImg}">`)
        .replace(/<meta property="og:image:secure_url" content="[\s\S]*?">/, `<meta property="og:image:secure_url" content="${coverImg}">`)
        .replace(/<meta name="twitter:title" content="[\s\S]*?">/, `<meta name="twitter:title" content="${pageTitle}">`)
        .replace(/<meta name="twitter:description" content="[\s\S]*?">/, `<meta name="twitter:description" content="${desc}">`)
        .replace(/<meta name="twitter:url" content="[\s\S]*?">/, `<meta name="twitter:url" content="${pageUrl}">`)
        .replace(/<meta name="twitter:image" content="[\s\S]*?">/, `<meta name="twitter:image" content="${coverImg}">`)
        .replace(/<link rel="canonical" href="[\s\S]*?">/, `<link rel="canonical" href="${pageUrl}">`);

      res.send(rendered);
    });
  } catch (err) {
    res.sendFile(filePath);
  }
});

app.get('/events/:slug/print', (req, res) => {
  res.sendFile(path.join(rootPath, 'event-print.html'));
});

app.get('/achievements', (req, res) => {
  res.sendFile(path.join(rootPath, 'achievements.html'));
});

app.get('/achievement-submit', (req, res) => {
  res.sendFile(path.join(rootPath, 'achievement-submit.html'));
});

app.get('/admin/achievements', (req, res) => {
  res.sendFile(path.join(rootPath, 'admin/achievements.html'));
});

app.get('/activities', (req, res) => {
  res.sendFile(path.join(rootPath, 'activities.html'));
});

app.get('/platoon-update', (req, res) => {
  res.sendFile(path.join(rootPath, 'platoon-update.html'));
});

app.get('/admin/activities', (req, res) => {
  res.sendFile(path.join(rootPath, 'admin/activities.html'));
});

app.get('/admin/events', (req, res) => {
  res.sendFile(path.join(rootPath, 'admin/events.html'));
});

app.get('/admin/events/new', (req, res) => {
  res.sendFile(path.join(rootPath, 'admin/event-builder.html'));
});

app.get('/admin/events/:id/edit', (req, res) => {
  res.sendFile(path.join(rootPath, 'admin/event-builder.html'));
});

app.get('/admin/events/:id/preview', (req, res) => {
  res.sendFile(path.join(rootPath, 'admin/event-builder.html'));
});

// API v1 Routing
app.use('/api/v1', publicRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/admin', adminRoutes);

// Custom 404 Handler for API
app.use('/api', (req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `The requested endpoint ${req.originalUrl} does not exist.`
    }
  });
});

// Fallback to 404.html for web routes
app.use((req, res) => {
  res.status(404).sendFile(path.join(frontendPath, '404.html'));
});

// Centralized Error Handling Middleware (Section 12.4)
app.use((err, req, res, next) => {
  console.error('[NSTU BNCC Error]:', err.stack || err.message);

  const status = err.status || 500;
  res.status(status).json({
    success: false,
    error: {
      code: err.code || 'INTERNAL_SERVER_ERROR',
      message: err.message || 'An unexpected server error occurred.'
    }
  });
});

module.exports = app;
