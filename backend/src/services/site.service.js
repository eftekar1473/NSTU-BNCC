/**
 * NSTU BNCC — Persistent Site & Media Settings Service
 * Manages all editable images, headings, leadership rosters, and hero parameters.
 * Provides atomic JSON persistence (backend/data/site_settings.json) and PostgreSQL synchronization.
 */

const fs = require('fs');
const path = require('path');
const db = require('../config/db');

const DATA_DIR = path.resolve(__dirname, '../../data');
const SETTINGS_FILE = path.join(DATA_DIR, 'site_settings.json');

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const defaultSettings = {
  hero: {
    hero_heading: 'NSTU BNCC',
    hero_description: 'Grooming future leaders. Be a cadet for three years , Become gentle for lifetime.',
    primary_cta_label: 'Explore Activities',
    primary_cta_url: 'activities.html',
    secondary_cta_label: 'Join NSTU BNCC',
    secondary_cta_url: 'recruitment.html',
    video_enabled: true,
    video_asset_path: 'assets/media/nstu-bncc-hero.mp4',
    poster_asset_path: 'assets/media/nstu-bncc-hero-poster.webp',
    overlay_preset: 'navy-clear'
  },
  platoons: {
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
  about_leadership: {
    dg_name: 'Brigadier General Abu Sayed Al Masud',
    dg_rank: 'Director General',
    dg_desc: 'BGBMS, PBGMS, ndc, psc • National HQ',
    dg_image: 'assets/About/intro sect/dg.jpeg',
    rc_name: 'Lt. Col. Rasedul Hasan Prince',
    rc_rank: 'Regiment Commander',
    rc_desc: 'psc • Mainamati Regiment (Cumilla)',
    rc_image: 'assets/About/intro sect/Regiment Commander.jpeg',
    ra_name: 'Major Muntasir Arafat',
    ra_rank: 'Regiment Adjutant',
    ra_desc: 'Regiment Adjutant • Mainamati Regiment',
    ra_image: 'assets/About/intro sect/Screenshot 2026-10-17 010747.png'
  },
  about_spirit: {
    relief_tag: 'Humanitarian Operation',
    relief_caption: 'Flood Relief & Emergency Aid Deployment',
    relief_image: 'assets/About/Spirit sect/IMG_20240908_215033_009.jpg',
    parade_tag: 'Regimental Discipline',
    parade_caption: 'Platoon Drill Assembly & Cadet Formation',
    parade_image: 'assets/About/Spirit sect/Screenshot 2026-10-17 010845.png'
  },
  developer: {
    developer_name: 'Eftekar Hossen',
    developer_rank: 'Cadet Sergeant',
    developer_image: 'assets/Developer/developer.png'
  }
};

let cachedSettings = null;

function loadSettingsFromDisk() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const raw = fs.readFileSync(SETTINGS_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        hero: { ...defaultSettings.hero, ...(parsed.hero || {}) },
        platoons: { ...defaultSettings.platoons, ...(parsed.platoons || {}) },
        about_leadership: { ...defaultSettings.about_leadership, ...(parsed.about_leadership || {}) },
        about_spirit: { ...defaultSettings.about_spirit, ...(parsed.about_spirit || {}) },
        developer: { ...defaultSettings.developer, ...(parsed.developer || {}) }
      };
    }
  } catch (err) {
    console.warn('[SiteService] Error reading site_settings.json, using defaults:', err.message);
  }
  return JSON.parse(JSON.stringify(defaultSettings));
}

