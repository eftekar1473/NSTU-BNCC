/**
 * NSTU BNCC — Database Configuration & Connector
 * Primary: PostgreSQL with Parameterized Queries
 * Resilient Architecture: Auto-fallback adapter for developer testing
 */

const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');
require('dotenv').config();
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const DATA_DIR = path.resolve(__dirname, '../../data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

let pool = null;
let isPostgresAvailable = false;
const adminPassword = process.env.ADMIN_PASSWORD || 'admin12345';
const configuredAdmin = [{
  id: 1,
  name: 'Platoon Commander',
  email: process.env.ADMIN_EMAIL || 'admin@nstu.edu.bd',
  password_hash: bcrypt.hashSync(adminPassword, 10),
  role: 'Super Administrator',
  status: 'active'
}];

// In-Memory store for development preview if PostgreSQL is unreachable
const inMemoryStore = {
  users: configuredAdmin,
  site_settings: {
    hero_heading: 'NSTU BNCC',
    hero_description: 'Building Leaders. Serving the Nation. Fostering discipline, patriotism, and volunteerism through regimental training and academic excellence.',
    primary_cta_label: 'Explore Activities',
    primary_cta_url: 'activities.html',
    secondary_cta_label: 'Recruitment Information',
    secondary_cta_url: 'recruitment.html',
    video_enabled: true,
    video_asset_path: 'assets/media/nstu-bncc-hero.mp4',
    poster_asset_path: 'assets/media/nstu-bncc-hero-poster.webp',
    overlay_preset: 'navy-dark'
  },
  platoon_settings: {
    badge: 'PLATOONS',
    title: 'Platoon 1 & Platoon 2',
    subtitle: 'Two specialized contingents representing NSTU with dignity, power, and camaraderie.',
    cadets_image: 'assets/platoons/cadets.jpeg',
    cadets_caption: "Proud cadet and Puo's of NSTU BNCC",
    platoon1_name: 'PUO Md Mahbubul Alam',
    platoon1_title: 'Platoon – 01 Commander',
    platoon1_image: 'assets/platoons/platoon 1.png',
    platoon1_desc: 'Platoon-1 represents the male cadet wing of NSTU BNCC. Operating with military precision, cadets undergo structured physical training, tactical drills, ceremonial marching, and survival skills.',
    platoon2_name: 'PUO Smarnima Gosh jui',
    platoon2_title: 'Platoon – 02 Commander',
    platoon2_image: 'assets/platoons/platoon 2.png',
    platoon2_desc: 'Platoon-2 is the premier female cadet contingent at NSTU, demonstrating high standards of leadership, stamina, and civic service. The platoon plays an indispensable role in university ceremonies and national camps.'
  },
  platoon_batches: [
    {
      id: 'batch-1',
      name: '1st Batch',
      academicSession: '2023–2024',
      status: '1st Pioneer Cadet Batch',
      cuo: { name: 'Md Himel Rana', role: 'Cadet Under Officer (CUO)', photo: '', rank: 'cuo' },
      platoon1: {
        title: 'Platoon 1 (Male Cadets)',
        badge: 'PLATOON — 01',
        sergeant: { name: 'Eftekar Hossen', role: 'Platoon Sergeant', photo: 'uploads/WhatsApp_Image_2026-10-15_at_8_32_11_PM_1792213258054.jpeg', rank: 'sgt' },
        sections: [
          {
            number: 1,
            title: 'Section-1',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({ name: `Cadet Name ${i + 1}`, role: 'Cadet', photo: '', rank: 'cadet' }))
          },
          {
            number: 2,
            title: 'Section-2',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({ name: `Cadet Name ${i + 5}`, role: 'Cadet', photo: '', rank: 'cadet' }))
          },
          {
            number: 3,
            title: 'Section-3',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({ name: `Cadet Name ${i + 9}`, role: 'Cadet', photo: '', rank: 'cadet' }))
          }
        ]
      },
      platoon2: {
        title: 'Platoon 2 (Female Cadets)',
        badge: 'PLATOON — 02',
        sergeant: { name: 'Cadet Sergeant Name', role: 'Platoon Sergeant', photo: '', rank: 'sgt' },
        sections: [
          {
            number: 1,
            title: 'Section-1',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({ name: `Cadet Name ${i + 1}`, role: 'Cadet', photo: '', rank: 'cadet' }))
          },
          {
            number: 2,
            title: 'Section-2',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({ name: `Cadet Name ${i + 5}`, role: 'Cadet', photo: '', rank: 'cadet' }))
          },
          {
            number: 3,
            title: 'Section-3',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({ name: `Cadet Name ${i + 9}`, role: 'Cadet', photo: '', rank: 'cadet' }))
          }
        ]
      }
    },
    {
      id: 'batch-2',
      name: '2nd Batch',
      academicSession: '2024–2025',
      status: 'Current Operational Batch',
      cuo: { name: 'Cadet Under Officer (2nd Batch)', role: 'Cadet Under Officer (CUO)', photo: '', rank: 'cuo' },
      platoon1: {
        title: 'Platoon 1 (Male Cadets)',
        badge: 'PLATOON — 01',
        sergeant: { name: 'Cadet Sergeant (2nd Batch)', role: 'Platoon Sergeant', photo: '', rank: 'sgt' },
        sections: [
          {
            number: 1,
            title: 'Section-1',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({ name: `Cadet Name ${i + 1}`, role: 'Cadet', photo: '', rank: 'cadet' }))
          },
          {
            number: 2,
            title: 'Section-2',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({ name: `Cadet Name ${i + 5}`, role: 'Cadet', photo: '', rank: 'cadet' }))
          },
          {
            number: 3,
            title: 'Section-3',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({ name: `Cadet Name ${i + 9}`, role: 'Cadet', photo: '', rank: 'cadet' }))
          }
        ]
      },
      platoon2: {
        title: 'Platoon 2 (Female Cadets)',
        badge: 'PLATOON — 02',
        sergeant: { name: 'Cadet Sergeant (2nd Batch)', role: 'Platoon Sergeant', photo: '', rank: 'sgt' },
        sections: [
          {
            number: 1,
            title: 'Section-1',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({ name: `Cadet Name ${i + 1}`, role: 'Cadet', photo: '', rank: 'cadet' }))
          },
          {
            number: 2,
            title: 'Section-2',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({ name: `Cadet Name ${i + 5}`, role: 'Cadet', photo: '', rank: 'cadet' }))
          },
          {
            number: 3,
            title: 'Section-3',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({ name: `Cadet Name ${i + 9}`, role: 'Cadet', photo: '', rank: 'cadet' }))
          }
        ]
      }
    }
  ],
  news: [
    {
      id: 1,
      title: 'Cadet Rank Conferment Ceremony 2026',
      slug: 'cadet-rank-conferment-2026',
      summary: 'Senior cadets of Platoon-1 and Platoon-2 decorated with Section Commander badges.',
      body: 'In a dignified regimental ceremony held at the university parade ground, senior cadets of Platoon-1 and Platoon-2 were decorated with Cadet Sergeant and Cadet Corporal badges in recognition of exceptional drill performance.',
      category: 'promotion',
      status: 'published',
      published_at: '2026-10-10'
    },
    {
      id: 2,
      title: 'Small Arms Firing & Safety Workshop',
      slug: 'firing-safety-workshop-2026',
      summary: 'Cadets received specialized simulator and range firing instruction covering firearm safety protocols.',
      body: 'Cadets received specialized simulator and range firing instruction covering firearm safety protocols, weapon disassembly, breathing control, and target precision under qualified military instructors.',
      category: 'training',
      status: 'published',
      published_at: '2026-09-28'
    },
    {
      id: 3,
      title: 'Campus-Wide Anti-Drug Awareness Rally',
      slug: 'anti-drug-rally-2026',
      summary: 'Cadets lead university-wide youth awareness campaign advocating clean campus environments.',
      body: 'Under the banner of Knowledge, Discipline & Volunteerism, NSTU BNCC mobilized over two hundred university students for an awareness seminar emphasizing youth health and positive community leadership.',
      category: 'social',
      status: 'published',
      published_at: '2026-09-05'
    }
  ],
  notices: [
    {
      id: 1,
      title: 'Annual Training Camp (ATC) Schedule & Briefing Guidelines',
      slug: 'atc-camp-schedule-2026',
      description: 'Mandatory documentation and medical clearance submission for all participating cadets.',
      ref_no: 'BNCC/NSTU/2026/08',
      status: 'published',
      published_at: '2026-10-14'
    },
    {
      id: 2,
      title: 'Guard of Honour Drill Session for University Convocation',
      slug: 'guard-of-honour-convocation-2026',
      description: 'Special evening rehearsals scheduled on Central Field.',
      ref_no: 'BNCC/NSTU/2026/07',
      status: 'published',
      published_at: '2026-10-08'
    }
  ],
  events: [
    {
      id: 1,
      title: 'Central Annual Training Camp (ATC) 2026',
      slug: 'central-atc-camp-2026',
      venue: 'Mainamati BNCC Battalion Training Grounds, Comilla',
      starts_at: '2026-11-15',
      ends_at: '2026-11-26',
      status: 'scheduled'
    },
    {
      id: 2,
      title: 'Victory Day Guard of Honour & March-Past',
      slug: 'victory-day-2026',
      venue: 'NSTU Central Shaheed Minar',
      starts_at: '2026-12-16',
      ends_at: '2026-12-16',
      status: 'scheduled'
    }
  ],
  contact_messages: [],
  cadet_submissions: [],
  achievement_submissions: [],
  audit_logs: [
    {
      id: 1,
      actor: 'system',
      action: 'BOOTSTRAP',
      entity_type: 'system',
      details: 'NSTU BNCC Service Initialized',
      created_at: new Date().toISOString()
    }
  ]
};

