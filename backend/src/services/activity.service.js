/**
 * NSTU BNCC — Persistent Activity Service
 * Manages Regimental & Campus Activities, Drills, Ceremonies, Camps, and Community Services
 * Features:
 * - Persistent JSON file storage with atomic writes (backend/data/activities_store.json)
 * - PostgreSQL bidirectional synchronization (loads from DB on startup, persists on CRUD)
 * - Pre-seeded with user's "Guard of honor" ceremonial card and core NSTU BNCC activities
 * - Search, category filtering, ordering, and publishing toggle
 */

const fs = require('fs');
const path = require('path');
const db = require('../config/db');

const DATA_DIR = path.resolve(__dirname, '../../data');
const STORE_FILE = path.join(DATA_DIR, 'activities_store.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function slugify(text) {
  if (!text) return `activity-${Date.now()}`;
  return text.toString().toLowerCase().trim()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '') || `activity-${Date.now()}`;
}

function getInitialActivities() {
  return [
    {
      id: 1,
      title: "Guard of honor",
      slug: "guard-of-honor",
      category: "Ceremonial",
      short_description: "Prestigious ceremonial presentation offered to the Chancellor, Vice Chancellor, Army dignitaries, and state visitors during university events.",
      wallpaper_url: "uploads/activities/guard-of-honor.jpg",
      badge: "Ceremonial Guard",
      frequency: "Special Occasions",
      status: "published",
      order_index: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 2,
      title: "Drill & March-Past",
      slug: "drill-and-march-past",
      category: "Military Training",
      short_description: "Regular squad and platoon drills instilling prompt obedience, synchronized coordination, uniform bearing, and smart regimental movement.",
      wallpaper_url: "assets/media/nstu-bncc-hero-poster.webp",
      badge: "Core Discipline",
      frequency: "Weekly",
      status: "published",
      order_index: 2,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 3,
      title: "Annual Training Camps (ATC)",
      slug: "annual-training-camps-atc",
      category: "Regimental Camp",
      short_description: "Residential 10-14 day camps where cadets undergo obstacle courses, night navigation, weapon training, tactical exercises, and cultural meets.",
      wallpaper_url: "assets/media/candidate_frame_5s.jpg",
      badge: "Regimental Camp",
      frequency: "Annual",
      status: "published",
      order_index: 3,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 4,
      title: "Disaster Response & Flood Relief",
      slug: "disaster-response-and-flood-relief",
      category: "Volunteerism",
      short_description: "Mobilizing emergency food, pure drinking water, and logistics relief to affected coastal communities across Noakhali and surrounding districts.",
      wallpaper_url: "assets/media/candidate_frame_10s.jpg",
      badge: "First Responders",
      frequency: "As needed",
      status: "published",
      order_index: 4,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 5,
      title: "Voluntary Blood Donation",
      slug: "voluntary-blood-donation",
      category: "Health & Welfare",
      short_description: "Annual campus blood donation camps organized in partnership with national health societies, saving lives across hospital networks.",
      wallpaper_url: "assets/media/candidate_frame_3s.jpg",
      badge: "Civic Impact",
      frequency: "Bi-annual",
      status: "published",
      order_index: 5,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    },
    {
      id: 6,
      title: "First Aid & Firefighting Training",
      slug: "first-aid-and-firefighting-training",
      category: "Skill Workshop",
      short_description: "Practical training sessions in CPR, emergency casualty evacuation, triage, and fire suppression in collaboration with Bangladesh Fire Service.",
      wallpaper_url: "assets/media/candidate_frame_1s.jpg",
      badge: "Certified Modules",
      frequency: "Quarterly",
      status: "published",
      order_index: 6,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }
  ];
}

class ActivityService {
  constructor() {
    this.activities = [];
    this.loadStore();
  }

