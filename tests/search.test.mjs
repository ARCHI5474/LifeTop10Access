import assert from 'node:assert/strict';
import { initSearchSuggestions } from '../js/search.js?v=9.0';

class Element {
    listeners = {}; attributes = {}; children = []; value = ''; hidden = false;
    classes = new Set();
    classList = {
        contains: name => this.classes.has(name),
        remove: name => this.classes.delete(name),
        toggle: (name, enabled) => enabled ? this.classes.add(name) : this.classes.delete(name)
    };
    addEventListener(name, fn) { (this.listeners[name] ??= []).push(fn); }
    fire(name, extra = {}) { for (const fn of this.listeners[name] ?? []) fn({ type: name, preventDefault() {}, ...extra }); }
    setAttribute(name, value) { this.attributes[name] = value; }
    removeAttribute(name) { delete this.attributes[name]; }
    replaceChildren(...children) { this.children = children; }
    querySelectorAll() { return this.children; }
    querySelector() { return this.children.find(item => item.classes.has('active')); }
    scrollIntoView() { this.scrolled = true; }
    closest() { return container; }
    remove() {}
}
const input = new Element(), list = new Element(), form = new Element(), clear = new Element();
const container = { contains: node => node === input };
form.querySelector = () => new Element();
input.form = form;
const elements = { 'search-input': input, 'search-suggestions': list, 'search-form': form, 'search-clear-btn': clear };
const timers = new Map(); let nextTimer = 0;
globalThis.setTimeout = fn => { timers.set(++nextTimer, fn); return nextTimer; };
globalThis.clearTimeout = id => timers.delete(id);
globalThis.window = { setTimeout, clearTimeout, matchMedia: () => ({ matches: false }) };
globalThis.localStorage = { getItem: () => null };
let scriptsAppended = 0;
globalThis.document = {
    activeElement: input, getElementById: id => elements[id],
    addEventListener() {}, querySelector: () => null,
    createElement: () => new Element(), head: { appendChild() { scriptsAppended++; } }
};
let fetchCalls = 0;
globalThis.fetch = () => { fetchCalls++; throw new Error('External suggest API must not be called'); };
const runTimers = () => { const pending = [...timers.values()]; timers.clear(); pending.forEach(fn => fn()); };

initSearchSuggestions();
input.value = '東京'; input.fire('input'); runTimers();
assert.equal(fetchCalls, 0, 'search input never calls external fetch');
assert.equal(scriptsAppended, 0, 'search input never injects JSONP script tags');
assert.equal(list.children[0].textContent, '東京', 'local typed suggestion is available immediately');

input.value = '京都'; input.fire('input', { isComposing: true });
input.fire('compositionupdate'); runTimers();
input.fire('compositionend'); runTimers();
assert.equal(fetchCalls, 0);
assert.equal(scriptsAppended, 0);

input.fire('keydown', { key: 'ArrowDown' });
assert.equal(list.children[0].scrolled, true);
assert.equal(input.attributes['aria-activedescendant'], 'search-suggestion-0');

document.activeElement = form; input.fire('blur'); runTimers();
assert.equal(list.classList.contains('active'), false, 'Tab away closes suggestions even with text remaining');
assert.equal(input.attributes['aria-expanded'], 'false');
console.log('PASS: offline local search suggestions, zero external API calls, keyboard selection and blur');