function saveSettingsToDisk(settings) {
  try {
    const tmpFile = `${SETTINGS_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(settings, null, 2), 'utf-8');
    fs.renameSync(tmpFile, SETTINGS_FILE);
  } catch (err) {
    console.error('[SiteService] Error saving site_settings.json:', err.message);
    try {
      fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf-8');
    } catch (e) {
      console.error('[SiteService Fallback Write Failed]:', e.message);
    }
  }
}

function getSettings() {
  if (!cachedSettings) {
    cachedSettings = loadSettingsFromDisk();
  }
  return cachedSettings;
}

// Sync to PostgreSQL if configured
async function syncToPostgres(key, value) {
  if (!db.hasDatabase()) return false;
  return db.syncSetting(key, value);
}

class SiteService {
  /**
   * Hero & Core Site Settings
   */
  getHeroSettings() {
    const s = getSettings();
    return s.hero;
  }

  async hydrateFromDatabase() {
    if (!db.hasDatabase()) return;
    try {
      const res = await db.queryStrict('SELECT setting_key, setting_value, updated_at FROM site_settings');
      const rows = (res && res.rows) ? res.rows : [];
      const rowMap = new Map();
      for (const row of rows) {
        try {
          const parsed = typeof row.setting_value === 'string' ? JSON.parse(row.setting_value) : row.setting_value;
          rowMap.set(row.setting_key, {
            value: parsed,
            updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : 0
          });
        } catch (e) {
          console.warn(`[SiteService] Failed parsing setting "${row.setting_key}":`, e.message);
        }
      }

      const s = getSettings();
      const applyCanonicalOrLegacy = async (canonicalKey, legacyKey, extractLegacy) => {
        const canonical = rowMap.get(canonicalKey);
        const legacy = legacyKey ? rowMap.get(legacyKey) : null;
        const useLegacy = legacy && (!canonical || legacy.updatedAt > canonical.updatedAt);

        if (useLegacy) {
          const legacyVal = extractLegacy ? extractLegacy(legacy.value) : legacy.value;
          if (legacyVal && typeof legacyVal === 'object') {
            s[canonicalKey] = { ...s[canonicalKey], ...legacyVal };
            await syncToPostgres(canonicalKey, s[canonicalKey]);
            console.log(`[SiteService] Migrated newer legacy setting "${legacyKey}" -> "${canonicalKey}".`);
            return true;
          }
        }

        if (canonical && canonical.value && typeof canonical.value === 'object') {
          s[canonicalKey] = { ...s[canonicalKey], ...canonical.value };
          return true;
        }

        await syncToPostgres(canonicalKey, s[canonicalKey]);
        return false;
      };

      const changed = [
        await applyCanonicalOrLegacy('hero', 'site_settings'),
        await applyCanonicalOrLegacy('platoons', 'platoon_settings'),
        await applyCanonicalOrLegacy('about_leadership', 'about_settings', (v) => v?.leadership),
        await applyCanonicalOrLegacy('about_spirit', 'about_settings', (v) => v?.spirit),
        await applyCanonicalOrLegacy('developer', 'developer_settings')
      ].some(Boolean);

      cachedSettings = s;
      if (changed) {
        saveSettingsToDisk(s);
        try {
          const store = db.getStore();
          if (store) {
            store.site_settings = { ...s.hero };
            store.platoon_settings = { ...s.platoons };
          }
        } catch (e) {}
        console.log('[SiteService] Successfully hydrated site settings from PostgreSQL.');
      }
    } catch (e) {
      console.warn('[SiteService Database Hydration Warning]:', e.message);
    }
  }

  async updateHeroSettings(updates) {
    const s = getSettings();
    const allowed = [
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

    allowed.forEach((key) => {
      if (updates[key] !== undefined) {
        s.hero[key] = updates[key];
      }
    });

    saveSettingsToDisk(s);
    await syncToPostgres('hero', s.hero);

    // Also update in-memory db store for compatibility
    try {
      const store = db.getStore();
      if (store) store.site_settings = { ...s.hero };
    } catch (e) {}

    return s.hero;
  }

  /**
   * Platoon Settings
   */
  getPlatoonSettings() {
    const s = getSettings();
    return s.platoons;
  }

  async updatePlatoonSettings(updates) {
    const s = getSettings();
    const allowed = [
      'badge',
      'title',
      'subtitle',
      'cadets_image',
      'cadets_caption',
      'platoon1_name',
      'platoon1_title',
      'platoon1_image',
      'platoon1_desc',
      'platoon2_name',
      'platoon2_title',
      'platoon2_image',
      'platoon2_desc'
    ];

    allowed.forEach((key) => {
      if (updates[key] !== undefined) {
        s.platoons[key] = String(updates[key]).trim();
      }
    });

    saveSettingsToDisk(s);
    await syncToPostgres('platoons', s.platoons);

    try {
      const store = db.getStore();
      if (store) store.platoon_settings = { ...s.platoons };
    } catch (e) {}

    return s.platoons;
  }

  /**
   * About Page Settings (Leadership Officers & Spirit of BNCC)
   */
  getAboutSettings() {
    const s = getSettings();
    return {
      leadership: s.about_leadership,
      spirit: s.about_spirit
    };
  }

  async updateAboutSettings(updates) {
    const s = getSettings();

    if (updates.leadership && typeof updates.leadership === 'object') {
      const allowedLeaders = [
        'dg_name', 'dg_rank', 'dg_desc', 'dg_image',
        'rc_name', 'rc_rank', 'rc_desc', 'rc_image',
        'ra_name', 'ra_rank', 'ra_desc', 'ra_image'
      ];
      allowedLeaders.forEach((key) => {
        if (updates.leadership[key] !== undefined) {
          s.about_leadership[key] = String(updates.leadership[key]).trim();
        }
      });
    }

    if (updates.spirit && typeof updates.spirit === 'object') {
      const allowedSpirit = [
        'relief_tag', 'relief_caption', 'relief_image',
        'parade_tag', 'parade_caption', 'parade_image'
      ];
      allowedSpirit.forEach((key) => {
        if (updates.spirit[key] !== undefined) {
          s.about_spirit[key] = String(updates.spirit[key]).trim();
        }
      });
    }

    saveSettingsToDisk(s);
    await Promise.all([
      syncToPostgres('about_leadership', s.about_leadership),
      syncToPostgres('about_spirit', s.about_spirit)
    ]);

    return {
      leadership: s.about_leadership,
      spirit: s.about_spirit
    };
  }

  /**
   * Developer Settings
   */
  getDeveloperSettings() {
    const s = getSettings();
    return s.developer;
  }

  async updateDeveloperSettings(updates) {
    const s = getSettings();
    if (updates.developer_name !== undefined) s.developer.developer_name = String(updates.developer_name).trim();
    if (updates.developer_rank !== undefined) s.developer.developer_rank = String(updates.developer_rank).trim();
    if (updates.developer_image !== undefined) s.developer.developer_image = String(updates.developer_image).trim();

    saveSettingsToDisk(s);
    await syncToPostgres('developer', s.developer);
    return s.developer;
  }

  /**
   * Returns all website media & images in a unified dictionary
   */
  getAllEditableMedia() {
    const s = getSettings();
    return {
      hero: s.hero,
      platoons: s.platoons,
      about_leadership: s.about_leadership,
      about_spirit: s.about_spirit,
      developer: s.developer
    };
  }
}

const siteService = new SiteService();

// Write initial settings file if not yet existing
if (!fs.existsSync(SETTINGS_FILE)) {
  saveSettingsToDisk(defaultSettings);
}

module.exports = siteService;
