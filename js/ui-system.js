import { fontStyles, PDS4_COMBO_IDS, userConfig } from './config.js?v=9.0';
import { onLocalSave } from './storage.js?v=9.0';

const storageKey = 'lifetop_v1_0_data';
let initialized = false;
let toastTimer = null;

const rgb = hex => hex.replace('#', '').match(/../g).map(v => parseInt(v, 16));

export function resolveThemeMode(colorMode = 'system') {
    if (colorMode === 'light' || colorMode === 'dark') return colorMode;
    return globalThis.window?.matchMedia?.('(prefers-color-scheme: dark)')?.matches ? 'dark' : 'light';
}

function setScopeTheme(scope, mode) {
    if (scope?.dataset) scope.dataset.theme = mode;
}

export function ensureButtonFaces(root = globalThis.document?.body) {
    if (!root) return;
    const candidates = new Set();
    if (root.matches?.('.pasidea-button, .pasidea-icon-button')) candidates.add(root);
    const parentBtn = root.closest?.('.pasidea-button, .pasidea-icon-button');
    if (parentBtn) candidates.add(parentBtn);
    if (root.querySelectorAll) {
        for (const el of root.querySelectorAll('.pasidea-button, .pasidea-icon-button')) {
            candidates.add(el);
        }
    }
    for (const btn of candidates) {
        if (!btn.firstChild) continue;
        if ([...btn.children].some(ch => ch.classList?.contains('pasidea-button-face'))) continue;
        const face = document.createElement('span');
        face.className = 'pasidea-button-face';
        while (btn.firstChild) face.appendChild(btn.firstChild);
        btn.appendChild(face);
    }
}

export function showToast(message, durationMs = 3200) {
    if (!globalThis.document?.getElementById || !message) return;
    let region = document.getElementById('pasidea-toast-region');
    if (!region && document.body && typeof document.createElement === 'function') {
        region = document.createElement('div');
        region.id = 'pasidea-toast-region';
        region.className = 'pasidea-toast-region';
        region.setAttribute('role', 'status');
        region.setAttribute('aria-live', 'polite');
        region.setAttribute('aria-atomic', 'true');
        document.body.appendChild(region);
    }
    if (!region) return;
    clearTimeout(toastTimer);
    region.textContent = String(message);
    region.classList.add('is-visible');
    toastTimer = setTimeout(() => {
        region.classList.remove('is-visible');
    }, durationMs);
}

export function animateSlideSwitch(panel, direction = 1) {
    if (!panel?.classList) return;
    const root = globalThis.document?.documentElement;
    if (
        root?.dataset?.motion === 'reduced' ||
        root?.classList?.contains('reduce-motion') ||
        globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    ) {
        return;
    }
    panel.style?.setProperty?.('--pds4-slide-dir', String(direction >= 0 ? 1 : -1));
    panel.classList.remove('pds4-slide-enter');
    void panel.offsetWidth;
    panel.classList.add('pds4-slide-enter');
}

export function triggerLuminaSweep(element) {
    if (!element?.classList) return;
    const root = globalThis.document?.documentElement;
    if (
        root?.dataset?.motion === 'reduced' ||
        root?.classList?.contains('reduce-motion') ||
        globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
    ) {
        return;
    }
    const target = element.querySelector?.('.pasidea-button-face') || element;
    target.classList.remove('pasidea-lumina-sweep');
    void target.offsetWidth;
    target.classList.add('pasidea-lumina-sweep');
    setTimeout(() => target.classList?.remove('pasidea-lumina-sweep'), 560);
}

export function applyUISystemPreferences(config = userConfig) {
    const root = globalThis.document?.documentElement;
    const body = globalThis.document?.body;
    if (!root || !body) return;

    const themeSetting = ['system', 'light', 'dark'].includes(config.colorMode) ? config.colorMode : 'system';
    const mode = resolveThemeMode(themeSetting);
    const combo = PDS4_COMBO_IDS.includes(config.colorCombo) ? config.colorCombo : 'blue-breeze';
    const density = ['comfortable', 'spacious', 'compact', 'focus'].includes(config.density)
        ? config.density
        : (config.compactLayout ? 'compact' : 'comfortable');
    const comfort = ['standard', 'calm'].includes(config.comfort) ? config.comfort : 'standard';
    const isReduced = Boolean(config.reduceMotion) || config.motionMode === 'reduced';
    const motion = isReduced ? 'reduced' : (config.motionMode === 'expressive' ? 'expressive' : 'standard');

    root.dataset.theme = mode;
    root.dataset.themeSetting = themeSetting;
    root.dataset.colorMode = mode;
    root.dataset.combo = combo;
    root.dataset.density = density;
    root.dataset.comfort = comfort;
    root.dataset.motion = motion;
    root.style.colorScheme = mode;
    body.dataset.theme = mode;

    document.querySelectorAll('.ui-scope').forEach(scope => setScopeTheme(scope, mode));

    const hasCustomBackground = Boolean(config.bgImage);
    body.classList.toggle('has-custom-background', hasCustomBackground);
    body.classList.toggle('has-background-image', hasCustomBackground);
    root.classList.toggle('reduce-motion', isReduced);

    const font = fontStyles.find(item => item.family === config.fontFamily);
    body.style.setProperty(
        '--ui-clock-font',
        font && font !== fontStyles[0] ? font.family : 'var(--pasidea-font-expressive)'
    );

    const computed = getComputedStyle(root);
    const primary = computed.getPropertyValue('--pasidea-primary').trim();
    if (/^#[a-f0-9]{6}$/i.test(primary)) {
        const values = rgb(primary);
        root.style.setProperty('--ui-primary-rgb', values.join(', '));
        root.style.setProperty('--p-rgb', values.join(', '));
    }
    const surface = computed.getPropertyValue('--pasidea-surface').trim();
    root.style.backgroundColor = hasCustomBackground ? 'transparent' : surface;
}

function restorePreferences() {
    applyUISystemPreferences(userConfig);
}

export function initUISystem() {
    restorePreferences();
    ensureButtonFaces(document.body);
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
