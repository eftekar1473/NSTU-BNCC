/**
 * NSTU BNCC — Persistent Event Builder Service
 * Conforms to FR-01 through FR-26 of SRS
 * Features:
 * - Persistent JSON file storage with atomic writes (backend/data/events_store.json)
 * - PostgreSQL sync when database connection is live
 * - Pre-seeded 5-page "ব্যাটালিয়ন ক্যাম্প – ২০২৫" event from sample PDF
 * - Complete CRUD, multi-page block manipulation, publishing toggle, and validation
 */

const fs = require('fs');
const path = require('path');
const db = require('../config/db');
const { STARTER_TEMPLATES, generateBlockId, generatePageId, composeDynamicPdfPages } = require('./templates.data');

const DATA_DIR = path.resolve(__dirname, '../../data');
const STORE_FILE = path.join(DATA_DIR, 'events_store.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function slugify(text) {
  if (!text) return `event-${Date.now()}`;
  let s = text.toString().toLowerCase().trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return s || `event-${Date.now()}`;
}

function getInitialCampEvent() {
  const campTemplate = STARTER_TEMPLATES.camp_diary.createPages('ব্যাটালিয়ন ক্যাম্প – ২০২৫', 'uploads/camp2025/page_1_img_1_Image25.jpg');

  return {
    id: 1,
    title: 'ব্যাটালিয়ন ক্যাম্প – ২০২৫',
    slug: 'battalion-camp-2025',
    event_date: '১০ – ১৬ জানুয়ারি ২০২৫',
    category: 'Camp',
    short_description: 'শৃঙ্খলা প্রশিক্ষণ ও সৌহার্দ্যের সাত দিন: নোয়াখালী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ে (NSTU) অনুষ্ঠিত ময়নামতি রেজিমেন্টের অধীন ব্যাটালিয়ন ক্যাম্প ২০২৫-এর স্মৃতিতে অমলিন এক সচিত্র দিনলিপি।',
    venue: 'NSTU Campus & Mainamati BNCC Battalion Grounds',
    cover_image_url: 'uploads/camp2025/page_1_img_1_Image25.jpg',
    status: 'published',
    template_key: 'camp_diary',
    author: 'মাঈশা মালিহা, ক্যাডেট কর্পোরাল',
    seo_title: 'ব্যাটালিয়ন ক্যাম্প – ২০২৫ | NSTU BNCC',
    seo_description: 'ময়নামতি রেজিমেন্টের অধীন নোয়াখালী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয়ে অনুষ্ঠিত সাত দিনব্যাপী BNCC ব্যাটালিয়ন ক্যাম্প ২০২৫-এর সচিত্র প্রতিবেদন ও দিনলিপি।',
    created_at: '2025-01-17T09:00:00.000Z',
    updated_at: '2025-01-17T12:00:00.000Z',
    published_at: '2025-01-17T12:00:00.000Z',
    created_by: 'Platoon Commander',
    pages: campTemplate
  };
}

class EventService {
  constructor() {
    this.events = [];
    this.loadStore();
  }

  loadStore() {
    try {
      if (fs.existsSync(STORE_FILE)) {
        const raw = fs.readFileSync(STORE_FILE, 'utf-8');
        this.events = JSON.parse(raw);
        console.log(`[EventService] Loaded ${this.events.length} events from persistent store.`);
      } else {
        // Initialize with sample Battalion Camp 2025 event
        this.events = [getInitialCampEvent()];
        this.saveStore();
        console.log('[EventService] Initialized persistent store with Battalion Camp 2025.');
      }
    } catch (err) {
      console.error('[EventService] Failed to load store, initializing with fallback:', err.message);
      this.events = [getInitialCampEvent()];
    }
  }