// Helper to safely load JSON store from disk
function loadDiskStore(filename, fallback) {
  try {
    const filePath = path.join(DATA_DIR, filename);
    if (fs.existsSync(filePath)) {
      const content = fs.readFileSync(filePath, 'utf-8');
      return JSON.parse(content);
    }
  } catch (err) {
    console.warn(`[DB Store] Warning reading ${filename}:`, err.message);
  }
  return fallback;
}

// Helper to safely save JSON store to disk
function saveDiskStore(filename, data) {
  try {
    const filePath = path.join(DATA_DIR, filename);
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    console.error(`[DB Store] Failed writing ${filename}:`, err.message);
  }
}

// Hydrate from disk stores if available
const savedBatches = loadDiskStore('platoons_store.json', null);
if (savedBatches && Array.isArray(savedBatches)) {
  inMemoryStore.platoon_batches = savedBatches;
}

const savedNews = loadDiskStore('news_store.json', null);
if (savedNews && Array.isArray(savedNews)) {
  inMemoryStore.news = savedNews;
}

const savedNotices = loadDiskStore('notices_store.json', null);
if (savedNotices && Array.isArray(savedNotices)) {
  inMemoryStore.notices = savedNotices;
}

const savedContact = loadDiskStore('contact_messages.json', null);
if (savedContact && Array.isArray(savedContact)) {
  inMemoryStore.contact_messages = savedContact;
}

