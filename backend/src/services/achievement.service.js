/**
 * NSTU BNCC — Persistent Achievement Service
 * Manages Regimental & Cadet Honors, Awards, and Distinctions
 * Features:
 * - Persistent JSON file storage with atomic writes (backend/data/achievements_store.json)
 * - PostgreSQL sync when database connection is live
 * - Pre-seeded with authentic NSTU BNCC achievements including Cadet Corporal Sanjida Akter's Military Coin
 * - Serial sorting by date (recent on top, descending order)
 * - Search and filtering by camp name, date, year, category, and keyword
 */

const fs = require('fs');
const path = require('path');
const db = require('../config/db');

const DATA_DIR = path.resolve(__dirname, '../../data');
const STORE_FILE = path.join(DATA_DIR, 'achievements_store.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

function formatDateDisplay(isoDateStr) {
  if (!isoDateStr) return '';
  try {
    const d = new Date(isoDateStr);
    if (isNaN(d.getTime())) return isoDateStr;
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  } catch (e) {
    return isoDateStr;
  }
}

function getInitialAchievements() {
  return [
    {
      id: 1,
      award_name: "MILITARY COIN",
      award_for: "FOR TOP QUIZ PERFORMER",
      recipient_name: "SANJIDA AKTER",
      recipient_rank: "Cadet Corporal",
      camp_name: "Central Camping (02) – 2025",
      date: "2025-11-02",
      date_display: "2 November 2025",
      category: "Quiz",
      awarded_by: "Brigadier General Humayun Kabir, Sir",
      description: "Received a Military Coin from Brigadier General Humayun Kabir, Sir for securing the top position in the Quiz Session of the 10-day Central Camping (02) – 2025, organized by BNCC Training Academy, Baipail.",
      image_url: "uploads/achievements/sanjida-military-coin-photo.jpg",
      card_image_url: "uploads/achievements/sanjida-military-coin-card.jpg",
      status: "published",
      created_at: "2025-11-02T10:00:00.000Z",
      updated_at: "2025-11-02T10:00:00.000Z"
    },
    {
      id: 2,
      award_name: "BEST MARCH-PAST TROPHY",
      award_for: "FOR CHAMPION MARCH-PAST DRILL CONTINGENT",
      recipient_name: "NSTU Combined Contingent",
      recipient_rank: "Platoon 1 & 2 Contingent",
      camp_name: "Mainamati Battalion Annual Camp – 2025",
      date: "2025-01-16",
      date_display: "16 January 2025",
      category: "Drill & March-Past",
      awarded_by: "Mainamati Regiment Commander",
      description: "NSTU BNCC Combined Drill Contingent secured 1st position in the Inter-Platoon March-Past Competition held at the Central Training Camp, demonstrating exceptional drill precision, synchronized footwork, and regimental discipline.",
      image_url: "assets/media/candidate_frame_1s.jpg",
      card_image_url: "",
      status: "published",
      created_at: "2025-01-16T15:00:00.000Z",
      updated_at: "2025-01-16T15:00:00.000Z"
    },
    {
      id: 3,
      award_name: "MARKSMAN COMMENDATION BADGE",
      award_for: "FOR HIGH-PRECISION RANGE FIRING EXCELLENCE",
      recipient_name: "Selected Cadets of NSTU BNCC",
      recipient_rank: "Platoon 1 & 2 Marksmen",
      camp_name: "Annual Training Camp (ATC) – 2024",
      date: "2024-12-14",
      date_display: "14 December 2024",
      category: "Firing / Marksmanship",
      awarded_by: "Battalion Adjutant & Range Officer",
      description: "Cadets achieved outstanding precision grouping during the annual range firing evaluation with small arms, scoring above 90% accuracy and officially earning marksman qualification insignias and commendation certs.",
      image_url: "assets/media/candidate_frame_5s.jpg",
      card_image_url: "",
      status: "published",
      created_at: "2024-12-14T11:00:00.000Z",
      updated_at: "2024-12-14T11:00:00.000Z"
    },
    {
      id: 4,
      award_name: "INTER-PLATOON FOOTBALL TROPHY",
      award_for: "FOR CHAMPION FOOTBALL SQUAD",
      recipient_name: "NSTU Platoon-1 Football Contingent",
      recipient_rank: "Platoon 1 Sports Squad",
      camp_name: "Mainamati Regiment Sports Meet – 2024",
      date: "2024-10-25",
      date_display: "25 October 2024",
      category: "Football",
      awarded_by: "Regiment Sports Officer",
      description: "Champions of the Mainamati Battalion Inter-Platoon Football Tournament 2024, displaying supreme tactical coordination, teamwork, and athletic endurance throughout 5 tournament matches without conceding a goal.",
      image_url: "assets/About/Spirit sect/WhatsApp Image 2026-10-17 at 1.06.50 AM.jpeg",
      card_image_url: "",
      status: "published",
      created_at: "2024-10-25T16:30:00.000Z",
      updated_at: "2024-10-25T16:30:00.000Z"
    },
    {
      id: 5,
      award_name: "BADMINTON RUNNERS-UP TROPHY",
      award_for: "FOR WOMEN'S SINGLES & DOUBLES EXCELLENCE",
      recipient_name: "NSTU Platoon-2 Badminton Squad",
      recipient_rank: "Platoon 2 Female Cadets",
      camp_name: "Central Camping (01) – 2024",
      date: "2024-05-18",
      date_display: "18 May 2024",
      category: "Badminton",
      awarded_by: "BNCC Academy Sports Directorate",
      description: "Secured Runners-up position in the competitive Inter-Battalion Women's Badminton Championship held at the BNCC Training Academy, demonstrating agility, resilience, and exemplary sportsmanship.",
      image_url: "assets/media/candidate_frame_3s.jpg",
      card_image_url: "",
      status: "published",
      created_at: "2024-05-18T14:00:00.000Z",
      updated_at: "2024-05-18T14:00:00.000Z"
    }
  ];
}

class AchievementService {
  constructor() {
    this.achievements = [];
    this.loadStore();
  }

  loadStore() {
    try {
      if (fs.existsSync(STORE_FILE)) {
        const raw = fs.readFileSync(STORE_FILE, 'utf-8');
        this.achievements = JSON.parse(raw);
        console.log(`[AchievementService] Loaded ${this.achievements.length} achievements from store.`);
      } else {
        this.achievements = getInitialAchievements();
        this.saveStore();
        console.log('[AchievementService] Initialized achievements store with pre-seeded honors.');
      }
    } catch (err) {
      console.error('[AchievementService] Failed to load store, initializing with fallback:', err.message);
      this.achievements = getInitialAchievements();
    }
  }

  saveStore() {
    try {
      const tempPath = `${STORE_FILE}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(this.achievements, null, 2), 'utf-8');
      fs.renameSync(tempPath, STORE_FILE);
    } catch (err) {
      console.error('[AchievementService] Failed to write persistent store:', err.message);
    }
  }

  async hydrateFromDatabase() {
    if (!db.hasDatabase()) return;
    try {
      const res = await db.queryStrict('SELECT * FROM achievements ORDER BY date DESC, id DESC');
      if (res && res.rows && res.rows.length > 0) {
        this.achievements = res.rows.map(r => ({
          id: r.id,
          award_name: r.award_name,
          award_for: r.award_for,
          recipient_name: r.recipient_name,
          recipient_rank: r.recipient_rank,
          camp_name: r.camp_name,
          date: r.date ? (typeof r.date === 'string' ? r.date.split('T')[0] : new Date(r.date).toISOString().split('T')[0]) : '',
          date_display: r.date_display || formatDateDisplay(r.date),
          category: r.category || 'General',
          awarded_by: r.awarded_by,
          description: r.description,
          image_url: r.image_url,
          card_image_url: r.card_image_url,
          status: r.status || 'published',
          created_at: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
          updated_at: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString()
        }));
        this.saveStore();
        console.log(`[AchievementService] Successfully hydrated ${this.achievements.length} achievements from PostgreSQL.`);
      } else {
        console.log('[AchievementService] PostgreSQL achievements table is empty. Seeding initial honors...');
        for (const item of this.achievements) {
          await this.syncToPostgres(item);
        }
      }
    } catch (e) {
      console.warn('[AchievementService Database Hydration Warning]:', e.message);
    }
  }

  async syncToPostgres(item) {
    if (!db.hasDatabase()) return;
    try {
      await db.queryStrict(
        `INSERT INTO achievements (id, title, award_name, award_for, recipient_name, recipient_rank, camp_name, date, date_display, category, awarded_by, description, image_url, card_image_url, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
         ON CONFLICT (id)
         DO UPDATE SET
           title = EXCLUDED.title,
           award_name = EXCLUDED.award_name,
           award_for = EXCLUDED.award_for,
           recipient_name = EXCLUDED.recipient_name,
           recipient_rank = EXCLUDED.recipient_rank,
           camp_name = EXCLUDED.camp_name,
           date = EXCLUDED.date,
           date_display = EXCLUDED.date_display,
           category = EXCLUDED.category,
           awarded_by = EXCLUDED.awarded_by,
           description = EXCLUDED.description,
           image_url = EXCLUDED.image_url,
           card_image_url = EXCLUDED.card_image_url,
           status = EXCLUDED.status,
           updated_at = EXCLUDED.updated_at;`,
        [
          item.id,
          item.award_name || 'Regimental Honor',
          item.award_name,
          item.award_for,
          item.recipient_name,
          item.recipient_rank,
          item.camp_name,
          item.date,
          item.date_display,
          item.category,
          item.awarded_by,
          item.description,
          item.image_url,
          item.card_image_url,
          item.status,
          item.created_at,
          item.updated_at
        ]
      );
    } catch (err) {
      console.warn('[AchievementService] PostgreSQL sync error (store remains authoritative):', err.message);
    }
  }

  getAll({ search, camp, date, year, category, sort = 'desc', status = 'published' } = {}) {
    let list = [...this.achievements];

    // Filter by status (unless 'all' is requested, e.g. in admin)
    if (status && status !== 'all') {
      list = list.filter(item => item.status === status);
    }

    // Filter by Camp Name
    if (camp && camp.trim()) {
      const qCamp = camp.trim().toLowerCase();
      list = list.filter(item => (item.camp_name || '').toLowerCase().includes(qCamp));
    }

    // Filter by Category
    if (category && category.trim() && category.toLowerCase() !== 'all') {
      const qCat = category.trim().toLowerCase();
      list = list.filter(item => (item.category || '').toLowerCase() === qCat);
    }

    // Filter by Year
    if (year && year.trim() && year.toLowerCase() !== 'all') {
      const qYear = year.trim();
      list = list.filter(item => {
        if (!item.date) return false;
        return item.date.startsWith(qYear) || (item.date_display && item.date_display.includes(qYear));
      });
    }

    // Filter by exact date
    if (date && date.trim()) {
      const qDate = date.trim();
      list = list.filter(item => item.date === qDate);
    }

    // Keyword Search
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(item => {
        const text = [
          item.award_name,
          item.award_for,
          item.recipient_name,
          item.recipient_rank,
          item.camp_name,
          item.category,
          item.description,
          item.awarded_by
        ].filter(Boolean).join(' ').toLowerCase();
        return text.includes(q);
      });
    }

    // ALWAYS pin the 2 featured current achievements at the very top:
    // #1: Military Coin (Sanzida/Sanjida Akter, id 1)
    // #2: Price Money (Maisha, id 2)
    // then sort remaining records by date (default DESC = newest first)
    const getPinnedPriority = (item) => {
      const id = Number(item?.id);
      const award = String(item?.award_name || '');
      const recipient = String(item?.recipient_name || '');
      if (id === 1 || (/military\s*coin/i.test(award) && /san[jz]ida/i.test(recipient))) return 2;
      if ((id === 2 && !/best\s*march/i.test(award)) || (/pri[cz]e\s*money/i.test(award) && /maisha/i.test(recipient))) return 1;
      return 0;
    };
    list.sort((a, b) => {
      const aPin = getPinnedPriority(a);
      const bPin = getPinnedPriority(b);
      if (aPin !== bPin) return bPin - aPin;

      const dateA = new Date(a.date || a.created_at || 0).getTime();
      const dateB = new Date(b.date || b.created_at || 0).getTime();
      if (sort === 'asc') {
        return dateA - dateB;
      }
      return dateB - dateA; // Newest first
    });

    return list;
  }

  getById(id) {
    const numId = parseInt(id, 10);
    return this.achievements.find(item => item.id === numId);
  }

  async create(data) {
    const nextId = this.achievements.length > 0 
      ? Math.max(...this.achievements.map(a => a.id || 0)) + 1 
      : 1;

    const dateStr = data.date || new Date().toISOString().slice(0, 10);
    const dateDisplay = data.date_display || formatDateDisplay(dateStr);

    const newAchievement = {
      id: nextId,
      award_name: (data.award_name || 'MILITARY AWARD').toUpperCase().trim(),
      award_for: (data.award_for || '').toUpperCase().trim(),
      recipient_name: (data.recipient_name || 'CADET').toUpperCase().trim(),
      recipient_rank: (data.recipient_rank || 'Cadet').trim(),
      camp_name: (data.camp_name || 'BNCC Annual Training Camp').trim(),
      date: dateStr,
      date_display: dateDisplay,
      category: (data.category || 'General').trim(),
      awarded_by: (data.awarded_by || '').trim(),
      description: (data.description || '').trim(),
      image_url: data.image_url || '',
      card_image_url: data.card_image_url || '',
      status: data.status || 'published',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    this.achievements.unshift(newAchievement);
    this.saveStore();
    await this.syncToPostgres(newAchievement);
    return newAchievement;
  }

  async update(id, updates) {
    const numId = parseInt(id, 10);
    const index = this.achievements.findIndex(item => item.id === numId);
    if (index === -1) return null;

    const current = this.achievements[index];

    const dateStr = updates.date !== undefined ? updates.date : current.date;
    const dateDisplay = updates.date_display 
      ? updates.date_display 
      : (updates.date ? formatDateDisplay(updates.date) : current.date_display);

    const updated = {
      ...current,
      ...updates,
      id: numId,
      award_name: updates.award_name !== undefined ? (updates.award_name || '').toUpperCase().trim() : current.award_name,
      award_for: updates.award_for !== undefined ? (updates.award_for || '').toUpperCase().trim() : current.award_for,
      recipient_name: updates.recipient_name !== undefined ? (updates.recipient_name || '').toUpperCase().trim() : current.recipient_name,
      recipient_rank: updates.recipient_rank !== undefined ? updates.recipient_rank.trim() : current.recipient_rank,
      camp_name: updates.camp_name !== undefined ? updates.camp_name.trim() : current.camp_name,
      date: dateStr,
      date_display: dateDisplay,
      category: updates.category !== undefined ? updates.category.trim() : current.category,
      awarded_by: updates.awarded_by !== undefined ? updates.awarded_by.trim() : current.awarded_by,
      description: updates.description !== undefined ? updates.description.trim() : current.description,
      image_url: updates.image_url !== undefined ? updates.image_url : current.image_url,
      card_image_url: updates.card_image_url !== undefined ? updates.card_image_url : current.card_image_url,
      status: updates.status !== undefined ? updates.status : current.status,
      updated_at: new Date().toISOString()
    };

    this.achievements[index] = updated;
    this.saveStore();
    await this.syncToPostgres(updated);
    return updated;
  }

  async delete(id) {
    const numId = parseInt(id, 10);
    const index = this.achievements.findIndex(item => item.id === numId);
    if (index === -1) return false;

    this.achievements.splice(index, 1);
    this.saveStore();

    if (db.hasDatabase()) {
      try {
        await db.queryStrict('DELETE FROM achievements WHERE id = $1', [numId]);
      } catch (err) {
        console.warn(`[AchievementService] Postgres delete warning (${numId}):`, err.message);
      }
    }

    return true;
  }

  getCamps() {
    const camps = new Set();
    this.achievements.forEach(a => {
      if (a.camp_name && a.camp_name.trim()) {
        camps.add(a.camp_name.trim());
      }
    });
    return Array.from(camps);
  }

  getCategories() {
    const categories = new Set();
    this.achievements.forEach(a => {
      if (a.category && a.category.trim()) {
        categories.add(a.category.trim());
      }
    });
    return Array.from(categories);
  }
}

module.exports = new AchievementService();