  saveStore() {
    try {
      const tempPath = `${STORE_FILE}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.events, null, 2), 'utf-8');
      fs.renameSync(tempPath, STORE_FILE);
    } catch (err) {
      console.error('[EventService] Failed to write persistent store:', err.message);
    }
  }

  async hydrateFromDatabase() {
    if (!db.hasDatabase()) return;
    try {
      const res = await db.queryStrict('SELECT * FROM event_articles ORDER BY id ASC');
      if (res && res.rows && res.rows.length > 0) {
        this.events = res.rows.map(r => ({
          id: r.id,
          title: r.title,
          slug: r.slug,
          event_date: r.event_date,
          category: r.category,
          short_description: r.short_description,
          venue: r.venue,
          cover_image_url: r.cover_image_url,
          status: r.status,
          template_key: r.template_key,
          author: r.author,
          seo_title: r.seo_title,
          seo_description: r.seo_description,
          pages: typeof r.pages === 'string' ? JSON.parse(r.pages) : (r.pages || []),
          created_at: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
          updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
          published_at: r.published_at ? new Date(r.published_at).toISOString() : new Date().toISOString(),
          created_by: r.author || 'Platoon Commander'
        }));
        this.saveStore();
        console.log(`[EventService] Successfully hydrated ${this.events.length} events from PostgreSQL.`);
      } else {
        console.log('[EventService] PostgreSQL events table is empty. Seeding initial event...');
        for (const ev of this.events) {
          await this.syncToPostgres(ev);
        }
      }
    } catch (e) {
      console.warn('[EventService Database Hydration Warning]:', e.message);
    }
  }

  async syncToPostgres(event) {
    if (!db.hasDatabase()) return;
    try {
      await db.queryStrict(
        `INSERT INTO event_articles (id, title, slug, event_date, category, short_description, venue, cover_image_url, status, template_key, author, seo_title, seo_description, pages, created_at, updated_at, published_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
         ON CONFLICT (id)
         DO UPDATE SET
           title = EXCLUDED.title,
           slug = EXCLUDED.slug,
           event_date = EXCLUDED.event_date,
           category = EXCLUDED.category,
           short_description = EXCLUDED.short_description,
           venue = EXCLUDED.venue,
           cover_image_url = EXCLUDED.cover_image_url,
           status = EXCLUDED.status,
           template_key = EXCLUDED.template_key,
           author = EXCLUDED.author,
           seo_title = EXCLUDED.seo_title,
           seo_description = EXCLUDED.seo_description,
           pages = EXCLUDED.pages,
           updated_at = EXCLUDED.updated_at,
           published_at = EXCLUDED.published_at`,
        [
          event.id,
          event.title,
          event.slug,
          event.event_date,
          event.category,
          event.short_description,
          event.venue,
          event.cover_image_url,
          event.status,
          event.template_key,
          event.author,
          event.seo_title,
          event.seo_description,
          JSON.stringify(event.pages || []),
          event.created_at,
          event.updated_at,
          event.published_at
        ]
      );
    } catch (err) {
      console.warn('[EventService] Postgres sync warning:', err.message);
    }
  }

  async deleteFromPostgres(id) {
    if (!db.hasDatabase()) return;
    try {
      await db.queryStrict('DELETE FROM event_articles WHERE id = $1', [id]);
    } catch (err) {
      console.warn('[EventService] Postgres delete warning:', err.message);
    }
  }

  getTemplates() {
    return Object.values(STARTER_TEMPLATES).map(t => ({
      key: t.key,
      name: t.name,
      description: t.description,
      badge: t.badge
    }));
  }

  getAllEvents({ publishedOnly = false, search = '', category = '', status = '' } = {}) {
    let result = [...this.events];

    if (publishedOnly) {
      result = result.filter(e => e.status === 'published');
    } else if (status) {
      result = result.filter(e => e.status.toLowerCase() === status.toLowerCase());
    }

    if (category) {
      result = result.filter(e => (e.category || '').toLowerCase() === category.toLowerCase());
    }

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(e =>
        (e.title && e.title.toLowerCase().includes(q)) ||
        (e.short_description && e.short_description.toLowerCase().includes(q)) ||
        (e.author && e.author.toLowerCase().includes(q)) ||
        (e.venue && e.venue.toLowerCase().includes(q))
      );
    }

    // Sort by updated_at / published_at descending
    result.sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at));

    // Return summaries with page count
    return result.map(e => ({
      id: e.id,
      title: e.title,
      slug: e.slug,
      event_date: e.event_date,
      category: e.category || 'Camp',
      short_description: e.short_description || '',
      venue: e.venue || '',
      cover_image_url: e.cover_image_url || '',
      status: e.status || 'draft',
      template_key: e.template_key || 'blank',
      author: e.author || '',
      page_count: Array.isArray(e.pages) ? e.pages.length : 0,
      created_at: e.created_at,
      updated_at: e.updated_at,
      published_at: e.published_at
    }));
  }

  getEventBySlug(slug) {
    if (!slug) return null;
    return this.events.find(e => e.slug.toLowerCase() === slug.toLowerCase()) || null;
  }

  getEventById(id) {
    const numId = parseInt(id, 10);
    return this.events.find(e => e.id === numId) || null;
  }

  async createEvent(payload, userEmail = 'admin') {
    const {
      title,
      slug,
      event_date,
      category,
      short_description,
      venue,
      cover_image_url,
      template_key = 'blank',
      author,
      seo_title,
      seo_description,
      status = 'draft'
    } = payload;

    if (!title || !title.trim()) {
      throw new Error('Event title is required.');
    }

    let finalSlug = slug ? slugify(slug) : slugify(title);
    // Ensure slug uniqueness
    let duplicate = this.events.find(e => e.slug.toLowerCase() === finalSlug.toLowerCase());
    if (duplicate) {
      finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
    }

    const template = STARTER_TEMPLATES[template_key] || STARTER_TEMPLATES.blank;
    let initialPages = [];
    if (payload.pages && Array.isArray(payload.pages) && payload.pages.length > 0) {
      initialPages = payload.pages;
    } else if (payload.description || (payload.images && payload.images.length > 0)) {
      initialPages = composeDynamicPdfPages({
        title: title.trim(),
        subtitle: payload.subtitle || '',
        cover_image_url: cover_image_url || (payload.images?.[0]?.url || payload.images?.[0] || ''),
        description: payload.description || short_description || '',
        images: payload.images || [],
        author: payload.author || '',
        venue: payload.venue || '',
        event_date: payload.event_date || '',
        category: payload.category || 'Training'
      });
    } else {
      initialPages = template.createPages(title.trim(), cover_image_url);
    }

    const maxId = this.events.reduce((max, e) => Math.max(max, e.id || 0), 0);
    const now = new Date().toISOString();

    const newEvent = {
      id: maxId + 1,
      title: title.trim(),
      subtitle: (payload.subtitle || '').trim(),
      slug: finalSlug,
      event_date: (event_date || '').trim(),
      category: (category || 'Camp').trim(),
      short_description: (short_description || '').trim(),
      description: payload.description || '',
      images: Array.isArray(payload.images) ? payload.images : [],
      venue: (venue || '').trim(),
      cover_image_url: (cover_image_url || '').trim(),
      status: status === 'published' ? 'published' : 'draft',
      template_key,
      author: (author || '').trim(),
      seo_title: (seo_title || `${title.trim()} | NSTU BNCC`).trim(),
      seo_description: (seo_description || short_description || '').trim(),
      created_at: now,
      updated_at: now,
      published_at: status === 'published' ? now : null,
      created_by: userEmail,
      pages: initialPages
    };

    this.events.unshift(newEvent);
    this.saveStore();
    await this.syncToPostgres(newEvent);

    return newEvent;
  }

  async updateEvent(id, payload, userEmail = 'admin') {
    const event = this.getEventById(id);
    if (!event) {
      throw new Error(`Event with ID ${id} not found.`);
    }

    if (payload.title) {
      event.title = payload.title.trim();
    }

    if (payload.slug && payload.slug !== event.slug) {
      const newSlug = slugify(payload.slug);
      const duplicate = this.events.find(e => e.id !== event.id && e.slug.toLowerCase() === newSlug.toLowerCase());
      if (duplicate) {
        throw new Error(`Slug "${newSlug}" is already in use by another event.`);
      }
      event.slug = newSlug;
    }

    if (payload.event_date !== undefined) event.event_date = String(payload.event_date).trim();
    if (payload.category !== undefined) event.category = String(payload.category).trim();
    if (payload.short_description !== undefined) event.short_description = String(payload.short_description).trim();
    if (payload.description !== undefined) event.description = String(payload.description);
    if (payload.subtitle !== undefined) event.subtitle = String(payload.subtitle).trim();
    if (Array.isArray(payload.images)) event.images = payload.images;
    if (payload.venue !== undefined) event.venue = String(payload.venue).trim();
    if (payload.cover_image_url !== undefined) event.cover_image_url = String(payload.cover_image_url).trim();
    if (payload.template_key !== undefined) event.template_key = String(payload.template_key).trim();
    if (payload.author !== undefined) event.author = String(payload.author).trim();
    if (payload.seo_title !== undefined) event.seo_title = String(payload.seo_title).trim();
    if (payload.seo_description !== undefined) event.seo_description = String(payload.seo_description).trim();

    if (payload.status) {
      const prevStatus = event.status;
      event.status = payload.status;
      if (payload.status === 'published' && prevStatus !== 'published' && !event.published_at) {
        event.published_at = new Date().toISOString();
      }
    }

    if (payload.auto_format === true || (!payload.pages && (payload.description !== undefined || payload.images !== undefined))) {
      // Re-compose dynamic PDF layout
      event.pages = composeDynamicPdfPages({
        title: event.title,
        subtitle: event.subtitle || '',
        cover_image_url: event.cover_image_url,
        description: event.description || event.short_description || '',
        images: event.images || [],
        author: event.author || '',
        venue: event.venue || '',
        event_date: event.event_date || '',
        category: event.category || 'Training'
      });
    } else if (Array.isArray(payload.pages)) {
      // Validate pages structure
      event.pages = payload.pages.map((p, idx) => ({
        id: p.id || generatePageId(),
        title: p.title || `Page ${idx + 1}`,
        settings: p.settings || {
          backgroundColor: '#ffffff',
          padding: 'standard',
          showHeader: true,
          showFooter: true,
          showPageNumber: true
        },
        blocks: Array.isArray(p.blocks) ? p.blocks.map(b => ({
          id: b.id || generateBlockId(),
          type: b.type || 'paragraph',
          content: b.content || {},
          layoutSettings: b.layoutSettings || {}
        })) : []
      }));
    }

    event.updated_at = new Date().toISOString();
    this.saveStore();
    await this.syncToPostgres(event);

    return event;
  }

  async autoFormatEvent(id, userEmail = 'admin') {
    const event = this.getEventById(id);
    if (!event) {
      throw new Error(`Event with ID ${id} not found.`);
    }

    event.pages = composeDynamicPdfPages({
      title: event.title,
      subtitle: event.subtitle || '',
      cover_image_url: event.cover_image_url,
      description: event.description || event.short_description || '',
      images: event.images || [],
      author: event.author || '',
      venue: event.venue || '',
      event_date: event.event_date || '',
      category: event.category || 'Training'
    });

    event.updated_at = new Date().toISOString();
    this.saveStore();
    await this.syncToPostgres(event);

    return event;
  }

  async setPublishStatus(id, newStatus, userEmail = 'admin') {
    const event = this.getEventById(id);
    if (!event) {
      throw new Error(`Event with ID ${id} not found.`);
    }

    const validStatuses = ['published', 'draft', 'unpublished'];
    if (!validStatuses.includes(newStatus)) {
      throw new Error(`Invalid status: ${newStatus}. Must be one of: ${validStatuses.join(', ')}`);
    }

    event.status = newStatus;
    if (newStatus === 'published' && !event.published_at) {
      event.published_at = new Date().toISOString();
    }
    event.updated_at = new Date().toISOString();

    this.saveStore();
    await this.syncToPostgres(event);

    return event;
  }

  async deleteEvent(id, userEmail = 'admin') {
    const numId = parseInt(id, 10);
    const idx = this.events.findIndex(e => e.id === numId);
    if (idx === -1) {
      throw new Error(`Event with ID ${id} not found.`);
    }

    const removed = this.events.splice(idx, 1)[0];
    this.saveStore();
    await this.deleteFromPostgres(numId);

    return removed;
  }
}

const eventService = new EventService();
module.exports = eventService;
