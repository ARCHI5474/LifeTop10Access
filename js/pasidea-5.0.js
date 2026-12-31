/* ==========================================================================
   Pasidea SimpleSystem 1.0 (PSS1) — Lightweight Runtime
   (PSS1-CON-004: Zero decorative cursor-tracking specular highlights or ripple waves)
   ========================================================================== */
export function initPasideaRuntime() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  if (window.__pasideaRuntimeInitialized) return;
  window.__pasideaRuntimeInitialized = true;

  const root = document.documentElement;
  const STORAGE_KEY = 'pasidea-ui-prefs-v5';

  // Toggle Tiles (aria-pressed tactile morphing)
  document.addEventListener('click', (e) => {
    const tile = e.target?.closest?.('[data-toggle-tile]');
    if (!tile) return;
    const next = tile.getAttribute('aria-pressed') !== 'true';
    tile.setAttribute('aria-pressed', String(next));
  });

  // Global Helper API with Preference Persistence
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
    toast(message, duration = 4000) {
      const region = document.getElementById('pasidea-toast-region');
      if (!region) return;
      region.textContent = message;
      region.classList.add('is-visible');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => region.classList.remove('is-visible'), duration);
    }
  };
}