  loadStore() {
    try {
      if (fs.existsSync(STORE_FILE)) {
        const raw = fs.readFileSync(STORE_FILE, 'utf-8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.activities = parsed;
          console.log(`[ActivityService] Loaded ${this.activities.length} activities from persistent store.`);
          return;
        }
      }
    } catch (err) {
      console.warn('[ActivityService] Warning reading activities_store.json, using defaults:', err.message);
    }

    this.activities = getInitialActivities();
    this.saveStore();
    console.log('[ActivityService] Initialized persistent store with standard activities.');
  }

  saveStore() {
    try {
      const tempPath = `${STORE_FILE}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.activities, null, 2), 'utf-8');
      fs.renameSync(tempPath, STORE_FILE);
    } catch (err) {
      console.error('[ActivityService] Failed to write persistent store:', err.message);
      try {
        fs.writeFileSync(STORE_FILE, JSON.stringify(this.activities, null, 2), 'utf-8');
      } catch (e) {
        console.error('[ActivityService Fallback Write Failed]:', e.message);
      }
    }
  }

  async hydrateFromDatabase() {
    if (!db.hasDatabase()) return;
    try {
      const res = await db.queryStrict('SELECT * FROM activities ORDER BY order_index ASC, id ASC');
      if (res && res.rows && res.rows.length > 0) {
        this.activities = res.rows.map(r => ({
          id: r.id,
          title: r.title,
          slug: r.slug,
          category: r.category,
          short_description: r.short_description || r.description,
          wallpaper_url: r.wallpaper_url || 'assets/media/nstu-bncc-hero-poster.webp',
          badge: r.badge || r.category,
          frequency: r.frequency || 'Regular',
          status: r.status || 'published',
          order_index: r.order_index || r.id,
          created_at: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
          updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString()
        }));
        this.saveStore();
        console.log(`[ActivityService] Successfully hydrated ${this.activities.length} activities from PostgreSQL.`);
      } else {
        // If DB table is empty, seed it with current in-memory activities
        console.log('[ActivityService] PostgreSQL activities table is empty. Seeding initial activities...');
        for (const act of this.activities) {
          await this.syncToPostgres(act);
        }
      }
    } catch (e) {
      console.warn('[ActivityService Database Hydration Warning]:', e.message);
    }
  }

  async syncToPostgres(act) {
    if (!db.hasDatabase()) return;
    try {
      await db.queryStrict(
        `INSERT INTO activities (id, title, slug, category, short_description, wallpaper_url, badge, frequency, status, order_index, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP)
         ON CONFLICT (id)
         DO UPDATE SET
           title = EXCLUDED.title,
           slug = EXCLUDED.slug,
           category = EXCLUDED.category,
           short_description = EXCLUDED.short_description,
           wallpaper_url = EXCLUDED.wallpaper_url,
           badge = EXCLUDED.badge,
           frequency = EXCLUDED.frequency,
           status = EXCLUDED.status,
           order_index = EXCLUDED.order_index,
           updated_at = CURRENT_TIMESTAMP`,
        [
          act.id,
          act.title,
          act.slug,
          act.category,
          act.short_description,
          act.wallpaper_url,
          act.badge || act.category,
          act.frequency || 'Regular',
          act.status || 'published',
          act.order_index || act.id
        ]
      );
    } catch (e) {
      console.warn(`[ActivityService Postgres Sync Warning (${act.id})]:`, e.message);
    }
  }

  async deleteFromPostgres(id) {
    if (!db.hasDatabase()) return;
    try {
      await db.queryStrict('DELETE FROM activities WHERE id = $1', [id]);
    } catch (e) {
      console.warn(`[ActivityService Postgres Delete Warning (${id})]:`, e.message);
    }
  }

  getAll({ search, category, status } = {}) {
    let result = [...this.activities];

    if (status && status !== 'all') {
      result = result.filter(a => a.status === status);
    }

    if (category && category !== 'all') {
      const targetCat = category.trim().toLowerCase();
      result = result.filter(a => a.category && a.category.toLowerCase() === targetCat);
    }

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter(a =>
        (a.title && a.title.toLowerCase().includes(q)) ||
        (a.category && a.category.toLowerCase().includes(q)) ||
        (a.short_description && a.short_description.toLowerCase().includes(q)) ||
        (a.badge && a.badge.toLowerCase().includes(q))
      );
    }

    // Sort by order_index ascending, then id ascending
    result.sort((a, b) => (a.order_index || a.id) - (b.order_index || b.id));
    return result;
  }

  getById(id) {
    const numericId = parseInt(id, 10);
    return this.activities.find(a => a.id === numericId) || null;
  }

  getBySlug(slug) {
    return this.activities.find(a => a.slug === slug) || null;
  }

  getCategories() {
    const set = new Set();
    this.activities.forEach(a => {
      if (a.category && a.category.trim()) {
        set.add(a.category.trim());
      }
    });
    return Array.from(set).sort();
  }

  async create(data) {
    if (!data.title || !data.title.trim()) {
      throw new Error('Activity Title is mandatory.');
    }
    if (!data.category || !data.category.trim()) {
      throw new Error('Category is mandatory.');
    }

    const nextId = this.activities.reduce((max, a) => Math.max(max, a.id || 0), 0) + 1;
    const baseSlug = slugify(data.title);
    let finalSlug = baseSlug;
    let counter = 1;
    while (this.activities.some(a => a.slug === finalSlug)) {
      finalSlug = `${baseSlug}-${counter++}`;
    }

    const newActivity = {
      id: nextId,
      title: data.title.trim(),
      slug: finalSlug,
      category: data.category.trim(),
      short_description: (data.short_description || data.description || '').trim(),
      wallpaper_url: data.wallpaper_url || data.image_url || 'assets/media/nstu-bncc-hero-poster.webp',
      badge: data.badge ? data.badge.trim() : data.category.trim(),
      frequency: data.frequency ? data.frequency.trim() : 'Regular',
      status: data.status === 'draft' ? 'draft' : 'published',
      order_index: data.order_index !== undefined ? parseInt(data.order_index, 10) : nextId,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    this.activities.push(newActivity);
    this.saveStore();
    await this.syncToPostgres(newActivity);

    return newActivity;
  }

  async update(id, updates) {
    const idx = this.activities.findIndex(a => a.id === parseInt(id, 10));
    if (idx === -1) return null;

    const current = this.activities[idx];
    const updated = {
      ...current,
      title: updates.title !== undefined ? updates.title.trim() : current.title,
      category: updates.category !== undefined ? updates.category.trim() : current.category,
      short_description: updates.short_description !== undefined
        ? updates.short_description.trim()
        : (updates.description !== undefined ? updates.description.trim() : current.short_description),
      wallpaper_url: updates.wallpaper_url || updates.image_url || current.wallpaper_url,
      badge: updates.badge !== undefined ? updates.badge.trim() : current.badge,
      frequency: updates.frequency !== undefined ? updates.frequency.trim() : current.frequency,
      status: updates.status !== undefined ? (updates.status === 'draft' ? 'draft' : 'published') : current.status,
      order_index: updates.order_index !== undefined ? parseInt(updates.order_index, 10) : current.order_index,
      updated_at: new Date().toISOString()
    };

    if (updates.title && updates.title !== current.title) {
      let baseSlug = slugify(updates.title);
      let finalSlug = baseSlug;
      let counter = 1;
      while (this.activities.some(a => a.slug === finalSlug && a.id !== current.id)) {
        finalSlug = `${baseSlug}-${counter++}`;
      }
      updated.slug = finalSlug;
    }

    this.activities[idx] = updated;
    this.saveStore();
    await this.syncToPostgres(updated);

    return updated;
  }

  async delete(id) {
    const numericId = parseInt(id, 10);
    const idx = this.activities.findIndex(a => a.id === numericId);
    if (idx === -1) return null;

    const removed = this.activities.splice(idx, 1)[0];
    this.saveStore();
    await this.deleteFromPostgres(numericId);

    return removed;
  }
}

const activityService = new ActivityService();
module.exports = activityService;
