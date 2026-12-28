/**
 * NSTU BNCC — Platoons Hierarchy & Batch Management Module
 * Handles military chain-of-command rendering, dynamic batch switching,
 * photo placeholder framing (1063 × 1299 px), and backend data synchronization.
 */

(function () {
  'use strict';

  // Default Built-in Batch Dataset (Fallback and Static Preview)
  const DEFAULT_BATCHES = [
    {
      id: 'batch-1',
      name: '1st Batch',
      academicSession: '2023–2024',
      status: '1st Pioneer Cadet Batch',
      cuo: {
        name: 'Md Himel Rana',
        role: 'Cadet Under Officer (CUO)',
        photo: '',
        rank: 'cuo'
      },
      platoon1: {
        title: 'Platoon 1 (Male Cadets)',
        badge: 'PLATOON — 01',
        sergeant: {
          name: 'Eftekar Hossen',
          role: 'Platoon Sergeant',
          photo: 'uploads/WhatsApp_Image_2026-10-15_at_8_32_11_PM_1792213258054.jpeg',
          rank: 'sgt'
        },
        sections: [
          {
            number: 1,
            title: 'Section-1',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({
              name: `Cadet Name ${i + 1}`,
              role: 'Cadet',
              photo: '',
              rank: 'cadet'
            }))
          },
          {
            number: 2,
            title: 'Section-2',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({
              name: `Cadet Name ${i + 5}`,
              role: 'Cadet',
              photo: '',
              rank: 'cadet'
            }))
          },
          {
            number: 3,
            title: 'Section-3',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({
              name: `Cadet Name ${i + 9}`,
              role: 'Cadet',
              photo: '',
              rank: 'cadet'
            }))
          }
        ]
      },
      platoon2: {
        title: 'Platoon 2 (Female Cadets)',
        badge: 'PLATOON — 02',
        sergeant: {
          name: 'Cadet Sergeant Name',
          role: 'Platoon Sergeant',
          photo: '',
          rank: 'sgt'
        },
        sections: [
          {
            number: 1,
            title: 'Section-1',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({
              name: `Cadet Name ${i + 1}`,
              role: 'Cadet',
              photo: '',
              rank: 'cadet'
            }))
          },
          {
            number: 2,
            title: 'Section-2',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({
              name: `Cadet Name ${i + 5}`,
              role: 'Cadet',
              photo: '',
              rank: 'cadet'
            }))
          },
          {
            number: 3,
            title: 'Section-3',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({
              name: `Cadet Name ${i + 9}`,
              role: 'Cadet',
              photo: '',
              rank: 'cadet'
            }))
          }
        ]
      }
    },
    {
      id: 'batch-2',
      name: '2nd Batch',
      academicSession: '2024–2025',
      status: 'Current Operational Batch',
      cuo: {
        name: 'Cadet Under Officer (2nd Batch)',
        role: 'Cadet Under Officer (CUO)',
        photo: '',
        rank: 'cuo'
      },
      platoon1: {
        title: 'Platoon 1 (Male Cadets)',
        badge: 'PLATOON — 01',
        sergeant: {
          name: 'Cadet Sergeant (2nd Batch)',
          role: 'Platoon Sergeant',
          photo: '',
          rank: 'sgt'
        },
        sections: [
          {
            number: 1,
            title: 'Section-1',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({
              name: `Cadet Name ${i + 1}`,
              role: 'Cadet',
              photo: '',
              rank: 'cadet'
            }))
          },
          {
            number: 2,
            title: 'Section-2',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({
              name: `Cadet Name ${i + 5}`,
              role: 'Cadet',
              photo: '',
              rank: 'cadet'
            }))
          },
          {
            number: 3,
            title: 'Section-3',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({
              name: `Cadet Name ${i + 9}`,
              role: 'Cadet',
              photo: '',
              rank: 'cadet'
            }))
          }
        ]
      },
      platoon2: {
        title: 'Platoon 2 (Female Cadets)',
        badge: 'PLATOON — 02',
        sergeant: {
          name: 'Cadet Sergeant (2nd Batch)',
          role: 'Platoon Sergeant',
          photo: '',
          rank: 'sgt'
        },
        sections: [
          {
            number: 1,
            title: 'Section-1',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({
              name: `Cadet Name ${i + 1}`,
              role: 'Cadet',
              photo: '',
              rank: 'cadet'
            }))
          },
          {
            number: 2,
            title: 'Section-2',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({
              name: `Cadet Name ${i + 5}`,
              role: 'Cadet',
              photo: '',
              rank: 'cadet'
            }))
          },
          {
            number: 3,
            title: 'Section-3',
            corporal: { name: 'Cadet Corporal Name', role: 'Section Commander', photo: '', rank: 'cpl' },
            lanceCorporal: { name: 'Cadet L/Cpl Name', role: 'Section 2IC', photo: '', rank: 'lcpl' },
            cadets: Array.from({ length: 4 }, (_, i) => ({
              name: `Cadet Name ${i + 9}`,
              role: 'Cadet',
              photo: '',
              rank: 'cadet'
            }))
          }
        ]
      }
    }
  ];

  // Active state store
  let activeBatches = [...DEFAULT_BATCHES];
  let currentSelectedBatchId = 'batch-1';

  function isPlaceholderCommandName(name) {
    const clean = String(name || '').trim();
    if (!clean) return true;
    return /^(Cadet Name\s*\d*|Cadet Corporal Name.*|Cadet L\/Cpl Name.*|Cadet Sergeant.*|Cadet Under Officer.*|Empty.*|\(Empty Slot\)|\(New Slot\))$/i.test(clean);
  }

  function getBatchSortKey(batch) {
    const sessionMatch = String(batch?.academicSession || '').match(/(20\d{2})/);
    const startYear = sessionMatch ? parseInt(sessionMatch[1], 10) : 0;
    const numMatch = String(batch?.name || batch?.id || '').match(/(\d+)/);
    const batchNum = numMatch ? parseInt(numMatch[1], 10) : 0;
    return { startYear, batchNum };
  }

  /**
   * Carry forward CUO & Platoon Sergeants from the latest earlier batch
   * whenever a newer batch has not filled in its own CUO / Sergeant yet.
   */
  function applyCommandInheritance(batches) {
    if (!Array.isArray(batches) || batches.length === 0) return [];
    const cloned = batches.map(b => ({
      ...b,
      cuo: b.cuo ? { ...b.cuo } : b.cuo,
      platoon1: b.platoon1 ? { ...b.platoon1, sergeant: b.platoon1.sergeant ? { ...b.platoon1.sergeant } : b.platoon1.sergeant } : b.platoon1,
      platoon2: b.platoon2 ? { ...b.platoon2, sergeant: b.platoon2.sergeant ? { ...b.platoon2.sergeant } : b.platoon2.sergeant } : b.platoon2
    }));
    const ordered = [...cloned].sort((a, b) => {
      const ka = getBatchSortKey(a);
      const kb = getBatchSortKey(b);
      if (ka.startYear !== kb.startYear) return ka.startYear - kb.startYear;
      return ka.batchNum - kb.batchNum;
    });
    let latestCuo = null;
    let latestP1Sgt = null;
    let latestP2Sgt = null;
    for (const b of ordered) {
      if (b.cuo && !isPlaceholderCommandName(b.cuo.name)) {
        latestCuo = { ...b.cuo };
      } else if (latestCuo) {
        b.cuo = { ...latestCuo };
      }
      if (b.platoon1?.sergeant && !isPlaceholderCommandName(b.platoon1.sergeant.name)) {
        latestP1Sgt = { ...b.platoon1.sergeant };
      } else if (latestP1Sgt && b.platoon1) {
        b.platoon1.sergeant = { ...latestP1Sgt };
      }
      if (b.platoon2?.sergeant && !isPlaceholderCommandName(b.platoon2.sergeant.name)) {
        latestP2Sgt = { ...b.platoon2.sergeant };
      } else if (latestP2Sgt && b.platoon2) {
        b.platoon2.sergeant = { ...latestP2Sgt };
      }
    }
    return cloned;
  }

  /**
   * Escape HTML utility to prevent XSS
   */
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function getApiBase() {
    if (typeof window === 'undefined') return '';
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || !host) {
      return '';
    }
    return 'https://nstu-bncc-backend.onrender.com';
  }

  /**
   * Resolves photo URL to appropriate origin (local or remote)
   */
  function resolvePhotoUrl(photo) {
    if (!photo || !photo.trim()) return '';
    const trimmed = photo.trim();
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
      return trimmed;
    }
    const clean = trimmed.startsWith('/') ? trimmed.slice(1) : trimmed;
    if (clean.startsWith('assets/')) {
      return clean;
    }
    const base = getApiBase();
    return base ? `${base}/${clean}` : clean;
  }

  /**
   * Renders a single cadet card with photo placeholder (1063 x 1299 px) and rank badge
   */
  function renderCadetCard(cadet, rankType, extraClass = '') {
    const photoUrl = resolvePhotoUrl(cadet.photo);
    const hasPhoto = Boolean(photoUrl);
    const svgPath = `assets/platoons/rank-${rankType}.svg`;
    const displayName = cadet.name || 'Cadet Name';
    const displayRole = cadet.role || '';

    return `
      <div class="cadet-slot-card cadet-slot-card--${rankType} ${extraClass}">
        <div class="cadet-photo-frame" title="Cadet Portrait (Aspect Ratio 1063 × 1299 px)">
          ${hasPhoto ? `
            <img class="cadet-photo-img" src="${escapeHtml(photoUrl)}" alt="${escapeHtml(displayName)}" loading="lazy" onerror="this.style.display='none'; if(this.nextElementSibling) this.nextElementSibling.style.display='flex';">
            <div class="cadet-placeholder-badge" style="display: none;">
              <img src="${svgPath}" alt="${rankType.toUpperCase()} Insignia" class="rank-insignia-svg" loading="lazy">
            </div>
          ` : `
            <div class="cadet-placeholder-badge">
              <img src="${svgPath}" alt="${rankType.toUpperCase()} Insignia" class="rank-insignia-svg" loading="lazy">
            </div>
          `}
          <span class="photo-size-spec">1063 × 1299</span>
        </div>
        <div class="cadet-meta">
          <div class="cadet-name">${escapeHtml(displayName)}</div>
          ${displayRole ? `<div class="cadet-rank-sub">${escapeHtml(displayRole)}</div>` : ''}
        </div>
      </div>
    `;
  }

  /**
   * Renders a single platoon box (Platoon 1 or Platoon 2)
   */
  function renderPlatoonBox(platoonData, platoonKey) {
    const isP2 = platoonKey === 'platoon2';
    const badgeClass = isP2 ? 'platoon-badge--female' : 'platoon-badge--male';

    return `
      <div class="platoon-box ${isP2 ? 'platoon-box--p2' : 'platoon-box--p1'}" id="${platoonKey}-box">
        <!-- Platoon Header -->
        <div class="platoon-box-header">
          <span class="platoon-badge ${badgeClass}">${escapeHtml(platoonData.badge || 'PLATOON')}</span>
          <h3 class="platoon-box-title">${escapeHtml(platoonData.title)}</h3>
        </div>

        <!-- Shared Rank Divider inside Platoon: Cadet Corporal -->
        <div class="inner-rank-divider">
          <span class="divider-line"></span>
          <span class="divider-pill">Cadet Corporal</span>
          <span class="divider-line"></span>
        </div>

        <!-- 3 Sections Row -->
        <div class="platoon-sections-grid">
          ${platoonData.sections.map(section => `
            <div class="section-column">
              <div class="section-column-header">
                <span class="section-header-title">${escapeHtml(section.title)}</span>
              </div>

              <!-- Corporal Slot -->
              <div class="section-rank-unit unit--cpl">
                ${renderCadetCard(section.corporal, 'cpl')}
              </div>

              <!-- Inner Divider: Lance Corporal -->
              <div class="section-micro-divider">
                <span>Cadet Lance Corporal</span>
              </div>

              <!-- Lance Corporal Slot -->
              <div class="section-rank-unit unit--lcpl">
                ${renderCadetCard(section.lanceCorporal, 'lcpl')}
              </div>

              <!-- Inner Divider: Cadets -->
              <div class="section-micro-divider">
                <span>Cadet</span>
              </div>

              <!-- Cadets 2x4 Grid (8 Cadets) -->
              <div class="section-cadets-grid">
                ${section.cadets.map(cadet => renderCadetCard(cadet, 'cadet', 'cadet-card--grid-item')).join('')}
              </div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  /**
   * Generates the entire military hierarchy view for a specific batch
   */
  function renderBatchHierarchy(batch) {
    return `
      <div class="batch-hierarchy-container" id="batch-view-${batch.id}" data-batch-id="${batch.id}">
        <!-- Top Level 1: Cadet Under Officer (CUO) Banner & Card -->
        <div class="hierarchy-rank-banner rank-banner--cuo">
          <div class="rank-banner-arrow rank-banner-arrow--left"></div>
          <span class="rank-banner-pill">Cadet Under Officer</span>
          <div class="rank-banner-arrow rank-banner-arrow--right"></div>
        </div>

        <!-- Command Podium: P1 Sgt (left, lower) | CUO (center, higher) | P2 Sgt (right, lower) -->
        <div class="command-podium-stage">
          <div class="podium-slot podium-slot--sgt-p1">
            <span class="podium-slot-label podium-slot-label--p1">Platoon — 01 • Sgt</span>
            ${renderCadetCard(batch.platoon1.sergeant, 'sgt', 'cadet-card--sgt-top')}
          </div>
          <div class="podium-slot podium-slot--cuo">
            ${renderCadetCard(batch.cuo, 'cuo', 'cadet-card--cuo-top')}
          </div>
          <div class="podium-slot podium-slot--sgt-p2">
            <span class="podium-slot-label podium-slot-label--p2">Platoon — 02 • Sgt</span>
            ${renderCadetCard(batch.platoon2.sergeant, 'sgt', 'cadet-card--sgt-top')}
          </div>
        </div>

        <!-- Dual Platoons Formation (Platoon-1 and Platoon-2 Side-by-Side) -->
        <div class="platoons-formation-wrapper" id="formation-${batch.id}">
          ${renderPlatoonBox(batch.platoon1, 'platoon1')}
          ${renderPlatoonBox(batch.platoon2, 'platoon2')}
        </div>
      </div>
    `;
  }

  /**
   * Populates the custom Batch Dropdown menu options
   */
  function populateBatchDropdown() {
    const dropdownMenu = document.getElementById('batchDropdownList');
    const selectedTextEl = document.getElementById('selectedBatchText');
    const headingEl = document.getElementById('batchCurrentHeading');

    if (!dropdownMenu) return;

    dropdownMenu.innerHTML = '';

    activeBatches.forEach(batch => {
      const isSelected = batch.id === currentSelectedBatchId;
      const item = document.createElement('div');
      item.className = `batch-dropdown-item ${isSelected ? 'active' : ''}`;
      item.setAttribute('role', 'option');
      item.setAttribute('data-batch-id', batch.id);
      item.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      item.innerHTML = `
        <span class="batch-item-star">★</span>
        <span class="batch-item-title">${escapeHtml(batch.name)}</span>
        ${batch.academicSession ? `<span class="batch-item-session">(${escapeHtml(batch.academicSession)})</span>` : ''}
      `;

      item.addEventListener('click', () => {
        selectBatch(batch.id);
        closeDropdown();
      });

      dropdownMenu.appendChild(item);
    });

    const activeObj = activeBatches.find(b => b.id === currentSelectedBatchId) || activeBatches[0];
    if (activeObj) {
      if (selectedTextEl) selectedTextEl.textContent = activeObj.name;
      if (headingEl) headingEl.textContent = `${activeObj.name} Hierarchy`;
    }
  }

  /**
   * Switch the visible batch.
   * Requirement 9: Only the selected batch is shown! All other batches remain strictly hidden.
   */
  function selectBatch(batchId) {
    currentSelectedBatchId = batchId;

    // Update Dropdown UI
    const selectedTextEl = document.getElementById('selectedBatchText');
    const headingEl = document.getElementById('batchCurrentHeading');
    const allItems = document.querySelectorAll('.batch-dropdown-item');

    allItems.forEach(item => {
      const isMatch = item.getAttribute('data-batch-id') === batchId;
      item.classList.toggle('active', isMatch);
      item.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });

    const targetBatch = activeBatches.find(b => b.id === batchId);
    if (targetBatch) {
      if (selectedTextEl) selectedTextEl.textContent = targetBatch.name;
      if (headingEl) headingEl.textContent = `${targetBatch.name} Hierarchy`;
    }

    // Toggle display of batch hierarchy containers
    const allBatchViews = document.querySelectorAll('.batch-hierarchy-container');
    allBatchViews.forEach(view => {
      const viewBatchId = view.getAttribute('data-batch-id');
      if (viewBatchId === batchId) {
        view.style.display = 'block';
        view.classList.remove('is-hidden');
        view.classList.add('is-active');
      } else {
        view.style.display = 'none';
        view.classList.remove('is-active');
        view.classList.add('is-hidden');
      }
    });

    // Save to session or history state without hash jump
    if (window.history && window.history.replaceState) {
      const url = new URL(window.location);
      url.searchParams.set('batch', batchId);
      window.history.replaceState({}, '', url);
    }
  }

  /**
   * Toggles dropdown open/closed state
   */
  function toggleDropdown() {
    const container = document.getElementById('batchDropdownContainer');
    const btn = document.getElementById('batchSelectBtn');
    if (!container || !btn) return;

    const isOpen = container.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
  }

  /**
   * Closes the dropdown
   */
  function closeDropdown() {
    const container = document.getElementById('batchDropdownContainer');
    const btn = document.getElementById('batchSelectBtn');
    if (container) container.classList.remove('is-open');
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }

  /**
   * Renders all batches into the DOM stage
   */
  function renderAllBatchesStage() {
    const stage = document.getElementById('hierarchyBatchesStage');
    if (!stage) return;

    stage.innerHTML = activeBatches.map(renderBatchHierarchy).join('');

    // Ensure only the selected batch is visible
    selectBatch(currentSelectedBatchId);
  }

  /**
   * Setup interactive listeners
   */
  function setupListeners() {
    const selectBtn = document.getElementById('batchSelectBtn');
    if (selectBtn) {
      selectBtn.addEventListener('click', function (e) {
        e.stopPropagation();
        toggleDropdown();
      });
    }

    // Close dropdown on outside click
    document.addEventListener('click', function (e) {
      const container = document.getElementById('batchDropdownContainer');
      if (container && !container.contains(e.target)) {
        closeDropdown();
      }
    });

    // Close dropdown on Escape key
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeDropdown();
      }
    });

    // Platoon filter buttons (Both Platoons / Platoon 1 / Platoon 2) for responsive usability
    const filterBtns = document.querySelectorAll('.platoon-view-filters .filter-btn');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', function () {
        filterBtns.forEach(b => b.classList.remove('active'));
        this.classList.add('active');

        const view = this.getAttribute('data-view');
        const stage = document.getElementById('hierarchyBatchesStage');
        if (stage) {
          stage.classList.remove('filter-view-p1', 'filter-view-p2');
          if (view === 'platoon-1') stage.classList.add('filter-view-p1');
          if (view === 'platoon-2') stage.classList.add('filter-view-p2');
        }
      });
    });
  }

  /**
   * Fetch batches via shared Edge-cached bootstrap API (same-origin first), with Render fallback
   */
  async function fetchBackendBatches() {
    if (window.BNCCLiveCache && window.BNCCLiveCache.fetchBootstrap) {
      const fresh = await window.BNCCLiveCache.fetchBootstrap();
      if (fresh && Array.isArray(fresh.platoon_batches) && fresh.platoon_batches.length > 0) {
        activeBatches = applyCommandInheritance(fresh.platoon_batches);
        renderAllBatchesStage();
        populateBatchDropdown();
        return;
      }
    }

    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
    const candidateEndpoints = isLocal
      ? ['/api/v1/platoons/batches', 'http://localhost:5000/api/v1/platoons/batches']
      : ['/api/v1/platoons/batches', 'https://nstu-bncc-backend.onrender.com/api/v1/platoons/batches'];

    for (const url of candidateEndpoints) {
      try {
        const force = window.BNCCLiveCache && window.BNCCLiveCache.shouldForceRefresh && window.BNCCLiveCache.shouldForceRefresh();
        const response = await fetch(force ? `${url}?_fresh=${Date.now()}` : url, {
          mode: 'cors',
          cache: force ? 'no-store' : 'default'
        });
        if (response.ok) {
          const json = await response.json();
          if (json.success && Array.isArray(json.data) && json.data.length > 0) {
            activeBatches = applyCommandInheritance(json.data);
            if (window.BNCCLiveCache) window.BNCCLiveCache.saveSnapshot({ platoon_batches: activeBatches });
            renderAllBatchesStage();
            populateBatchDropdown();
            return;
          }
        }
      } catch (e) {
        // Continue to next candidate
      }
    }

    // Only show hardcoded fallback if network genuinely failed
    renderAllBatchesStage();
    populateBatchDropdown();
  }

  /**
   * Public API for adding batches dynamically from backend or console
   */
  window.addPlatoonBatch = function (newBatch) {
    if (!newBatch || !newBatch.id) {
      console.error('Invalid batch object. Must have at least an "id" property.');
      return;
    }

    const existingIndex = activeBatches.findIndex(b => b.id === newBatch.id);
    if (existingIndex >= 0) {
      activeBatches[existingIndex] = newBatch;
    } else {
      activeBatches.push(newBatch);
    }

    renderAllBatchesStage();
    populateBatchDropdown();
    selectBatch(newBatch.id);
  };

  window.selectPlatoonBatch = selectBatch;

  function initModule() {
    const stage = document.getElementById('hierarchyBatchesStage');
    const snap = window.BNCCLiveCache ? window.BNCCLiveCache.getSnapshot() : null;
    const hasCachedBatches = Boolean(snap && Array.isArray(snap.platoon_batches) && snap.platoon_batches.length > 0);

    if (hasCachedBatches) {
      activeBatches = applyCommandInheritance(snap.platoon_batches);
    } else {
      activeBatches = applyCommandInheritance(DEFAULT_BATCHES);
    }

    // Check URL parameters for batch (e.g. ?batch=batch-2)
    const urlParams = new URLSearchParams(window.location.search);
    const queryBatch = urlParams.get('batch');
    if (queryBatch && activeBatches.some(b => b.id === queryBatch)) {
      currentSelectedBatchId = queryBatch;
    }

    setupListeners();

    if (hasCachedBatches) {
      // Paint latest cached batches immediately (0ms, replaces stale static HTML)
      renderAllBatchesStage();
      populateBatchDropdown();
    } else if (stage) {
      // Avoid flashing stale static hardcoded roster while fetching live data
      stage.innerHTML = '<div style="text-align: center; padding: 3.5rem 1rem; color: #cbd5e1;">Loading latest platoon roster...</div>';
      populateBatchDropdown();
    }

    // Revalidate in background via Edge-cached bootstrap API
    fetchBackendBatches();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initModule);
  } else {
    initModule();
  }
})();
