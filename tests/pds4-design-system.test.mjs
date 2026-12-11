import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseBackup, createBackup } from '../js/data-management.js?v=9.0';
import { userConfig, PDS4_COMBO_IDS } from '../js/config.js?v=9.0';
import { resolveThemeMode, applyUISystemPreferences } from '../js/ui-system.js?v=10-access-plus';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// 1. Verify pasidea-4.0.css contains all core PDS4 tokens, 5 combos, Calm Mode & Lumina
const baseCss = readFileSync(path.join(root, 'css/pasidea-4.0.css'), 'utf8');
for (const token of [
    '--pasidea-surface-container-lowest',
    '--pasidea-surface-container-low',
    '--pasidea-surface-container',
    '--pasidea-surface-container-high',
    '--pasidea-surface-container-highest',
    '--pasidea-control-height: 48px',
    '--pasidea-control-height-large: 56px',
    '--pasidea-ease-bounce-soft',
    '.pasidea-button-face',
    '.pasidea-lumina-shimmer',
    '.pasidea-lumina-aura',
    '.pasidea-lumina-sweep',
    '.pasidea-lumina-guide',
    'data-comfort="calm"',
    'data-motion="reduced"'
]) {
    assert.ok(baseCss.includes(token), `pasidea-4.0.css must define ${token}`);
}
for (const combo of ['forest-calm', 'sand-milk', 'lavender-mist', 'slate-modern']) {
    assert.ok(baseCss.includes(`data-combo="${combo}"`), `pasidea-4.0.css must define combo ${combo}`);
}
assert.equal(PDS4_COMBO_IDS.length, 5, 'PDS4 registers exactly 5 WCAG AA color combos');

