/**
 * NSTU BNCC — Cadet Platoon Roster Submission Service
 * Supports Cadet ID parsing (batch prefix 23..13, platoon code 07/08),
 * 20-cadet-per-platoon structure (1 Sgt + 3 Sections [Cpl + LCpl + 5/4/4 Cadets]),
 * automatic first-come-first-served section & slot assignment,
 * and automatic synchronization into platoon_batches upon admin approval.
 */

const crypto = require('crypto');
const db = require('../config/db');

const VALID_RANKS = ['cuo', 'sgt', 'cpl', 'lcpl', 'cadet'];
const VALID_PLATOONS = ['platoon1', 'platoon2'];
const SECTION_CADET_COUNTS = [4, 4, 4]; // 1 Sgt + 3*(1 Cpl + 1 LCpl) + (4+4+4) = 19 cadets per platoon

const DEFAULT_ROLES = {
  cuo: 'Cadet Under Officer (CUO)',
  sgt: 'Platoon Sergeant',
  cpl: 'Section Commander',
  lcpl: 'Section 2IC',
  cadet: 'Cadet'
};

function getOrdinal(n) {
  const num = Number(n);
  const mod100 = num % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${num}th`;
  switch (num % 10) {
    case 1: return `${num}st`;
    case 2: return `${num}nd`;
    case 3: return `${num}rd`;
    default: return `${num}th`;
  }
}

/**
 * Dynamic Cadet ID prefix -> NSTU Batch & Academic Session formula:
 * prefix 13 -> 8th Batch (2012–2013)
 * prefix 23 -> 18th Batch (2022–2023)
 * prefix 24 -> 19th Batch (2023–2024)
 * prefix 25 -> 20th Batch (2024–2025)
 * prefix 26 -> 21st Batch (2025–2026)
 * prefix 27 -> 22nd Batch (2026–2027)
 * Works automatically for any future 2-digit year prefix >= 13.
 */
function getBatchInfoFromPrefix(prefix) {
  const pStr = String(prefix || '').trim();
  if (!/^\d{2}$/.test(pStr)) return null;
  const p = parseInt(pStr, 10);
  if (p < 13 || p > 99) return null;
  const batchNumber = p - 5;
  const endYear = 2000 + p;
  const startYear = endYear - 1;
  return {
    prefix: pStr,
    batchNumber,
    name: `${getOrdinal(batchNumber)} Batch`,
    academicSession: `${startYear}–${endYear}`,
    id: `batch-${batchNumber}`
  };
}

function getBatchDropdownList() {
  const currentYearShort = new Date().getFullYear() % 100;
  const maxPrefix = Math.max(27, currentYearShort + 1); // At least through 22nd Batch (2026–2027)
  const list = [];
  for (let p = maxPrefix; p >= 13; p--) {
    list.push(getBatchInfoFromPrefix(String(p).padStart(2, '0')));
  }
  return list;
}

const BATCH_PREFIX_MAP = getBatchDropdownList();

const DEPARTMENTS = [
  'Computer Science and Telecommunication Engineering (CSTE)',
  'Fisheries and Marine Science (FIMS)',
  'Pharmacy',
  'Applied Chemistry and Chemical Engineering (ACCE)',
  'Microbiology (MBG)',
  'Applied Mathematics (A. MATH)',
  'English',
  'Food Technology and Nutrition Science (FTNS)',
  'Environmental Science and Disaster Management (ESDM)',
  'Dept. of Business Administration (DBA)',
  'Information and Communication Engineering (ICE)',
  'Economics (ECO)',
  'Biotechnology and Genetic Engineering (BGE)',
  'Agriculture (AG)',
  'Statistics (STAT)',
  'Political Science',
  'Electrical and Electronic Engineering (EEE)',
  'Oceanography (OCN)',
  'Education',
  'Sociology (SOC)',
  'Tourism and Hospitality Management (THM)',
  'Management Information Systems (MIS)',
  'Biochemistry and Molecular Biology (BMB)',
  'ISLM, IIS',
  'Software Engineering, IIT',
  'Bangla (BANG)',
  'Law',
  'Zoology',
  'Educational Administration',
  'Social Work (SW)',
  'Physics',
  'Chemistry',
  'Soil, Water, and Environmental Sciences (SWES)'
];

function sanitizeText(val, maxLen = 160) {
  if (val === null || val === undefined) return '';
  return String(val).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, maxLen);
}

function sanitizePhotoUrl(url) {
  const trimmed = sanitizeText(url, 600);
  if (!trimmed) return '';
  if (/^(https?:\/\/|uploads\/|\/uploads\/|assets\/|\/assets\/)/i.test(trimmed)) {
    return trimmed.replace(/^\/(uploads|assets)\//i, '$1/');
  }
  return null;
}

function normalizeSession(str) {
  return String(str || '').replace(/[\u2013\u2014\s]/g, '-').replace(/-+/g, '-').trim();
}

function isPlaceholderName(name) {
  const clean = String(name || '').trim();
  if (!clean) return true;
  return /^(Cadet Name\s*\d*|Cadet Corporal Name.*|Cadet L\/Cpl Name.*|Cadet Sergeant.*|Cadet Under Officer.*|Empty.*|\(Empty Slot\)|\(New Slot\))$/i.test(clean);
}

/**
 * Parses an 8-digit Cadet ID (e.g. 23060700):
 * - Positions 1 & 2 (index 0-1): Batch year prefix (23 = 18th Batch 2022–2023 ... 13 = 8th Batch 2012–2013)
 * - Positions 5 & 6 (index 4-5): Platoon code (07 = Platoon-01, 08 = Platoon-02)
 */
function parseCadetId(rawId) {
  const cadetId = sanitizeText(rawId, 20).replace(/\s+/g, '');
  if (!/^\d{8}$/.test(cadetId)) {
    return { error: 'Cadet ID must be exactly 8 digits (example: 23060700).' };
  }

  const prefix = cadetId.slice(0, 2);
  const batchInfo = getBatchInfoFromPrefix(prefix);
  if (!batchInfo) {
    return {
      error: `Invalid batch prefix "${prefix}" in Cadet ID. Supported prefixes start from 13 (8th Batch) onwards (e.g. 23=18th, 24=19th, 25=20th, 26=21st, 27=22nd).`
    };
  }

  const platoonCode = cadetId.slice(4, 6);
  let platoon = null;
  let platoonLabel = '';
  if (platoonCode === '07') {
    platoon = 'platoon1';
    platoonLabel = 'Platoon – 01 (Male Cadets)';
  } else if (platoonCode === '08') {
    platoon = 'platoon2';
    platoonLabel = 'Platoon – 02 (Female Cadets)';
  } else {
    return {
      error: `Invalid platoon code "${platoonCode}" at positions 5–6 of Cadet ID. Use 07 for Platoon-01 or 08 for Platoon-02.`
    };
  }

  return {
    cadet_id: cadetId,
    prefix,
    batch: batchInfo,
    platoonCode,
    platoon,
    platoonLabel
  };
}

function buildBatchStructure20(batchId, batchName, academicSession) {
  const offsets = [0, 4, 8];
  const makeSections = () => SECTION_CADET_COUNTS.map((count, idx) => ({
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
    academicSession: academicSession || '',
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

function getBatchSortKey(batch) {
  const sessionMatch = String(batch?.academicSession || '').match(/(20\d{2})/);
  const startYear = sessionMatch ? parseInt(sessionMatch[1], 10) : 0;
  const numMatch = String(batch?.name || batch?.id || '').match(/(\d+)/);
  const batchNum = numMatch ? parseInt(numMatch[1], 10) : 0;
  return { startYear, batchNum };
}

/**
 * Returns display-ready clones of batches where empty/placeholder CUO & Sergeant
 * slots inherit from the most recent earlier batch that has real filled-in leadership.
 * Never mutates the underlying stored platoon_batches array.
 */
function resolveInheritedCommand(batches) {
  if (!Array.isArray(batches) || batches.length === 0) return [];

  const cloned = batches.map(b => ({
    ...b,
    cuo: b.cuo ? { ...b.cuo } : { name: 'Cadet Under Officer Name', role: DEFAULT_ROLES.cuo, photo: '', rank: 'cuo' },
    platoon1: b.platoon1 ? {
      ...b.platoon1,
      sergeant: b.platoon1.sergeant ? { ...b.platoon1.sergeant } : { name: 'Cadet Sergeant Name', role: DEFAULT_ROLES.sgt, photo: '', rank: 'sgt' }
    } : b.platoon1,
    platoon2: b.platoon2 ? {
      ...b.platoon2,
      sergeant: b.platoon2.sergeant ? { ...b.platoon2.sergeant } : { name: 'Cadet Sergeant Name', role: DEFAULT_ROLES.sgt, photo: '', rank: 'sgt' }
    } : b.platoon2
  }));

  // Order chronologically: earliest session year first, then batch number
  const ordered = [...cloned].sort((a, b) => {
    const ka = getBatchSortKey(a);
    const kb = getBatchSortKey(b);
    if (ka.startYear !== kb.startYear) return ka.startYear - kb.startYear;
    return ka.batchNum - kb.batchNum;
  });

  let latestCuo = null;
  let latestP1Sgt = null;
  let latestP2Sgt = null;

  for (const b of ordered) {
    if (b.cuo && !isPlaceholderName(b.cuo.name)) {
      latestCuo = { ...b.cuo, inherited_from: b.name };
    } else if (latestCuo) {
      b.cuo = { ...latestCuo };
    }

    if (b.platoon1?.sergeant && !isPlaceholderName(b.platoon1.sergeant.name)) {
      latestP1Sgt = { ...b.platoon1.sergeant, inherited_from: b.name };
    } else if (latestP1Sgt && b.platoon1) {
      b.platoon1.sergeant = { ...latestP1Sgt };
    }

    if (b.platoon2?.sergeant && !isPlaceholderName(b.platoon2.sergeant.name)) {
      latestP2Sgt = { ...b.platoon2.sergeant, inherited_from: b.name };
    } else if (latestP2Sgt && b.platoon2) {
      b.platoon2.sergeant = { ...latestP2Sgt };
    }
  }

  return cloned;
}

function findMatchingBatch(batches, { batch_id, batchInfo }) {
  if (!Array.isArray(batches)) return null;
  if (batch_id) {
    const byId = batches.find(b => b.id === batch_id);
    if (byId) return byId;
  }
  if (batchInfo) {
    const byMetaId = batches.find(b => b.id === batchInfo.id);
    if (byMetaId) return byMetaId;

    const targetName = batchInfo.name.toLowerCase();
    const byName = batches.find(b => {
      const n = String(b.name || '').trim().toLowerCase();
      return n === targetName || n === `${batchInfo.batchNumber} batch` || n === `${batchInfo.batchNumber}th batch`;
    });
    if (byName) return byName;
  }
  return null;
}

function getSubmissionsArray() {
  const store = db.getStore();
  if (!Array.isArray(store.cadet_submissions)) {
    store.cadet_submissions = [];
  }
  return store.cadet_submissions;
}

function getBatchesArray() {
  const store = db.getStore();
  if (!Array.isArray(store.platoon_batches)) {
    store.platoon_batches = [];
  }
  return store.platoon_batches;
}

async function refreshFromDatabase() {
  if (!db.hasDatabase()) return;
  try {
    const [batchesRes, subsRes] = await Promise.all([
      db.getSetting('platoon_batches'),
      db.getSetting('cadet_submissions')
    ]);
    const store = db.getStore();
    if (batchesRes && batchesRes.found && Array.isArray(batchesRes.value)) {
      store.platoon_batches = batchesRes.value;
    }
    if (subsRes && subsRes.found && Array.isArray(subsRes.value)) {
      store.cadet_submissions = subsRes.value;
    }
  } catch (err) {
    console.warn('[PlatoonSubmissions DB Refresh Warning]:', err.message);
  }
}

function slotKey(platoon, rank, section_number, slot_index) {
  return `${platoon}|${rank}|${section_number ?? ''}|${slot_index ?? ''}`;
}

/**
 * Finds the first available (empty/placeholder) slot for first-come-first-served auto-placement.
 */
function findFirstAvailableSlot(batch, platoon, rank, reservedKeys = new Set()) {
  const batchName = batch ? batch.name : 'Batch';
  const platoonLabel = platoon === 'platoon2' ? 'Platoon 2' : 'Platoon 1';
  const workingBatch = batch || buildBatchStructure20('tmp', batchName, '');

  if (rank === 'cuo') {
    const cur = workingBatch.cuo || { name: '', photo: '' };
    return {
      platoon: 'all',
      rank: 'cuo',
      section_number: null,
      slot_index: null,
      current: cur,
      is_full: false,
      placement_label: `${batchName} → CUO (Top Center)`
    };
  }

  const platoonObj = workingBatch[platoon];
  if (!platoonObj) {
    return { error: `Platoon "${platoon}" not found.` };
  }

  if (rank === 'sgt') {
    const cur = platoonObj.sergeant || { name: '', photo: '' };
    return {
      platoon,
      rank: 'sgt',
      section_number: null,
      slot_index: null,
      current: cur,
      is_full: false,
      placement_label: `${batchName} → ${platoonLabel} → Platoon Sergeant`
    };
  }

  const sections = Array.isArray(platoonObj.sections) ? platoonObj.sections : [];

  if (rank === 'cpl' || rank === 'lcpl') {
    const field = rank === 'cpl' ? 'corporal' : 'lanceCorporal';
    const rankLabel = rank === 'cpl' ? 'Corporal' : 'Lance Corporal';
    for (const sec of sections) {
      const k = slotKey(platoon, rank, sec.number, null);
      const cur = sec[field] || { name: '', photo: '' };
      if (isPlaceholderName(cur.name) && !reservedKeys.has(k)) {
        return {
          platoon,
          rank,
          section_number: sec.number,
          slot_index: null,
          current: cur,
          is_full: false,
          placement_label: `${batchName} → ${platoonLabel} → ${sec.title || `Section-${sec.number}`} → ${rankLabel} (Auto)`
        };
      }
    }
    // All sections filled — default to Section-1 for admin decision
    const firstSec = sections[0] || { number: 1, title: 'Section-1' };
    return {
      platoon,
      rank,
      section_number: firstSec.number,
      slot_index: null,
      current: firstSec[field] || { name: '', photo: '' },
      is_full: true,
      placement_label: `${batchName} → ${platoonLabel} → All ${rankLabel} slots filled (Admin will assign)`
    };
  }

  // rank === 'cadet' — scan Section-1 (5), Section-2 (4), Section-3 (4) in order
  for (const sec of sections) {
    const cadets = Array.isArray(sec.cadets) ? sec.cadets : [];
    for (let i = 0; i < cadets.length; i++) {
      const k = slotKey(platoon, 'cadet', sec.number, i);
      const cur = cadets[i] || { name: '', photo: '' };
      if (isPlaceholderName(cur.name) && !reservedKeys.has(k)) {
        return {
          platoon,
          rank: 'cadet',
          section_number: sec.number,
          slot_index: i,
          current: cur,
          is_full: false,
          placement_label: `${batchName} → ${platoonLabel} → ${sec.title || `Section-${sec.number}`} → Cadet (Slot ${i + 1}, Auto)`
        };
      }
    }
  }

  // All 12 cadet slots (19 total in platoon) are full
  const lastSec = sections[sections.length - 1] || { number: 3, title: 'Section-3', cadets: [] };
  return {
    platoon,
    rank: 'cadet',
    section_number: lastSec.number,
    slot_index: 'new',
    current: { name: '(Platoon Full — 19/19)', role: 'Cadet', photo: '', rank: 'cadet' },
    is_full: true,
    placement_label: `${batchName} → ${platoonLabel} → All 19 slots full (Admin will assign)`
  };
}

function resolveTarget(batch, { platoon, rank, section_number, slot_index }) {
  if (!batch) return { error: 'Selected batch was not found.' };
  if (!VALID_RANKS.includes(rank)) {
    return { error: `Invalid rank "${rank}". Allowed: ${VALID_RANKS.join(', ')}.` };
  }

  if (rank === 'cuo') {
    const current = batch.cuo || { name: '', role: DEFAULT_ROLES.cuo, photo: '', rank: 'cuo' };
    return {
      platoon: 'all',
      rank: 'cuo',
      section_number: null,
      slot_index: null,
      current,
      placement_label: `${batch.name} → CUO (Top Center)`
    };
  }

  if (!VALID_PLATOONS.includes(platoon)) {
    return { error: 'Please select Platoon 1 or Platoon 2.' };
  }

  const platoonObj = batch[platoon];
  if (!platoonObj) {
    return { error: `Platoon "${platoon}" does not exist in ${batch.name}.` };
  }
  const platoonLabel = platoon === 'platoon1' ? 'Platoon 1' : 'Platoon 2';

  if (rank === 'sgt') {
    const current = platoonObj.sergeant || { name: '', role: DEFAULT_ROLES.sgt, photo: '', rank: 'sgt' };
    return {
      platoon,
      rank: 'sgt',
      section_number: null,
      slot_index: null,
      current,
      placement_label: `${batch.name} → ${platoonLabel} → Platoon Sergeant`
    };
  }

  const secNum = parseInt(section_number, 10);
  if (!secNum || Number.isNaN(secNum)) {
    return { error: 'Please select a valid Section.' };
  }

  if (!Array.isArray(platoonObj.sections)) platoonObj.sections = [];
  const section = platoonObj.sections.find(s => Number(s.number) === secNum);
  if (!section) {
    return { error: `Section-${secNum} was not found in ${platoonLabel}.` };
  }
  const sectionLabel = section.title || `Section-${secNum}`;

  if (rank === 'cpl') {
    const current = section.corporal || { name: '', role: DEFAULT_ROLES.cpl, photo: '', rank: 'cpl' };
    return {
      platoon,
      rank: 'cpl',
      section_number: secNum,
      slot_index: null,
      current,
      placement_label: `${batch.name} → ${platoonLabel} → ${sectionLabel} → Corporal`
    };
  }

  if (rank === 'lcpl') {
    const current = section.lanceCorporal || { name: '', role: DEFAULT_ROLES.lcpl, photo: '', rank: 'lcpl' };
    return {
      platoon,
      rank: 'lcpl',
      section_number: secNum,
      slot_index: null,
      current,
      placement_label: `${batch.name} → ${platoonLabel} → ${sectionLabel} → Lance Corporal`
    };
  }

  if (!Array.isArray(section.cadets)) section.cadets = [];
  if (slot_index === 'new' || slot_index === null || slot_index === undefined || slot_index === '') {
    const nextNum = section.cadets.length + 1;
    return {
      platoon,
      rank: 'cadet',
      section_number: secNum,
      slot_index: 'new',
      current: { name: '(New Slot)', role: 'Cadet', photo: '', rank: 'cadet' },
      placement_label: `${batch.name} → ${platoonLabel} → ${sectionLabel} → Cadet (Slot ${nextNum})`
    };
  }

  const parsedIdx = parseInt(slot_index, 10);
  if (Number.isNaN(parsedIdx) || parsedIdx < 0 || parsedIdx > 99) {
    return { error: 'Invalid cadet slot selected.' };
  }

  const existingCadet = section.cadets[parsedIdx] || { name: '(Empty Slot)', role: 'Cadet', photo: '', rank: 'cadet' };
  return {
    platoon,
    rank: 'cadet',
    section_number: secNum,
    slot_index: parsedIdx,
    current: existingCadet,
    placement_label: `${batch.name} → ${platoonLabel} → ${sectionLabel} → Cadet (Slot ${parsedIdx + 1})`
  };
}

function applyToBatch(batch, target, entry, keepExistingPhoto = false) {
  const existingPhoto = (target.current && target.current.photo) ? target.current.photo : '';
  const finalPhoto = entry.photo || (keepExistingPhoto ? existingPhoto : '');
  const updatedMember = {
    name: entry.name,
    role: DEFAULT_ROLES[target.rank] || entry.role || 'Cadet',
    photo: finalPhoto,
    rank: target.rank
  };

  if (target.rank === 'cuo') {
    batch.cuo = updatedMember;
    return updatedMember;
  }

  const platoonObj = batch[target.platoon];
  if (target.rank === 'sgt') {
    platoonObj.sergeant = updatedMember;
    return updatedMember;
  }

  const section = platoonObj.sections.find(s => Number(s.number) === target.section_number);
  if (target.rank === 'cpl') {
    section.corporal = updatedMember;
    return updatedMember;
  }
  if (target.rank === 'lcpl') {
    section.lanceCorporal = updatedMember;
    return updatedMember;
  }

  if (!Array.isArray(section.cadets)) section.cadets = [];
  if (target.slot_index === 'new' || target.slot_index >= section.cadets.length) {
    section.cadets.push(updatedMember);
  } else {
    section.cadets[target.slot_index] = updatedMember;
  }
  return updatedMember;
}

function getFormConfig() {
  return {
    batches: getBatchDropdownList(),
    departments: DEPARTMENTS,
    ranks: Object.entries(DEFAULT_ROLES).map(([value, role]) => ({ value, role })),
    platoon_capacity: 19,
    section_cadet_counts: SECTION_CADET_COUNTS
  };
}

async function createSubmission(payload = {}) {
  await refreshFromDatabase();
  const batches = getBatchesArray();
  const subs = getSubmissionsArray();

  const parsed = parseCadetId(payload.cadet_id);
  if (parsed.error) {
    return { error: parsed.error, status: 400 };
  }

  // Optional batch dropdown cross-check
  if (payload.batch_prefix && sanitizeText(payload.batch_prefix, 10) !== parsed.prefix) {
    const selectedInfo = getBatchInfoFromPrefix(sanitizeText(payload.batch_prefix, 10));
    return {
      error: `Selected batch (${selectedInfo ? selectedInfo.name : payload.batch_prefix}) does not match Cadet ID prefix "${parsed.prefix}" (${parsed.batch.name}).`,
      status: 400
    };
  }

  const rank = sanitizeText(payload.rank, 20).toLowerCase();
  if (!VALID_RANKS.includes(rank)) {
    return { error: 'Please select a valid Rank.', status: 400 };
  }

  const name = sanitizeText(payload.name, 120);
  if (!name || name.length < 2) {
    return { error: 'Please enter your full name (at least 2 characters).', status: 400 };
  }

  const photo = sanitizePhotoUrl(payload.photo);
  if (photo === null) {
    return { error: 'Invalid photo URL provided. Please upload a valid image file.', status: 400 };
  }

  const student_id = sanitizeText(payload.student_id, 40);
  const department = sanitizeText(payload.department, 120);
  const whatsapp = sanitizeText(payload.whatsapp || payload.phone, 30);
  const note = sanitizeText(payload.note, 400);

  // Check for duplicate pending submission with exact same Cadet ID
  const dupPending = subs.find(s => s.status === 'pending' && s.cadet_id === parsed.cadet_id);
  if (dupPending) {
    return {
      error: `A pending submission already exists for Cadet ID ${parsed.cadet_id}. Please wait for admin approval.`,
      status: 409
    };
  }

  const existingBatch = findMatchingBatch(batches, { batchInfo: parsed.batch });
  const targetBatchId = existingBatch ? existingBatch.id : parsed.batch.id;
  const targetBatchName = existingBatch ? existingBatch.name : parsed.batch.name;
  const previewBatch = existingBatch || buildBatchStructure20(parsed.batch.id, parsed.batch.name, parsed.batch.academicSession);

  // Reserve slots already queued by earlier pending submissions for the same batch & platoon
  const reservedKeys = new Set();
  for (const s of subs) {
    if (s.status === 'pending' && s.batch_id === targetBatchId && s.rank === rank) {
      if (rank === 'cuo' || s.platoon === parsed.platoon) {
        reservedKeys.add(slotKey(s.platoon, s.rank, s.section_number, s.slot_index));
      }
    }
  }

  const target = findFirstAvailableSlot(previewBatch, parsed.platoon, rank, reservedKeys);
  if (target.error) {
    return { error: target.error, status: 400 };
  }

  const id = `sub-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
  const submission = {
    id,
    status: 'pending',
    cadet_id: parsed.cadet_id,
    batch_prefix: parsed.prefix,
    batch_id: targetBatchId,
    batch_name: targetBatchName,
    academic_session: parsed.batch.academicSession,
    platoon: target.platoon,
    platoon_code: parsed.platoonCode,
    rank: target.rank,
    section_number: target.section_number,
    slot_index: target.slot_index,
    auto_assigned: true,
    placement_label: target.placement_label,
    name,
    role: DEFAULT_ROLES[target.rank] || 'Cadet',
    photo,
    student_id,
    department,
    whatsapp,
    phone: whatsapp,
    note,
    current_slot_name: target.current?.name || '',
    current_slot_photo: target.current?.photo || '',
    admin_note: '',
    submitted_at: new Date().toISOString(),
    reviewed_at: null,
    reviewed_by: null
  };

  subs.unshift(submission);
  db.persistStore();
  await db.syncSetting('cadet_submissions', subs);

  return { data: submission };
}

