import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBackup, createBackup } from '../js/data-management.js?v=9.0';
import {
    userConfig,
    PDS5_COMBO_IDS,
    PDS5_COMFORT_MODES,
    PDS5_SURFACE_MODES,
    resolveLoomSeed,
    resolveComfortMode
} from '../js/config.js?v=9.0';
import {
    resolveThemeMode,
    resolveMotionMode,
    applyUISystemPreferences,
    enforceLuminaBudget,
    setAgencyState,
    runViewTransition,
    showToast
} from '../js/ui-system.js?v=10-access-plus';
import { APP_VIEWS } from '../js/app-nav.js';
import { KEEP_NOTE_COLORS } from '../js/memo.js?v=9.0';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 0. Verify Pasidea DesignSystem 5.0 specification & stylesheet exist
assert.ok(existsSync(path.join(root, 'DesignSystem/PASIDEA_DESIGN_SYSTEM_5.0.md')), 'PASIDEA_DESIGN_SYSTEM_5.0.md must exist');
assert.ok(existsSync(path.join(root, 'css/pasidea-5.0.css')), 'css/pasidea-5.0.css must exist');
assert.ok(existsSync(path.join(root, 'css/pds5-app.css')), 'css/pds5-app.css must exist');
assert.ok(existsSync(path.join(root, 'js/pasidea-5.0.js')), 'js/pasidea-5.0.js must exist');

// 1. Verify pasidea-5.0.css contains all 5 renewed Color Combos, 5-step Surface hierarchy, Liquid Glass, Gummy Tactility & Lumina
const pds5Css = readFileSync(path.join(root, 'css/pasidea-5.0.css'), 'utf8');
for (const token of [
    '--pasidea-surface:',
    '--pasidea-surface-container-lowest:',
    '--pasidea-surface-container-low:',
    '--pasidea-surface-container:',
    '--pasidea-surface-container-high:',
    '--pasidea-surface-container-highest:',
    '--pasidea-glass-blur: 24px',
    '--pasidea-radius-md: 16px',
    '--pasidea-radius-lg: 24px',
    '--pasidea-radius-xl: 32px',
    '--pasidea-radius-full: 9999px',
    '--pasidea-control-height: 48px',
    '--pasidea-scale-b2-press: 0.96',
    '.pasidea-glass',
    '.pasidea-glass-pill',
    '.pasidea-glass-primary',
    '.pasidea-ambient-canvas',
    '.pasidea-ripple-host',
    '.pasidea-lumina-sweep',
    'data-combo="verbena-sage"',
    'data-combo="terracotta-warm"',
    'data-combo="iris-prism"',
    'data-combo="obsidian-slate"',
    'data-comfort="calm"',
    'data-motion="reduced"',
    'prefers-reduced-transparency: reduce',
    'prefers-reduced-motion: reduce'
]) {
    assert.ok(pds5Css.includes(token), `pasidea-5.0.css must define ${token}`);
}
assert.equal(PDS5_COMBO_IDS.length, 5, 'PDS5 registers 5 renewed Color Combos');
assert.deepEqual(PDS5_COMFORT_MODES, ['standard', 'calm']);
assert.deepEqual(PDS5_SURFACE_MODES, ['liquid', 'solid']);
assert.deepEqual(APP_VIEWS, ['home', 'schedule', 'memo', 'clock', 'games']);
assert.equal(KEEP_NOTE_COLORS.length, 8);

