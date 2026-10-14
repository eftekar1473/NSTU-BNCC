/**
 * NSTU BNCC — Admin Dashboard Client Controller
 * Vanilla JavaScript (ES6+)
 */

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

  // Handle Login
  async function handleLogin(email, password, statusEl) {
    if (statusEl) statusEl.innerHTML = '<div style="color: #64748b;">Authenticating regimental credentials...</div>';

    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();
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

  return {
    checkAuth,
    handleLogin,
    logout,
    populateUserInfo,
    openModal,
    closeModal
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
});
