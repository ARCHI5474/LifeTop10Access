import {
    fontStyles,
    PDS4_COMBO_IDS,
    LOOM_SEED_TO_COMBO,
    resolveLoomSeed,
    resolveComfortMode,
    userConfig
} from './config.js?v=9.0';
import { onLocalSave } from './storage.js?v=9.0';

const storageKey = 'lifetop_v1_0_data';
const AGENCY_STATES = ['observing', 'thinking', 'drafting', 'acting', 'settled'];
const LUMINA_ACTIVE_SELECTOR = '[data-agency="thinking"], [data-agency="acting"], .loom-lumina-breath, .loom-lumina-flow, .loom-lumina-shimmer, .loom-lumina-sweep';
const MAX_CONCURRENT_LUMINA = 2;

let initialized = false;
let toastTimer = null;

const SEED_ACCENT_OKLCH = Object.freeze({
    cobalt: [0.50, 0.16, 248],
    emerald: [0.50, 0.125, 168],
    coral: [0.50, 0.135, 32],
    iris: [0.50, 0.14, 284],
    amber: [0.50, 0.105, 82],
    sakura: [0.50, 0.125, 348],
    glacier: [0.50, 0.12, 212],
    graphite: [0.50, 0.035, 255],
    blue: [0.50, 0.16, 248],
    forest: [0.50, 0.125, 168],
    sand: [0.50, 0.105, 82],
    lavender: [0.50, 0.14, 284],
    slate: [0.50, 0.035, 255]
});

