/**
 * NSTU BNCC — Achievements Public Client Controller
 * Conforms to:
 * - Dynamic retrieval and sorting by date (recent on top, decreasing order)
 * - Multi-parameter filtering by Camp Name, Date/Year, Category, and Keyword Search
 * - Exact visual template matching the official military achievement card
 * - Fallback resilience for static deployments
 */

const BNCCAchievements = (function () {
  'use strict';

  // State
  let achievements = [];
  let currentFilters = {
    search: '',
    camp: '',
    year: '',
    date: '',
    category: '',
    sort: 'desc' // 'desc' = newest date first (recent date on top)
  };

  // High-fidelity fallback dataset (for static file serving or backend startup)
  const FALLBACK_ACHIEVEMENTS = [
    {
      id: 1,
      award_name: "MILITARY COIN",
      award_for: "FOR TOP QUIZ PERFORMER",
      recipient_name: "SANJIDA AKTER",
      recipient_rank: "Cadet Corporal",
      camp_name: "Central Camping (02) – 2025",
      date: "2025-11-02",
      date_display: "2 November 2025",
      category: "Quiz",
      awarded_by: "Brigadier General Humayun Kabir, Sir",
      description: "Received a Military Coin from Brigadier General Humayun Kabir, Sir for securing the top position in the Quiz Session of the 10-day Central Camping (02) – 2025, organized by BNCC Training Academy, Baipail.",
      image_url: "uploads/achievements/sanjida-military-coin-photo.jpg",
      card_image_url: "uploads/achievements/sanjida-military-coin-card.jpg",
      status: "published"
    },
    {
      id: 2,
      award_name: "BEST MARCH-PAST TROPHY",
      award_for: "FOR CHAMPION MARCH-PAST DRILL CONTINGENT",
      recipient_name: "NSTU Combined Contingent",
      recipient_rank: "Platoon 1 & 2 Contingent",
      camp_name: "Mainamati Battalion Annual Camp – 2025",
      date: "2025-01-16",
      date_display: "16 January 2025",
      category: "Drill & March-Past",
      awarded_by: "Mainamati Regiment Commander",
      description: "NSTU BNCC Combined Drill Contingent secured 1st position in the Inter-Platoon March-Past Competition held at the Central Training Camp, demonstrating exceptional drill precision, synchronized footwork, and regimental discipline.",
      image_url: "assets/media/candidate_frame_1s.jpg",
      status: "published"
    },
    {
      id: 3,
      award_name: "MARKSMAN COMMENDATION BADGE",
      award_for: "FOR HIGH-PRECISION RANGE FIRING EXCELLENCE",
      recipient_name: "Selected Cadets of NSTU BNCC",
      recipient_rank: "Platoon 1 & 2 Marksmen",
      camp_name: "Annual Training Camp (ATC) – 2024",
      date: "2024-12-14",
      date_display: "14 December 2024",
      category: "Firing / Marksmanship",
      awarded_by: "Battalion Adjutant & Range Officer",
      description: "Cadets achieved outstanding precision grouping during the annual range firing evaluation with small arms, scoring above 90% accuracy and officially earning marksman qualification insignias and commendation certs.",
      image_url: "assets/media/candidate_frame_5s.jpg",
      status: "published"
    },
    {
      id: 4,
      award_name: "INTER-PLATOON FOOTBALL TROPHY",
      award_for: "FOR CHAMPION FOOTBALL SQUAD",
      recipient_name: "NSTU Platoon-1 Football Contingent",
      recipient_rank: "Platoon 1 Sports Squad",
      camp_name: "Mainamati Regiment Sports Meet – 2024",
      date: "2024-10-25",
      date_display: "25 October 2024",
      category: "Football",
      awarded_by: "Regiment Sports Officer",
      description: "Champions of the Mainamati Battalion Inter-Platoon Football Tournament 2024, displaying supreme tactical coordination, teamwork, and athletic endurance throughout 5 tournament matches without conceding a goal.",
      image_url: "assets/About/Spirit sect/WhatsApp Image 2026-10-17 at 1.06.50 AM.jpeg",
      status: "published"
    },
    {
      id: 5,
      award_name: "BADMINTON RUNNERS-UP TROPHY",
      award_for: "FOR WOMEN'S SINGLES & DOUBLES EXCELLENCE",
      recipient_name: "NSTU Platoon-2 Badminton Squad",
      recipient_rank: "Platoon 2 Female Cadets",
      camp_name: "Central Camping (01) – 2024",
      date: "2024-05-18",
      date_display: "18 May 2024",
      category: "Badminton",
      awarded_by: "BNCC Academy Sports Directorate",
      description: "Secured Runners-up position in the competitive Inter-Battalion Women's Badminton Championship held at the BNCC Training Academy, demonstrating agility, resilience, and exemplary sportsmanship.",
      image_url: "assets/media/candidate_frame_3s.jpg",
      status: "published"
    }
  ];

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Format description with highlighted golden terms
  function formatDescription(desc, item) {
    if (!desc) return '';
    let text = escapeHtml(desc);

    // List of key terms to highlight
    const terms = [
      item.award_name,
      item.camp_name,
      item.awarded_by,
      'Military Coin',
      'Central Camping (02) – 2025',
      'Central Camping (01) – 2024',
      'BNCC Training Academy, Baipail',
      'Mainamati Regiment',
      'Mainamati Battalion',
      '1st position',
      'Runners-up',
      'Champions',
      '90% accuracy',
      'Marksman'
    ].filter(Boolean);

    // Sort terms by length descending so longer phrases match first
    terms.sort((a, b) => b.length - a.length);

    terms.forEach(term => {
      const escapedTerm = escapeHtml(term);
      if (escapedTerm.length > 2) {
        const regex = new RegExp(`(${escapedTerm.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
        text = text.replace(regex, '<strong class="highlight-gold">$1</strong>');
      }
    });

    return text;
  }

  function getApiBase() {
    if (typeof window === 'undefined') return '';
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return '';
    }
    return 'https://nstu-bncc-backend.onrender.com';
  }

  function resolveImageUrl(url) {
    if (!url) return 'assets/images/bncc.png';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('blob:')) {
      return url;
    }
    const clean = url.startsWith('/') ? url.slice(1) : url;
    if (clean.startsWith('assets/')) {
      return clean;
    }
    const base = getApiBase();
    return base ? `${base}/${clean}` : clean;
  }

  // Fetch Achievements instantly from local snapshot, then revalidate via Edge-cached bootstrap API
  async function loadData() {
    const snap = window.BNCCLiveCache ? window.BNCCLiveCache.getSnapshot() : null;
    if (snap && Array.isArray(snap.achievements) && snap.achievements.length > 0) {
      achievements = snap.achievements;
      initFiltersAndUI();
    } else {
      const container = document.getElementById('achievementsListContainer');
      if (container) {
        container.innerHTML = '<div style="text-align: center; padding: 3rem 1rem; color: #cbd5e1;">Loading latest achievements...</div>';
      }
    }

    if (window.BNCCLiveCache && window.BNCCLiveCache.fetchBootstrap) {
      const fresh = await window.BNCCLiveCache.fetchBootstrap();
      if (fresh && Array.isArray(fresh.achievements) && fresh.achievements.length > 0) {
        achievements = fresh.achievements;
        initFiltersAndUI();
        return;
      }
    }

    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const candidateUrls = isLocal
      ? ['/api/v1/achievements?sort=desc']
      : ['/api/v1/achievements?sort=desc', 'https://nstu-bncc-backend.onrender.com/api/v1/achievements?sort=desc'];

    for (const apiUrl of candidateUrls) {
      try {
        const res = await fetch(apiUrl);
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.data) && json.data.length > 0) {
            achievements = json.data;
            if (window.BNCCLiveCache) window.BNCCLiveCache.saveSnapshot({ achievements });
            initFiltersAndUI();
            return;
          }
        }
      } catch (err) {}
    }

    if (achievements.length === 0) {
      console.info('[BNCC Achievements] API unavailable, utilizing embedded regimental dataset');
      achievements = FALLBACK_ACHIEVEMENTS;
      initFiltersAndUI();
    }
  }

  // Initialize filter dropdowns, pills, and listeners
  function initFiltersAndUI() {
    populateCampDropdown();
    populateCategoryTags();
    applyFiltersAndRender();
  }

  // Dynamic Camp Name Dropdown
  function populateCampDropdown() {
    const select = document.getElementById('campFilterSelect');
    if (!select) return;

    const camps = new Set();
    achievements.forEach(a => {
      if (a.camp_name && a.camp_name.trim()) camps.add(a.camp_name.trim());
    });

    const sortedCamps = Array.from(camps).sort();
    select.innerHTML = '<option value="">All Camps &amp; Events</option>' +
      sortedCamps.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  }

  // Dynamic Category Tags
  function populateCategoryTags() {
    const container = document.getElementById('categoryTagsContainer');
    if (!container) return;

    const categories = new Set();
    achievements.forEach(a => {
      if (a.category && a.category.trim()) categories.add(a.category.trim());
    });

    let html = `
      <span class="achieve-tag-label">Discipline / Award For:</span>
      <button type="button" class="achieve-pill-btn active" data-category="">All Categories</button>
    `;

    categories.forEach(cat => {
      html += `<button type="button" class="achieve-pill-btn" data-category="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`;
    });

    container.innerHTML = html;

    // Attach click events
    container.querySelectorAll('.achieve-pill-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        container.querySelectorAll('.achieve-pill-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilters.category = btn.getAttribute('data-category') || '';
        applyFiltersAndRender();
      });
    });
  }

  // Main Filter and Sort Evaluation
  function getFilteredAchievements() {
    let result = [...achievements];

    // Keyword Search
    if (currentFilters.search.trim()) {
      const q = currentFilters.search.trim().toLowerCase();
      result = result.filter(item => {
        const text = [
          item.award_name,
          item.award_for,
          item.recipient_name,
          item.recipient_rank,
          item.camp_name,
          item.category,
          item.description,
          item.awarded_by
        ].filter(Boolean).join(' ').toLowerCase();
        return text.includes(q);
      });
    }

    // Filter by Camp Name
    if (currentFilters.camp) {
      const qCamp = currentFilters.camp.toLowerCase();
      result = result.filter(item => (item.camp_name || '').toLowerCase() === qCamp);
    }

    // Filter by Category
    if (currentFilters.category) {
      const qCat = currentFilters.category.toLowerCase();
      result = result.filter(item => (item.category || '').toLowerCase() === qCat);
    }

    // Filter by Year
    if (currentFilters.year && currentFilters.year !== 'all') {
      result = result.filter(item => {
        if (!item.date) return false;
        return item.date.startsWith(currentFilters.year) || (item.date_display && item.date_display.includes(currentFilters.year));
      });
    }

    // Filter by exact date
    if (currentFilters.date) {
      result = result.filter(item => item.date === currentFilters.date);
    }

    // ALWAYS pin the 2 featured current achievements at the very top:
    // #1: Military Coin (Sanzida/Sanjida Akter, id 1)
    // #2: Price Money (Maisha, id 2)
    // then sort remaining cards by date (default DESC = newest first)
    const getPinnedPriority = (item) => {
      const id = Number(item?.id);
      const award = String(item?.award_name || '');
      const recipient = String(item?.recipient_name || '');
      if (id === 1 || (/military\s*coin/i.test(award) && /san[jz]ida/i.test(recipient))) return 2;
      if ((id === 2 && !/best\s*march/i.test(award)) || (/pri[cz]e\s*money/i.test(award) && /maisha/i.test(recipient))) return 1;
      return 0;
    };
    result.sort((a, b) => {
      const aPin = getPinnedPriority(a);
      const bPin = getPinnedPriority(b);
      if (aPin !== bPin) return bPin - aPin;

      const dateA = new Date(a.date || 0).getTime();
      const dateB = new Date(b.date || 0).getTime();
      if (currentFilters.sort === 'asc') {
        return dateA - dateB;
      }
      return dateB - dateA; // Descending order (recent first)
    });

    return result;
  }

  // Generate Single Achievement Card Template (Official Replica)
  function buildAchievementCardHtml(item) {
    const formattedDesc = formatDescription(item.description, item);
    const photoUrl = resolveImageUrl(item.image_url);
    const dateText = item.date_display || item.date || 'Honors Distinction';

    return `
      <div class="achieve-timeline-node-wrapper" id="achievement-${item.id}">
        <!-- Glowing Timeline Node -->
        <div class="achieve-timeline-node" title="${escapeHtml(dateText)}"></div>

        <!-- Official Military Card Template -->
        <article class="bncc-card">
          <!-- Background Soldier Silhouette -->
          <div class="bncc-card__bg-troops" aria-hidden="true"></div>
          <div class="bncc-card__tactical-accent" aria-hidden="true"></div>

          <div class="bncc-card__inner">
            <!-- Left Column: Photo & Recipient Badge -->
            <div class="bncc-card__left">
              <div class="bncc-card__photo-frame">
                <img 
                  src="${escapeHtml(photoUrl)}" 
                  alt="${escapeHtml(item.award_name)} - ${escapeHtml(item.recipient_name)}" 
                  class="bncc-card__photo"
                  loading="lazy"
                  onerror="this.onerror=null; this.src='assets/images/bncc.png';"
                >
              </div>

              <!-- Recipient Identity (Bottom Left) -->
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
                  <div class="bncc-card__cadet-rank">${escapeHtml(item.recipient_rank || 'Cadet')}</div>
                  <h4 class="bncc-card__cadet-name">${escapeHtml(item.recipient_name || 'NSTU CADET')}</h4>
                </div>
              </div>
            </div>

            <!-- Right Column: Honors Info -->
            <div class="bncc-card__right">
              <!-- Top Row: Pill Badge and BNCC Crest -->
              <div class="bncc-card__header-row">
                <div class="bncc-card__pill">ACHIEVEMENT</div>
                <img src="assets/images/bncc.png" alt="BNCC Crest" class="bncc-card__crest" width="60" height="60">
              </div>

              <!-- Award Title & Subheading -->
              <h2 class="bncc-card__award-title">${escapeHtml(item.award_name)}</h2>
              ${item.award_for ? `<div class="bncc-card__award-for">${escapeHtml(item.award_for)}</div>` : ''}

              <!-- Golden Rule Divider -->
              <div class="bncc-card__gold-divider"></div>

              <!-- Detailed Description -->
              <p class="bncc-card__description">
                ${formattedDesc}
              </p>

              <!-- Meta Tags (Camp & Category) -->
              <div class="bncc-card__meta-tags">
                ${item.camp_name ? `<span class="bncc-card__meta-badge bncc-card__meta-badge--camp">⛺ ${escapeHtml(item.camp_name)}</span>` : ''}
                ${item.category ? `<span class="bncc-card__meta-badge bncc-card__meta-badge--category">🏷️ ${escapeHtml(item.category)}</span>` : ''}
                ${item.awarded_by ? `<span class="bncc-card__meta-badge">🎖️ Awarded by: ${escapeHtml(item.awarded_by)}</span>` : ''}
              </div>

              <!-- Tactical Date Badge (Cyber glowing badge with calendar icon) -->
              <div class="bncc-card__date-box">
                <span class="bncc-card__date-icon" aria-hidden="true">📅</span>
                <span>${escapeHtml(dateText)}</span>
              </div>

              <!-- Bottom Bar: Watermark & Card Actions -->
              <div class="bncc-card__bottom-bar">
                <div class="bncc-card__watermark">NSTU BNCC</div>
                <div class="bncc-card__actions">
                  <button type="button" class="bncc-card__action-btn" onclick="BNCCAchievements.openModal(${item.id})">
                    <span>🔍</span> Full Card
                  </button>
                  <button type="button" class="bncc-card__action-btn" onclick="BNCCAchievements.shareCard(${item.id})">
                    <span>🔗</span> Share
                  </button>
                </div>
              </div>
            </div>
          </div>
        </article>
      </div>
    `;
  }

  // Apply filters and render cards into timeline
  function applyFiltersAndRender() {
    const container = document.getElementById('achievementsListContainer');
    const countEl = document.getElementById('resultsCountNumber');
    const resetBtn = document.getElementById('resetFiltersBtn');

    if (!container) return;

    const filtered = getFilteredAchievements();

    // Update count indicator
    if (countEl) {
      countEl.textContent = filtered.length;
    }

    // Show/hide reset button
    const hasActiveFilters = Boolean(
      currentFilters.search || 
      currentFilters.camp || 
      currentFilters.year || 
      currentFilters.date || 
      currentFilters.category ||
      currentFilters.sort !== 'desc'
    );

    if (resetBtn) {
      resetBtn.style.display = hasActiveFilters ? 'inline-flex' : 'none';
    }

    // Render empty state or cards
    if (filtered.length === 0) {
      container.innerHTML = `
        <div class="achieve-empty-state">
          <span class="achieve-empty-state__icon">🔍</span>
          <h3 class="achieve-empty-state__title">No Achievements Found</h3>
          <p class="achieve-empty-state__desc">
            No regimental records match your current search and filter criteria. Try broadening your keywords or resetting filters.
          </p>
          <button type="button" class="btn-primary" onclick="BNCCAchievements.resetFilters()" style="padding: 0.6rem 1.5rem; border-radius: 8px;">
            Reset All Filters
          </button>
        </div>
      `;
      return;
    }

    container.innerHTML = filtered.map(item => buildAchievementCardHtml(item)).join('');
  }

  // Reset all filters to default state
  function resetFilters() {
    currentFilters = {
      search: '',
      camp: '',
      year: '',
      date: '',
      category: '',
      sort: 'desc'
    };

    const searchInput = document.getElementById('achieveSearchInput');
    if (searchInput) searchInput.value = '';

    const campSelect = document.getElementById('campFilterSelect');
    if (campSelect) campSelect.value = '';

    const yearSelect = document.getElementById('yearFilterSelect');
    if (yearSelect) yearSelect.value = '';

    const datePicker = document.getElementById('exactDatePicker');
    if (datePicker) datePicker.value = '';

    const sortBtnText = document.getElementById('sortBtnText');
    if (sortBtnText) sortBtnText.textContent = '📅 Newest First';

    const categoryBtns = document.querySelectorAll('#categoryTagsContainer .achieve-pill-btn');
    categoryBtns.forEach((btn, idx) => {
      if (idx === 0) btn.classList.add('active');
      else btn.classList.remove('active');
    });

    applyFiltersAndRender();
  }

  // Toggle Date Sort (Recent First vs Oldest First)
  function toggleSort() {
    currentFilters.sort = currentFilters.sort === 'desc' ? 'asc' : 'desc';
    const sortBtnText = document.getElementById('sortBtnText');
    if (sortBtnText) {
      sortBtnText.textContent = currentFilters.sort === 'desc' ? '📅 Newest First' : '📅 Oldest First';
    }
    applyFiltersAndRender();
  }

  // Modal Card Inspection
  function openModal(id) {
    const item = achievements.find(a => a.id === id);
    if (!item) return;

    const modal = document.getElementById('achievementModal');
    const modalContent = document.getElementById('achievementModalContent');
    if (!modal || !modalContent) return;

    modalContent.innerHTML = buildAchievementCardHtml(item);
    // Remove the timeline node wrapper padding inside modal
    const node = modalContent.querySelector('.achieve-timeline-node');
    if (node) node.remove();
    const wrapper = modalContent.querySelector('.achieve-timeline-node-wrapper');
    if (wrapper) wrapper.style.paddingLeft = '0';

    modal.classList.add('is-open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    const modal = document.getElementById('achievementModal');
    if (modal) {
      modal.classList.remove('is-open');
      document.body.style.overflow = '';
    }
  }

  // Share Card Link
  function shareCard(id) {
    const url = `${window.location.origin}${window.location.pathname}#achievement-${id}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url).then(() => {
        alert('Direct link to this achievement card copied to clipboard!');
      }).catch(() => {
        prompt('Copy link to this achievement:', url);
      });
    } else {
      prompt('Copy link to this achievement:', url);
    }
  }

  // Setup event listeners on DOM Ready
  function initListeners() {
    const searchInput = document.getElementById('achieveSearchInput');
    if (searchInput) {
      let debounceTimer = null;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          currentFilters.search = e.target.value;
          applyFiltersAndRender();
        }, 150);
      });
    }

    const campSelect = document.getElementById('campFilterSelect');
    if (campSelect) {
      campSelect.addEventListener('change', (e) => {
        currentFilters.camp = e.target.value;
        applyFiltersAndRender();
      });
    }

    const yearSelect = document.getElementById('yearFilterSelect');
    if (yearSelect) {
      yearSelect.addEventListener('change', (e) => {
        currentFilters.year = e.target.value;
        applyFiltersAndRender();
      });
    }

    const datePicker = document.getElementById('exactDatePicker');
    if (datePicker) {
      datePicker.addEventListener('change', (e) => {
        currentFilters.date = e.target.value;
        applyFiltersAndRender();
      });
    }

    const sortBtn = document.getElementById('sortToggleBtn');
    if (sortBtn) {
      sortBtn.addEventListener('click', toggleSort);
    }

    const resetBtn = document.getElementById('resetFiltersBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', resetFilters);
    }

    // Modal background close
    const modal = document.getElementById('achievementModal');
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeModal();
      });
    }

    const modalCloseBtn = document.getElementById('achievementModalCloseBtn');
    if (modalCloseBtn) {
      modalCloseBtn.addEventListener('click', closeModal);
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });
  }

  // Public API
  return {
    init: function () {
      initListeners();
      loadData();
    },
    resetFilters,
    toggleSort,
    openModal,
    closeModal,
    shareCard
  };
})();

document.addEventListener('DOMContentLoaded', () => {
  BNCCAchievements.init();
});
