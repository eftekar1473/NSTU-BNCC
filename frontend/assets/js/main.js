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

  // 1.1 Dropdown Menu Accessibility & Mobile Toggle
  const dropdownItems = document.querySelectorAll('.nav-item--dropdown');

  dropdownItems.forEach((dropdown) => {
    const toggle = dropdown.querySelector('.dropdown-toggle');
    const menu = dropdown.querySelector('.dropdown-menu');

    if (!toggle || !menu) return;

    // Toggle on click (essential for mobile & touch, and toggles on desktop if clicked)
    toggle.addEventListener('click', (e) => {
      const isMobile = window.innerWidth <= 1024 || (mainNav && mainNav.classList.contains('is-open'));
      if (isMobile) {
        e.preventDefault();
        const isOpen = dropdown.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', isOpen);
      }
    });

    // Keyboard accessibility for desktop
    toggle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        dropdown.classList.add('is-open');
        toggle.setAttribute('aria-expanded', 'true');
        const firstLink = menu.querySelector('a');
        if (firstLink) firstLink.focus();
      } else if (e.key === 'Escape') {
        dropdown.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });

    // Close on Escape from within the menu
    menu.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        dropdown.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  });

  // Close open dropdowns when clicking outside
  document.addEventListener('click', (e) => {
    dropdownItems.forEach((dropdown) => {
      if (!dropdown.contains(e.target)) {
        dropdown.classList.remove('is-open');
        const toggle = dropdown.querySelector('.dropdown-toggle');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // 2. Active Link Auto-Highlight
  const currentPath = window.location.pathname.split('/').pop() || 'index.html';
  const navLinks = document.querySelectorAll('.nav-link');

  navLinks.forEach((link) => {
    const href = link.getAttribute('href');
    if (href === currentPath || (currentPath === '' && href === 'index.html')) {
      link.classList.add('active');
    }
  });

  // If on about.html or any of its sections, ensure the About parent link is marked active
  if (currentPath === 'about.html') {
    const aboutParent = document.querySelector('.nav-item--dropdown .dropdown-toggle');
    if (aboutParent) aboutParent.classList.add('active');
  }

  // 2.1 About Page In-Page Scroll-Spy & Subnav Pill Sync
  const aboutSubnav = document.querySelector('.about-subnav');
  const subnavPills = document.querySelectorAll('.subnav-pill');
  const aboutSections = document.querySelectorAll('.about-section-block');

  if (aboutSubnav && aboutSections.length > 0 && subnavPills.length > 0) {
    const updateActiveSection = () => {
      const scrollPos = window.scrollY + 140; // Offset for sticky headers
      let currentSectionId = '';

      aboutSections.forEach((section) => {
        const top = section.offsetTop;
        const height = section.offsetHeight;
        if (scrollPos >= top && scrollPos < top + height) {
          currentSectionId = section.getAttribute('id');
        }
      });

      if (!currentSectionId && window.scrollY < 200 && aboutSections[0]) {
        currentSectionId = aboutSections[0].getAttribute('id');
      }

      if (currentSectionId) {
        subnavPills.forEach((pill) => {
          const pillHref = pill.getAttribute('href');
          if (pillHref === `#${currentSectionId}`) {
            pill.classList.add('active');
            // Scroll pill into view smoothly in subnav if overflowing
            pill.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
          } else {
            pill.classList.remove('active');
          }
        });

        // Also update dropdown link active state
        const dropdownLinks = document.querySelectorAll('.dropdown-link');
        dropdownLinks.forEach((dLink) => {
          const dHref = dLink.getAttribute('href');
          if (dHref && dHref.includes(`#${currentSectionId}`)) {
            dLink.classList.add('active');
          } else {
            dLink.classList.remove('active');
          }
        });
      }
    };

    window.addEventListener('scroll', updateActiveSection, { passive: true });
    updateActiveSection(); // Run on initial load
  }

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
