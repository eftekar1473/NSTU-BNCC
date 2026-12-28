/**
 * NSTU BNCC — Hero Background Video Controller
 * Adheres to Requirement FR-HOME-VIDEO-01 & Section 5 of SRS v2.1
 */

(function () {
  'use strict';

  const heroSection = document.querySelector('.hero');
  const heroVideo = document.querySelector('.hero__video');
  const toggleBtn = document.getElementById('heroVideoToggle');

  if (!heroSection || !heroVideo) return;

  // 1. Accessibility: Check for reduced-motion preference
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function handleReducedMotion(e) {
    if (e.matches) {
      heroVideo.pause();
      heroVideo.style.display = 'none';
      if (toggleBtn) toggleBtn.style.display = 'none';
    } else {
      heroVideo.style.display = 'block';
      if (toggleBtn) toggleBtn.style.display = 'flex';
      attemptPlay();
    }
  }

  // 2. Playback Execution with Graceful Fallback
  function attemptPlay() {
    if (motionQuery.matches) return;

    heroVideo.muted = true;
    heroVideo.playsInline = true;

    const playPromise = heroVideo.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          updateToggleButtonState(true);
        })
        .catch((error) => {
          console.warn('[NSTU BNCC Video] Autoplay blocked or restricted by browser policy:', error.message);
          // Gracefully keep poster image visible without throwing user-facing errors
          updateToggleButtonState(false);
        });
    }
  }

  // 3. User Pause / Play Control
  function updateToggleButtonState(isPlaying) {
    if (!toggleBtn) return;
    if (isPlaying) {
      toggleBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <rect x="6" y="4" width="4" height="16"></rect>
          <rect x="14" y="4" width="4" height="16"></rect>
        </svg>
        <span>Pause Video</span>
      `;
      toggleBtn.setAttribute('aria-label', 'Pause background video');
    } else {
      toggleBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <polygon points="5 3 19 12 5 21 5 3"></polygon>
        </svg>
        <span>Play Video</span>
      `;
      toggleBtn.setAttribute('aria-label', 'Play background video');
    }
  }

  if (toggleBtn) {
    toggleBtn.addEventListener('click', function () {
      if (heroVideo.paused) {
        heroVideo.play().then(() => updateToggleButtonState(true));
      } else {
        heroVideo.pause();
        updateToggleButtonState(false);
      }
    });
  }

  // 4. Initial Setup & Event Listeners
  if (motionQuery.addEventListener) {
    motionQuery.addEventListener('change', handleReducedMotion);
  } else if (motionQuery.addListener) {
    motionQuery.addListener(handleReducedMotion);
  }

  if (motionQuery.matches) {
    handleReducedMotion(motionQuery);
  } else {
    attemptPlay();
  }

  // 5. Connect to Dynamic Backend Site-Settings via shared instant cache (FR-CMS-08 & 5.8)
  function applyHeroSettings(settings) {
    if (!settings) return;
    if (window.BNCCLiveCache && window.BNCCLiveCache.applyHeroData) {
      window.BNCCLiveCache.applyHeroData(settings);
      if (settings.video_enabled !== false && settings.video_enabled !== 'false') {
        attemptPlay();
      }
      return;
    }

    const titleEl = document.querySelector('.hero__title');
    if (titleEl && settings.hero_heading) {
      const safeHeading = settings.hero_heading
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
      titleEl.innerHTML = `<span>${safeHeading}</span>`;
    }

    const taglineEl = document.querySelector('.hero__tagline');
    if (taglineEl && settings.hero_description) {
      const safeDesc = settings.hero_description
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/\n/g, '<br>');
      taglineEl.innerHTML = safeDesc;
    }

    if (settings.poster_asset_path) {
      heroVideo.setAttribute('poster', settings.poster_asset_path);
      heroSection.style.backgroundImage = `url('${settings.poster_asset_path}')`;
    }

    if (settings.video_asset_path) {
      const sourceEl = heroVideo.querySelector('source');
      if (sourceEl && sourceEl.getAttribute('src') !== settings.video_asset_path) {
        sourceEl.setAttribute('src', settings.video_asset_path);
        heroVideo.load();
        attemptPlay();
      }
    }

    if (settings.video_enabled === false || settings.video_enabled === 'false') {
      heroVideo.pause();
      heroVideo.style.display = 'none';
      if (toggleBtn) toggleBtn.style.display = 'none';
    }
  }

  async function loadAdminHeroSettings() {
    if (window.BNCCLiveCache) {
      const snap = window.BNCCLiveCache.getSnapshot();
      if (snap && snap.hero) {
        applyHeroSettings(snap.hero);
      }
      const fresh = await window.BNCCLiveCache.fetchBootstrap();
      if (fresh && fresh.hero) {
        applyHeroSettings(fresh.hero);
        return;
      }
    }

    try {
      const response = await fetch('/api/v1/site-settings');
      if (!response.ok) return;
      const data = await response.json();
      if (data && data.success && data.data) {
        applyHeroSettings(data.data);
      }
    } catch (e) {
      // Backend not currently reachable; keep static/cached markup
    }
  }

  loadAdminHeroSettings();
})();
