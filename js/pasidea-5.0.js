/* ==========================================================================
   Pasidea DesignSystem 5.0 (PDS5) - Standard Runtime Script (Complete)
   ========================================================================== */
export function initPasideaRuntime() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__pasideaRuntimeInitialized) return;
  window.__pasideaRuntimeInitialized = true;

  const root = document.documentElement;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)') || { matches: false };
  const STORAGE_KEY = 'pasidea-ui-prefs-v5';

  // 1. rAF-Throttled Cursor-Tracking Specular Highlight (PDS5-MOT-006)
  let rafId = null;
  let lastEvent = null;
  document.addEventListener('pointermove', (e) => {
    if (reducedMotion.matches || root.dataset.motion === 'reduced' || root.dataset.comfort === 'calm' || root.dataset.surface !== 'liquid') return;
    const targetGlass = e.target?.closest?.('.pasidea-glass');
    if (!targetGlass) return;
    lastEvent = { target: targetGlass, x: e.clientX, y: e.clientY };
    if (rafId !== null) return;
    rafId = requestAnimationFrame(() => {
      if (lastEvent) {
        const rect = lastEvent.target.getBoundingClientRect();
        lastEvent.target.style.setProperty('--mouse-x', `${lastEvent.x - rect.left}px`);
        lastEvent.target.style.setProperty('--mouse-y', `${lastEvent.y - rect.top}px`);
      }
      rafId = null;
    });
  }, { passive: true });

  // 2. Material 3 Ripple & Auto-Toggle Tiles
  document.addEventListener('pointerdown', (e) => {
    if (reducedMotion.matches || root.dataset.motion === 'reduced') return;
    const host = e.target?.closest?.('.pasidea-ripple-host');
    if (!host || host.disabled) return;
    const rect = host.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const wave = document.createElement('span');
    wave.className = 'pasidea-ripple-wave';
    wave.style.width = wave.style.height = `${size}px`;
    wave.style.left = `${e.clientX - rect.left - size / 2}px`;
    wave.style.top = `${e.clientY - rect.top - size / 2}px`;
    host.appendChild(wave);
    setTimeout(() => wave.remove(), 620);
  });

  document.addEventListener('click', (e) => {
    const tile = e.target?.closest?.('[data-toggle-tile]');
    if (!tile) return;
    const next = tile.getAttribute('aria-pressed') !== 'true';
    tile.setAttribute('aria-pressed', String(next));
  });

  // 3. Global Helper API with Preference Persistence
  const savePref = (key, val) => {
    try {
      const prefs = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      prefs[key] = val;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (_) {}
  };

  let toastTimer = null;
  window.PasideaUI = {
    init() {
      try {
        const prefs = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
        Object.entries(prefs).forEach(([k, v]) => {
          if (!root.dataset[k]) root.dataset[k] = v;
        });
      } catch (_) {}
    },
    setTheme(v)   { root.dataset.theme = v;   savePref('theme', v); },
    setCombo(v)   { root.dataset.combo = v;   savePref('combo', v); },
    setSurface(v) { root.dataset.surface = v; savePref('surface', v); },
    setDensity(v) { root.dataset.density = v; savePref('density', v); },
    setComfort(v) { root.dataset.comfort = v; savePref('comfort', v); },
    setMotion(v)  { root.dataset.motion = v;  savePref('motion', v); },
    toast(message, duration = 2800) {
      const region = document.getElementById('pasidea-toast-region');
      if (!region) return;
      region.textContent = message;
      region.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => region.classList.remove('is-visible'), duration);
    }
  };
}
