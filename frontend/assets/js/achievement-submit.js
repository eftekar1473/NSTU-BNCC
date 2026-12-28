/**
 * NSTU BNCC — Public Achievement Submission Form Controller
 * Mirrors platoon-update.js patterns: resilient multi-base API fetch,
 * image upload to Cloudinary/local fallback, optional Cadet ID auto-detection,
 * department & camp suggestions, and live official achievement card preview.
 */
(function () {
  'use strict';

  const DEFAULT_CATEGORIES = [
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
    if (!photo || !photo.trim()) return 'assets/images/bncc.png';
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

  function parseCadetIdClient(raw) {
    const clean = String(raw || '').replace(/\D/g, '').slice(0, 8);
    if (!clean) return { empty: true, clean };
    if (clean.length < 2) return { incomplete: true, clean };

    const p = parseInt(clean.slice(0, 2), 10);
    if (isNaN(p) || p < 13 || p > 99) {
      return { clean, error: `Invalid batch prefix "${clean.slice(0, 2)}" (supported: 13+).` };
    }
    const batchNumber = p - 5;
    const batchLabel = `${getOrdinal(batchNumber)} Batch (${2000 + p - 1}–${2000 + p})`;

    if (clean.length < 6) return { clean, batchLabel, incomplete: true };

    const platoonCode = clean.slice(4, 6);
    if (platoonCode !== '07' && platoonCode !== '08') {
      return { clean, batchLabel, error: `Digits 5–6 ("${platoonCode}") must be 07 (P1) or 08 (P2).` };
    }
    const platoonLabel = platoonCode === '07' ? 'Platoon – 01' : 'Platoon – 02';
    if (clean.length < 8) return { clean, batchLabel, platoonLabel, incomplete: true };

    return { clean, batchLabel, platoonLabel, valid: true };
  }

  function formatDateDisplay(isoDateStr) {
    if (!isoDateStr) return 'Achievement Date';
    try {
      const d = new Date(`${isoDateStr}T00:00:00`);
      if (isNaN(d.getTime())) return isoDateStr;
      const months = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
    } catch (_) {
      return isoDateStr;
    }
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

  function populateDropdowns(config) {
    if (config && Array.isArray(config.categories) && config.categories.length > 0) {
      const prevCat = els.category.value;
      els.category.innerHTML = config.categories
        .map(cat => `<option value="${escapeHtml(cat)}">${escapeHtml(cat)}</option>`)
        .join('');
      if (prevCat && config.categories.includes(prevCat)) {
        els.category.value = prevCat;
      }
    }

    if (config && Array.isArray(config.existing_camps) && els.campsList) {
      els.campsList.innerHTML = config.existing_camps
        .map(c => `<option value="${escapeHtml(c)}"></option>`)
        .join('');
    }

    if (config && Array.isArray(config.ranks) && els.ranksList) {
      els.ranksList.innerHTML = config.ranks
        .map(r => `<option value="${escapeHtml(r)}"></option>`)
        .join('');
    }

    if (config && Array.isArray(config.departments) && config.departments.length > 0) {
      DEPARTMENTS = config.departments;
    }

    const prevDept = els.department.value;
    els.department.innerHTML = '<option value="">Select Department</option>' +
      DEPARTMENTS.map((dept, i) =>
        `<option value="${escapeHtml(dept)}">${i + 1}. ${escapeHtml(dept)}</option>`
      ).join('');
    if (prevDept) els.department.value = prevDept;
  }

  function updateCadetIdChips() {
    const parsed = parseCadetIdClient(els.cadetId.value);
    if (els.cadetId.value !== parsed.clean) {
      els.cadetId.value = parsed.clean;
    }
    if (parsed.empty) {
      els.detectChips.innerHTML = '';
    } else if (parsed.error) {
      els.detectChips.innerHTML = `<span class="cf-chip cf-chip--error">⚠ ${escapeHtml(parsed.error)}</span>`;
    } else {
      const chips = [];
      if (parsed.batchLabel) chips.push(`<span class="cf-chip">🎓 ${escapeHtml(parsed.batchLabel)}</span>`);
      if (parsed.platoonLabel) chips.push(`<span class="cf-chip">🪖 ${escapeHtml(parsed.platoonLabel)}</span>`);
      if (parsed.incomplete) chips.push(`<span class="cf-chip">${parsed.clean.length}/8 digits</span>`);
      els.detectChips.innerHTML = chips.join('');
    }
  }

  function updateLivePreview() {
    if (!els.preview) return;

    const awardName = (els.awardName.value.trim() || 'MILITARY COIN').toUpperCase();
    const awardFor = (els.awardFor.value.trim() || 'FOR TOP QUIZ PERFORMER').toUpperCase();
    const recipientName = (els.recipientName.value.trim() || 'RECIPIENT NAME').toUpperCase();
    const recipientRank = els.recipientRank.value.trim() || 'Cadet';
    const campName = els.campName.value.trim() || 'Central Camping – 2026';
    const dateDisplay = formatDateDisplay(els.date.value);
    const category = els.category.value || 'Quiz';
    const awardedBy = els.awardedBy.value.trim();
    const description = els.description.value.trim() ||
      'Your achievement citation will appear here with key award, camp, and dignitary terms highlighted in gold.';
    const photoUrl = resolvePhotoUrl(els.photoUrl.value);

    let formattedDesc = escapeHtml(description);
    [awardName, campName, awardedBy].filter(t => t && t.length > 2)
      .sort((a, b) => b.length - a.length)
      .forEach(term => {
        const escapedTerm = escapeHtml(term);
        const regex = new RegExp(`(${escapedTerm.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
        formattedDesc = formattedDesc.replace(regex, '<strong class="highlight-gold">$1</strong>');
      });

    els.preview.innerHTML = `
      <article class="bncc-card">
        <div class="bncc-card__bg-troops" aria-hidden="true"></div>
        <div class="bncc-card__tactical-accent" aria-hidden="true"></div>
        <div class="bncc-card__inner">
          <div class="bncc-card__left">
            <div class="bncc-card__photo-frame">
              <img src="${escapeHtml(photoUrl)}" alt="Achievement preview" class="bncc-card__photo" onerror="this.onerror=null; this.src='assets/images/bncc.png';">
            </div>
            <div class="bncc-card__cadet-box">
              <div class="bncc-card__cadet-avatar" aria-hidden="true">
                <svg viewBox="0 0 64 64">
                  <path d="M14 22 C14 14 30 10 46 14 C54 16 56 22 52 26 C46 30 24 28 14 22 Z"/>
                  <ellipse cx="28" cy="18" rx="16" ry="6" transform="rotate(-6 28 18)"/>
                  <circle cx="25" cy="21" r="2.5" fill="#ca8a04"/>
                  <path d="M22 24 C22 22 42 22 42 24 C44 32 40 40 32 40 C24 40 20 32 22 24 Z"/>
                  <path d="M28 39 L36 39 L38 46 L26 46 Z"/>
                  <path d="M10 58 C10 48 24 46 26 46 L38 46 C40 46 54 48 54 58 L54 62 L10 62 Z"/>
                </svg>
              </div>
              <div class="bncc-card__cadet-info">
                <div class="bncc-card__cadet-rank">${escapeHtml(recipientRank)}</div>
                <h4 class="bncc-card__cadet-name">${escapeHtml(recipientName)}</h4>
              </div>
            </div>
          </div>

          <div class="bncc-card__right">
            <div class="bncc-card__header-row">
              <div class="bncc-card__pill">ACHIEVEMENT</div>
              <img src="assets/images/bncc.png" alt="BNCC Crest" class="bncc-card__crest" width="40" height="40">
            </div>
            <h3 class="bncc-card__award-title">${escapeHtml(awardName)}</h3>
            <div class="bncc-card__award-for">${escapeHtml(awardFor)}</div>
            <div class="bncc-card__gold-divider"></div>
            <p class="bncc-card__description">${formattedDesc}</p>
            <div class="bncc-card__meta-tags">
              <span class="bncc-card__meta-badge bncc-card__meta-badge--camp">⛺ ${escapeHtml(campName)}</span>
              <span class="bncc-card__meta-badge bncc-card__meta-badge--category">🏷️ ${escapeHtml(category)}</span>
              ${awardedBy ? `<span class="bncc-card__meta-badge">🎖️ ${escapeHtml(awardedBy)}</span>` : ''}
            </div>
            <div class="bncc-card__date-box">
              <span class="bncc-card__date-icon" aria-hidden="true">📅</span>
              <span>${escapeHtml(dateDisplay)}</span>
            </div>
            <div class="bncc-card__bottom-bar">
              <div class="bncc-card__watermark">NSTU BNCC</div>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  async function loadFormConfig() {
    populateDropdowns({ categories: DEFAULT_CATEGORIES });
    updateLivePreview();
    try {
      const { res, json } = await apiFetch('/api/v1/achievements/form-config');
      if (res.ok && json.success && json.data) {
        populateDropdowns(json.data);
        updateLivePreview();
      }
    } catch (_) {
      // Built-in defaults already loaded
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
    els.uploadStatus.textContent = 'Uploading ceremony photo...';
    els.submitBtn.disabled = true;

    const formData = new FormData();
    formData.append('photo', file);

    try {
      const { res, json } = await apiFetch('/api/v1/achievements/submissions/upload', {
        method: 'POST',
        body: formData
      });
      if (res.ok && json.success && json.data?.url) {
        els.photoUrl.value = json.data.url;
        els.uploadStatus.className = 'cf-upload-status is-success';
        els.uploadStatus.textContent = `Uploaded: ${file.name}`;
        els.clearPhotoBtn.style.display = 'inline-flex';
        updateLivePreview();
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
    updateLivePreview();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    clearAlert();

    const awardName = els.awardName.value.trim();
    const awardFor = els.awardFor.value.trim();
    const recipientName = els.recipientName.value.trim();
    const campName = els.campName.value.trim();
    const dateVal = els.date.value;
    const description = els.description.value.trim();

    if (!awardName || awardName.length < 2) {
      showAlert('Please enter the Award Name (e.g. MILITARY COIN).');
      els.awardName.focus();
      return;
    }
    if (!awardFor || awardFor.length < 2) {
      showAlert('Please enter Award For / Subtitle (e.g. FOR TOP QUIZ PERFORMER).');
      els.awardFor.focus();
      return;
    }
    if (!recipientName || recipientName.length < 2) {
      showAlert('Please enter the Recipient Name or Contingent.');
      els.recipientName.focus();
      return;
    }
    if (!campName || campName.length < 2) {
      showAlert('Please enter the Camp or Event Name.');
      els.campName.focus();
      return;
    }
    if (!dateVal) {
      showAlert('Please select the Date of Achievement.');
      els.date.focus();
      return;
    }
    if (!description || description.length < 10) {
      showAlert('Please write a short Description / Citation (at least 10 characters).');
      els.description.focus();
      return;
    }

    const cadetIdRaw = els.cadetId.value.trim();
    if (cadetIdRaw) {
      const parsed = parseCadetIdClient(cadetIdRaw);
      if (!parsed.valid) {
        showAlert(parsed.error || 'If provided, Cadet ID must be 8 digits (e.g. 23060700).');
        els.cadetId.focus();
        return;
      }
    }

    const payload = {
      award_name: awardName,
      award_for: awardFor,
      recipient_name: recipientName,
      recipient_rank: els.recipientRank.value.trim() || 'Cadet',
      camp_name: campName,
      date: dateVal,
      category: els.category.value,
      awarded_by: els.awardedBy.value.trim(),
      description,
      image_url: els.photoUrl.value.trim(),
      submitter_cadet_id: cadetIdRaw,
      submitter_student_id: els.studentId.value.trim(),
      submitter_department: els.department.value.trim(),
      submitter_whatsapp: els.whatsapp.value.trim(),
      note: els.note.value.trim()
    };

    els.submitBtn.disabled = true;
    els.submitBtn.textContent = 'Submitting...';

    try {
      const { res, json } = await apiFetch('/api/v1/achievements/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok && json.success) {
        els.form.style.display = 'none';
        els.successCard.classList.add('is-visible');
        els.successRef.textContent = `REF: ${json.data?.id || 'SUBMITTED'}`;
        els.successMessage.textContent = `Thank you! Your achievement "${json.data?.award_name || awardName.toUpperCase()}" for ${json.data?.recipient_name || recipientName.toUpperCase()} has been sent for admin approval. It will appear live on the Achievements page once approved.`;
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
    els.date.value = new Date().toISOString().slice(0, 10);
    clearPhoto();
    clearAlert();
    updateCadetIdChips();
    els.successCard.classList.remove('is-visible');
    els.form.style.display = 'block';
    updateLivePreview();
  }

  function init() {
    els.form = document.getElementById('achievementSubmissionForm');
    if (!els.form) return;

    els.alert = document.getElementById('formAlert');
    els.awardName = document.getElementById('afAwardName');
    els.awardFor = document.getElementById('afAwardFor');
    els.recipientName = document.getElementById('afRecipientName');
    els.recipientRank = document.getElementById('afRecipientRank');
    els.ranksList = document.getElementById('bnccRanksList');
    els.campName = document.getElementById('afCampName');
    els.campsList = document.getElementById('existingCampsList');
    els.date = document.getElementById('afDate');
    els.category = document.getElementById('afCategory');
    els.awardedBy = document.getElementById('afAwardedBy');
    els.description = document.getElementById('afDescription');
    els.photoFile = document.getElementById('afPhotoFile');
    els.photoUrl = document.getElementById('afPhotoUrl');
    els.uploadStatus = document.getElementById('afUploadStatus');
    els.clearPhotoBtn = document.getElementById('afClearPhotoBtn');
    els.cadetId = document.getElementById('afCadetId');
    els.detectChips = document.getElementById('afDetectChips');
    els.studentId = document.getElementById('afStudentId');
    els.department = document.getElementById('afDepartment');
    els.whatsapp = document.getElementById('afWhatsapp');
    els.note = document.getElementById('afNote');
    els.submitBtn = document.getElementById('afSubmitBtn');

    els.successCard = document.getElementById('afSuccessCard');
    els.successMessage = document.getElementById('afSuccessMessage');
    els.successRef = document.getElementById('afSuccessRef');
    els.submitAnotherBtn = document.getElementById('afSubmitAnotherBtn');
    els.preview = document.getElementById('achLivePreview');

    // Default date to today
    if (!els.date.value) {
      els.date.value = new Date().toISOString().slice(0, 10);
    }

    const previewFields = [
      els.awardName,
      els.awardFor,
      els.recipientName,
      els.recipientRank,
      els.campName,
      els.date,
      els.category,
      els.awardedBy,
      els.description
    ];
    previewFields.forEach(el => {
      el.addEventListener('input', updateLivePreview);
      el.addEventListener('change', updateLivePreview);
    });

    els.cadetId.addEventListener('input', updateCadetIdChips);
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