const savedCadetSubmissions = loadDiskStore('cadet_submissions.json', null);
if (savedCadetSubmissions && Array.isArray(savedCadetSubmissions)) {
  inMemoryStore.cadet_submissions = savedCadetSubmissions;
}

const savedAchievementSubmissions = loadDiskStore('achievement_submissions.json', null);
if (savedAchievementSubmissions && Array.isArray(savedAchievementSubmissions)) {
  inMemoryStore.achievement_submissions = savedAchievementSubmissions;
}

function persistStore() {
  saveDiskStore('platoons_store.json', inMemoryStore.platoon_batches);
  saveDiskStore('news_store.json', inMemoryStore.news);
  saveDiskStore('notices_store.json', inMemoryStore.notices);
  saveDiskStore('contact_messages.json', inMemoryStore.contact_messages);
  saveDiskStore('cadet_submissions.json', inMemoryStore.cadet_submissions);
  saveDiskStore('achievement_submissions.json', inMemoryStore.achievement_submissions);
}

function getPoolConfig() {
  const connStr = process.env.DATABASE_URL;
  if (!connStr) return null;
  const isCloud = !connStr.includes('localhost') && !connStr.includes('127.0.0.1');
  const config = {
    connectionString: connStr,
    connectionTimeoutMillis: 10000, // 10s for serverless Neon cold starts
    idleTimeoutMillis: 30000,
    max: 10
  };
  if (isCloud) {
    config.ssl = { rejectUnauthorized: false };
  }
  return config;
}

