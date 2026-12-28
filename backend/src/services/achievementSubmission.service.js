/**
 * NSTU BNCC — Achievement Submission Service
 * Handles public cadet/platoon achievement submissions, image URL sanitization,
 * persistent JSON + PostgreSQL sync, and admin approval workflow that publishes
 * approved honors directly to the live Achievements timeline.
 */

const crypto = require('crypto');
const db = require('../config/db');
const achievementService = require('./achievement.service');
const platoonSubmissionService = require('./platoonSubmission.service');

const VALID_CATEGORIES = [
  'Quiz',
  'Football',
  'Badminton',
  'Drill & March-Past',
  'Firing / Marksmanship',
  'Civic Service',
  'Athletics',
  'Leadership',
  'Other'
];

const RANK_SUGGESTIONS = [
  'Cadet Under Officer (CUO)',
  'Cadet Sergeant',
  'Cadet Corporal',
  'Cadet Lance Corporal',
  'Cadet',
  'Platoon Contingent',
  'Sports Squad'
];

function sanitizeText(val, maxLen = 200) {
  if (val === null || val === undefined) return '';
  return String(val).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, maxLen);
}

function sanitizeMultilineText(val, maxLen = 1500) {
  if (val === null || val === undefined) return '';
  return String(val)
    .replace(/\r\n/g, '\n')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function sanitizePhotoUrl(url) {
  const trimmed = sanitizeText(url, 600);
  if (!trimmed) return '';
  if (/^(https?:\/\/|uploads\/|\/uploads\/|assets\/|\/assets\/)/i.test(trimmed)) {
    return trimmed.replace(/^\/(uploads|assets)\//i, '$1/');
  }
  return null;
}

function isValidIsoDate(str) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = new Date(`${str}T00:00:00Z`);
  return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}

function formatDateDisplay(isoDateStr) {
  if (!isoDateStr) return '';
  try {
    const d = new Date(`${isoDateStr}T00:00:00Z`);
    if (isNaN(d.getTime())) return isoDateStr;
    const months = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];
    return `${d.getUTCDate()} ${months[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  } catch (e) {
    return isoDateStr;
  }
}

function ensureStoreArray() {
  const store = db.getStore();
  if (!Array.isArray(store.achievement_submissions)) {
    store.achievement_submissions = [];
  }
  return store.achievement_submissions;
}

async function hydrateFresh() {
  if (!db.hasDatabase()) return;
  const store = db.getStore();
  try {
    const saved = await db.getSetting('achievement_submissions');
    if (saved && saved.found && Array.isArray(saved.value)) {
      store.achievement_submissions = saved.value;
    }
  } catch (err) {
    console.warn('[AchievementSubmission] Fresh DB hydration fallback:', err.message);
  }
}

function getFormConfig() {
  const platoonCfg = platoonSubmissionService.getFormConfig();
  return {
    categories: VALID_CATEGORIES,
    ranks: RANK_SUGGESTIONS,
    existing_camps: achievementService.getCamps().sort(),
    departments: platoonCfg.departments || []
  };
}

async function createSubmission(payload = {}) {
  await hydrateFresh();

  const awardName = sanitizeText(payload.award_name, 140);
  if (!awardName || awardName.length < 2) {
    return { status: 400, error: 'Award Name is required (at least 2 characters).' };
  }

  const awardFor = sanitizeText(payload.award_for, 160);
  if (!awardFor || awardFor.length < 2) {
    return { status: 400, error: 'Award For / Subtitle is required (e.g. FOR TOP QUIZ PERFORMER).' };
  }

  const recipientName = sanitizeText(payload.recipient_name, 140);
  if (!recipientName || recipientName.length < 2) {
    return { status: 400, error: 'Recipient Name is required (at least 2 characters).' };
  }

  const recipientRank = sanitizeText(payload.recipient_rank, 100) || 'Cadet';

  const campName = sanitizeText(payload.camp_name, 160);
  if (!campName || campName.length < 2) {
    return { status: 400, error: 'Camp / Event Name is required.' };
  }

  const dateStr = sanitizeText(payload.date, 20);
  if (!dateStr || !isValidIsoDate(dateStr)) {
    return { status: 400, error: 'Please provide a valid Achievement Date (YYYY-MM-DD).' };
  }

  const rawCategory = sanitizeText(payload.category, 80) || 'Other';
  const category = VALID_CATEGORIES.includes(rawCategory) ? rawCategory : 'Other';

  const awardedBy = sanitizeText(payload.awarded_by, 160);

  const description = sanitizeMultilineText(payload.description, 1500);
  if (!description || description.length < 10) {
    return { status: 400, error: 'Please write a short Description / Citation (at least 10 characters).' };
  }

  const imageUrl = sanitizePhotoUrl(payload.image_url);
  if (imageUrl === null) {
    return { status: 400, error: 'Invalid image URL. Please upload a JPG, PNG, or WebP photo.' };
  }

  // Optional admin-only verification details
  const submitterCadetIdRaw = sanitizeText(payload.submitter_cadet_id, 20).replace(/\s+/g, '');
  let submitterCadetInfo = null;
  if (submitterCadetIdRaw) {
    const parsed = platoonSubmissionService.parseCadetId(submitterCadetIdRaw);
    if (parsed.error) {
      return { status: 400, error: `Submitter Cadet ID: ${parsed.error}` };
    }
    submitterCadetInfo = {
      cadet_id: parsed.cadet_id,
      batch_name: parsed.batch ? `${parsed.batch.name} (${parsed.batch.academicSession})` : '',
      platoon_label: parsed.platoonLabel || ''
    };
  }

  const submission = {
    id: `ACH-SUB-${Date.now()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`,
    status: 'pending',
    award_name: awardName.toUpperCase(),
    award_for: awardFor.toUpperCase(),
    recipient_name: recipientName.toUpperCase(),
    recipient_rank: recipientRank,
    camp_name: campName,
    date: dateStr,
    date_display: formatDateDisplay(dateStr),
    category,
    awarded_by: awardedBy,
    description,
    image_url: imageUrl,
    // Admin-only verification fields (never exposed on public achievements page)
    submitter_cadet_id: submitterCadetInfo ? submitterCadetInfo.cadet_id : '',
    submitter_batch: submitterCadetInfo ? submitterCadetInfo.batch_name : '',
    submitter_platoon: submitterCadetInfo ? submitterCadetInfo.platoon_label : '',
    submitter_student_id: sanitizeText(payload.submitter_student_id, 40),
    submitter_department: sanitizeText(payload.submitter_department, 120),
    submitter_whatsapp: sanitizeText(payload.submitter_whatsapp, 30),
    note: sanitizeText(payload.note, 400),
    admin_note: '',
    approved_achievement_id: null,
    submitted_at: new Date().toISOString(),
    reviewed_at: null,
    reviewed_by: null
  };

  const subs = ensureStoreArray();
  subs.unshift(submission);
  db.persistStore();
  await db.syncSetting('achievement_submissions', subs);

  return { data: submission };
}

async function listSubmissions({ status = 'all' } = {}) {
  await hydrateFresh();
  const subs = ensureStoreArray();

  const counts = {
    pending: 0,
    approved: 0,
    rejected: 0,
    all: subs.length
  };
  subs.forEach(s => {
    if (s.status === 'pending') counts.pending += 1;
    else if (s.status === 'approved') counts.approved += 1;
    else if (s.status === 'rejected') counts.rejected += 1;
  });

  let filtered = [...subs];
  if (status && status !== 'all') {
    filtered = filtered.filter(s => s.status === status);
  }

  filtered.sort((a, b) => new Date(b.submitted_at || 0).getTime() - new Date(a.submitted_at || 0).getTime());

  return { counts, data: filtered };
}

async function approveSubmission(id, overrides = {}, adminEmail = 'admin') {
  await hydrateFresh();
  const store = db.getStore();
  const subs = ensureStoreArray();
  const idx = subs.findIndex(s => s.id === id);

  if (idx === -1) {
    return { status: 404, error: 'Achievement submission not found.' };
  }

  const sub = subs[idx];
  if (sub.status === 'approved') {
    return { status: 400, error: 'This achievement submission has already been approved.' };
  }

  const awardName = sanitizeText(overrides.award_name ?? sub.award_name, 140) || sub.award_name;
  const awardFor = sanitizeText(overrides.award_for ?? sub.award_for, 160);
  const recipientName = sanitizeText(overrides.recipient_name ?? sub.recipient_name, 140) || sub.recipient_name;
  const recipientRank = sanitizeText(overrides.recipient_rank ?? sub.recipient_rank, 100) || 'Cadet';
  const campName = sanitizeText(overrides.camp_name ?? sub.camp_name, 160) || sub.camp_name;
  const dateStr = (overrides.date && isValidIsoDate(sanitizeText(overrides.date, 20)))
    ? sanitizeText(overrides.date, 20)
    : sub.date;
  const rawCategory = sanitizeText(overrides.category ?? sub.category, 80) || 'Other';
  const category = VALID_CATEGORIES.includes(rawCategory) ? rawCategory : 'Other';
  const awardedBy = sanitizeText(overrides.awarded_by ?? sub.awarded_by, 160);
  const description = sanitizeMultilineText(overrides.description ?? sub.description, 1500);
  const pubStatus = overrides.status === 'draft' ? 'draft' : 'published';

  let imageUrl = sub.image_url || '';
  if (overrides.image_url !== undefined) {
    const cleanImg = sanitizePhotoUrl(overrides.image_url);
    if (cleanImg === null) {
      return { status: 400, error: 'Invalid image URL provided during approval.' };
    }
    imageUrl = cleanImg;
  }

  // Publish live achievement via AchievementService
  const created = await achievementService.create({
    award_name: awardName,
    award_for: awardFor,
    recipient_name: recipientName,
    recipient_rank: recipientRank,
    camp_name: campName,
    date: dateStr,
    category,
    awarded_by: awardedBy,
    description,
    image_url: imageUrl,
    status: pubStatus
  });

  // Update submission record
  sub.status = 'approved';
  sub.award_name = awardName.toUpperCase();
  sub.award_for = awardFor.toUpperCase();
  sub.recipient_name = recipientName.toUpperCase();
  sub.recipient_rank = recipientRank;
  sub.camp_name = campName;
  sub.date = dateStr;
  sub.date_display = formatDateDisplay(dateStr);
  sub.category = category;
  sub.awarded_by = awardedBy;
  sub.description = description;
  sub.image_url = imageUrl;
  sub.approved_achievement_id = created.id;
  sub.admin_note = sanitizeText(overrides.admin_note, 400);
  sub.reviewed_at = new Date().toISOString();
  sub.reviewed_by = adminEmail;

  if (Array.isArray(store.audit_logs)) {
    store.audit_logs.push({
      id: store.audit_logs.length + 1,
      actor: adminEmail,
      action: 'APPROVE_ACHIEVEMENT_SUBMISSION',
      entity_type: 'achievement_submissions',
      entity_id: String(sub.id),
      details: `Approved "${sub.award_name}" for ${sub.recipient_name} → Live Achievement #${created.id} (${pubStatus})`,
      created_at: new Date().toISOString()
    });
  }

  db.persistStore();
  await db.syncSetting('achievement_submissions', subs);

  return {
    data: {
      submission: sub,
      achievement: created
    }
  };
}

