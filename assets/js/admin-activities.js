/**
 * NSTU BNCC — Admin Activities Management Controller
 * Handles CRUD operations, wallpaper uploads, live preview card, and category filtering
 */

(function installAdminCacheInvalidation() {
  if (typeof window === 'undefined' || window.__bnccAdminFetchWrapped || !window.fetch) return;
  window.__bnccAdminFetchWrapped = true;
  const origFetch = window.fetch.bind(window);
  window.fetch = async function (input, init) {
    const res = await origFetch(input, init);
    try {
      const url = typeof input === 'string' ? input : (input && input.url) || '';
      const method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      if (res && res.ok && url.includes('/api/v1/admin/') && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        localStorage.setItem('nstu_bncc_force_refresh_until', String(Date.now() + 90000));
        localStorage.removeItem('nstu_bncc_public_snapshot_v1');
        localStorage.removeItem('nstu_bncc_activities_public_cache');
      }
    } catch (e) {}
    return res;
  };
})();

const AdminActivities = (function () {
  'use strict';

  let activities = [];
  let filterState = {
    search: '',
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

  function getCategoryBadgeClass(category) {
    const c = (category || '').toLowerCase();
    if (c.includes('ceremon')) return 'badge-ceremonial';
    if (c.includes('drill') || c.includes('militar')) return 'badge-military';
    if (c.includes('camp')) return 'badge-camp';
    if (c.includes('volunteer') || c.includes('relief')) return 'badge-volunteer';
    if (c.includes('health') || c.includes('blood')) return 'badge-health';
    if (c.includes('workshop') || c.includes('aid') || c.includes('fire')) return 'badge-skill';
    return 'badge-general';
  }

  async function loadActivities() {
    const token = getToken();
    const tableBody = document.getElementById('activitiesTableBody');
    if (tableBody) {
      tableBody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem; color: #94a3b8;">Loading activities...</td></tr>';
    }

    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/activities`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          window.location.href = 'login.html';
          return;
        }
        throw new Error('Failed to load activities from server.');
      }

      const json = await res.json();
      activities = json.data || [];
      updateStatCards();
      populateCategoryFilters(json.meta?.categories || []);
      renderTable();
    } catch (err) {
      console.warn('[AdminActivities] Error loading activities, falling back to local storage cache:', err.message);
      const cached = localStorage.getItem('nstu_bncc_activities_cache');
      if (cached) {
        try {
          activities = JSON.parse(cached);
          updateStatCards();
          renderTable();
          return;
        } catch (e) {}
      }
      if (tableBody) {
        tableBody.innerHTML = `<tr><td colspan="6" style="text-align: center; padding: 2rem; color: #ef4444;">${escapeHtml(err.message)}</td></tr>`;
      }
    }
  }

  function updateStatCards() {
    const totalEl = document.getElementById('adminTotalCount');
    const publishedEl = document.getElementById('adminPublishedCount');
    const categoriesEl = document.getElementById('adminCategoriesCount');

    if (totalEl) totalEl.textContent = activities.length;
    if (publishedEl) publishedEl.textContent = activities.filter(a => a.status === 'published').length;

    const cats = new Set(activities.map(a => a.category).filter(Boolean));
    if (categoriesEl) categoriesEl.textContent = cats.size;
  }

  function populateCategoryFilters(categories) {
    const select = document.getElementById('filterCategory');
    if (!select) return;

    const currentVal = select.value;
    select.innerHTML = '<option value="">All Categories</option>';

    const allCats = new Set([...categories, ...activities.map(a => a.category).filter(Boolean)]);
    Array.from(allCats).sort().forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      if (cat === currentVal) opt.selected = true;
      select.appendChild(opt);
    });

    // Also populate datalist in modal
    const datalist = document.getElementById('categoryDatalist');
    if (datalist) {
      datalist.innerHTML = '';
      Array.from(allCats).sort().forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        datalist.appendChild(opt);
      });
    }
  }

  function filterActivities() {
    return activities.filter(act => {
      if (filterState.status !== 'all' && act.status !== filterState.status) {
        return false;
      }
      if (filterState.category && act.category !== filterState.category) {
        return false;
      }
      if (filterState.search) {
        const q = filterState.search.toLowerCase();
        const text = `${act.title} ${act.category} ${act.short_description || ''} ${act.frequency || ''}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }

  function renderTable() {
    const tableBody = document.getElementById('activitiesTableBody');
    if (!tableBody) return;

    const filtered = filterActivities();

    if (filtered.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6" style="text-align: center; padding: 3rem; color: #94a3b8;">
            <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">🎯</div>
            <strong>No activities found.</strong>
            <p style="font-size: 0.85rem; margin-top: 0.25rem;">Try adjusting search/filters or create a new activity card.</p>
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = filtered.map(act => {
      const wallpaperUrl = resolveImageUrl(act.wallpaper_url);
      const isPublished = act.status === 'published';
      const badgeClass = getCategoryBadgeClass(act.category);

      return `
        <tr>
          <td style="width: 70px;">
            <img src="${escapeHtml(wallpaperUrl)}" alt="${escapeHtml(act.title)}" class="activity-table-thumb" onerror="this.src='../assets/images/bncc.png'">
          </td>
          <td>
            <div style="font-weight: 700; color: #fff; font-size: 0.95rem;">${escapeHtml(act.title)}</div>
            <div style="font-size: 0.78rem; color: #94a3b8; margin-top: 2px;">
              <span class="activity-cat-badge ${badgeClass}">${escapeHtml(act.category)}</span>
              ${act.frequency ? `<span style="margin-left: 6px; color: #cbd5e1;">⏱️ ${escapeHtml(act.frequency)}</span>` : ''}
            </div>
          </td>
          <td style="max-width: 320px;">
            <p style="margin: 0; font-size: 0.84rem; color: #cbd5e1; line-height: 1.4; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">
              ${escapeHtml(act.short_description || 'No description provided.')}
            </p>
          </td>
          <td style="width: 100px; text-align: center;">
            <span class="status-pill ${isPublished ? 'status-published' : 'status-draft'}">
              ${isPublished ? '● Published' : '○ Draft'}
            </span>
          </td>
          <td style="width: 80px; text-align: center; color: #94a3b8; font-size: 0.85rem;">
            #${act.order_index || act.id}
          </td>
          <td style="width: 160px; text-align: right;">
            <button type="button" class="btn-icon" title="Toggle Publish Status" onclick="AdminActivities.toggleStatus(${act.id})" style="color: ${isPublished ? '#10b981' : '#94a3b8'};">
              ${isPublished ? '👁️' : '👁️‍🗨️'}
            </button>
            <button type="button" class="btn-icon" title="Edit Activity" onclick="AdminActivities.openEditModal(${act.id})">
              ✏️
            </button>
            <button type="button" class="btn-icon btn-icon--danger" title="Delete Activity" onclick="AdminActivities.deleteActivity(${act.id})">
              🗑️
            </button>
          </td>
        </tr>
      `;
    }).join('');
  }

  function updateModalPreview() {
    const titleVal = document.getElementById('activityTitle')?.value || 'Activity Title Preview';
    const categoryVal = document.getElementById('activityCategory')?.value || 'Ceremonial';
    const descVal = document.getElementById('activityDescription')?.value || 'Short description will appear here as cadets and visitors read the activity card.';
    const wallpaperVal = document.getElementById('activityWallpaperUrl')?.value || '';
    const frequencyVal = document.getElementById('activityFrequency')?.value || 'Special Occasions';

    const previewTitle = document.getElementById('previewCardTitle');
    const previewCategory = document.getElementById('previewCardCategory');
    const previewDesc = document.getElementById('previewCardDesc');
    const previewFrequency = document.getElementById('previewCardFrequency');
    const previewImg = document.getElementById('previewCardImg');

    if (previewTitle) previewTitle.textContent = titleVal;
    if (previewCategory) {
      previewCategory.textContent = categoryVal;
      previewCategory.className = `activity-cat-badge ${getCategoryBadgeClass(categoryVal)}`;
    }
    if (previewDesc) previewDesc.textContent = descVal;
    if (previewFrequency) previewFrequency.textContent = `Frequency: ${frequencyVal}`;
    if (previewImg) {
      previewImg.src = resolveImageUrl(wallpaperVal);
    }
  }

  function openCreateModal() {
    const modal = document.getElementById('activityModal');
    const form = document.getElementById('activityForm');
    const modalTitle = document.getElementById('modalTitle');
    if (!modal) return;

    form.reset();
    document.getElementById('activityId').value = '';
    document.getElementById('activityWallpaperUrl').value = 'uploads/activities/guard-of-honor.jpg';
    document.getElementById('activityStatus').value = 'published';
    document.getElementById('activityOrder').value = (activities.length + 1);

    if (modalTitle) modalTitle.textContent = 'Add New Activity Card';
    updateModalPreview();
    modal.classList.add('is-active');
  }

  function openEditModal(id) {
    const modal = document.getElementById('activityModal');
    const modalTitle = document.getElementById('modalTitle');
    const act = activities.find(a => a.id === parseInt(id, 10));
    if (!modal || !act) return;

    document.getElementById('activityId').value = act.id;
    document.getElementById('activityTitle').value = act.title || '';
    document.getElementById('activityCategory').value = act.category || '';
    document.getElementById('activityDescription').value = act.short_description || act.description || '';
    document.getElementById('activityWallpaperUrl').value = act.wallpaper_url || '';
    document.getElementById('activityFrequency').value = act.frequency || 'Special Occasions';
    document.getElementById('activityBadge').value = act.badge || '';
    document.getElementById('activityOrder').value = act.order_index || act.id;
    document.getElementById('activityStatus').value = act.status || 'published';

    if (modalTitle) modalTitle.textContent = `Edit Activity: ${act.title}`;
    updateModalPreview();
    modal.classList.add('is-active');
  }

  function closeModal() {
    const modal = document.getElementById('activityModal');
    if (modal) modal.classList.remove('is-active');
  }

  async function handleWallpaperUpload(file) {
    if (!file) return;
    const token = getToken();
    const formData = new FormData();
    formData.append('wallpaper', file);

    const uploadStatus = document.getElementById('uploadStatusText');
    if (uploadStatus) uploadStatus.textContent = 'Uploading wallpaper...';

    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/activities/upload`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (!res.ok) throw new Error('Upload failed');
      const data = await res.json();
      if (data && data.data && data.data.url) {
        document.getElementById('activityWallpaperUrl').value = data.data.url;
        updateModalPreview();
        if (uploadStatus) uploadStatus.textContent = '✔ Wallpaper uploaded and ready.';
      }
    } catch (err) {
      console.error('Wallpaper upload error:', err);
      if (uploadStatus) uploadStatus.textContent = '❌ Upload failed. Please use manual URL or try again.';
    }
  }

  async function saveActivity(e) {
    if (e) e.preventDefault();
    const token = getToken();

    const id = document.getElementById('activityId').value;
    const isEdit = Boolean(id);

    const title = document.getElementById('activityTitle').value.trim();
    const category = document.getElementById('activityCategory').value.trim();
    const short_description = document.getElementById('activityDescription').value.trim();
    const wallpaper_url = document.getElementById('activityWallpaperUrl').value.trim();
    const frequency = document.getElementById('activityFrequency').value.trim();
    const badge = document.getElementById('activityBadge').value.trim();
    const order_index = parseInt(document.getElementById('activityOrder').value, 10) || 0;
    const status = document.getElementById('activityStatus').value;

    if (!title) {
      alert('Activity Title is mandatory.');
      return;
    }
    if (!category) {
      alert('Category is mandatory.');
      return;
    }

    const payload = {
      title,
      category,
      short_description,
      wallpaper_url: wallpaper_url || 'assets/media/nstu-bncc-hero-poster.webp',
      frequency: frequency || 'Regular',
      badge: badge || category,
      order_index,
      status
    };

    const submitBtn = document.getElementById('saveActivityBtn');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Saving...';
    }

    try {
      const url = isEdit
        ? `${getApiBase()}/api/v1/admin/activities/${id}`
        : `${getApiBase()}/api/v1/admin/activities`;
      const method = isEdit ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        throw new Error(errJson.error?.message || 'Failed to save activity.');
      }

      const resJson = await res.json();
      closeModal();
      await loadActivities();

      // Show alert or toast
      alert(isEdit ? 'Activity updated successfully!' : 'Activity created and published successfully!');
    } catch (err) {
      alert(`Error saving activity: ${err.message}`);
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Save Activity';
      }
    }
  }

  async function toggleStatus(id) {
    const token = getToken();
    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/activities/${id}/toggle`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        await loadActivities();
      }
    } catch (err) {
      console.error('Toggle status error:', err);
    }
  }

  async function deleteActivity(id) {
    const act = activities.find(a => a.id === parseInt(id, 10));
    const title = act ? act.title : `#${id}`;
    if (!confirm(`Are you sure you want to permanently delete activity: "${title}"?`)) {
      return;
    }

    const token = getToken();
    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/activities/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!res.ok) throw new Error('Delete operation failed.');
      await loadActivities();
    } catch (err) {
      alert(`Error deleting activity: ${err.message}`);
    }
  }

  function init() {
    const token = getToken();
    if (!token) {
      window.location.href = 'login.html';
      return;
    }

    // Attach search & filter listeners
    const searchInput = document.getElementById('searchActivities');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        filterState.search = e.target.value;
        renderTable();
      });
    }

    const catSelect = document.getElementById('filterCategory');
    if (catSelect) {
      catSelect.addEventListener('change', (e) => {
        filterState.category = e.target.value;
        renderTable();
      });
    }

    const statusSelect = document.getElementById('filterStatus');
    if (statusSelect) {
      statusSelect.addEventListener('change', (e) => {
        filterState.status = e.target.value;
        renderTable();
      });
    }

    // Modal preview live inputs
    ['activityTitle', 'activityCategory', 'activityDescription', 'activityWallpaperUrl', 'activityFrequency'].forEach(id => {
      const el = document.getElementById(id);
      if (el) {
        el.addEventListener('input', updateModalPreview);
      }
    });

    // File upload drag-and-drop
    const fileInput = document.getElementById('wallpaperFileInput');
    if (fileInput) {
      fileInput.addEventListener('change', (e) => {
        if (e.target.files && e.target.files[0]) {
          handleWallpaperUpload(e.target.files[0]);
        }
      });
    }

    // Form submission
    const form = document.getElementById('activityForm');
    if (form) {
      form.addEventListener('submit', saveActivity);
    }

    // Load initial data
    loadActivities();
  }

  return {
    init,
    openCreateModal,
    openEditModal,
    closeModal,
    toggleStatus,
    deleteActivity
  };
})();

document.addEventListener('DOMContentLoaded', AdminActivities.init);