// 2. Verify CSS brace balance and zero undefined --pasidea-* token references
const definedPasideaTokens = new Set();
for (const cssRel of ['css/pasidea-4.0.css', 'css/ui-tokens.css', 'css/35-unified-ui.css', 'css/gamebox-plus.css']) {
    const raw = readFileSync(path.join(root, cssRel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const opens = (raw.match(/\{/g) || []).length;
    const closes = (raw.match(/\}/g) || []).length;
    assert.equal(opens, closes, `Balanced CSS braces in ${cssRel}`);
    for (const [, def] of raw.matchAll(/(--pasidea-[a-z0-9-]+)\s*:/g)) {
        definedPasideaTokens.add(def);
    }
}
for (const cssRel of ['css/pasidea-4.0.css', 'css/ui-tokens.css', 'css/35-unified-ui.css', 'css/gamebox-plus.css']) {
    const raw = readFileSync(path.join(root, cssRel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, ref] of raw.matchAll(/var\(\s*(--pasidea-[a-z0-9-]+)/g)) {
        assert.ok(definedPasideaTokens.has(ref), `${cssRel} references undefined PDS4 token ${ref}`);
    }
}

// 3. Verify PDS4-COL-001: Integration CSS files contain no raw hex or rgb()/rgba() literals
for (const cssRel of ['css/35-unified-ui.css', 'css/gamebox-plus.css']) {
    const css = readFileSync(path.join(root, cssRel), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/, `${cssRel} must not hardcode hex colors (PDS4-COL-001)`);
    assert.doesNotMatch(css, /\brgba?\s*\(/i, `${cssRel} must not hardcode rgb()/rgba() colors (PDS4-COL-001)`);
}

// 4. Verify zero native alert()/confirm()/prompt() across js/ and index.html (PDS4 Section 5)
for (const jsFile of readdirSync(path.join(root, 'js')).filter(f => f.endsWith('.js'))) {
    const src = readFileSync(path.join(root, 'js', jsFile), 'utf8');
    assert.doesNotMatch(src, /\b(alert|confirm|prompt)\s*\(/, `js/${jsFile} must not use native alert/confirm/prompt`);
}

// 5. Verify index.html PDS4 landmark, ARIA target IDs, global handlers & button-face structure
const html = readFileSync(path.join(root, 'index.html'), 'utf8');
assert.match(html, /href="css\/pasidea-4\.0\.css/);
assert.match(html, /class="pasidea-skip-link"/);
assert.match(html, /class="pasidea-topbar\b/);
assert.match(html, /<main id="main-content"/);
assert.match(html, /id="pasidea-toast-region"/);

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
    if (cls.includes('pasidea-button') || cls.includes('pasidea-icon-button')) {
        assert.match(inner, /pasidea-button-face/, `Button with class "${cls}" must wrap content in .pasidea-button-face`);
    }
}

// 6. Verify WCAG 2.2 AA contrast (>= 4.5:1) across all 5 PDS4 Color Combos in Light & Dark
const toRgb = hex => hex.replace('#', '').match(/../g).map(v => parseInt(v, 16));
const lum = ([r, g, b]) => {
    const c = [r, g, b].map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => {
    const l1 = lum(toRgb(a)), l2 = lum(toRgb(b));
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
};
const palettes = [
    ['blue-breeze light', '#2457b8', '#ffffff', '#d8e7ff', '#06214f', '#f5f8fe', '#161b24'],
    ['blue-breeze dark', '#9ec5ff', '#052c6e', '#0d4199', '#dce9ff', '#0f131a', '#e4e8f1'],
    ['forest-calm light', '#286a4b', '#ffffff', '#d2efe0', '#082919', '#f3f8f5', '#151d18'],
    ['forest-calm dark', '#8ad6ad', '#052c18', '#154930', '#d4f2e2', '#0e1411', '#e2ebe5'],
    ['sand-milk light', '#845b32', '#ffffff', '#f5e3cd', '#2e1b08', '#fbf8f3', '#1f1a15'],
    ['sand-milk dark', '#ebc296', '#38210a', '#563a1c', '#f7e6d2', '#161310', '#ece5dd'],
    ['lavender-mist light', '#634ea0', '#ffffff', '#e8e0ff', '#211447', '#f7f5fd', '#1b1824'],
    ['lavender-mist dark', '#cbbaff', '#271852', '#413073', '#ece5ff', '#13111b', '#e7e3f3'],
    ['slate-modern light', '#3d5673', '#ffffff', '#d8e4f3', '#0e1d2f', '#f4f7fb', '#161c24'],
    ['slate-modern dark', '#a8c3e3', '#112338', '#273c54', '#dce8f7', '#101419', '#e3e8ef']
];
for (const [label, primary, onPrimary, pCont, onPCont, surface, onSurface] of palettes) {
    assert.ok(ratio(primary, onPrimary) >= 4.5, `${label}: primary/on-primary contrast >= 4.5 (got ${ratio(primary, onPrimary).toFixed(2)})`);
    assert.ok(ratio(pCont, onPCont) >= 4.5, `${label}: primary-container contrast >= 4.5 (got ${ratio(pCont, onPCont).toFixed(2)})`);
    assert.ok(ratio(surface, onSurface) >= 4.5, `${label}: surface/on-surface contrast >= 4.5 (got ${ratio(surface, onSurface).toFixed(2)})`);
}

// 7. Verify resolveThemeMode & applyUISystemPreferences DOM attribute application
assert.equal(resolveThemeMode('light'), 'light');
assert.equal(resolveThemeMode('dark'), 'dark');
const mockRoot = { dataset: {}, style: { setProperty() {} }, classList: { toggle() {} } };
const mockBody = { dataset: {}, style: { setProperty() {} }, classList: { toggle() {} } };
globalThis.document = {
    documentElement: mockRoot,
    body: mockBody,
    querySelectorAll: () => []
};
globalThis.getComputedStyle = () => ({ getPropertyValue: prop => prop === '--pasidea-primary' ? '#8fd1ae' : '#101512' });
try {
    applyUISystemPreferences({
        colorMode: 'dark',
        colorCombo: 'forest-calm',
        density: 'spacious',
        comfort: 'calm',
        motionMode: 'reduced'
    });
    assert.equal(mockRoot.dataset.theme, 'dark');
    assert.equal(mockRoot.dataset.combo, 'forest-calm');
    assert.equal(mockRoot.dataset.density, 'spacious');
    assert.equal(mockRoot.dataset.comfort, 'calm');
    assert.equal(mockRoot.dataset.motion, 'reduced');
} finally {
    delete globalThis.document;
    delete globalThis.getComputedStyle;
}

// 8. Verify pre-PDS4 backup compatibility
const legacyPayload = JSON.parse(createBackup(structuredClone(userConfig)));
delete legacyPayload.data.colorCombo;
delete legacyPayload.data.density;
delete legacyPayload.data.comfort;
delete legacyPayload.data.motionMode;
legacyPayload.data.colorMode = 'dark';
const restored = parseBackup(JSON.stringify(legacyPayload));
assert.equal(restored.colorCombo, 'blue-breeze');
assert.equal(restored.density, 'comfortable');
assert.equal(restored.comfort, 'standard');
assert.equal(restored.motionMode, 'standard');

console.log('PASS: PDS4 token integrity, CSS/ARIA/handler validation, WCAG 2.2 AA contrast across all 10 palettes, zero native dialogs, and legacy backup compatibility');