function oklchToRgb255(L, C, H) {
    const hRad = (H * Math.PI) / 180;
    const a = C * Math.cos(hRad);
    const b = C * Math.sin(hRad);
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
    const toGamma = c => {
        const clamped = Math.max(0, Math.min(1, c));
        const encoded = clamped <= 0.0031308
            ? 12.92 * clamped
            : 1.055 * (clamped ** (1 / 2.4)) - 0.055;
        return Math.round(encoded * 255);
    };
    return [
        toGamma(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
        toGamma(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
        toGamma(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
    ];
}

export function resolveThemeMode(colorMode = 'system') {
    if (colorMode === 'light' || colorMode === 'dark') return colorMode;
    return globalThis.window?.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
}

export function resolveMotionMode(config = userConfig) {
    const osReduced = Boolean(globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    if (osReduced || config.reduceMotion === true || config.motionMode === 'reduced') {
        return 'reduced';
    }
    return 'standard';
}

function setScopeTheme(scope, mode) {
    if (scope?.dataset) scope.dataset.theme = mode;
}

export function ensureButtonFaces(root = globalThis.document?.body) {
    if (!root) return;
    const selector = '.loom-button, .loom-icon-button, .pasidea-button, .pasidea-icon-button';
    const candidates = new Set();
    if (root.matches?.(selector)) candidates.add(root);
    const parentBtn = root.closest?.(selector);
    if (parentBtn) candidates.add(parentBtn);
    if (root.querySelectorAll) {
        for (const el of root.querySelectorAll(selector)) {
            candidates.add(el);
        }
    }
    for (const btn of candidates) {
        const isIcon = btn.classList?.contains('loom-icon-button') || btn.classList?.contains('pasidea-icon-button');
        if (isIcon) btn.classList?.add('loom-icon-button');
        else btn.classList?.add('loom-button');
        if (!btn.firstChild) continue;
        const existingFace = [...(btn.children || [])].find(ch =>
            ch.classList?.contains('loom-button-face') || ch.classList?.contains('pasidea-button-face')
        );
        if (existingFace) {
            existingFace.classList?.add('loom-button-face', 'pasidea-button-face');
            continue;
        }
        const face = document.createElement('span');
        face.className = 'loom-button-face pasidea-button-face';
        while (btn.firstChild) face.appendChild(btn.firstChild);
        btn.appendChild(face);
    }
}

export function enforceLuminaBudget(root = globalThis.document?.body, maxConcurrent = MAX_CONCURRENT_LUMINA) {
    if (!root?.querySelectorAll) return 0;
    let activeCount = 0;
    for (const el of root.querySelectorAll(LUMINA_ACTIVE_SELECTOR)) {
        if (el.hidden || el.closest?.('[hidden]')) {
            delete el.dataset?.luminaCapped;
            continue;
        }
        activeCount += 1;
        if (activeCount > maxConcurrent) {
            if (el.dataset) el.dataset.luminaCapped = 'true';
        } else if (el.dataset) {
            delete el.dataset.luminaCapped;
        }
    }
    return Math.min(activeCount, maxConcurrent);
}

export function setAgencyState(element, state) {
    if (!element?.dataset) return;
    if (!state || !AGENCY_STATES.includes(state)) {
        delete element.dataset.agency;
    } else {
        element.dataset.agency = state;
    }
    enforceLuminaBudget();
}

export function showToast(message, optionsOrDuration = 3200) {
    if (!globalThis.document?.getElementById || !message) return;
    const options = typeof optionsOrDuration === 'number'
        ? { durationMs: optionsOrDuration }
        : (optionsOrDuration || {});
    const durationMs = Number.isFinite(options.durationMs) ? options.durationMs : 3600;

    let region = document.getElementById('pasidea-toast-region');
    if (!region && document.body && typeof document.createElement === 'function') {
        region = document.createElement('div');
        region.id = 'pasidea-toast-region';
        region.className = 'pasidea-toast-region loom-ambient';
        region.dataset.role = 'ambient';
        region.setAttribute('role', 'status');
        region.setAttribute('aria-live', 'polite');
        region.setAttribute('aria-atomic', 'true');
        document.body.appendChild(region);
    }
    if (!region) return;
    if (region.dataset) region.dataset.role = 'ambient';

    clearTimeout(toastTimer);
    if (typeof options.onAction === 'function' && options.actionLabel && typeof document.createElement === 'function') {
        region.textContent = '';
        const textSpan = document.createElement('span');
        textSpan.className = 'loom-toast-message';
        textSpan.textContent = String(message);

        const actionBtn = document.createElement('button');
        actionBtn.type = 'button';
        actionBtn.className = 'loom-button pasidea-button pasidea-button-secondary';
        actionBtn.dataset.variant = 'subtle';
        const face = document.createElement('span');
        face.className = 'loom-button-face pasidea-button-face';
        face.textContent = String(options.actionLabel);
        actionBtn.appendChild(face);
        actionBtn.addEventListener('click', () => {
            clearTimeout(toastTimer);
            region.classList.remove('is-visible');
            options.onAction();
        }, { once: true });

        region.append(textSpan, actionBtn);
    } else {
        region.textContent = String(message);
    }

    region.classList.add('is-visible');
    toastTimer = setTimeout(() => {
        region.classList.remove('is-visible');
    }, durationMs);
}

export function runViewTransition(updateFn) {
    if (typeof updateFn !== 'function') return;
    const root = globalThis.document?.documentElement;
    const isReduced = root?.dataset?.motion === 'reduced' ||
        Boolean(globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
    if (!isReduced && typeof globalThis.document?.startViewTransition === 'function') {
        return globalThis.document.startViewTransition(() => updateFn());
    }
    updateFn();
    return null;
}

export function animateSlideSwitch(element) {
    if (!element?.animate) return;
    const root = globalThis.document?.documentElement;
    if (root?.dataset?.motion === 'reduced') return;
    if (globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    element.getAnimations?.().forEach(anim => anim.cancel());
    element.animate(
        [{ opacity: 0.82, transform: 'translateY(3px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 180, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
    );
}

export function triggerLuminaSweep(element) {
    if (!element?.classList) return;
    const root = globalThis.document?.documentElement;
    if (root?.dataset?.motion === 'reduced') return;
    if (globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) return;
    element.classList.remove('loom-lumina-sweep');
    void element.offsetWidth;
    element.classList.add('loom-lumina-sweep');
    enforceLuminaBudget();
    setTimeout(() => {
        element.classList?.remove?.('loom-lumina-sweep');
        enforceLuminaBudget();
    }, 520);
}

export function applyUISystemPreferences(config = userConfig) {
    const root = globalThis.document?.documentElement;
    const body = globalThis.document?.body;
    if (!root || !body) return;

    const themeSetting = ['system', 'light', 'dark'].includes(config.colorMode) ? config.colorMode : 'system';
    const mode = resolveThemeMode(themeSetting);
    const seed = resolveLoomSeed(config.seed || config.colorCombo);
    const combo = PDS4_COMBO_IDS.includes(config.colorCombo)
        ? config.colorCombo
        : (LOOM_SEED_TO_COMBO[seed] || 'cobalt-silk');
    const density = ['comfortable', 'spacious', 'compact', 'focus'].includes(config.density)
        ? config.density
        : (config.compactLayout ? 'compact' : 'comfortable');
    const comfort = resolveComfortMode(config.comfort);
    const motion = resolveMotionMode(config);

    root.dataset.theme = mode;
    root.dataset.themeSetting = themeSetting;
    root.dataset.colorMode = mode;
    root.dataset.seed = seed;
    root.dataset.combo = combo;
    root.dataset.density = density;
    root.dataset.comfort = comfort;
    root.dataset.motion = motion;
    root.style.colorScheme = mode;
    body.dataset.theme = mode;

    document.querySelectorAll('.ui-scope').forEach(scope => setScopeTheme(scope, mode));

    const hasCustomBackground = Boolean(config.bgImage);
    const hasVariationWallpaper = Boolean(config.bgType && config.bgType !== 'canvas-clean' && config.bgType.startsWith('loom-'));
    body.classList.toggle('has-custom-background', hasCustomBackground || hasVariationWallpaper);
    body.classList.toggle('has-background-image', hasCustomBackground);
    body.classList.toggle('has-wallpaper-variation', hasVariationWallpaper && !hasCustomBackground);
    root.classList.toggle('reduce-motion', motion === 'reduced');

    const font = fontStyles.find(item => item.family === config.fontFamily);
    body.style.setProperty(
        '--ui-clock-font',
        font && font !== fontStyles[0] ? font.family : 'var(--loom-font-display)'
    );

    const [baseL, baseC, baseH] = SEED_ACCENT_OKLCH[seed] || SEED_ACCENT_OKLCH.cobalt;
    const effectiveC = comfort === 'quiet' ? Math.min(baseC, 0.06) : baseC;
    const effectiveL = mode === 'dark' ? 0.78 : baseL;
    const rgbValues = oklchToRgb255(effectiveL, mode === 'dark' ? effectiveC * 0.95 : effectiveC, baseH);
    root.style.setProperty('--ui-primary-rgb', rgbValues.join(', '));
    root.style.setProperty('--p-rgb', rgbValues.join(', '));

    const computed = getComputedStyle(root);
    const canvas = (computed.getPropertyValue('--loom-canvas') || computed.getPropertyValue('--pasidea-surface')).trim();
    root.style.backgroundColor = (hasCustomBackground || hasVariationWallpaper) ? 'transparent' : canvas;
}

function restorePreferences() {
    applyUISystemPreferences(userConfig);
}

export function initUISystem() {
    restorePreferences();
    ensureButtonFaces(document.body);
    enforceLuminaBudget(document.body);
    if (!initialized) {
        initialized = true;
        onLocalSave(restorePreferences);
        window.addEventListener('storage', event => {
            if (event.key === storageKey) {
                try {
                    applyUISystemPreferences(JSON.parse(localStorage.getItem(storageKey) || '{}'));
                } catch {
                    restorePreferences();
                }
            }
        });
        const schemeQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
        schemeQuery?.addEventListener?.('change', () => {
            if ((userConfig.colorMode || 'system') === 'system') restorePreferences();
        });
        const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        motionQuery?.addEventListener?.('change', () => {
            restorePreferences();
        });
        new MutationObserver(records => {
            const mode = document.documentElement.dataset.theme || 'light';
            for (const record of records) {
                if (record.target?.nodeType === 1) {
                    ensureButtonFaces(record.target);
                }
                for (const node of record.addedNodes) {
                    if (node.nodeType !== 1) continue;
                    if (node.matches?.('.ui-scope')) setScopeTheme(node, mode);
                    node.querySelectorAll?.('.ui-scope').forEach(scope => setScopeTheme(scope, mode));
                    ensureButtonFaces(node);
                }
            }
            enforceLuminaBudget(document.body);
        }).observe(document.body, { childList: true, subtree: true });
    }
    document.querySelectorAll('label.mini-file-label, label.background-upload-btn').forEach(label => {
        const input = label.querySelector('input[type=file]') || document.getElementById(label.getAttribute('for') || '');
        if (!input || label.dataset.keyboardReady) return;
        label.dataset.keyboardReady = 'true';
        label.tabIndex = 0;
        label.setAttribute('role', 'button');
        label.addEventListener('keydown', event => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                input.click();
            }
        });
    });
}