// 2. Verify CSS brace balance, PDS5-COL-001 (zero hardcoded hex/rgb in pds5-app.css), and token definitions
const allCssFiles = ['css/pasidea-5.0.css', 'css/35-unified-ui.css', 'css/gamebox-plus.css', 'css/pds5-app.css'];
const definedTokens = new Set();
for (const cssRel of allCssFiles) {
    const raw = readFileSync(path.join(root, cssRel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const opens = (raw.match(/\{/g) || []).length;
    const closes = (raw.match(/\}/g) || []).length;
    assert.equal(opens, closes, `Balanced CSS braces in ${cssRel}`);
    for (const [, def] of raw.matchAll(/(--(?:loom|pasidea)-[a-z0-9-]+)\s*:/g)) {
        definedTokens.add(def);
    }
}
const appCssRaw = readFileSync(path.join(root, 'css/pds5-app.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
assert.doesNotMatch(appCssRaw, /#[0-9a-fA-F]{3,8}\b/, 'pds5-app.css must not hardcode hex colors (PDS5-COL-001)');
assert.doesNotMatch(appCssRaw, /\brgba?\s*\(|\bhsla?\s*\(/i, 'pds5-app.css must not hardcode rgb()/hsl() colors (PDS5-COL-001)');
for (const [, ref] of appCssRaw.matchAll(/var\(\s*(--(?:loom|pasidea)-[a-z0-9-]+)/g)) {
    assert.ok(definedTokens.has(ref), `pds5-app.css references undefined token ${ref}`);
}

// 3. Verify zero native alert()/confirm()/prompt() across js/
for (const jsFile of readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js'))) {
    const src = readFileSync(path.join(root, 'js', jsFile), 'utf8');
    assert.doesNotMatch(src, /\b(alert|confirm|prompt)\s*\(/, `js/${jsFile} must not use native alert/confirm/prompt`);
}

// 4. Verify index.html PDS5 stylesheets, Capsule Bottom Dock (5 items), 5 views, ARIA target IDs & global handlers
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
assert.match(html, /href="css\/pasidea-5\.0\.css/);
assert.match(html, /href="css\/pds5-app\.css/);
assert.match(html, /class="pasidea-ambient-canvas"/);
assert.match(html, /id="lifetop-capsule-dock"/, 'Bottom capsule menu bar must exist');
for (const [view, label] of [
    ['home', 'ホーム'],
    ['schedule', '予定'],
    ['memo', 'メモ'],
    ['clock', '時計'],
    ['games', 'ゲーム']
]) {
    assert.match(html, new RegExp(`data-nav-target="${view}"[\\s\\S]*?${label}`), `Bottom capsule dock must include ${label}`);
    assert.match(html, new RegExp(`id="view-${view}"`), `Main workspace must include #view-${view}`);
}

// Verify each view's core elements
assert.match(html, /id="quick-bookmarks-card"/, 'Home view must include Quickアクセス');
assert.match(html, /id="search-form"/, 'Home view must include Google search bar');
assert.match(html, /id="clock-container"/, 'Home view must include date/time display');
assert.match(html, /id="schedule-calendar-card"/, 'Schedule view must include Calendar');
assert.match(html, /id="quick-todo-card"/, 'Schedule view must include Tasks');
assert.match(html, /id="keep-composer-shell"/, 'Memo view must include Google Keep-style expandable composer');
assert.match(html, /id="keep-notes-board"/, 'Memo view must include Keep notes board');
assert.match(html, /id="quick-clock-card"/, 'Clock view must include Timer & Stopwatch');
assert.match(html, /id="gamebox-workspace"/, 'Games view must include refreshed inline GameBox');

const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]));
for (const attr of ['for', 'aria-labelledby', 'aria-describedby', 'aria-controls']) {
    for (const [, target] of html.matchAll(new RegExp(`\\b${attr}="([^"]+)"`, 'g'))) {
        for (const id of target.trim().split(/\s+/)) {
            assert.ok(ids.has(id), `index.html ${attr}="${id}" must reference an existing id`);
        }
    }
}

const mainJs = readFileSync(path.join(root, 'js/main.js'), 'utf8');
for (const [, callName] of html.matchAll(/\bon(?:click|change|input)="([a-zA-Z0-9_]+)\s*\(/g)) {
    if (callName === 'event') continue;
    assert.ok(mainJs.includes(callName), `Global handler ${callName} used in index.html must be exposed in js/main.js`);
}

const buttonTags = [...html.matchAll(/<button\b[^>]*class="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g)];
for (const [, cls, inner] of buttonTags) {
    if (cls.includes('pasidea-button') || cls.includes('pasidea-icon-button')) {
        assert.match(inner, /pasidea-button-face/, `Button with class "${cls}" must wrap content in pasidea-button-face`);
    }
}

// 5. Verify WCAG 2.2 AA contrast (>= 4.5:1) across all 5 PDS5 Color Combos (Light & Dark)
function hexToRelLum(hex) {
    const clean = hex.replace('#', '');
    const vals = [0, 2, 4].map(i => {
        const c = parseInt(clean.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * vals[0] + 0.7152 * vals[1] + 0.0722 * vals[2];
}
function contrastHex(h1, h2) {
    const l1 = hexToRelLum(h1);
    const l2 = hexToRelLum(h2);
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const pds5Combos = [
    ['aether-blue', '#1D5CD6', '#FFFFFF', '#F6F9FE', '#141923', '#8FB8FF', '#002C73', '#0C111B', '#E4EAF5'],
    ['verbena-sage', '#246B52', '#FFFFFF', '#F4F9F6', '#141923', '#7AD9B3', '#003826', '#0B1411', '#E4EAF5'],
    ['terracotta-warm', '#9A4B2C', '#FFFFFF', '#FBF7F4', '#141923', '#F5AC8B', '#571F08', '#17110E', '#E4EAF5'],
    ['iris-prism', '#5E46B8', '#FFFFFF', '#F7F5FD', '#141923', '#BEB0FF', '#2F1485', '#120F1C', '#E4EAF5'],
    ['obsidian-slate', '#3D526B', '#FFFFFF', '#F5F7FA', '#141923', '#A5BCD6', '#10243B', '#0F1217', '#E4EAF5']
];
for (const [name, lPri, lOnPri, lSurf, lOnSurf, dPri, dOnPri, dSurf, dOnSurf] of pds5Combos) {
    assert.ok(contrastHex(lPri, lOnPri) >= 4.5, `${name} light primary/on-primary >= 4.5`);
    assert.ok(contrastHex(lSurf, lOnSurf) >= 4.5, `${name} light surface/on-surface >= 4.5`);
    assert.ok(contrastHex(dPri, dOnPri) >= 4.5, `${name} dark primary/on-primary >= 4.5`);
    assert.ok(contrastHex(dSurf, dOnSurf) >= 4.5, `${name} dark surface/on-surface >= 4.5`);
}

// 6. Verify applyUISystemPreferences, Lumina cap, ViewTransition guard & Undo Toast
assert.equal(resolveThemeMode('light'), 'light');
assert.equal(resolveThemeMode('dark'), 'dark');
assert.equal(resolveLoomSeed('verbena-sage'), 'verbena');
assert.equal(resolveLoomSeed('forest-calm'), 'verbena');
assert.equal(resolveComfortMode('calm'), 'calm');
assert.equal(resolveComfortMode('standard'), 'standard');

const mockLuminaItems = [
    { hidden: false, dataset: { agency: 'thinking' } },
    { hidden: false, dataset: { agency: 'acting' } },
    { hidden: false, dataset: { agency: 'thinking' } }
];
const mockRoot = { dataset: {}, style: { setProperty() {} }, classList: { toggle() {} } };
let vtCalled = 0;
let undoClicked = 0;
const toastEl = {
    dataset: {},
    textContent: '',
    children: [],
    classList: { add() {}, remove() {} },
    append(...nodes) { this.children = nodes; }
};
const mockBody = {
    dataset: {},
    style: { setProperty() {} },
    classList: { toggle() {} },
    querySelectorAll: sel => sel.includes('data-agency') ? mockLuminaItems : []
};
globalThis.window = { matchMedia: () => ({ matches: false }) };
globalThis.document = {
    documentElement: mockRoot,
    body: mockBody,
    getElementById: id => id === 'pasidea-toast-region' ? toastEl : null,
    createElement: tag => ({
        tagName: tag.toUpperCase(),
        dataset: {},
        className: '',
        textContent: '',
        appendChild(ch) { this.child = ch; },
        addEventListener(_ev, fn) { this.onclick = fn; }
    }),
    querySelectorAll: () => [],
    startViewTransition(cb) { vtCalled += 1; cb(); }
};
globalThis.getComputedStyle = () => ({ getPropertyValue: () => '#0c111b' });
try {
    applyUISystemPreferences({
        colorMode: 'dark',
        colorCombo: 'verbena-sage',
        surfaceMode: 'liquid',
        density: 'spacious',
        comfort: 'calm',
        motionMode: 'standard',
        reduceMotion: false
    });
    assert.equal(mockRoot.dataset.theme, 'dark');
    assert.equal(mockRoot.dataset.combo, 'verbena-sage');
    assert.equal(mockRoot.dataset.surface, 'liquid');
    assert.equal(mockRoot.dataset.density, 'spacious');
    assert.equal(mockRoot.dataset.comfort, 'calm');
    assert.equal(mockRoot.dataset.motion, 'standard');

    assert.equal(enforceLuminaBudget(mockBody), 2);
    assert.equal(mockLuminaItems[2].dataset.luminaCapped, 'true');

    const agencyCard = { dataset: {} };
    setAgencyState(agencyCard, 'drafting');
    assert.equal(agencyCard.dataset.agency, 'drafting');

    runViewTransition(() => {});
    assert.equal(vtCalled, 1);
    applyUISystemPreferences({ motionMode: 'reduced', reduceMotion: true });
    runViewTransition(() => {});
    assert.equal(vtCalled, 1);

    showToast('メモをゴミ箱に移動しました', { actionLabel: '元に戻す', onAction: () => { undoClicked += 1; } });
    toastEl.children[1].onclick();
    assert.equal(undoClicked, 1);
} finally {
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.getComputedStyle;
}

// 7. Verify legacy backup compatibility
const legacyPayload = JSON.parse(createBackup(structuredClone(userConfig)));
delete legacyPayload.data.colorCombo;
delete legacyPayload.data.surfaceMode;
delete legacyPayload.data.density;
delete legacyPayload.data.comfort;
delete legacyPayload.data.motionMode;
legacyPayload.data.colorMode = 'dark';
const restored = parseBackup(JSON.stringify(legacyPayload));
assert.equal(restored.colorCombo, 'aether-blue');
assert.equal(restored.surfaceMode, 'liquid');
assert.equal(restored.density, 'comfortable');
assert.equal(restored.comfort, 'standard');
assert.equal(restored.motionMode, 'standard');

const pds4Payload = JSON.parse(createBackup(structuredClone(userConfig)));
pds4Payload.data.comfort = 'calm';
pds4Payload.data.colorCombo = 'forest-calm';
assert.equal(parseBackup(JSON.stringify(pds4Payload)).comfort, 'calm');

console.log('PASS: Pasidea DesignSystem 5.0 WCAG AA contrast, 5-step Surface & Liquid Glass tokens, 5-item Capsule Bottom Dock, Keep Memo & legacy backup compatibility');
