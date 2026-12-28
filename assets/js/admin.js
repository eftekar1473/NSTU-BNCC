/**
 * NSTU BNCC — Admin Dashboard Client Controller
 * Vanilla JavaScript (ES6+)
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

const AdminApp = (function () {
  'use strict';

  // Check login status on admin pages (except login.html)
  function checkAuth() {
    const isLoginPage = window.location.pathname.endsWith('login.html');
    const token = localStorage.getItem('nstu_bncc_token');

    if (!token && !isLoginPage) {
      window.location.href = 'login.html';
      return false;
    }
    return true;
  }

  function getApiBase() {
    if (typeof window === 'undefined') return '';
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return '';
    }
    return 'https://nstu-bncc-backend.onrender.com';
  }

  // Handle Login
  async function handleLogin(email, password, statusEl) {
    if (statusEl) statusEl.innerHTML = '<div style="color: #cbd5e1; font-size: 0.88rem;">Connecting to regimental server (server may take a few moments if waking up)...</div>';

    try {
      const url = `${getApiBase()}/api/v1/auth/login`;
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const contentType = response.headers.get('content-type') || '';
      let data = null;
      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        throw new Error('Backend server is waking up or temporarily unavailable. Please wait 10 seconds and try again.');
      }

      if (response.ok && data.success) {
        localStorage.setItem('nstu_bncc_token', data.data.token);
        localStorage.setItem('nstu_bncc_user', JSON.stringify(data.data.user));
        window.location.href = 'index.html';
      } else {
        throw new Error(data.error?.message || data.message || 'Authentication rejected. Verify credentials.');
      }
    } catch (err) {
      if (statusEl) {
        statusEl.textContent = err.message || 'Authentication failed. Verify credentials and try again.';
        statusEl.style.color = '#dc2626';
        statusEl.style.fontSize = '0.9rem';
        statusEl.style.marginTop = '0.5rem';
      }
    }
  }

  // Handle Logout
  function logout() {
    localStorage.removeItem('nstu_bncc_token');
    localStorage.removeItem('nstu_bncc_user');
    window.location.href = 'login.html';
  }

  // Load and display current user
  function populateUserInfo() {
    const userPill = document.getElementById('adminUserName');
    if (!userPill) return;
    try {
      const u = JSON.parse(localStorage.getItem('nstu_bncc_user') || '{}');
      userPill.textContent = u.name || 'Administrator';
    } catch (e) {
      userPill.textContent = 'Administrator';
    }
  }

  // Generic modal helpers
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.add('is-open');
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('is-open');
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

  function getToken() {
    return localStorage.getItem('nstu_bncc_token') || '';
  }

  // --- News Management ---
  async function loadNews() {
    const tbody = document.getElementById('newsTableBody');
    if (!tbody) return;
    try {
      const res = await fetch(`${getApiBase()}/api/v1/news`);
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        if (data.data.length === 0) {
          tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #64748b;">No news articles published yet.</td></tr>';
          return;
        }
        tbody.innerHTML = data.data.map(item => `
          <tr>
            <td><strong>${escapeHtml(item.title)}</strong></td>
            <td>${escapeHtml(item.category || 'general')}</td>
            <td><span class="admin-badge admin-badge--published">${escapeHtml(item.status || 'published')}</span></td>
            <td>${escapeHtml(item.published_at || 'N/A')}</td>
            <td>
              <button class="btn-admin btn-admin-danger" style="padding: 0.2rem 0.5rem; font-size: 0.75rem;" onclick="AdminApp.deleteNews(${item.id})">Delete</button>
            </td>
          </tr>
        `).join('');
      }
    } catch (e) {
      console.error('Failed to load news:', e);
    }
  }

  async function handleNewsSubmit(e) {
    e.preventDefault();
    const title = document.getElementById('newsTitleInput')?.value;
    const category = document.getElementById('newsCategorySelect')?.value;
    const summary = document.getElementById('newsSummaryInput')?.value;
    const body = document.getElementById('newsBodyInput')?.value;

    if (!title || !summary || !body) {
      alert('Please fill in all required fields.');
      return;
    }

    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/news`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify({ title, category, summary, body, status: 'published' })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert('News article created successfully!');
        closeModal('newsModal');
        document.getElementById('newsCreateForm')?.reset();
        loadNews();
      } else {
        alert(data.error?.message || 'Error creating news post.');
      }
    } catch (err) {
      alert('Network error connecting to backend.');
    }
  }

  async function deleteNews(id) {
    if (!confirm('Are you sure you want to delete this article?')) return;
    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/news/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${getToken()}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        loadNews();
      } else {
        alert(data.error?.message || 'Failed to delete article.');
      }
    } catch (err) {
      alert('Network error.');
    }
  }

  // --- Notices Management ---
  async function loadNotices() {
    const tbody = document.getElementById('noticesTableBody');
    if (!tbody) return;
    try {
      const res = await fetch(`${getApiBase()}/api/v1/notices`);
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        if (data.data.length === 0) {
          tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #64748b;">No circulars issued yet.</td></tr>';
          return;
        }
        tbody.innerHTML = data.data.map(item => `
          <tr>
            <td><strong>${escapeHtml(item.title)}</strong></td>
            <td>${escapeHtml(item.ref_no || 'BNCC/NSTU')}</td>
            <td>${escapeHtml(item.published_at || 'N/A')}</td>
            <td><span class="admin-badge admin-badge--published">${escapeHtml(item.status || 'Active')}</span></td>
            <td>
              <button class="btn-admin btn-admin-danger" style="padding: 0.2rem 0.5rem; font-size: 0.75rem;" onclick="AdminApp.deleteNotice(${item.id})">Delete</button>
            </td>
          </tr>
        `).join('');
      }
    } catch (e) {
      console.error('Failed to load notices:', e);
    }
  }

  async function handleNoticeSubmit(e) {
    e.preventDefault();
    const title = document.getElementById('noticeTitleInput')?.value;
    const ref_no = document.getElementById('noticeRefInput')?.value;
    const description = document.getElementById('noticeDescInput')?.value;

    if (!title || !description) {
      alert('Please fill in title and description.');
      return;
    }

    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/notices`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify({ title, ref_no, description, status: 'published' })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert('Notice issued successfully!');
        closeModal('noticeModal');
        document.getElementById('noticeCreateForm')?.reset();
        loadNotices();
      } else {
        alert(data.error?.message || 'Error issuing notice.');
      }
    } catch (err) {
      alert('Network error connecting to backend.');
    }
  }

  async function deleteNotice(id) {
    if (!confirm('Are you sure you want to delete this circular?')) return;
    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/notices/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${getToken()}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        loadNotices();
      } else {
        alert(data.error?.message || 'Failed to delete notice.');
      }
    } catch (err) {
      alert('Network error.');
    }
  }

  // --- Events Management ---
  async function loadEvents() {
    const tbody = document.getElementById('eventsTableBody');
    if (!tbody) return;
    try {
      const res = await fetch(`${getApiBase()}/api/v1/events`);
      const data = await res.json();
      if (res.ok && data.success && Array.isArray(data.data)) {
        if (data.data.length === 0) {
          tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #64748b;">No events scheduled.</td></tr>';
          return;
        }
        tbody.innerHTML = data.data.map(item => `
          <tr>
            <td><strong>${escapeHtml(item.title)}</strong></td>
            <td>${escapeHtml(item.starts_at || '')}${item.ends_at && item.ends_at !== item.starts_at ? ' – ' + escapeHtml(item.ends_at) : ''}</td>
            <td>${escapeHtml(item.venue || 'NSTU')}</td>
            <td><span class="admin-badge admin-badge--published">${escapeHtml(item.status || 'Upcoming')}</span></td>
            <td>
              <button class="btn-admin btn-admin-danger" style="padding: 0.2rem 0.5rem; font-size: 0.75rem;" onclick="AdminApp.deleteEvent(${item.id})">Cancel</button>
            </td>
          </tr>
        `).join('');
      }
    } catch (e) {
      console.error('Failed to load events:', e);
    }
  }

  async function handleEventSubmit(e) {
    e.preventDefault();
    const title = document.getElementById('eventTitleInput')?.value;
    const venue = document.getElementById('eventVenueInput')?.value;
    const starts_at = document.getElementById('eventStartDateInput')?.value;
    const ends_at = document.getElementById('eventEndDateInput')?.value;
    const description = document.getElementById('eventDescInput')?.value;

    if (!title || !venue || !starts_at) {
      alert('Please fill in title, venue, and start date.');
      return;
    }

    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/events`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify({ title, venue, starts_at, ends_at, description, status: 'scheduled' })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        alert('Event scheduled successfully!');
        closeModal('eventModal');
        document.getElementById('eventCreateForm')?.reset();
        loadEvents();
      } else {
        alert(data.error?.message || 'Error scheduling event.');
      }
    } catch (err) {
      alert('Network error connecting to backend.');
    }
  }

  async function deleteEvent(id) {
    if (!confirm('Are you sure you want to cancel this event?')) return;
    try {
      const res = await fetch(`${getApiBase()}/api/v1/admin/events/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${getToken()}`
        }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        loadEvents();
      } else {
        alert(data.error?.message || 'Failed to cancel event.');
      }
    } catch (err) {
      alert('Network error.');
    }
  }

  return {
    getApiBase,
    checkAuth,
    handleLogin,
    logout,
    populateUserInfo,
    openModal,
    closeModal,
    loadNews,
    handleNewsSubmit,
    deleteNews,
    loadNotices,
    handleNoticeSubmit,
    deleteNotice,
    loadEvents,
    handleEventSubmit,
    deleteEvent
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  AdminApp.checkAuth();
  AdminApp.populateUserInfo();

  const logoutBtn = document.getElementById('adminLogoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      AdminApp.logout();
    });
  }

  // News Page hooks
  if (document.getElementById('newsTableBody')) {
    AdminApp.loadNews();
    const newsForm = document.getElementById('newsCreateForm');
    if (newsForm) {
      newsForm.addEventListener('submit', (e) => AdminApp.handleNewsSubmit ? AdminApp.handleNewsSubmit(e) : null);
    }
  }

  // Notices Page hooks
  if (document.getElementById('noticesTableBody')) {
    AdminApp.loadNotices();
    const noticeForm = document.getElementById('noticeCreateForm');
    if (noticeForm) {
      noticeForm.addEventListener('submit', (e) => AdminApp.handleNoticeSubmit ? AdminApp.handleNoticeSubmit(e) : null);
    }
  }

  // Events Page hooks
  if (document.getElementById('eventsTableBody')) {
    AdminApp.loadEvents();
    const eventForm = document.getElementById('eventCreateForm');
    if (eventForm) {
      eventForm.addEventListener('submit', (e) => AdminApp.handleEventSubmit ? AdminApp.handleEventSubmit(e) : null);
    }
  }
});