const poolConfig = getPoolConfig();
if (poolConfig) {
  try {
    pool = new Pool(poolConfig);
    pool.query('SELECT 1', (err) => {
      if (err) {
        console.warn('[NSTU BNCC Database] PostgreSQL not actively connected. Operating in high-fidelity mock adapter mode:', err.message);
        isPostgresAvailable = false;
      } else {
        console.log('[NSTU BNCC Database] PostgreSQL connected successfully.');
        isPostgresAvailable = true;
      }
    });
  } catch (e) {
    console.warn('[NSTU BNCC Database] Pool initialization error:', e.message);
    isPostgresAvailable = false;
  }
}

async function checkConnection() {
  if (!process.env.DATABASE_URL) {
    return {
      connected: false,
      error: 'DATABASE_URL environment variable is not defined.'
    };
  }
  if (!pool) {
    try {
      const cfg = getPoolConfig();
      if (cfg) pool = new Pool(cfg);
    } catch (e) {
      return { connected: false, error: e.message };
    }
  }
  try {
    const start = Date.now();
    const res = await pool.query('SELECT 1 as ping, current_database() as db_name, version() as version');
    isPostgresAvailable = true;
    return {
      connected: true,
      database: res.rows[0].db_name,
      latencyMs: Date.now() - start
    };
  } catch (err) {
    isPostgresAvailable = false;
    return {
      connected: false,
      error: err.message
    };
  }
}

async function queryStrict(text, params) {
  if (!pool) {
    throw new Error('PostgreSQL pool is not configured.');
  }
  const res = await pool.query(text, params);
  isPostgresAvailable = true;
  return res;
}

async function syncSetting(key, value) {
  if (!pool) return false;
  try {
    await queryStrict(
      `INSERT INTO site_settings (setting_key, setting_value, updated_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (setting_key)
       DO UPDATE SET setting_value = EXCLUDED.setting_value, updated_at = CURRENT_TIMESTAMP`,
      [key, JSON.stringify(value)]
    );
    return true;
  } catch (err) {
    console.warn(`[DB Setting Sync Warning (${key})]:`, err.message);
    return false;
  }
}

async function getSetting(key) {
  if (!pool) return { found: false, value: null };
  const res = await queryStrict(
    'SELECT setting_value, updated_at FROM site_settings WHERE setting_key = $1 LIMIT 1',
    [key]
  );
  if (res && res.rows && res.rows.length > 0) {
    const raw = res.rows[0].setting_value;
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw;
    return { found: true, value, updated_at: res.rows[0].updated_at };
  }
  return { found: false, value: null };
}

async function hydrateFromDatabase() {
  if (!pool) return;
  const mappings = [
    { dbKey: 'platoon_batches', storeKey: 'platoon_batches' },
    { dbKey: 'news_items', storeKey: 'news' },
    { dbKey: 'notice_items', storeKey: 'notices' },
    { dbKey: 'contact_messages', storeKey: 'contact_messages' },
    { dbKey: 'cadet_submissions', storeKey: 'cadet_submissions' },
    { dbKey: 'achievement_submissions', storeKey: 'achievement_submissions' }
  ];

  let hydratedAny = false;
  for (const { dbKey, storeKey } of mappings) {
    try {
      const res = await getSetting(dbKey);
      if (res.found && Array.isArray(res.value)) {
        inMemoryStore[storeKey] = res.value;
        hydratedAny = true;
        console.log(`[DB Store] Hydrated ${storeKey} (${res.value.length} items) from PostgreSQL.`);
      } else {
        await syncSetting(dbKey, inMemoryStore[storeKey] || []);
      }
    } catch (err) {
      console.warn(`[DB Store] Hydration warning for ${dbKey}:`, err.message);
    }
  }

  if (hydratedAny) {
    persistStore();
  }
}

let dataVersion = Date.now();

function bumpDataVersion() {
  dataVersion = Date.now();
  return dataVersion;
}

function getDataVersion() {
  return dataVersion;
}

module.exports = {
  query: async (text, params) => {
    if (pool) {
      try {
        const res = await pool.query(text, params);
        isPostgresAvailable = true;
        return res;
      } catch (err) {
        console.warn('[DB Query Warning]:', err.message);
        // Fall back gracefully if pool fails
      }
    }
    // Return empty result structure compatible with pg
    return { rows: [], rowCount: 0 };
  },
  queryStrict,
  syncSetting,
  getSetting,
  hydrateFromDatabase,
  bumpDataVersion,
  getDataVersion,
  getStore: () => inMemoryStore,
  persistStore,
  isPostgres: () => isPostgresAvailable,
  hasDatabase: () => Boolean(pool),
  checkConnection,
  getPoolConfig
};
