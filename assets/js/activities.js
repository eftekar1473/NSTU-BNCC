/**
 * NSTU BNCC — Public Activities & Programs Controller
 * Features:
 * - Instant Stale-While-Revalidate caching via localStorage (resilient against cold-starts)
 * - Category filter tabs (Ceremonial, Military Training, Camp, Volunteerism, etc.)
 * - Instant client-side search bar
 * - High-fidelity responsive card rendering with wallpaper, category badge, and short description
 */

(function () {
  'use strict';

  const CACHE_KEY = 'nstu_bncc_activities_public_cache';
  let allActivities = [];
  let activeCategory = 'all';
  let searchQuery = '';

  function getApiBase() {
    if (typeof window === 'undefined') return '';
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1') {
      return '';
    }
    return 'https://nstu-bncc-backend.onrender.com';
  }

  function resolveImageUrl(url) {
    if (!url) return 'assets/media/nstu-bncc-hero-poster.webp';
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

  // Baseline standard starter cards (user's Guard of Honor + regimental staples)
  function getFallbackActivities() {
    return [
      {
        id: 1,
        title: "Guard of honor",
        category: "Ceremonial",
        short_description: "Prestigious ceremonial presentation offered to the Chancellor, Vice Chancellor, Army dignitaries, and state visitors during university events.",
        wallpaper_url: "uploads/activities/guard-of-honor.jpg",
        badge: "Official Contingent",
        frequency: "Special Occasions",
        status: "published",
        order_index: 1
      },
      {
        id: 2,
        title: "Drill & March-Past",
        category: "Military Training",
        short_description: "Regular squad and platoon drills instilling prompt obedience, synchronized coordination, uniform bearing, and smart regimental movement.",
        wallpaper_url: "assets/media/nstu-bncc-hero-poster.webp",
        badge: "Core Discipline",
        frequency: "Weekly",
        status: "published",
        order_index: 2
      },
      {
        id: 3,
        title: "Annual Training Camps (ATC)",
        category: "Regimental Camp",
        short_description: "Residential 10-14 day camps where cadets undergo obstacle courses, night navigation, weapon training, tactical exercises, and cultural meets.",
        wallpaper_url: "assets/media/candidate_frame_5s.jpg",
        badge: "Regimental Camp",
        frequency: "Annual",
        status: "published",
        order_index: 3
      },
      {
        id: 4,
        title: "Disaster Response & Flood Relief",
        category: "Volunteerism",
        short_description: "Mobilizing emergency food, pure drinking water, and logistics relief to affected coastal communities across Noakhali and surrounding districts.",
        wallpaper_url: "assets/media/candidate_frame_10s.jpg",
        badge: "First Responders",
        frequency: "As needed",
        status: "published",
        order_index: 4
      },
      {
        id: 5,
        title: "Voluntary Blood Donation",
        category: "Health & Welfare",
        short_description: "Annual campus blood donation camps organized in partnership with national health societies, saving lives across hospital networks.",
        wallpaper_url: "assets/media/candidate_frame_3s.jpg",
        badge: "Civic Impact",
        frequency: "Bi-annual",
        status: "published",
        order_index: 5
      },
      {
        id: 6,
        title: "First Aid & Firefighting Training",
        category: "Skill Workshop",
        short_description: "Practical training sessions in CPR, emergency casualty evacuation, triage, and fire suppression in collaboration with Bangladesh Fire Service.",
        wallpaper_url: "assets/media/candidate_frame_1s.jpg",
        badge: "Certified Modules",
        frequency: "Quarterly",
        status: "published",
        order_index: 6
      }
    ];
  }

  function renderCategoryPills(categories) {
    const filterContainer = document.getElementById('activitiesCategoryTabs');
    if (!filterContainer) return;

    const uniqueCats = ['all', ...Array.from(new Set(categories)).sort()];

    filterContainer.innerHTML = uniqueCats.map(cat => {
      const isAll = cat === 'all';
      const label = isAll ? 'All Activities' : cat;
      const isActive = activeCategory.toLowerCase() === cat.toLowerCase();

      return `
        <button type="button" class="activity-filter-pill ${isActive ? 'is-active' : ''}" data-category="${escapeHtml(cat)}">
          ${escapeHtml(label)}
        </button>
      `;
    }).join('');

    // Attach click handlers
    filterContainer.querySelectorAll('.activity-filter-pill').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCategory = btn.getAttribute('data-category');
        filterContainer.querySelectorAll('.activity-filter-pill').forEach(b => b.classList.remove('is-active'));
        btn.classList.add('is-active');
        renderCards();
      });
    });
  }

  function filterActivitiesList() {
    return allActivities.filter(item => {
      if (item.status && item.status !== 'published') return false;

      // Category filter
      if (activeCategory !== 'all') {
        if (!item.category || item.category.toLowerCase() !== activeCategory.toLowerCase()) {
          return false;
        }
      }

      // Search filter
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const text = `${item.title} ${item.category} ${item.short_description || ''} ${item.frequency || ''} ${item.badge || ''}`.toLowerCase();
        if (!text.includes(q)) return false;
      }

      return true;
    });
  }

  function renderCards() {
    const grid = document.getElementById('activitiesGrid');
    if (!grid) return;

    const items = filterActivitiesList();

    if (items.length === 0) {
      grid.innerHTML = `
        <div style="grid-column: 1 / -1; text-align: center; padding: 4rem 1rem; color: #94a3b8;">
          <div style="font-size: 2.75rem; margin-bottom: 0.75rem;">🎯</div>
          <h3 style="color: #fff; margin-bottom: 0.5rem;">No Activities Found</h3>
          <p style="font-size: 0.95rem; max-width: 480px; margin: 0 auto;">No activity matched your current search or filter criteria. Try choosing "All Activities" or clearing the search box.</p>
        </div>
      `;
      return;
    }

    grid.innerHTML = items.map(act => {
      const wallpaperUrl = resolveImageUrl(act.wallpaper_url);
      const badgeClass = getCategoryBadgeClass(act.category);
      const frequencyText = act.frequency ? `Frequency: ${escapeHtml(act.frequency)}` : (act.badge ? escapeHtml(act.badge) : 'Regular Contingent');

      return `
        <article class="activity-card" data-category="${escapeHtml(act.category || '')}">
          <div class="activity-card__media">
            <img src="${escapeHtml(wallpaperUrl)}" alt="${escapeHtml(act.title)}" loading="lazy" onerror="this.src='assets/media/nstu-bncc-hero-poster.webp'">
            <div class="activity-card__badge-wrapper">
              <span class="activity-cat-badge ${badgeClass}">${escapeHtml(act.category || 'General')}</span>
            </div>
            <div class="activity-card__overlay"></div>
          </div>
          <div class="activity-card__body">
            <h3 class="activity-card__title">${escapeHtml(act.title)}</h3>
            <p class="activity-card__excerpt">${escapeHtml(act.short_description || act.description || '')}</p>
            <div class="activity-card__footer">
              <span class="activity-card__frequency">⏱️ ${frequencyText}</span>
              <span class="activity-card__branch">NSTU BNCC</span>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  async function fetchActivities() {
    if (window.BNCCLiveCache && window.BNCCLiveCache.fetchBootstrap) {
      const fresh = await window.BNCCLiveCache.fetchBootstrap();
      if (fresh && Array.isArray(fresh.activities) && fresh.activities.length > 0) {
        allActivities = fresh.activities;
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(allActivities));
        } catch (e) {}
        const categories = fresh.activity_categories || allActivities.map(a => a.category).filter(Boolean);
        renderCategoryPills(categories);
        renderCards();
        return;
      }
    }

    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const candidateEndpoints = isLocal
      ? ['/api/v1/activities', 'http://localhost:5000/api/v1/activities']
      : ['/api/v1/activities', 'https://nstu-bncc-backend.onrender.com/api/v1/activities'];

    for (const url of candidateEndpoints) {
      try {
        const force = window.BNCCLiveCache && window.BNCCLiveCache.shouldForceRefresh && window.BNCCLiveCache.shouldForceRefresh();
        const res = await fetch(force ? `${url}?_fresh=${Date.now()}` : url, {
          cache: force ? 'no-store' : 'default'
        });

        if (res.ok) {
          const json = await res.json();
          if (json && json.success && Array.isArray(json.data) && json.data.length > 0) {
            allActivities = json.data;
            try {
              localStorage.setItem(CACHE_KEY, JSON.stringify(allActivities));
            } catch (e) {}

            const categories = json.meta?.categories || allActivities.map(a => a.category).filter(Boolean);
            renderCategoryPills(categories);
            renderCards();
            return;
          }
        }
      } catch (e) {
        // Continue to fallback candidate
      }
    }

    // Only fall back to hardcoded baseline if network/API genuinely failed
    if (allActivities.length === 0) {
      allActivities = getFallbackActivities();
      renderCategoryPills(allActivities.map(a => a.category));
      renderCards();
    }
  }

  function init() {
    // 1. Instantly check snapshot / localStorage cache for 0ms render on repeat visits
    try {
      const snap = window.BNCCLiveCache ? window.BNCCLiveCache.getSnapshot() : null;
      if (snap && Array.isArray(snap.activities) && snap.activities.length > 0) {
        allActivities = snap.activities;
        renderCategoryPills(snap.activity_categories || allActivities.map(a => a.category));
        renderCards();
      } else {
        const cached = localStorage.getItem(CACHE_KEY);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            allActivities = parsed;
            renderCategoryPills(allActivities.map(a => a.category));
            renderCards();
          }
        }
      }
    } catch (e) {}

    // If cache is empty, show subtle loading indicator instead of flashing stale hardcoded cards
    if (allActivities.length === 0) {
      const grid = document.getElementById('activitiesGridContainer');
      if (grid) {
        grid.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; padding: 3rem 1rem; color: #cbd5e1;">Loading latest activities...</div>';
      }
    }

    // 2. Attach live search listener
    const searchInput = document.getElementById('activitySearchInput');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim();
        renderCards();
      });
    }

    // 3. Revalidate and synchronize from backend API (via consolidated Edge-cached bootstrap)
    fetchActivities();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