async function listSubmissions({ status, batch_id } = {}) {
  await refreshFromDatabase();
  const subs = getSubmissionsArray();

  const counts = {
    total: subs.length,
    pending: subs.filter(s => s.status === 'pending').length,
    approved: subs.filter(s => s.status === 'approved').length,
    rejected: subs.filter(s => s.status === 'rejected').length
  };

  let filtered = subs;
  if (status && status !== 'all') {
    filtered = filtered.filter(s => s.status === status);
  }
  if (batch_id) {
    filtered = filtered.filter(s => s.batch_id === batch_id);
  }

  // Sort pending FIFO (oldest first) so admin sees first-come-first-served order clearly
  if (status === 'pending') {
    filtered = [...filtered].sort((a, b) => new Date(a.submitted_at) - new Date(b.submitted_at));
  }

  return { data: filtered, counts };
}

async function approveSubmission(id, overrides = {}, reviewerEmail = 'admin') {
  await refreshFromDatabase();
  const subs = getSubmissionsArray();
  const sub = subs.find(s => s.id === id);
  if (!sub) {
    return { error: 'Submission not found.', status: 404 };
  }
  if (sub.status === 'approved') {
    return { error: 'This submission has already been approved.', status: 409 };
  }

  const rank = sanitizeText(overrides.rank || sub.rank, 20).toLowerCase();
  const platoon = rank === 'cuo' ? 'all' : sanitizeText(overrides.platoon || sub.platoon, 20).toLowerCase();
  const name = sanitizeText(overrides.name !== undefined ? overrides.name : sub.name, 120);
  const rawPhoto = overrides.photo !== undefined ? overrides.photo : sub.photo;
  const photo = sanitizePhotoUrl(rawPhoto);
  const keepExistingPhoto = overrides.keep_existing_photo !== false;
  const admin_note = sanitizeText(overrides.admin_note, 400);
  const autoAssign = overrides.auto_assign === true || (overrides.section_number === undefined && overrides.slot_index === undefined);

  if (!name || name.length < 2) {
    return { error: 'Cadet name must be at least 2 characters.', status: 400 };
  }
  if (photo === null) {
    return { error: 'Invalid photo URL.', status: 400 };
  }

  const batches = getBatchesArray();
  const requestedBatchId = overrides.batch_id || sub.batch_id;
  const reqNumMatch = String(requestedBatchId || '').match(/^batch-(\d+)$/);
  const batchInfo = getBatchInfoFromPrefix(sub.batch_prefix) ||
    (reqNumMatch ? getBatchInfoFromPrefix(String(parseInt(reqNumMatch[1], 10) + 5).padStart(2, '0')) : null);
  let batch = findMatchingBatch(batches, {
    batch_id: requestedBatchId,
    batchInfo
  });

  // Auto-create the batch with 20-cadet-per-platoon structure if it doesn't exist yet
  if (!batch) {
    if (batchInfo) {
      batch = buildBatchStructure20(batchInfo.id, batchInfo.name, batchInfo.academicSession);
      batches.push(batch);
    } else {
      return { error: `Batch "${overrides.batch_id || sub.batch_id}" not found.`, status: 404 };
    }
  }

  let target;
  if (autoAssign) {
    target = findFirstAvailableSlot(batch, platoon, rank, new Set());
  } else {
    target = resolveTarget(batch, {
      platoon,
      rank,
      section_number: overrides.section_number !== undefined ? overrides.section_number : sub.section_number,
      slot_index: overrides.slot_index !== undefined ? overrides.slot_index : sub.slot_index
    });
  }
  if (target.error) {
    return { error: target.error, status: 400 };
  }

  const updatedMember = applyToBatch(batch, target, { name, role: DEFAULT_ROLES[rank], photo }, keepExistingPhoto);

  sub.status = 'approved';
  sub.batch_id = batch.id;
  sub.batch_name = batch.name;
  sub.platoon = target.platoon;
  sub.rank = target.rank;
  sub.section_number = target.section_number;
  sub.slot_index = target.slot_index;
  sub.placement_label = target.placement_label;
  sub.name = updatedMember.name;
  sub.role = updatedMember.role;
  sub.photo = updatedMember.photo;
  sub.admin_note = admin_note;
  sub.reviewed_at = new Date().toISOString();
  sub.reviewed_by = reviewerEmail;

  const store = db.getStore();
  if (Array.isArray(store.audit_logs)) {
    store.audit_logs.push({
      id: store.audit_logs.length + 1,
      actor: reviewerEmail,
      action: 'APPROVE_CADET_SUBMISSION',
      entity_type: 'platoon_batches',
      entity_id: sub.id,
      details: `Approved "${updatedMember.name}" (Cadet ID: ${sub.cadet_id || 'N/A'}) into ${target.placement_label}`,
      created_at: new Date().toISOString()
    });
  }

  db.persistStore();
  await Promise.all([
    db.syncSetting('platoon_batches', store.platoon_batches),
    db.syncSetting('cadet_submissions', store.cadet_submissions)
  ]);

  return { data: { submission: sub, batch, updated_member: updatedMember } };
}

