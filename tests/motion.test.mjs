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
assert.equal(events.size, 0, 'initMotion registers zero pointer/click animation listeners');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const cssFile of readdirSync(path.join(root, 'css')).filter(f => f.endsWith('.css'))) {
    const css = readFileSync(path.join(root, 'css', cssFile), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    assert.doesNotMatch(css, /@keyframes\b/i, `css/${cssFile} must not contain @keyframes`);
    assert.doesNotMatch(css, /scroll-behavior\s*:\s*smooth/i, `css/${cssFile} must not use smooth scroll`);
}

console.log('PASS: all JS motion handlers, CSS @keyframes and smooth-scroll animations are removed');
