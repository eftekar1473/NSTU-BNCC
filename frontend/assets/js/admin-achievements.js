/**
 * NSTU BNCC — Admin Achievements Management Controller
 * Handles CRUD operations, image uploads, live card preview, and table filtering
 */

const AdminAchievements = (function () {
  'use strict';

  let achievements = [];
  let submissions = [];
  let currentSubFilter = 'pending';
  let filterState = {
    search: '',
    camp: '',
    category: '',
    status: 'all'
  };

  function getApiBase() {
    if (typeof window === 'undefined') return '';
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return '';
    }
    return 'https://nstu-bncc-backend.onrender.com';
  }

  function resolveImageUrl(url) {
    if (!url) return '../assets/images/bncc.png';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
      return url;
    }
    const clean = url.startsWith('/') ? url.slice(1) : url;
    if (clean.startsWith('assets/')) {
      return `../${clean}`;
    }
    const base = getApiBase();
    return base ? `${base}/${clean}` : `../${clean}`;
  }

  function getToken() {
    return localStorage.getItem('nstu_bncc_token') || '';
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

  // Load all achievements from backend
  async function loadAchievements() {
    const tbody = document.getElementById('achievementsTableBody');
    if (!tbody) return;

    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/achievements?sort=desc`, {
        headers: {
          'Authorization': `Bearer ${getToken()}`
        }
      });

      if (!res.ok) {
        if (res.status === 401) {
          window.location.href = 'login.html';
          return;
        }
        throw new Error('Failed to retrieve achievements');
      }

      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        achievements = json.data;
        updateStats();
        populateCampFilter();
        renderTable();
      }
    } catch (err) {
      console.error(err);
      tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: #f87171; padding: 2rem;">Error connecting to achievements API. Verify backend server is running.</td></tr>`;
    }
  }

  // Update Stat metrics
  function updateStats() {
    const totalEl = document.getElementById('adminTotalCount');
    const pubEl = document.getElementById('adminPublishedCount');
    const campEl = document.getElementById('adminCampsCount');
    const catEl = document.getElementById('adminCategoriesCount');

    if (totalEl) totalEl.textContent = achievements.length;
    if (pubEl) pubEl.textContent = achievements.filter(a => a.status === 'published').length;

    const uniqueCamps = new Set(achievements.map(a => a.camp_name).filter(Boolean));
    if (campEl) campEl.textContent = uniqueCamps.size;

    const uniqueCats = new Set(achievements.map(a => a.category).filter(Boolean));
    if (catEl) catEl.textContent = uniqueCats.size;
  }

  // Populate Camp Dropdown in Filter Bar
  function populateCampFilter() {
    const select = document.getElementById('adminCampFilter');
    if (!select) return;

    const camps = new Set();
    achievements.forEach(a => {
      if (a.camp_name) camps.add(a.camp_name.trim());
    });

    const currentVal = select.value;
    select.innerHTML = '<option value="">All Camps</option>' +
      Array.from(camps).sort().map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    select.value = currentVal;
  }

  // Render Table
  function renderTable() {
    const tbody = document.getElementById('achievementsTableBody');
    const metaEl = document.getElementById('adminTableMeta');
    if (!tbody) return;

    let list = [...achievements];

    // Filter by Search
    if (filterState.search.trim()) {
      const q = filterState.search.trim().toLowerCase();
      list = list.filter(item => {
        const text = [
          item.award_name,
          item.award_for,
          item.recipient_name,
          item.recipient_rank,
          item.camp_name,
          item.category,
          item.description
        ].filter(Boolean).join(' ').toLowerCase();
        return text.includes(q);
      });
    }

    // Filter by Camp
    if (filterState.camp) {
      list = list.filter(item => (item.camp_name || '').toLowerCase() === filterState.camp.toLowerCase());
    }

    // Filter by Category
    if (filterState.category) {
      list = list.filter(item => (item.category || '').toLowerCase() === filterState.category.toLowerCase());
    }

    // Filter by Status
    if (filterState.status && filterState.status !== 'all') {
      list = list.filter(item => item.status === filterState.status);
    }

    // Sort descending by date (recent on top)
    list.sort((a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime());

    if (metaEl) {
      metaEl.textContent = `Showing ${list.length} of ${achievements.length} records`;
    }

    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: #64748b; padding: 2.5rem;">No achievement records match the filter criteria.</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map(item => {
      const photoSrc = resolveImageUrl(item.image_url);
      const isPublished = item.status === 'published';
      const badgeClass = isPublished ? 'admin-badge--published' : 'admin-badge--draft';

      return `
        <tr>
          <td>
            <img src="${escapeHtml(photoSrc)}" alt="" class="achieve-thumb" onerror="this.src='../assets/images/bncc.png';">
          </td>
          <td>
            <strong style="color: #ffffff; font-size: 0.95rem;">${escapeHtml(item.award_name)}</strong>
            ${item.award_for ? `<div style="font-size: 0.78rem; color: var(--admin-gold); font-weight: 600;">${escapeHtml(item.award_for)}</div>` : ''}
          </td>
          <td>
            <div style="font-weight: 700; color: #f1f5f9;">${escapeHtml(item.recipient_name)}</div>
            <small style="color: #94a3b8;">${escapeHtml(item.recipient_rank || 'Cadet')}</small>
          </td>
          <td>
            <span style="font-size: 0.85rem; color: #e2e8f0;">${escapeHtml(item.camp_name)}</span>
          </td>
          <td>
            <span style="font-size: 0.85rem; color: #38bdf8; font-family: monospace;">${escapeHtml(item.date || 'N/A')}</span>
          </td>
          <td>
            <span class="admin-badge" style="background: rgba(6, 182, 212, 0.15); border-color: rgba(6, 182, 212, 0.4); color: #67e8f9;">${escapeHtml(item.category || 'General')}</span>
          </td>
          <td>
            <span class="admin-badge ${badgeClass}">${escapeHtml(item.status || 'published')}</span>
          </td>
          <td style="text-align: right; white-space: nowrap;">
            <button type="button" class="btn-admin" style="padding: 0.25rem 0.55rem; font-size: 0.75rem;" onclick="AdminAchievements.openEditModal(${item.id})">✏️ Edit</button>
            <button type="button" class="btn-admin btn-admin-danger" style="padding: 0.25rem 0.55rem; font-size: 0.75rem;" onclick="AdminAchievements.deleteAchievement(${item.id})">🗑️</button>
          </td>
        </tr>
      `;
    }).join('');
  }

  // Open Create Modal
  function openCreateModal() {
    const form = document.getElementById('achievementForm');
    if (form) form.reset();

    document.getElementById('modalTitle').textContent = 'Record New Cadet Achievement';
    document.getElementById('editAchievementId').value = '';
    document.getElementById('imageUrlInput').value = '';
    document.getElementById('imageUrlDirect').value = '';
    document.getElementById('uploadZoneText').textContent = 'Click or Drag & Drop ceremony photo';
    document.getElementById('saveAchievementBtn').textContent = 'Publish Achievement';

    // Default Date to today
    document.getElementById('dateInput').value = new Date().toISOString().slice(0, 10);
    document.getElementById('statusInput').value = 'published';

    updateLivePreview();
    document.getElementById('achievementFormModal').classList.add('is-open');
  }

  // Open Edit Modal
  function openEditModal(id) {
    const item = achievements.find(a => a.id === id);
    if (!item) return;

    document.getElementById('modalTitle').textContent = 'Edit Cadet Achievement';
    document.getElementById('editAchievementId').value = item.id;
    document.getElementById('awardNameInput').value = item.award_name || '';
    document.getElementById('awardForInput').value = item.award_for || '';
    document.getElementById('recipientNameInput').value = item.recipient_name || '';
    document.getElementById('recipientRankInput').value = item.recipient_rank || '';
    document.getElementById('campNameInput').value = item.camp_name || '';
    document.getElementById('dateInput').value = item.date || '';
    document.getElementById('categoryInput').value = item.category || 'Quiz';
    document.getElementById('awardedByInput').value = item.awarded_by || '';
    document.getElementById('imageUrlInput').value = item.image_url || '';
    document.getElementById('imageUrlDirect').value = item.image_url || '';
    document.getElementById('descriptionInput').value = item.description || '';
    document.getElementById('statusInput').value = item.status || 'published';
    document.getElementById('uploadZoneText').textContent = item.image_url ? `Selected: ${item.image_url.split('/').pop()}` : 'Click or Drag & Drop ceremony photo';
    document.getElementById('saveAchievementBtn').textContent = 'Save Changes';

    updateLivePreview();
    document.getElementById('achievementFormModal').classList.add('is-open');
  }

  function closeModal() {
    document.getElementById('achievementFormModal').classList.remove('is-open');
  }

  // Live Card Preview Generation
  function updateLivePreview() {
    const container = document.getElementById('liveCardPreviewContainer');
    if (!container) return;

    const award_name = document.getElementById('awardNameInput')?.value.trim() || 'MILITARY COIN';
    const award_for = document.getElementById('awardForInput')?.value.trim() || 'FOR TOP QUIZ PERFORMER';
    const recipient_name = document.getElementById('recipientNameInput')?.value.trim() || 'SANJIDA AKTER';
    const recipient_rank = document.getElementById('recipientRankInput')?.value.trim() || 'Cadet Corporal';
    const camp_name = document.getElementById('campNameInput')?.value.trim() || 'Central Camping (02) – 2025';
    const date = document.getElementById('dateInput')?.value || '2025-11-02';
    const date_display = formatDateDisplay(date);
    const category = document.getElementById('categoryInput')?.value || 'Quiz';
    const awarded_by = document.getElementById('awardedByInput')?.value.trim() || 'Brigadier General Humayun Kabir, Sir';
    const description = document.getElementById('descriptionInput')?.value.trim() ||
      `Received a Military Coin from Brigadier General Humayun Kabir, Sir for securing the top position in the Quiz Session of the 10-day Central Camping (02) – 2025, organized by BNCC Training Academy, Baipail.`;
    
    let photoUrl = document.getElementById('imageUrlInput')?.value.trim();
    if (!photoUrl) {
      photoUrl = '../assets/images/bncc.png';
    } else if (!photoUrl.startsWith('http') && !photoUrl.startsWith('/') && !photoUrl.startsWith('data:') && !photoUrl.startsWith('blob:')) {
      photoUrl = `../${photoUrl}`;
    }

    // Format description with highlighted terms
    let formattedDesc = escapeHtml(description);
    [award_name, camp_name, awarded_by, 'Military Coin', 'Central Camping'].forEach(term => {
      if (term && term.length > 2) {
        const regex = new RegExp(`(${escapeHtml(term).replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
        formattedDesc = formattedDesc.replace(regex, '<strong class="highlight-gold">$1</strong>');
      }
    });

    container.innerHTML = `
      <article class="bncc-card" style="margin-top: 0;">
        <div class="bncc-card__bg-troops" aria-hidden="true" style="background-image: url('../assets/images/military-troops-silhouette.svg');"></div>
        <div class="bncc-card__tactical-accent" aria-hidden="true"></div>

        <div class="bncc-card__inner" style="padding: 1.5rem; gap: 1.5rem; grid-template-columns: 240px 1fr;">
          <!-- Left Column -->
          <div class="bncc-card__left">
            <div class="bncc-card__photo-frame" style="border-width: 2.5px;">
              <img src="${escapeHtml(photoUrl)}" alt="" class="bncc-card__photo" onerror="this.src='../assets/images/bncc.png';">
            </div>

            <div class="bncc-card__cadet-box" style="margin-top: 1rem; padding-top: 0.75rem;">
              <div class="bncc-card__cadet-avatar" style="width: 44px; height: 44px;">
                <svg viewBox="0 0 64 64" style="width: 26px; height: 26px;">
                  <path d="M14 22 C14 14 30 10 46 14 C54 16 56 22 52 26 C46 30 24 28 14 22 Z"/>
                  <ellipse cx="28" cy="18" rx="16" ry="6" transform="rotate(-6 28 18)"/>
                  <circle cx="25" cy="21" r="2.5" fill="#ca8a04"/>
                  <path d="M22 24 C22 22 42 22 42 24 C44 32 40 40 32 40 C24 40 20 32 22 24 Z"/>
                  <path d="M28 39 L36 39 L38 46 L26 46 Z"/>
                  <path d="M10 58 C10 48 24 46 26 46 L38 46 C40 46 54 48 54 58 L54 62 L10 62 Z"/>
                </svg>
              </div>
              <div class="bncc-card__cadet-info">
                <div class="bncc-card__cadet-rank" style="font-size: 0.78rem;">${escapeHtml(recipient_rank)}</div>
                <h4 class="bncc-card__cadet-name" style="font-size: 1rem;">${escapeHtml(recipient_name)}</h4>
              </div>
            </div>
          </div>

          <!-- Right Column -->
          <div class="bncc-card__right">
            <div class="bncc-card__header-row">
              <div class="bncc-card__pill" style="font-size: 0.72rem; padding: 0.25rem 1rem;">ACHIEVEMENT</div>
              <img src="../assets/images/bncc.png" alt="" class="bncc-card__crest" width="48" height="48">
            </div>

            <h3 class="bncc-card__award-title" style="font-size: 1.8rem;">${escapeHtml(award_name)}</h3>
            ${award_for ? `<div class="bncc-card__award-for" style="font-size: 0.95rem;">${escapeHtml(award_for)}</div>` : ''}

            <div class="bncc-card__gold-divider" style="margin: 0.5rem 0 0.85rem;"></div>

            <p class="bncc-card__description" style="font-size: 0.88rem; line-height: 1.6; margin-bottom: 1rem;">
              ${formattedDesc}
            </p>

            <div class="bncc-card__date-box" style="padding: 0.35rem 0.85rem; font-size: 0.85rem; margin-bottom: 0.85rem;">
              <span class="bncc-card__date-icon">📅</span>
              <span>${escapeHtml(date_display)}</span>
            </div>

            <div class="bncc-card__meta-tags">
              <span class="bncc-card__meta-badge bncc-card__meta-badge--camp" style="font-size: 0.72rem;">⛺ ${escapeHtml(camp_name)}</span>
              <span class="bncc-card__meta-badge bncc-card__meta-badge--category" style="font-size: 0.72rem;">🏷️ ${escapeHtml(category)}</span>
            </div>

            <div class="bncc-card__bottom-bar" style="margin-top: 0.75rem; padding-top: 0.5rem;">
              <div class="bncc-card__watermark" style="font-size: 0.75rem;">NSTU BNCC</div>
            </div>
          </div>
        </div>
      </article>
    `;
  }

  // Handle Photo File Upload
  async function handleFileSelect(e) {
    const file = e.target.files[0];
    if (!file) return;

    // Instant local preview
    const tempUrl = URL.createObjectURL(file);
    document.getElementById('imageUrlInput').value = tempUrl;
    document.getElementById('uploadZoneText').textContent = `Uploading: ${file.name}...`;
    updateLivePreview();

    // Upload to server
    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/achievements/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${getToken()}`
        },
        body: formData
      });

      const json = await res.json();
      if (res.ok && json.success) {
        document.getElementById('imageUrlInput').value = json.data.url;
        document.getElementById('imageUrlDirect').value = json.data.url;
        document.getElementById('uploadZoneText').textContent = `Uploaded: ${json.data.filename}`;
        updateLivePreview();
      } else {
        alert(json.error?.message || 'Failed to upload image file to server.');
      }
    } catch (err) {
      console.error(err);
      alert('Upload failed. Image preview will be kept in memory for this session.');
    }
  }

  function handleDirectUrlInput(val) {
    document.getElementById('imageUrlInput').value = val.trim();
    updateLivePreview();
  }

  // Form Submission (Create or Update)
  async function handleSubmit(e) {
    e.preventDefault();

    const id = document.getElementById('editAchievementId').value;
    const isEdit = Boolean(id);

    const payload = {
      award_name: document.getElementById('awardNameInput').value.trim(),
      award_for: document.getElementById('awardForInput').value.trim(),
      recipient_name: document.getElementById('recipientNameInput').value.trim(),
      recipient_rank: document.getElementById('recipientRankInput').value.trim(),
      camp_name: document.getElementById('campNameInput').value.trim(),
      date: document.getElementById('dateInput').value,
      category: document.getElementById('categoryInput').value,
      awarded_by: document.getElementById('awardedByInput').value.trim(),
      image_url: document.getElementById('imageUrlInput').value.trim(),
      description: document.getElementById('descriptionInput').value.trim(),
      status: document.getElementById('statusInput').value
    };

    if (!payload.award_name || !payload.camp_name || !payload.date) {
      alert('Award Name, Camp Name, and Date are mandatory.');
      return;
    }

    const saveBtn = document.getElementById('saveAchievementBtn');
    saveBtn.disabled = true;
    saveBtn.textContent = 'Saving...';

    const url = isEdit ? `/api/v1/admin/achievements/${id}` : '/api/v1/admin/achievements';
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(`${getApiBase()}${url}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify(payload)
      });

      const json = await res.json();
      if (res.ok && json.success) {
        alert(isEdit ? 'Achievement updated successfully!' : 'Achievement published successfully!');
        closeModal();
        loadAchievements();
      } else {
        alert(json.error?.message || 'Error saving achievement record.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error connecting to backend.');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = isEdit ? 'Save Changes' : 'Publish Achievement';
    }
  }

  // Delete Achievement
  async function deleteAchievement(id) {
    const item = achievements.find(a => a.id === id);
    const title = item ? item.award_name : `Achievement #${id}`;

    if (!confirm(`Are you sure you want to delete "${title}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/achievements/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${getToken()}`
        }
      });

      const json = await res.json();
      if (res.ok && json.success) {
        loadAchievements();
      } else {
        alert(json.error?.message || 'Failed to delete achievement.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error deleting record.');
    }
  }

  // Attach live preview event listeners
  function initLivePreviewHooks() {
    const inputs = [
      'awardNameInput',
      'awardForInput',
      'recipientNameInput',
      'recipientRankInput',
      'campNameInput',
      'dateInput',
      'categoryInput',
      'awardedByInput',
      'descriptionInput'
    ];

    inputs.forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', updateLivePreview);
        el.addEventListener('change', updateLivePreview);
      }
    });
  }

  // Setup Search and Filter Hooks in Admin Table
  function initFilterHooks() {
    const searchInput = document.getElementById('adminSearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        filterState.search = e.target.value;
        renderTable();
      });
    }

    const campFilter = document.getElementById('adminCampFilter');
    if (campFilter) {
      campFilter.addEventListener('change', (e) => {
        filterState.camp = e.target.value;
        renderTable();
      });
    }

    const catFilter = document.getElementById('adminCategoryFilter');
    if (catFilter) {
      catFilter.addEventListener('change', (e) => {
        filterState.category = e.target.value;
        renderTable();
      });
    }

    const statusFilter = document.getElementById('adminStatusFilter');
    if (statusFilter) {
      statusFilter.addEventListener('change', (e) => {
        filterState.status = e.target.value;
        renderTable();
      });
    }
  }

  // --- Achievement Submissions Approval Queue ---
  async function loadSubmissions() {
    const listEl = document.getElementById('achievementSubmissionsList');
    if (!listEl) return;

    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/achievement-submissions?status=${encodeURIComponent(currentSubFilter)}`, {
        headers: {
          'Authorization': `Bearer ${getToken()}`
        }
      });

      if (!res.ok) {
        if (res.status === 401) {
          window.location.href = 'login.html';
          return;
        }
        listEl.innerHTML = `<div style="text-align: center; padding: 1.25rem; color: #dc2626;">Could not load achievement submissions.</div>`;
        return;
      }

      const json = await res.json();
      submissions = Array.isArray(json.data) ? json.data : [];
      const counts = json.counts || { pending: 0, approved: 0, rejected: 0, all: submissions.length };

      const setText = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
      setText('achCountPending', counts.pending);
      setText('achCountApproved', counts.approved);
      setText('achCountRejected', counts.rejected);
      setText('achCountAll', counts.all);
      setText('achSubPendingBadge', `${counts.pending} Pending`);

      renderSubmissions();
    } catch (err) {
      console.error(err);
      listEl.innerHTML = `<div style="text-align: center; padding: 1.25rem; color: #dc2626;">Network error loading submissions.</div>`;
    }
  }

  function renderSubmissions() {
    const listEl = document.getElementById('achievementSubmissionsList');
    if (!listEl) return;

    if (!submissions.length) {
      listEl.innerHTML = `<div style="text-align: center; padding: 1.5rem; color: #64748b;">${
        currentSubFilter === 'pending'
          ? '🎉 No pending achievement submissions right now.'
          : `No ${escapeHtml(currentSubFilter)} achievement submissions found.`
      }</div>`;
      return;
    }

    listEl.innerHTML = submissions.map(sub => {
      const photoSrc = resolveImageUrl(sub.image_url);
      const statusClass = sub.status === 'approved' ? 'sub-card--approved' : (sub.status === 'rejected' ? 'sub-card--rejected' : '');
      const badgeClass = `sub-badge--${sub.status || 'pending'}`;
      const submittedTime = sub.submitted_at ? new Date(sub.submitted_at).toLocaleString() : '';

      const verifyParts = [];
      if (sub.submitter_cadet_id) verifyParts.push(`<span><strong>Cadet ID:</strong> ${escapeHtml(sub.submitter_cadet_id)}${sub.submitter_batch ? ` (${escapeHtml(sub.submitter_batch)})` : ''}</span>`);
      if (sub.submitter_student_id) verifyParts.push(`<span><strong>Student ID:</strong> ${escapeHtml(sub.submitter_student_id)}</span>`);
      if (sub.submitter_department) verifyParts.push(`<span><strong>Dept:</strong> ${escapeHtml(sub.submitter_department)}</span>`);
      if (sub.submitter_whatsapp) verifyParts.push(`<span><strong>WhatsApp:</strong> ${escapeHtml(sub.submitter_whatsapp)}</span>`);
      if (sub.note) verifyParts.push(`<span><strong>Note:</strong> ${escapeHtml(sub.note)}</span>`);
      if (sub.admin_note) verifyParts.push(`<span><strong>Admin Note:</strong> ${escapeHtml(sub.admin_note)}</span>`);

      return `
        <div class="sub-card ${statusClass}">
          <div class="sub-photo">
            <img src="${escapeHtml(photoSrc)}" alt="" onerror="this.src='../assets/images/bncc.png';">
          </div>
          <div>
            <div class="sub-meta-top">
              <span class="sub-name">${escapeHtml(sub.award_name)}</span>
              ${sub.award_for ? `<span class="sub-role">• ${escapeHtml(sub.award_for)}</span>` : ''}
              <span class="sub-badge ${badgeClass}">${escapeHtml(sub.status || 'pending')}</span>
            </div>
            <div class="sub-placement">
              🎖️ ${escapeHtml(sub.recipient_name)} (${escapeHtml(sub.recipient_rank || 'Cadet')})
              &nbsp;|&nbsp; ⛺ ${escapeHtml(sub.camp_name)}
              &nbsp;|&nbsp; 📅 ${escapeHtml(sub.date_display || sub.date)}
              &nbsp;|&nbsp; 🏷️ ${escapeHtml(sub.category || 'Other')}
            </div>
            <div class="sub-desc">${escapeHtml(sub.description)}</div>
            <div class="sub-verify">
              <span><strong>Ref:</strong> <code>${escapeHtml(sub.id)}</code></span>
              ${submittedTime ? `<span><strong>Submitted:</strong> ${escapeHtml(submittedTime)}</span>` : ''}
              ${sub.awarded_by ? `<span><strong>Awarded by:</strong> ${escapeHtml(sub.awarded_by)}</span>` : ''}
              ${verifyParts.join('')}
            </div>
          </div>
          <div class="sub-actions">
            ${sub.status === 'pending' ? `
              <button type="button" class="btn-admin btn-admin-approve" style="padding: 0.42rem 0.7rem; font-size: 0.78rem;" onclick="AdminAchievements.openApproveModal('${escapeHtml(sub.id)}')">✓ Review &amp; Approve</button>
              <button type="button" class="btn-admin btn-admin-danger" style="padding: 0.38rem 0.7rem; font-size: 0.78rem;" onclick="AdminAchievements.rejectSubmission('${escapeHtml(sub.id)}')">✕ Reject</button>
            ` : ''}
            ${sub.status === 'approved' && sub.approved_achievement_id ? `
              <span style="font-size: 0.75rem; font-weight: 700; color: #15803d; text-align: center;">Live ID #${escapeHtml(String(sub.approved_achievement_id))}</span>
            ` : ''}
            <button type="button" class="btn-admin" style="padding: 0.32rem 0.7rem; font-size: 0.74rem;" onclick="AdminAchievements.deleteSubmission('${escapeHtml(sub.id)}')">🗑️ Delete</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function openApproveModal(subId) {
    const sub = submissions.find(s => s.id === subId);
    if (!sub) return;

    document.getElementById('achApproveSubId').value = sub.id;
    document.getElementById('achApproveAwardName').value = sub.award_name || '';
    document.getElementById('achApproveAwardFor').value = sub.award_for || '';
    document.getElementById('achApproveRecipient').value = sub.recipient_name || '';
    document.getElementById('achApproveRank').value = sub.recipient_rank || 'Cadet';
    document.getElementById('achApproveCamp').value = sub.camp_name || '';
    document.getElementById('achApproveDate').value = sub.date || '';
    document.getElementById('achApproveCategory').value = sub.category || 'Other';
    document.getElementById('achApproveAwardedBy').value = sub.awarded_by || '';
    document.getElementById('achApproveDescription').value = sub.description || '';
    document.getElementById('achApproveStatus').value = 'published';
    document.getElementById('achApproveNote').value = '';

    const summary = document.getElementById('achApproveSummary');
    if (summary) {
      summary.innerHTML = `Reviewing submission <strong>${escapeHtml(sub.id)}</strong> for <strong>${escapeHtml(sub.recipient_name)}</strong>. You may adjust any field below before publishing live.`;
    }

    document.getElementById('achApproveModalBackdrop').classList.add('is-open');
  }

  function closeApproveModal() {
    const backdrop = document.getElementById('achApproveModalBackdrop');
    if (backdrop) backdrop.classList.remove('is-open');
  }

  async function confirmApproveSubmission() {
    const subId = document.getElementById('achApproveSubId').value;
    if (!subId) return;

    const btn = document.getElementById('btnConfirmAchApprove');
    btn.disabled = true;
    btn.textContent = 'Approving...';

    const payload = {
      award_name: document.getElementById('achApproveAwardName').value.trim(),
      award_for: document.getElementById('achApproveAwardFor').value.trim(),
      recipient_name: document.getElementById('achApproveRecipient').value.trim(),
      recipient_rank: document.getElementById('achApproveRank').value.trim(),
      camp_name: document.getElementById('achApproveCamp').value.trim(),
      date: document.getElementById('achApproveDate').value,
      category: document.getElementById('achApproveCategory').value,
      awarded_by: document.getElementById('achApproveAwardedBy').value.trim(),
      description: document.getElementById('achApproveDescription').value.trim(),
      status: document.getElementById('achApproveStatus').value,
      admin_note: document.getElementById('achApproveNote').value.trim()
    };

    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/achievement-submissions/${encodeURIComponent(subId)}/approve`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (res.ok && json.success) {
        alert(json.message || 'Achievement approved and published live!');
        closeApproveModal();
        await Promise.all([loadSubmissions(), loadAchievements()]);
      } else {
        alert(json?.error?.message || 'Failed to approve submission.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error approving submission.');
    } finally {
      btn.disabled = false;
      btn.textContent = '✓ Approve & Publish Live';
    }
  }

  async function rejectSubmission(subId) {
    const reason = prompt('Optional reason for rejecting this achievement submission:');
    if (reason === null) return;

    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/achievement-submissions/${encodeURIComponent(subId)}/reject`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify({ admin_note: reason })
      });
      const json = await res.json();
      if (res.ok && json.success) {
        await loadSubmissions();
      } else {
        alert(json?.error?.message || 'Failed to reject submission.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error rejecting submission.');
    }
  }

  async function deleteSubmission(subId) {
    if (!confirm('Delete this submission record permanently? (Approved live achievements will remain intact.)')) {
      return;
    }

    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/achievement-submissions/${encodeURIComponent(subId)}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${getToken()}`
        }
      });
      const json = await res.json();
      if (res.ok && json.success) {
        await loadSubmissions();
      } else {
        alert(json?.error?.message || 'Failed to delete submission.');
      }
    } catch (err) {
      console.error(err);
      alert('Network error deleting submission.');
    }
  }

  function initSubmissionHooks() {
    document.querySelectorAll('#achievementSubmissionsPanel .sub-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#achievementSubmissionsPanel .sub-tab-btn').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        currentSubFilter = btn.getAttribute('data-status') || 'pending';
        loadSubmissions();
      });
    });

    const refreshBtn = document.getElementById('btnRefreshAchSubs');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', loadSubmissions);
    }

    const backdrop = document.getElementById('achApproveModalBackdrop');
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeApproveModal();
      });
    }
  }

  return {
    init: function () {
      initLivePreviewHooks();
      initFilterHooks();
      initSubmissionHooks();
      loadSubmissions();
      loadAchievements();
    },
    openCreateModal,
    openEditModal,
    closeModal,
    handleFileSelect,
    handleDirectUrlInput,
    handleSubmit,
    deleteAchievement,
    openApproveModal,
    closeApproveModal,
    confirmApproveSubmission,
    rejectSubmission,
    deleteSubmission
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  AdminAchievements.init();
});
