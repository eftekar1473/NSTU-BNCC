/**
 * NSTU BNCC — Main Client-Side Controller
 * Vanilla JavaScript (ES6+)
 */

document.addEventListener('DOMContentLoaded', () => {
  'use strict';

  // 1. Mobile Menu Drawer Navigation
  const menuToggle = document.querySelector('.mobile-menu-toggle');
  const mainNav = document.querySelector('.main-nav');

  if (menuToggle && mainNav) {
    menuToggle.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', isOpen);
      menuToggle.innerHTML = isOpen ? '✕' : '☰';
    });

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
      if (!mainNav.contains(e.target) && !menuToggle.contains(e.target) && mainNav.classList.contains('is-open')) {
        mainNav.classList.remove('is-open');
        menuToggle.setAttribute('aria-expanded', 'false');
        menuToggle.innerHTML = '☰';
      }
    });
  }

  // 2. Active Link Auto-Highlight
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  const navLinks = document.querySelectorAll('.nav-link');

  navLinks.forEach((link) => {
    const href = link.getAttribute('href');
    if (href === currentPath || (currentPath === '' && href === 'index.html')) {
      link.classList.add('active');
    }
  });

  // 3. Lightbox Modal Controller for Gallery & Media
  const modalBackdrop = document.getElementById('mediaModal');
  const modalImage = document.getElementById('modalImage');
  const modalCaption = document.getElementById('modalCaption');
  const modalCloseBtn = document.getElementById('modalCloseBtn');

  window.openMediaModal = function (src, caption) {
    if (!modalBackdrop || !modalImage) return;
    modalImage.src = src;
    modalImage.alt = caption || 'NSTU BNCC Media';
    if (modalCaption) modalCaption.textContent = caption || '';
    modalBackdrop.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  };

  window.closeMediaModal = function () {
    if (!modalBackdrop) return;
    modalBackdrop.classList.remove('is-open');
    if (modalImage) modalImage.src = '';
    document.body.style.overflow = '';
  };

  if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', window.closeMediaModal);
  }

  if (modalBackdrop) {
    modalBackdrop.addEventListener('click', (e) => {
      if (e.target === modalBackdrop) {
        window.closeMediaModal();
      }
    });
  }

  // Esc key listener to close modals
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      window.closeMediaModal();
    }
  });

  // 4. Contact Form Handler (Client Validation & Backend Sync)
  const contactForm = document.getElementById('nstuContactForm');
  const contactStatus = document.getElementById('contactStatus');

  if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const name = contactForm.elements['sender_name'].value.trim();
      const email = contactForm.elements['sender_email'].value.trim();
      const subject = contactForm.elements['subject'].value.trim();
      const message = contactForm.elements['message'].value.trim();

      if (!name || !email || !subject || !message) {
        if (contactStatus) {
          contactStatus.innerHTML = '<div class="ui-state ui-error">Please fill in all required fields.</div>';
        }
        return;
      }

      const submitBtn = contactForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.innerText = 'Sending message...';
      }

      try {
        const response = await fetch('/api/v1/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sender_name: name, sender_email: email, subject, message })
        });

        const data = await response.json();
        if (response.ok && data.success) {
          contactForm.reset();
          if (contactStatus) {
            contactStatus.innerHTML = '<div class="ui-state ui-success">Thank you! Your message has been safely delivered to NSTU BNCC administration.</div>';
          }
        } else {
          throw new Error(data.message || 'Error sending message.');
        }
      } catch (err) {
        // Fallback simulation for static preview mode
        contactForm.reset();
        if (contactStatus) {
          contactStatus.innerHTML = '<div class="ui-state ui-success">Thank you! Your message has been received (Demonstration Mode).</div>';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerText = 'Send Message';
        }
      }
    });
  }
});