async function rejectSubmission(id, adminNote = '', reviewerEmail = 'admin') {
  await refreshFromDatabase();
  const subs = getSubmissionsArray();
  const sub = subs.find(s => s.id === id);
  if (!sub) {
    return { error: 'Submission not found.', status: 404 };
  }
  if (sub.status === 'approved') {
    return { error: 'Cannot reject an already approved submission.', status: 409 };
  }

  sub.status = 'rejected';
  sub.admin_note = sanitizeText(adminNote, 400);
  sub.reviewed_at = new Date().toISOString();
  sub.reviewed_by = reviewerEmail;

  const store = db.getStore();
  if (Array.isArray(store.audit_logs)) {
    store.audit_logs.push({
      id: store.audit_logs.length + 1,
      actor: reviewerEmail,
      action: 'REJECT_CADET_SUBMISSION',
      entity_type: 'cadet_submissions',
      entity_id: sub.id,
      details: `Rejected submission for "${sub.name}" (${sub.placement_label})${sub.admin_note ? ` — ${sub.admin_note}` : ''}`,
      created_at: new Date().toISOString()
    });
  }

  db.persistStore();
  await db.syncSetting('cadet_submissions', store.cadet_submissions);

  return { data: sub };
}

async function deleteSubmission(id, reviewerEmail = 'admin') {
  await refreshFromDatabase();
  const subs = getSubmissionsArray();
  const idx = subs.findIndex(s => s.id === id);
  if (idx === -1) {
    return { error: 'Submission not found.', status: 404 };
  }

  const removed = subs.splice(idx, 1)[0];
  const store = db.getStore();
  if (Array.isArray(store.audit_logs)) {
    store.audit_logs.push({
      id: store.audit_logs.length + 1,
      actor: reviewerEmail,
      action: 'DELETE_CADET_SUBMISSION',
      entity_type: 'cadet_submissions',
      entity_id: removed.id,
      details: `Deleted submission for "${removed.name}"`,
      created_at: new Date().toISOString()
    });
  }

  db.persistStore();
  await db.syncSetting('cadet_submissions', store.cadet_submissions);

  return { data: removed };
}

module.exports = {
  VALID_RANKS,
  VALID_PLATOONS,
  DEFAULT_ROLES,
  BATCH_PREFIX_MAP,
  DEPARTMENTS,
  SECTION_CADET_COUNTS,
  getOrdinal,
  getBatchInfoFromPrefix,
  getBatchDropdownList,
  resolveInheritedCommand,
  parseCadetId,
  buildBatchStructure20,
  findFirstAvailableSlot,
  getFormConfig,
  createSubmission,
  listSubmissions,
  approveSubmission,
  rejectSubmission,
  deleteSubmission,
  refreshFromDatabase
};
