/**
 * NSTU BNCC — Cadet Roster Update Submission Form Controller
 * Supports Cadet ID auto-parsing (batch prefix 23..13, platoon code 07/08),
 * 33 NSTU departments dropdown, rank-locked role subtitle, and uniform photo upload.
 */
(function () {
  'use strict';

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

  function buildDefaultBatches() {
    const currentYearShort = new Date().getFullYear() % 100;
    const maxPrefix = Math.max(27, currentYearShort + 1);
    const list = [];
    for (let p = maxPrefix; p >= 13; p--) {
      list.push(getBatchInfoFromPrefix(String(p).padStart(2, '0')));
    }
    return list;
  }

  let BATCH_PREFIX_MAP = buildDefaultBatches();

  let DEPARTMENTS = [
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

  const els = {};

  function getApiBases() {
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || !window.location.hostname;
    return isLocal
      ? ['', 'http://localhost:5000']
      : ['', 'https://nstu-bncc-backend.onrender.com'];
  }

  function resolvePhotoUrl(photo) {
    if (!photo || !photo.trim()) return '';
    const trimmed = photo.trim();
    if (/^(https?:\/\/|data:|blob:)/i.test(trimmed)) return trimmed;
    const clean = trimmed.startsWith('/') ? trimmed.slice(1) : trimmed;
    if (clean.startsWith('assets/')) return clean;
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || !window.location.hostname;
    return isLocal ? clean : `https://nstu-bncc-backend.onrender.com/${clean}`;
  }

  async function apiFetch(path, options = {}) {
    const bases = getApiBases();
    let lastError = null;
    for (const base of bases) {
      try {
        const res = await fetch(`${base}${path}`, options);
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const json = await res.json();
          return { res, json };
        }
        if (res.status === 404 || res.status === 405 || !base) {
          continue;
        }
        throw new Error('Unexpected server response. Please try again.');
      } catch (err) {
        lastError = err;
      }
    }
    throw lastError || new Error('Could not reach the server. Please check your connection and try again.');
  }

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function showAlert(message, type = 'error') {
    if (!els.alert) return;
    els.alert.className = `cf-alert is-visible cf-alert--${type}`;
    els.alert.textContent = message;
    els.alert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function clearAlert() {
    if (!els.alert) return;
    els.alert.className = 'cf-alert';
    els.alert.textContent = '';
  }

  function populateDropdowns() {
    const prevBatch = els.batchSelect.value;
    els.batchSelect.innerHTML = '<option value="">Select Batch (Latest – 8th)</option>' +
      BATCH_PREFIX_MAP.map(b =>
        `<option value="${escapeHtml(b.prefix)}">${escapeHtml(b.name)} (${escapeHtml(b.academicSession)}) — ID starts with ${escapeHtml(b.prefix)}</option>`
      ).join('');
    if (prevBatch) els.batchSelect.value = prevBatch;

    const prevDept = els.department.value;
    els.department.innerHTML = '<option value="">Select Department</option>' +
      DEPARTMENTS.map((dept, i) =>
        `<option value="${escapeHtml(dept)}">${i + 1}. ${escapeHtml(dept)}</option>`
      ).join('');
    if (prevDept) els.department.value = prevDept;
  }

  function parseCadetIdClient(raw) {
    const clean = String(raw || '').replace(/\D/g, '').slice(0, 8);
    if (!clean) return { empty: true, clean };
    if (clean.length < 2) return { incomplete: true, clean };

    const prefix = clean.slice(0, 2);
    const batch = BATCH_PREFIX_MAP.find(b => b.prefix === prefix) || getBatchInfoFromPrefix(prefix);

    if (!batch) {
      return {
        clean,
        error: `Batch prefix "${prefix}" is not valid. Supported: 13 (8th Batch) onwards (e.g. 23=18th, 24=19th, 25=20th, 26=21st, 27=22nd).`
      };
    }

    if (clean.length < 6) {
      return { clean, batch, incomplete: true };
    }

    const platoonCode = clean.slice(4, 6);
    if (platoonCode !== '07' && platoonCode !== '08') {
      return {
        clean,
        batch,
        error: `Digits 5–6 ("${platoonCode}") must be 07 (Platoon-01) or 08 (Platoon-02).`
      };
    }

    const platoonLabel = platoonCode === '07' ? 'Platoon – 01 (Male)' : 'Platoon – 02 (Female)';
    if (clean.length < 8) {
      return { clean, batch, platoonCode, platoonLabel, incomplete: true };
    }

    return { clean, batch, platoonCode, platoonLabel, valid: true };
  }

  function updateUI() {
    // Strip non-digits in Cadet ID input
    const parsed = parseCadetIdClient(els.cadetId.value);
    if (els.cadetId.value !== parsed.clean) {
      els.cadetId.value = parsed.clean;
    }

    // Auto-select Batch dropdown when prefix matches (or dynamically append future batch)
    if (parsed.batch) {
      if (!Array.from(els.batchSelect.options).some(o => o.value === parsed.batch.prefix)) {
        const opt = document.createElement('option');
        opt.value = parsed.batch.prefix;
        opt.textContent = `${parsed.batch.name} (${parsed.batch.academicSession}) — ID starts with ${parsed.batch.prefix}`;
        els.batchSelect.insertBefore(opt, els.batchSelect.options[1] || null);
      }
      els.batchSelect.value = parsed.batch.prefix;
    }

    const rank = els.rank.value;
    const roleLabel = DEFAULT_ROLES[rank] || 'Cadet';
    els.role.value = roleLabel;

    // Detection banner
    if (parsed.empty) {
      els.detectBanner.className = 'cf-detect-banner';
      els.detectChips.innerHTML = '';
    } else if (parsed.error) {
      els.detectBanner.className = 'cf-detect-banner is-error';
      els.detectChips.innerHTML = `<span class="cf-chip" style="border-color: #f87171; color: #fecaca;">⚠ ${escapeHtml(parsed.error)}</span>`;
    } else if (parsed.incomplete) {
      els.detectBanner.className = 'cf-detect-banner';
      const chips = [];
      if (parsed.batch) chips.push(`<span class="cf-chip">🎓 ${escapeHtml(parsed.batch.name)} (${escapeHtml(parsed.batch.academicSession)})</span>`);
      if (parsed.platoonLabel) chips.push(`<span class="cf-chip">🪖 ${escapeHtml(parsed.platoonLabel)}</span>`);
      chips.push(`<span class="cf-chip" style="color: #cbd5e1; border-color: rgba(148,163,184,0.4);">${parsed.clean.length}/8 digits entered</span>`);
      els.detectChips.innerHTML = chips.join('');
    } else if (parsed.valid) {
      els.detectBanner.className = 'cf-detect-banner is-valid';
      els.detectChips.innerHTML = [
        `<span class="cf-chip">✓ ${escapeHtml(parsed.batch.name)} (${escapeHtml(parsed.batch.academicSession)})</span>`,
        `<span class="cf-chip">🪖 ${escapeHtml(parsed.platoonLabel)}</span>`,
        `<span class="cf-chip">⭐ ${escapeHtml(roleLabel)}</span>`
      ].join('');
    }

    // Placement summary in preview
    if (parsed.valid) {
      if (rank === 'cuo') {
        els.previewPlacement.textContent = `${parsed.batch.name} → CUO`;
      } else if (rank === 'sgt') {
        els.previewPlacement.textContent = `${parsed.batch.name} → ${parsed.platoonLabel} → Sergeant`;
      } else {
        els.previewPlacement.textContent = `${parsed.batch.name} → ${parsed.platoonLabel} → Auto-assigned Section & Slot`;
      }
    } else if (parsed.batch) {
      els.previewPlacement.textContent = `${parsed.batch.name} • Complete your 8-digit Cadet ID`;
    } else {
      els.previewPlacement.textContent = 'Enter Cadet ID to preview';
    }

    // Live Card Preview
    els.previewCard.className = `cadet-slot-card cadet-slot-card--${rank}`;
    els.previewRankSvg.src = `assets/platoons/rank-${rank}.svg`;
    els.previewName.textContent = els.name.value.trim() || 'Your Full Name';
    els.previewRole.textContent = roleLabel;

    const photoUrl = resolvePhotoUrl(els.photoUrl.value);
    if (photoUrl) {
      els.previewImg.src = photoUrl;
      els.previewImg.style.display = 'block';
      els.previewPlaceholder.style.display = 'none';
    } else {
      els.previewImg.style.display = 'none';
      els.previewPlaceholder.style.display = 'flex';
    }
  }

  async function loadFormConfig() {
    populateDropdowns();
    updateUI();
    try {
      const { res, json } = await apiFetch('/api/v1/platoons/form-config');
      if (res.ok && json.success && json.data) {
        if (Array.isArray(json.data.batches) && json.data.batches.length > 0) {
          BATCH_PREFIX_MAP = json.data.batches;
        }
        if (Array.isArray(json.data.departments) && json.data.departments.length > 0) {
          DEPARTMENTS = json.data.departments;
        }
        populateDropdowns();
        updateUI();
      }
    } catch (_) {
      // Built-in fallback constants already loaded
    }
  }

  async function handlePhotoUpload(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      els.uploadStatus.className = 'cf-upload-status is-error';
      els.uploadStatus.textContent = 'Only JPG, PNG, or WebP images are allowed.';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      els.uploadStatus.className = 'cf-upload-status is-error';
      els.uploadStatus.textContent = 'Image is too large (max 5 MB). Please choose a smaller file.';
      return;
    }

    els.uploadStatus.className = 'cf-upload-status';
    els.uploadStatus.textContent = 'Uploading portrait photo...';
    els.submitBtn.disabled = true;

    const formData = new FormData();
    formData.append('photo', file);

    try {
      const { res, json } = await apiFetch('/api/v1/platoons/submissions/upload', {
        method: 'POST',
        body: formData
      });
      if (res.ok && json.success && json.data?.url) {
        els.photoUrl.value = json.data.url;
        els.uploadStatus.className = 'cf-upload-status is-success';
        els.uploadStatus.textContent = `Uploaded: ${file.name}`;
        els.clearPhotoBtn.style.display = 'inline-flex';
        updateUI();
      } else {
        els.uploadStatus.className = 'cf-upload-status is-error';
        els.uploadStatus.textContent = json?.error?.message || 'Upload failed. Please try again.';
      }
    } catch (err) {
      els.uploadStatus.className = 'cf-upload-status is-error';
      els.uploadStatus.textContent = err.message || 'Upload network error. Please try again.';
    } finally {
      els.submitBtn.disabled = false;
    }
  }

  function clearPhoto() {
    els.photoUrl.value = '';
    els.photoFile.value = '';
    els.uploadStatus.className = 'cf-upload-status';
    els.uploadStatus.textContent = 'JPG, PNG, or WebP (max 5 MB).';
    els.clearPhotoBtn.style.display = 'none';
    updateUI();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    clearAlert();

    const parsed = parseCadetIdClient(els.cadetId.value);
    if (!parsed.valid) {
      showAlert(parsed.error || 'Please enter a valid 8-digit Cadet ID (e.g. 23060700).');
      els.cadetId.focus();
      return;
    }

    if (els.batchSelect.value && els.batchSelect.value !== parsed.batch.prefix) {
      showAlert(`Selected Batch does not match Cadet ID prefix "${parsed.batch.prefix}" (${parsed.batch.name}).`);
      els.batchSelect.focus();
      return;
    }

    const name = els.name.value.trim();
    if (!name || name.length < 2) {
      showAlert('Please enter your full name (at least 2 characters).');
      els.name.focus();
      return;
    }

    const payload = {
      cadet_id: parsed.clean,
      batch_prefix: parsed.batch.prefix,
      rank: els.rank.value,
      name,
      photo: els.photoUrl.value.trim(),
      student_id: els.studentId.value.trim(),
      department: els.department.value.trim(),
      whatsapp: els.whatsapp.value.trim(),
      note: els.note.value.trim()
    };

    els.submitBtn.disabled = true;
    els.submitBtn.textContent = 'Submitting...';

    try {
      const { res, json } = await apiFetch('/api/v1/platoons/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok && json.success) {
        els.form.style.display = 'none';
        els.successCard.classList.add('is-visible');
        els.successRef.textContent = `REF: ${json.data?.id || 'SUBMITTED'} • ID: ${parsed.clean}`;
        els.successMessage.textContent = `Thank you, ${name}! Your request for ${json.data?.placement_label || `${parsed.batch.name} → ${parsed.platoonLabel}`} is pending admin approval. Section and slot will update automatically once approved.`;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        showAlert(json?.error?.message || 'Submission failed. Please check your details and try again.');
      }
    } catch (err) {
      showAlert(err.message || 'Network error. Please try again.');
    } finally {
      els.submitBtn.disabled = false;
      els.submitBtn.textContent = 'Submit for Approval';
    }
  }

  function resetFormForAnother() {
    els.form.reset();
    clearPhoto();
    clearAlert();
    els.successCard.classList.remove('is-visible');
    els.form.style.display = 'block';
    updateUI();
  }

  function init() {
    els.form = document.getElementById('cadetSubmissionForm');
    if (!els.form) return;

    els.alert = document.getElementById('formAlert');
    els.cadetId = document.getElementById('cfCadetId');
    els.batchSelect = document.getElementById('cfBatchSelect');
    els.rank = document.getElementById('cfRank');
    els.detectBanner = document.getElementById('cfDetectBanner');
    els.detectChips = document.getElementById('cfDetectChips');
    els.name = document.getElementById('cfName');
    els.role = document.getElementById('cfRole');
    els.photoFile = document.getElementById('cfPhotoFile');
    els.photoUrl = document.getElementById('cfPhotoUrl');
    els.uploadStatus = document.getElementById('cfUploadStatus');
    els.clearPhotoBtn = document.getElementById('cfClearPhotoBtn');
    els.studentId = document.getElementById('cfStudentId');
    els.department = document.getElementById('cfDepartment');
    els.whatsapp = document.getElementById('cfWhatsapp');
    els.note = document.getElementById('cfNote');
    els.submitBtn = document.getElementById('cfSubmitBtn');

    els.successCard = document.getElementById('cfSuccessCard');
    els.successMessage = document.getElementById('cfSuccessMessage');
    els.successRef = document.getElementById('cfSuccessRef');
    els.submitAnotherBtn = document.getElementById('cfSubmitAnotherBtn');

    els.previewCard = document.getElementById('previewCard');
    els.previewPlacement = document.getElementById('previewPlacement');
    els.previewImg = document.getElementById('previewImg');
    els.previewPlaceholder = document.getElementById('previewPlaceholder');
    els.previewRankSvg = document.getElementById('previewRankSvg');
    els.previewName = document.getElementById('previewName');
    els.previewRole = document.getElementById('previewRole');

    els.cadetId.addEventListener('input', updateUI);
    els.batchSelect.addEventListener('change', () => {
      // If user picks a batch dropdown before typing Cadet ID, prefill first 2 digits for convenience
      const prefix = els.batchSelect.value;
      if (prefix && els.cadetId.value.length < 2) {
        els.cadetId.value = prefix;
      } else if (prefix && els.cadetId.value.length >= 2 && els.cadetId.value.slice(0, 2) !== prefix) {
        els.cadetId.value = prefix + els.cadetId.value.slice(2);
      }
      updateUI();
    });
    els.rank.addEventListener('change', updateUI);
    els.name.addEventListener('input', updateUI);
    els.photoFile.addEventListener('change', handlePhotoUpload);
    els.clearPhotoBtn.addEventListener('click', clearPhoto);
    els.form.addEventListener('submit', handleSubmit);
    els.submitAnotherBtn.addEventListener('click', resetFormForAnother);

    loadFormConfig();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