async function rejectSubmission(id, adminNote = '', adminEmail = 'admin') {
  await hydrateFresh();
  const store = db.getStore();
  const subs = ensureStoreArray();
  const sub = subs.find(s => s.id === id);

  if (!sub) {
    return { status: 404, error: 'Achievement submission not found.' };
  }

  sub.status = 'rejected';
  sub.admin_note = sanitizeText(adminNote, 400);
  sub.reviewed_at = new Date().toISOString();
  sub.reviewed_by = adminEmail;

  if (Array.isArray(store.audit_logs)) {
    store.audit_logs.push({
      id: store.audit_logs.length + 1,
      actor: adminEmail,
      action: 'REJECT_ACHIEVEMENT_SUBMISSION',
      entity_type: 'achievement_submissions',
      entity_id: String(sub.id),
      details: `Rejected achievement submission "${sub.award_name}" (${sub.recipient_name})${sub.admin_note ? `: ${sub.admin_note}` : ''}`,
      created_at: new Date().toISOString()
    });
  }

  db.persistStore();
  await db.syncSetting('achievement_submissions', subs);

  return { data: sub };
}

async function deleteSubmission(id, adminEmail = 'admin') {
  await hydrateFresh();
  const store = db.getStore();
  const subs = ensureStoreArray();
  const idx = subs.findIndex(s => s.id === id);

  if (idx === -1) {
    return { status: 404, error: 'Achievement submission not found.' };
  }

  const [removed] = subs.splice(idx, 1);

  if (Array.isArray(store.audit_logs)) {
    store.audit_logs.push({
      id: store.audit_logs.length + 1,
      actor: adminEmail,
      action: 'DELETE_ACHIEVEMENT_SUBMISSION',
      entity_type: 'achievement_submissions',
      entity_id: String(id),
      details: `Deleted achievement submission "${removed.award_name}" (${removed.recipient_name})`,
      created_at: new Date().toISOString()
    });
  }

  db.persistStore();
  await db.syncSetting('achievement_submissions', subs);

  return { data: removed };
}

module.exports = {
  VALID_CATEGORIES,
  RANK_SUGGESTIONS,
  getFormConfig,
  createSubmission,
  listSubmissions,
  approveSubmission,
  rejectSubmission,
  deleteSubmission
};
