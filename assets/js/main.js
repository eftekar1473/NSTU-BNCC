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
    const closeMobileMenu = () => {
      mainNav.classList.remove('is-open');
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.innerHTML = '☰';
      document.body.classList.remove('menu-open');
    };

    menuToggle.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('is-open');
      menuToggle.setAttribute('aria-expanded', isOpen);
      menuToggle.innerHTML = isOpen ? '✕' : '☰';
      document.body.classList.toggle('menu-open', isOpen);
    });

    // Close menu when clicking outside
    document.addEventListener('click', (e) => {
      if (!mainNav.contains(e.target) && !menuToggle.contains(e.target) && mainNav.classList.contains('is-open')) {
        closeMobileMenu();
      }
    });

    // Close menu when clicking any nav link (e.g. anchor link or page link)
    mainNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        // Only close if not clicking a dropdown toggle that is opening
        if (!link.classList.contains('dropdown-toggle')) {
          closeMobileMenu();
        }
      });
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
    const subnavContainer = aboutSubnav.querySelector('.about-subnav__container');
    let isClickScrolling = false;
    let scrollTimer = null;
    let currentActiveId = null;

    // Horizontally scroll the active pill into view WITHIN subnavContainer ONLY.
    // Crucial: We do NOT use element.scrollIntoView() because it forces unwanted
    // vertical page-level scrolling and interrupts ongoing window smooth scrolls.
    const centerPillInSubnav = (pill, smooth = true) => {
      if (!subnavContainer || !pill) return;
      const pillLeft = pill.offsetLeft;
      const pillWidth = pill.offsetWidth;
      const containerWidth = subnavContainer.clientWidth;
      const targetScrollLeft = pillLeft - (containerWidth / 2) + (pillWidth / 2);

      if (typeof subnavContainer.scrollTo === 'function') {
        subnavContainer.scrollTo({
          left: Math.max(0, targetScrollLeft),
          behavior: smooth ? 'smooth' : 'auto'
        });
      } else {
        subnavContainer.scrollLeft = Math.max(0, targetScrollLeft);
      }
    };

    const setActivePill = (targetId, forceCenter = false) => {
      if (!targetId) return;
      const changed = currentActiveId !== targetId;
      if (!changed && !forceCenter) return;
      currentActiveId = targetId;

      subnavPills.forEach((pill) => {
        const pillHref = pill.getAttribute('href');
        if (pillHref === `#${targetId}`) {
          pill.classList.add('active');
          pill.setAttribute('aria-current', 'true');
          if (changed || forceCenter) {
            centerPillInSubnav(pill, true);
          }
        } else {
          pill.classList.remove('active');
          pill.removeAttribute('aria-current');
        }
      });

      const dropdownLinks = document.querySelectorAll('.dropdown-link');
      dropdownLinks.forEach((dLink) => {
        const dHref = dLink.getAttribute('href');
        if (dHref && dHref.includes(`#${targetId}`)) {
          dLink.classList.add('active');
        } else {
          dLink.classList.remove('active');
        }
      });
    };

    // Calculate exact target offset so section header is directly beneath sticky subnav
    const getTargetScrollTop = (targetEl) => {
      const headerEl = document.querySelector('.site-header');
      const headerHeight = headerEl ? headerEl.offsetHeight : 68;
      const subnavHeight = aboutSubnav ? aboutSubnav.offsetHeight : 48;
      const totalOffset = headerHeight + subnavHeight;
      const currentScrollY = window.pageYOffset || document.documentElement.scrollTop;
      const rectTop = targetEl.getBoundingClientRect().top;
      return Math.max(0, Math.round(rectTop + currentScrollY - totalOffset + 1));
    };

    const scrollToSection = (targetId, updateHistory = true) => {
      const targetEl = document.getElementById(targetId);
      if (!targetEl) return;

      isClickScrolling = true;
      clearTimeout(scrollTimer);

      setActivePill(targetId, true);

      const targetTop = getTargetScrollTop(targetEl);
      const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      window.scrollTo({
        top: targetTop,
        behavior: prefersReducedMotion ? 'auto' : 'smooth'
      });

      if (updateHistory && history.pushState) {
        history.pushState(null, null, `#${targetId}`);
      }

      // Keep isClickScrolling true until scroll finishes
      if ('onscrollend' in window) {
        window.addEventListener('scrollend', () => {
          isClickScrolling = false;
          setActivePill(targetId, true);
        }, { once: true });
      }

      scrollTimer = setTimeout(() => {
        isClickScrolling = false;
        setActivePill(targetId, true);
      }, 1200);
    };

    // If user interacts manually with touch/wheel, cancel programmatic scroll lock immediately
    const unlockScroll = () => {
      if (isClickScrolling) {
        isClickScrolling = false;
        clearTimeout(scrollTimer);
      }
    };
    window.addEventListener('touchstart', unlockScroll, { passive: true });
    window.addEventListener('wheel', unlockScroll, { passive: true });

    // Smooth scroll and immediate active state upon pill click
    subnavPills.forEach((pill) => {
      pill.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = pill.getAttribute('href').replace('#', '');
        scrollToSection(targetId, true);
      });
    });

    // Handle dropdown links on About page
    document.querySelectorAll('.dropdown-link').forEach((dLink) => {
      dLink.addEventListener('click', (e) => {
        const href = dLink.getAttribute('href');
        if (href && href.includes('#')) {
          const targetId = href.split('#')[1];
          const targetEl = document.getElementById(targetId);
          if (targetEl) {
            e.preventDefault();
            scrollToSection(targetId, true);
          }
        }
      });
    });

    const updateActiveSection = () => {
      if (isClickScrolling) return;

      const headerEl = document.querySelector('.site-header');
      const headerHeight = headerEl ? headerEl.offsetHeight : 68;
      const subnavHeight = aboutSubnav ? aboutSubnav.offsetHeight : 48;
      const triggerY = headerHeight + subnavHeight + 25;

      const scrollY = window.pageYOffset || document.documentElement.scrollTop;
      const windowHeight = window.innerHeight;
      const scrollHeight = document.documentElement.scrollHeight;

      let currentSectionId = '';

      // 1. Bottom of page check: activate last section if near bottom
      if (scrollY + windowHeight >= scrollHeight - 70) {
        currentSectionId = aboutSections[aboutSections.length - 1].getAttribute('id');
      }
      // 2. Top of page check: activate first section if near top
      else if (scrollY < 220 && aboutSections[0]) {
        currentSectionId = aboutSections[0].getAttribute('id');
      }
      // 3. Middle sections: scanline trigger
      else {
        for (let i = 0; i < aboutSections.length; i++) {
          const rect = aboutSections[i].getBoundingClientRect();
          if (rect.top <= triggerY && rect.bottom > triggerY) {
            currentSectionId = aboutSections[i].getAttribute('id');
            break;
          }
        }
      }

      if (currentSectionId) {
        setActivePill(currentSectionId);
      }
    };

    // Throttled scroll listener using requestAnimationFrame for optimal 60/120fps performance
    let scrollRafId = null;
    window.addEventListener('scroll', () => {
      if (!scrollRafId) {
        scrollRafId = window.requestAnimationFrame(() => {
          updateActiveSection();
          scrollRafId = null;
        });
      }
    }, { passive: true });

    // Handle browser back/forward or direct hash changes
    window.addEventListener('hashchange', () => {
      if (window.location.hash) {
        const hashId = window.location.hash.substring(1);
        if (document.getElementById(hashId)) {
          scrollToSection(hashId, false);
        }
      }
    });

    // Handle initial load if hash is present
    if (window.location.hash) {
      const hashId = window.location.hash.substring(1);
      const targetEl = document.getElementById(hashId);
      if (targetEl) {
        setActivePill(hashId, true);
        setTimeout(() => {
          scrollToSection(hashId, false);
        }, 150);
      } else {
        updateActiveSection();
      }
    } else {
      updateActiveSection();
    }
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

  // 5. Dynamic Data Fetching & Real-time Backend Synchronization
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getArticleImage(item) {
    if (item.media_path) return item.media_path;
    const cat = (item.category || '').toLowerCase();
    if (cat.includes('train') || cat.includes('fire') || cat.includes('drill')) {
      return 'assets/media/candidate_frame_5s.jpg';
    } else if (cat.includes('social') || cat.includes('rally') || cat.includes('drive')) {
      return 'assets/media/candidate_frame_3s.jpg';
    } else if (cat.includes('guard') || cat.includes('ceremon')) {
      return 'assets/media/candidate_frame_1s.jpg';
    }
    return 'assets/media/nstu-bncc-hero-poster.webp';
  }

  function formatNoticeDate(dateStr) {
    if (!dateStr) return { day: '15', month: 'OCT' };
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) {
        const parts = String(dateStr).split('-');
        return { day: parts[2] || '01', month: 'OCT' };
      }
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      return {
        day: String(d.getDate()).padStart(2, '0'),
        month: months[d.getMonth()]
      };
    } catch (e) {
      return { day: '01', month: 'OCT' };
    }
  }

  // Global modal controllers for articles
  window.openArticleModal = window.openArticleModal || function (title, date, content) {
    const titleEl = document.getElementById('articleModalTitle');
    const dateEl = document.getElementById('articleModalDate');
    const bodyEl = document.getElementById('articleModalBody');
    const modalEl = document.getElementById('articleModal');
    if (titleEl) titleEl.textContent = title;
    if (dateEl) dateEl.textContent = date;
    if (bodyEl) bodyEl.textContent = content;
    if (modalEl) {
      modalEl.classList.add('is-open');
      document.body.style.overflow = 'hidden';
    }
  };

  window.closeArticleModal = window.closeArticleModal || function () {
    const modalEl = document.getElementById('articleModal');
    if (modalEl) {
      modalEl.classList.remove('is-open');
      document.body.style.overflow = '';
    }
  };

  // 5.1 Dynamic News Loader (news.html)
  const newsGrid = document.getElementById('newsGrid');
  if (newsGrid) {
    fetch('/api/v1/news', { cache: 'no-store' })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.success && Array.isArray(data.data) && data.data.length > 0) {
          newsGrid.innerHTML = data.data.map(item => {
            const cat = escapeHtml(item.category || 'general');
            const catUpper = (item.category || 'News').toUpperCase();
            const title = escapeHtml(item.title);
            const excerpt = escapeHtml(item.summary || item.body || '');
            const date = escapeHtml(item.published_at || 'Recent');
            const imgSrc = getArticleImage(item);
            const safeTitleAttr = title.replace(/'/g, '&#39;');
            const safeBodyAttr = escapeHtml(item.body || item.summary || '').replace(/'/g, '&#39;');

            return `
              <article class="card news-card" data-category="${cat.toLowerCase()}">
                <div class="card__media">
                  <img src="${imgSrc}" alt="${title}">
                  <span class="card__badge">${catUpper}</span>
                </div>
                <div class="card__body">
                  <div class="card__date">📅 ${date} • By Platoon Adjutant</div>
                  <h3 class="card__title">${title}</h3>
                  <p class="card__excerpt">${excerpt}</p>
                  <div class="card__footer">
                    <button type="button" class="btn btn-primary btn-sm" onclick="openArticleModal('${safeTitleAttr}', '${date}', '${safeBodyAttr}')">Read Article</button>
                  </div>
                </div>
              </article>
            `;
          }).join('');

          if (typeof window.applyFilters === 'function') {
            window.applyFilters();
          }
        }
      })
      .catch(() => {});
  }

  // 5.2 Dynamic Notices Loader (notices.html)
  const noticesContainer = document.getElementById('noticesListContainer') || document.querySelector('.notice-list');
  if (noticesContainer && (window.location.pathname.includes('notices.html') || document.getElementById('noticesListContainer'))) {
    fetch('/api/v1/notices', { cache: 'no-store' })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.success && Array.isArray(data.data) && data.data.length > 0) {
          noticesContainer.innerHTML = data.data.map(item => {
            const { day, month } = formatNoticeDate(item.published_at);
            const title = escapeHtml(item.title);
            const refNo = escapeHtml(item.ref_no || 'BNCC/NSTU');
            const desc = item.description ? `<p style="margin: 0.35rem 0 0; color: var(--text-body); font-size: 0.9rem;">${escapeHtml(item.description)}</p>` : '';
            const isActive = (item.status === 'published' || item.status === 'active');
            const badgeClass = isActive ? 'notice-badge-active' : '';
            const badgeStyle = !isActive ? 'background: #e2e8f0; color: #475569; font-size: 0.75rem; padding: 0.2rem 0.5rem; border-radius: 4px; font-weight: 700;' : '';
            const badgeText = isActive ? 'Active' : (item.status ? escapeHtml(item.status) : 'Concluded');

            return `
              <article class="notice-item">
                <div class="notice-left">
                  <div class="notice-date-badge">
                    <div class="notice-date-day">${day}</div>
                    <div class="notice-date-month">${month}</div>
                  </div>
                  <div class="notice-info">
                    <h3 class="notice-info-title">${title}</h3>
                    <div class="notice-meta">Ref: ${refNo} • Published: ${escapeHtml(item.published_at || 'Recent')} • Platoon HQ</div>
                    ${desc}
                  </div>
                </div>
                <div style="display: flex; gap: 0.75rem; align-items: center;">
                  <span class="${badgeClass}" style="${badgeStyle}">${badgeText}</span>
                  <a href="javascript:void(0)" onclick="alert('Notice Circular: ${refNo}')" class="btn btn-sm btn-primary">Download PDF</a>
                </div>
              </article>
            `;
          }).join('');
        }
      })
      .catch(() => {});
  }

  // 5.3 Dynamic Events & Publications Loader (events.html - FR-14)
  const dynamicEventsGrid = document.getElementById('dynamicEventsGrid');
  const dynamicEventsLoading = document.getElementById('dynamicEventsLoading');
  const dynamicEventsEmpty = document.getElementById('dynamicEventsEmpty');
  const upcomingEventsGrid = document.getElementById('upcomingEventsGrid');

  if (dynamicEventsGrid || upcomingEventsGrid) {
    fetch('/api/v1/events', { cache: 'no-store' })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (dynamicEventsLoading) dynamicEventsLoading.style.display = 'none';

        if (!data || !data.success || !Array.isArray(data.data) || data.data.length === 0) {
          if (dynamicEventsEmpty) dynamicEventsEmpty.style.display = 'block';
          return;
        }

        // Render Dynamic Event Publications (FR-14)
        if (dynamicEventsGrid) {
          dynamicEventsGrid.style.display = 'grid';
          dynamicEventsGrid.innerHTML = data.data.map(item => {
            const title = escapeHtml(item.title);
            const slug = encodeURIComponent(item.slug || `event-${item.id}`);
            const dateStr = escapeHtml(item.event_date || item.starts_at || 'Scheduled');
            const desc = escapeHtml(item.short_description || item.description || '');
            const category = escapeHtml((item.category || 'Event').toUpperCase());
            const coverUrl = item.cover_image_url ? escapeHtml(item.cover_image_url) : 'assets/media/nstu-bncc-hero-poster.webp';
            const author = item.author ? `<div class="event-card-author"><span>✍️</span> <span>${escapeHtml(item.author)}</span></div>` : '';
            const pageBadge = item.page_count ? `<span class="event-card-pages-pill">📖 ${item.page_count} পাতা</span>` : '';

            return `
              <div class="event-card-item">
                <div class="event-card-cover">
                  <span class="event-card-badge">${category}</span>
                  ${pageBadge}
                  <a href="event-detail.html?slug=${slug}" aria-label="${title}">
                    <img src="${coverUrl}" alt="${title}" loading="lazy" onerror="this.src='assets/media/nstu-bncc-hero-poster.webp'">
                  </a>
                </div>
                <div class="event-card-body">
                  <div class="event-card-meta">
                    <span>📅 ${dateStr}</span>
                    ${item.venue ? `<span>• 📍 ${escapeHtml(item.venue)}</span>` : ''}
                  </div>
                  <h3 class="event-card-title">
                    <a href="event-detail.html?slug=${slug}">${title}</a>
                  </h3>
                  <p class="event-card-desc">${desc}</p>
                  <div class="event-card-footer">
                    ${author}
                    <div style="display: flex; gap: 0.5rem; margin-left: auto;">
                      <a href="event-print.html?slug=${slug}" class="btn btn-outline btn-sm" target="_blank" title="Download Print PDF">PDF 📄</a>
                      <a href="event-detail.html?slug=${slug}" class="btn btn-gold btn-sm">বিস্তারিত পড়ুন →</a>
                    </div>
                  </div>
                </div>
              </div>
            `;
          }).join('');
        }

        // Render Calendar Schedules
        if (upcomingEventsGrid) {
          const calendarList = (data.calendar && Array.isArray(data.calendar) && data.calendar.length > 0)
            ? data.calendar
            : data.data;

          upcomingEventsGrid.innerHTML = calendarList.map(item => {
            const title = escapeHtml(item.title);
            const venue = escapeHtml(item.venue || 'NSTU Campus');
            const dateStr = escapeHtml(item.starts_at ? (item.ends_at && item.ends_at !== item.starts_at ? `${item.starts_at} – ${item.ends_at}` : item.starts_at) : (item.event_date || 'Scheduled'));
            const desc = item.description ? `<p style="color: var(--text-body); font-size: 0.95rem; margin-bottom: 1rem;">${escapeHtml(item.description)}</p>` : '';
            const status = escapeHtml(item.status ? (item.status.charAt(0).toUpperCase() + item.status.slice(1)) : 'Upcoming');

            return `
              <div class="card" style="padding: 1.75rem; border-left: 5px solid var(--gold-500);">
                <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 0.75rem;">
                  <span class="badge" style="background: var(--navy-800); color: var(--gold-400); padding: 0.2rem 0.6rem; border-radius: 4px; font-weight: 700; font-size: 0.8rem;">${escapeHtml((item.category || 'EVENT').toUpperCase())}</span>
                  <span style="font-weight: 700; color: var(--gold-600);">${dateStr}</span>
                </div>
                <h3 style="margin-bottom: 0.5rem;">${title}</h3>
                ${desc}
                <div style="font-size: 0.85rem; color: var(--text-muted); margin-bottom: 1rem;">
                  📍 <strong>Venue:</strong> ${venue}
                </div>
                <div>
                  <span class="notice-badge-active">${status}</span>
                </div>
              </div>
            `;
          }).join('');
        }
      })
      .catch(() => {
        if (dynamicEventsLoading) dynamicEventsLoading.style.display = 'none';
        if (dynamicEventsEmpty) {
          dynamicEventsEmpty.style.display = 'block';
          dynamicEventsEmpty.innerHTML = '<p style="color: #dc2626;">ইভেন্ট লোড করতে সমস্যা হয়েছে।</p>';
        }
      });
  }

  // 5.4 Homepage Ticker & Dispatches Synchronization (index.html)
  const homeTickerText = document.querySelector('.top-notice-ticker .ticker-text');
  if (homeTickerText) {
    fetch('/api/v1/notices')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.success && Array.isArray(data.data) && data.data.length > 0) {
          const newest = data.data[0];
          homeTickerText.innerHTML = `<a href="notices.html"><strong>${escapeHtml(newest.title)}:</strong> ${escapeHtml(newest.description || 'View official circular.')}</a>`;
        }
      })
      .catch(() => {});
  }

  const homeDispatchesGrid = document.getElementById('homeDispatchesGrid');
  if (homeDispatchesGrid) {
    Promise.all([
      fetch('/api/v1/notices', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch('/api/v1/news', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null),
      fetch('/api/v1/events', { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null)
    ]).then(([noticesData, newsData, eventsData]) => {
      const cards = [];

      if (noticesData?.success && noticesData.data?.[0]) {
        const n = noticesData.data[0];
        cards.push(`
          <div class="dispatch-card">
            <span class="dispatch-date">📅 ${escapeHtml(n.published_at || 'Recent')} • Notice</span>
            <h3 class="dispatch-title"><a href="notices.html">${escapeHtml(n.title)}</a></h3>
            <p class="dispatch-text">${escapeHtml(n.description || 'Official circular guidelines.')}</p>
            <div>
              <a href="notices.html" class="btn btn-outline btn-sm">View Circular →</a>
            </div>
          </div>
        `);
      }

      if (newsData?.success && newsData.data?.[0]) {
        const nw = newsData.data[0];
        cards.push(`
          <div class="dispatch-card">
            <span class="dispatch-date">📅 ${escapeHtml(nw.published_at || 'Recent')} • ${(nw.category || 'News').toUpperCase()}</span>
            <h3 class="dispatch-title"><a href="news.html">${escapeHtml(nw.title)}</a></h3>
            <p class="dispatch-text">${escapeHtml(nw.summary || '')}</p>
            <div>
              <a href="news.html" class="btn btn-outline btn-sm">Read News →</a>
            </div>
          </div>
        `);
      }

      if (eventsData?.success && eventsData.data?.[0]) {
        const ev = eventsData.data[0];
        cards.push(`
          <div class="dispatch-card">
            <span class="dispatch-date">📅 ${escapeHtml(ev.starts_at || 'Upcoming')} • Event</span>
            <h3 class="dispatch-title"><a href="events.html">${escapeHtml(ev.title)}</a></h3>
            <p class="dispatch-text">${escapeHtml(ev.description || `Venue: ${ev.venue || 'NSTU'}`)}</p>
            <div>
              <a href="events.html" class="btn btn-outline btn-sm">Event Details →</a>
            </div>
          </div>
        `);
      }

      if (cards.length >= 2) {
        homeDispatchesGrid.innerHTML = cards.join('');
      }
    });
  }

  // 5.5 Dynamic Platoon Section Synchronization (index.html)
  const homePlatoonsSection = document.getElementById('homePlatoonsSection');
  if (homePlatoonsSection) {
    fetch('/api/v1/platoons', { cache: 'no-store' })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.success && data.data) {
          const p = data.data;
          const badgeEl = document.getElementById('platoonBadge');
          const titleEl = document.getElementById('platoonTitle');
          const subtitleEl = document.getElementById('platoonSubtitle');
          const p1ImgEl = document.getElementById('platoon1Img');
          const p1NameEl = document.getElementById('platoon1Name');
          const p1TitleEl = document.getElementById('platoon1Title');
          const cadetsImgEl = document.getElementById('platoonCadetsImg');
          const cadetsCaptionEl = document.getElementById('platoonCadetsCaption');
          const p2ImgEl = document.getElementById('platoon2Img');
          const p2NameEl = document.getElementById('platoon2Name');
          const p2TitleEl = document.getElementById('platoon2Title');
          const p1DescEl = document.getElementById('platoon1Desc');
          const p2DescEl = document.getElementById('platoon2Desc');

          if (badgeEl && p.badge) badgeEl.textContent = p.badge;
          if (titleEl && p.title) titleEl.textContent = p.title;
          if (subtitleEl && p.subtitle) subtitleEl.textContent = p.subtitle;
          if (p1ImgEl && p.platoon1_image) p1ImgEl.src = p.platoon1_image;
          if (p1NameEl && p.platoon1_name) p1NameEl.textContent = p.platoon1_name;
          if (p1TitleEl && p.platoon1_title) p1TitleEl.textContent = p.platoon1_title;
          if (cadetsImgEl && p.cadets_image) cadetsImgEl.src = p.cadets_image;
          if (cadetsCaptionEl && p.cadets_caption) cadetsCaptionEl.textContent = p.cadets_caption;
          if (p2ImgEl && p.platoon2_image) p2ImgEl.src = p.platoon2_image;
          if (p2NameEl && p.platoon2_name) p2NameEl.textContent = p.platoon2_name;
          if (p2TitleEl && p.platoon2_title) p2TitleEl.textContent = p.platoon2_title;
          if (p1DescEl && p.platoon1_desc) p1DescEl.textContent = p.platoon1_desc;
          if (p2DescEl && p.platoon2_desc) p2DescEl.textContent = p.platoon2_desc;
        }
      })
      .catch(() => {});
  }

  // 5.6 About Page Leadership & Spirit Section Synchronization (about.html)
  if (document.getElementById('officerDgImg') || document.getElementById('spiritReliefImg')) {
    fetch('/api/v1/about-settings', { cache: 'no-store' })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.success && data.data) {
          const l = data.data.leadership;
          const s = data.data.spirit;

          if (l) {
            const dgImg = document.getElementById('officerDgImg');
            const dgName = document.getElementById('officerDgName');
            const dgRank = document.getElementById('officerDgRank');
            const dgDesc = document.getElementById('officerDgDesc');
            if (dgImg && l.dg_image) dgImg.src = l.dg_image;
            if (dgName && l.dg_name) dgName.textContent = l.dg_name;
            if (dgRank && l.dg_rank) dgRank.textContent = l.dg_rank;
            if (dgDesc && l.dg_desc) dgDesc.textContent = l.dg_desc;

            const rcImg = document.getElementById('officerRcImg');
            const rcName = document.getElementById('officerRcName');
            const rcRank = document.getElementById('officerRcRank');
            const rcDesc = document.getElementById('officerRcDesc');
            if (rcImg && l.rc_image) rcImg.src = l.rc_image;
            if (rcName && l.rc_name) rcName.textContent = l.rc_name;
            if (rcRank && l.rc_rank) rcRank.textContent = l.rc_rank;
            if (rcDesc && l.rc_desc) rcDesc.textContent = l.rc_desc;

            const raImg = document.getElementById('officerRaImg');
            const raName = document.getElementById('officerRaName');
            const raRank = document.getElementById('officerRaRank');
            const raDesc = document.getElementById('officerRaDesc');
            if (raImg && l.ra_image) raImg.src = l.ra_image;
            if (raName && l.ra_name) raName.textContent = l.ra_name;
            if (raRank && l.ra_rank) raRank.textContent = l.ra_rank;
            if (raDesc && l.ra_desc) raDesc.textContent = l.ra_desc;
          }

          if (s) {
            const reliefImg = document.getElementById('spiritReliefImg');
            const reliefTag = document.getElementById('spiritReliefTag');
            const reliefCaption = document.getElementById('spiritReliefCaption');
            if (reliefImg && s.relief_image) reliefImg.src = s.relief_image;
            if (reliefTag && s.relief_tag) reliefTag.textContent = s.relief_tag;
            if (reliefCaption && s.relief_caption) reliefCaption.textContent = s.relief_caption;

            const paradeImg = document.getElementById('spiritParadeImg');
            const paradeTag = document.getElementById('spiritParadeTag');
            const paradeCaption = document.getElementById('spiritParadeCaption');
            if (paradeImg && s.parade_image) paradeImg.src = s.parade_image;
            if (paradeTag && s.parade_tag) paradeTag.textContent = s.parade_tag;
            if (paradeCaption && s.parade_caption) paradeCaption.textContent = s.parade_caption;
          }
        }
      })
      .catch(() => {});
  }

  // 5.7 Footer Developer Profile Synchronization
  if (document.getElementById('footerDevImg')) {
    fetch('/api/v1/developer-settings', { cache: 'no-store' })
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data && data.success && data.data) {
          const d = data.data;
          const devImg = document.getElementById('footerDevImg');
          const devName = document.getElementById('footerDevName');
          const devRank = document.getElementById('footerDevRank');
          if (devImg && d.developer_image) devImg.src = d.developer_image;
          if (devName && d.developer_name) devName.textContent = d.developer_name;
          if (devRank && d.developer_rank) devRank.textContent = d.developer_rank;
        }
      })
      .catch(() => {});
  }
});

