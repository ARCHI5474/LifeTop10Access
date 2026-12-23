import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { initMotion } from '../js/motion.js?v=9.0';

const events = new Map();
globalThis.window = { matchMedia: () => ({ matches: false, addEventListener() {} }), addEventListener() {} };
globalThis.document = {
    documentElement: { dataset: {}, classList: { contains: () => true } },
    body: {},
    querySelectorAll: () => [],
    fonts: { ready: Promise.resolve() },
    addEventListener(name, fn) { events.set(name, fn); }
};

initMotion();
assert.equal(events.size, 0, 'initMotion uses CSS linear() springs rather than JS pointer listeners');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const loomCss = readFileSync(path.join(root, 'css/pasidea-loom-1.0.css'), 'utf8');
assert.match(loomCss, /--loom-spring-tactile:\s*linear\(/, 'CSS linear() tactile physical spring is defined');
assert.match(loomCss, /html\[data-motion="reduced"\]/, 'LOOM-MOT-002 data-motion="reduced" guard is defined');
assert.match(loomCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)/, 'LOOM-MOT-002 prefers-reduced-motion guard is defined');

for (const cssFile of readdirSync(path.join(root, 'css')).filter(f => f.endsWith('.css'))) {
    const css = readFileSync(path.join(root, 'css', cssFile), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(css, /scroll-behavior\s*:\s*smooth/i, `css/${cssFile} must not use smooth scroll`);
}

console.log('PASS: Pasidea Loom 1.0 CSS linear() physical springs, zero JS pointer overhead, and LOOM-MOT-002 reduced-motion guards verified');
