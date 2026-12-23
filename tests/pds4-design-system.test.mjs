import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBackup, createBackup } from '../js/data-management.js?v=9.0';
import {
    userConfig,
    PDS4_COMBO_IDS,
    LOOM_SEED_IDS,
    LOOM_COMFORT_MODES,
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

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 0. Verify Pasidea Loom 1.0 specification & AI rules documents exist
assert.ok(existsSync(path.join(root, 'DesignSystem/PASIDEA_LOOM_1.0.md')), 'PASIDEA_LOOM_1.0.md must exist');
assert.ok(existsSync(path.join(root, 'LOOM_RULES.md')), 'LOOM_RULES.md must exist');
const rulesDoc = readFileSync(path.join(root, 'LOOM_RULES.md'), 'utf8');
assert.match(rulesDoc, /Pasidea Loom 1\.0 \(Gen-6\) AI実装ルール/);

// 1. Verify pasidea-loom-1.0.css contains @layer architecture, 4 spatial layers, OKLCH engine, springs, Co-Agency & Comfort
const loomCss = readFileSync(path.join(root, 'css/pasidea-loom-1.0.css'), 'utf8');
for (const token of [
    '@layer loom.tokens, loom.base, loom.layout, loom.components, loom.agency, loom.motion;',
    '--loom-hue: 248',
    '--loom-chroma: 0.16',
    '--loom-canvas:',
    '--loom-weave:',
    '--loom-float:',
    '--loom-ambient:',
    '--loom-z-canvas: 0',
    '--loom-z-weave: 10',
    '--loom-z-sticky: 100',
    '--loom-z-float: 200',
    '--loom-z-ambient: 300',
    '--loom-z-skip: 500',
    '--loom-radius-sm: 8px',
    '--loom-radius-md: 14px',
    '--loom-radius-lg: 22px',
    '--loom-radius-xl: 30px',
    '--loom-radius-full: 9999px',
    '--loom-hit-min: 48px',
    '--loom-spring-tactile: linear(',
    '--loom-spring-pop: linear(',
    '--loom-ease-glide:',
    '.loom-button',
    '.loom-button-face',
    '.loom-tabular',
    '[data-agency="observing"]',
    '[data-agency="thinking"]',
    '[data-agency="drafting"]',
    '[data-agency="acting"]',
    '[data-agency="settled"]',
    'html[data-comfort="quiet"]',
    'html[data-comfort="focus"]',
    'html[data-motion="reduced"]',
    'prefers-reduced-motion: reduce'
]) {
    assert.ok(loomCss.includes(token), `pasidea-loom-1.0.css must define ${token}`);
}
for (const seed of LOOM_SEED_IDS) {
    assert.ok(loomCss.includes(`data-seed="${seed}"`), `pasidea-loom-1.0.css must define seed ${seed}`);
}
assert.equal(LOOM_SEED_IDS.length, 8, 'Loom 1.0 registers 8 renewed Chroma Weave Seed Hues');
assert.equal(PDS4_COMBO_IDS.length, 8, '8 renewed combo IDs registered');
assert.deepEqual(LOOM_COMFORT_MODES, ['flow', 'focus', 'quiet']);

// 2. Verify CSS brace balance, @container usage (LOOM-LAY-001), zero numeric z-index (LOOM-LAY-002), and zero undefined tokens
const loomFiles = ['css/pasidea-loom-1.0.css', 'css/ui-tokens.css', 'css/35-unified-ui.css', 'css/gamebox-plus.css'];
const definedTokens = new Set();
for (const cssRel of loomFiles) {
    const raw = readFileSync(path.join(root, cssRel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const opens = (raw.match(/\{/g) || []).length;
    const closes = (raw.match(/\}/g) || []).length;
    assert.equal(opens, closes, `Balanced CSS braces in ${cssRel}`);
    for (const [, def] of raw.matchAll(/(--(?:loom|pasidea)-[a-z0-9-]+)\s*:/g)) {
        definedTokens.add(def);
    }
    // LOOM-COL-001: Zero raw hex / rgb() / hsl() literals
    assert.doesNotMatch(raw, /#[0-9a-fA-F]{3,8}\b/, `${cssRel} must not hardcode hex colors (LOOM-COL-001)`);
    assert.doesNotMatch(raw, /\brgba?\s*\(|\bhsla?\s*\(/i, `${cssRel} must not hardcode rgb()/hsl() colors (LOOM-COL-001)`);
    // LOOM-LAY-002: Zero numeric z-index values
    for (const [, zVal] of raw.matchAll(/z-index\s*:\s*([^;!}]+)/g)) {
        const val = zVal.trim();
        assert.ok(
            val.startsWith('var(--loom-z-') || val.startsWith('var(--pasidea-z-'),
            `${cssRel} must use --loom-z-* token instead of raw z-index "${val}" (LOOM-LAY-002)`
        );
    }
}
for (const cssRel of loomFiles) {
    const raw = readFileSync(path.join(root, cssRel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, ref] of raw.matchAll(/var\(\s*(--(?:loom|pasidea)-[a-z0-9-]+)/g)) {
        assert.ok(definedTokens.has(ref), `${cssRel} references undefined token ${ref}`);
    }
}
for (const containerCss of ['css/pasidea-loom-1.0.css', 'css/35-unified-ui.css', 'css/gamebox-plus.css']) {
    const raw = readFileSync(path.join(root, containerCss), 'utf8');
    assert.match(raw, /@container\b/, `${containerCss} must use @container queries (LOOM-LAY-001)`);
}

// 3. Verify zero native alert()/confirm()/prompt() across js/ (Rule 4)
for (const jsFile of readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js'))) {
    const src = readFileSync(path.join(root, 'js', jsFile), 'utf8');
    assert.doesNotMatch(src, /\b(alert|confirm|prompt)\s*\(/, `js/${jsFile} must not use native alert/confirm/prompt`);
}

// 4. Verify index.html Loom 1.0 stylesheet, landmarks, Co-Agency Stop button, ARIA target IDs & global handlers
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
assert.match(html, /href="css\/pasidea-loom-1\.0\.css/);
assert.match(html, /class="loom-skip-link pasidea-skip-link"/);
assert.match(html, /class="loom-topbar pasidea-topbar\b/);
assert.match(html, /<main id="main-content"/);
assert.match(html, /id="pasidea-toast-region"[^>]*data-role="ambient"/);
assert.match(html, /id="stability-check-stop"/, 'Acting region must provide an inline Stop button');
assert.match(html, /id="profile-icon-badge"/, 'Profile preview must display active icon badge');
assert.match(html, /id="username-char-count"/, 'Profile name field must display live character counter');
assert.match(html, /id="username-clear-btn"/, 'Profile name field must provide inline clear action');
assert.match(html, /id="quick-bookmarks-card"/, 'Home Bento grid must include Quickアクセス card');
assert.match(html, /id="quick-todo-card"/, 'Quickライフ must be separated into independent Quickタスク card');
assert.match(html, /id="quick-memo-card"/, 'Quickライフ must be separated into independent Quickメモ card');
assert.match(html, /id="quick-clock-card"/, 'Quickライフ must be separated into independent Quickクロック card');
assert.match(html, /id="gamebox-featured-grid"/, 'GameBox+ must render dedicated showcase section for authentic games');
assert.match(html, /data-game-cat="本格"/, 'GameBox+ must provide 本格 category filter tab');
assert.match(html, /id="bookmark-viewport"/, 'Quickアクセス must use fixed-height bookmark-viewport to prevent category height shifts');
assert.match(html, /class="clock-panes-stage"/, 'Quickクロック must overlay timer and stopwatch panes in clock-panes-stage');
assert.match(html, /class="bm-dialog-mode-stage"/, 'Bookmark dialog must overlay link and folder panes in bm-dialog-mode-stage');
assert.match(html, /id="stability-cockpit"/, 'Stability Check dialog must include realtime telemetry cockpit');
assert.match(html, /id="stability-ring-arc"/, 'Stability Check dialog must include SVG score/progress ring');
assert.match(html, /id="stability-waveform"/, 'Stability Check dialog must include live frame-pacing waveform');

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
    assert.ok(mainJs.includes(callName), `Global handler ${callName} used in index.html must be exposed in js/main.js`);
}

const buttonTags = [...html.matchAll(/<button\b[^>]*class="([^"]*)"[^>]*>([\s\S]*?)<\/button>/g)];
for (const [, cls, inner] of buttonTags) {
    if (cls.includes('loom-button') || cls.includes('loom-icon-button') || cls.includes('pasidea-button') || cls.includes('pasidea-icon-button')) {
        assert.match(inner, /(?:loom|pasidea)-button-face/, `Button with class "${cls}" must wrap content in button-face`);
    }
}

// 5. Verify WCAG 2.2 AA contrast (>= 4.5:1) mathematically across all 5 OKLCH Seed Hues + Quiet Mode + Semantic Hues in Light & Dark
function oklchToLinearSrgb(L, C, H) {
    const hRad = (H * Math.PI) / 180;
    const a = C * Math.cos(hRad);
    const b = C * Math.sin(hRad);
    const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
    const l = l_ ** 3, m = m_ ** 3, s = s_ ** 3;
    const clamp = x => Math.max(0, Math.min(1, x));
    return [
        clamp(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
        clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
        clamp(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
    ];
}
const relLum = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const contrastOklch = (c1, c2) => {
    const l1 = relLum(oklchToLinearSrgb(...c1));
    const l2 = relLum(oklchToLinearSrgb(...c2));
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};

const seeds = [
    ['cobalt', 248, 0.16],
    ['emerald', 168, 0.125],
    ['coral', 32, 0.135],
    ['iris', 284, 0.14],
    ['amber', 82, 0.105],
    ['sakura', 348, 0.125],
    ['glacier', 212, 0.12],
    ['graphite', 255, 0.035],
    ['quiet', 248, 0.06]
];
for (const [label, h, c] of seeds) {
    // Light spatial & accent pairs
    assert.ok(contrastOklch([0.22, c * 0.15, h], [0.982, c * 0.08, h]) >= 4.5, `${label} light ink/canvas >= 4.5`);
    assert.ok(contrastOklch([0.45, c * 0.12, h], [0.955, c * 0.12, h]) >= 4.5, `${label} light ink-muted/weave-subtle >= 4.5`);
    assert.ok(contrastOklch([0.50, c, h], [0.99, 0.01, h]) >= 4.5, `${label} light accent/on-accent >= 4.5`);
    assert.ok(contrastOklch([0.92, c * 0.28, h], [0.25, c * 0.55, h]) >= 4.5, `${label} light accent-soft >= 4.5`);
    // Dark spatial & accent pairs
    assert.ok(contrastOklch([0.93, c * 0.06, h], [0.20, c * 0.12, h]) >= 4.5, `${label} dark ink/weave >= 4.5`);
    assert.ok(contrastOklch([0.74, c * 0.08, h], [0.24, c * 0.14, h]) >= 4.5, `${label} dark ink-muted/weave-subtle >= 4.5`);
    assert.ok(contrastOklch([0.78, c * 0.95, h], [0.18, c * 0.25, h]) >= 4.5, `${label} dark accent/on-accent >= 4.5`);
    assert.ok(contrastOklch([0.30, c * 0.38, h], [0.92, c * 0.18, h]) >= 4.5, `${label} dark accent-soft >= 4.5`);
}
// Independent Semantic Status Hues (LOOM-COL-002: 148, 75, 25)
assert.ok(contrastOklch([0.52, 0.14, 148], [0.99, 0.01, 148]) >= 4.5, 'Semantic success contrast >= 4.5');
assert.ok(contrastOklch([0.62, 0.15, 75], [0.18, 0.03, 75]) >= 4.5, 'Semantic warning contrast >= 4.5');
assert.ok(contrastOklch([0.53, 0.19, 25], [0.99, 0.01, 25]) >= 4.5, 'Semantic danger contrast >= 4.5');

// 6. Verify applyUISystemPreferences, Co-Agency States, Lumina Max-2 Cap, ViewTransition Guard & Undo Toast
assert.equal(resolveThemeMode('light'), 'light');
assert.equal(resolveThemeMode('dark'), 'dark');
assert.equal(resolveLoomSeed('emerald-dew'), 'emerald');
assert.equal(resolveLoomSeed('forest-calm'), 'emerald');
assert.equal(resolveLoomSeed('iris'), 'iris');
assert.equal(resolveComfortMode('calm'), 'quiet');
assert.equal(resolveComfortMode('standard'), 'flow');
assert.equal(resolveComfortMode('focus'), 'focus');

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
globalThis.getComputedStyle = () => ({ getPropertyValue: () => 'oklch(20% 0.01 155)' });
try {
    applyUISystemPreferences({
        colorMode: 'dark',
        colorCombo: 'emerald-dew',
        density: 'spacious',
        comfort: 'focus',
        motionMode: 'standard',
        reduceMotion: false
    });
    assert.equal(mockRoot.dataset.theme, 'dark');
    assert.equal(mockRoot.dataset.seed, 'emerald');
    assert.equal(mockRoot.dataset.combo, 'emerald-dew');
    assert.equal(mockRoot.dataset.density, 'spacious');
    assert.equal(mockRoot.dataset.comfort, 'focus');
    assert.equal(mockRoot.dataset.motion, 'standard');

    // Lumina 3.0 concurrent budget (max 2)
    assert.equal(enforceLuminaBudget(mockBody), 2);
    assert.equal(mockLuminaItems[0].dataset.luminaCapped, undefined);
    assert.equal(mockLuminaItems[1].dataset.luminaCapped, undefined);
    assert.equal(mockLuminaItems[2].dataset.luminaCapped, 'true', '3rd concurrent Lumina must be capped');

    // Co-Agency state transitions
    const agencyCard = { dataset: {} };
    setAgencyState(agencyCard, 'drafting');
    assert.equal(agencyCard.dataset.agency, 'drafting');
    setAgencyState(agencyCard, 'settled');
    assert.equal(agencyCard.dataset.agency, 'settled');

    // View Transitions run in standard motion, skipped in reduced motion (LOOM-MOT-001 / LOOM-MOT-002)
    runViewTransition(() => {});
    assert.equal(vtCalled, 1);
    applyUISystemPreferences({ motionMode: 'reduced', reduceMotion: true });
    assert.equal(mockRoot.dataset.motion, 'reduced');
    assert.equal(resolveMotionMode({ reduceMotion: true }), 'reduced');
    runViewTransition(() => {});
    assert.equal(vtCalled, 1, 'View Transitions must be bypassed when motion is reduced');

    // Undo First Toast (LOOM-AI-002)
    showToast('フローを実行しました', { actionLabel: '元に戻す', onAction: () => { undoClicked += 1; } });
    assert.equal(toastEl.dataset.role, 'ambient');
    assert.equal(toastEl.children.length, 2);
    toastEl.children[1].onclick();
    assert.equal(undoClicked, 1, 'Toast Undo button invokes Undo callback');
} finally {
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.getComputedStyle;
}

// 7. Verify legacy pre-PDS4 and PDS4 backup compatibility
const legacyPayload = JSON.parse(createBackup(structuredClone(userConfig)));
delete legacyPayload.data.colorCombo;
delete legacyPayload.data.density;
delete legacyPayload.data.comfort;
delete legacyPayload.data.motionMode;
legacyPayload.data.colorMode = 'dark';
const restored = parseBackup(JSON.stringify(legacyPayload));
assert.equal(restored.colorCombo, 'cobalt-silk');
assert.equal(restored.density, 'comfortable');
assert.equal(restored.comfort, 'flow');
assert.equal(restored.motionMode, 'standard');

const pds4Payload = JSON.parse(createBackup(structuredClone(userConfig)));
pds4Payload.data.comfort = 'calm';
pds4Payload.data.colorCombo = 'forest-calm';
assert.equal(parseBackup(JSON.stringify(pds4Payload)).comfort, 'calm', 'PDS4 backups with calm comfort remain valid');

console.log('PASS: Pasidea Loom 1.0 (Gen-6) OKLCH contrast, 4-layer spatial tokens, @container/@layer, Co-Agency, Lumina cap, View Transitions, and legacy backup compatibility');
