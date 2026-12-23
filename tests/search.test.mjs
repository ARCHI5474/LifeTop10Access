import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
    fire(name, extra = {}) {
        let prevented = false;
        for (const fn of this.listeners[name] ?? []) {
            fn({ type: name, preventDefault() { prevented = true; }, ...extra });
        }
        return prevented;
    }
    setAttribute(name, value) { this.attributes[name] = value; }
    removeAttribute(name) { delete this.attributes[name]; }
    replaceChildren(...children) { this.children = children; }
    querySelector() { return new Element(); }
    focus() { this.focused = true; }
    closest() { return null; }
}

const input = new Element();
const form = new Element();
const clear = new Element();
clear.hidden = true;
const elements = { 'search-input': input, 'search-form': form, 'search-clear-btn': clear };

globalThis.window = { setTimeout: () => 1, clearTimeout() {}, matchMedia: () => ({ matches: false }) };
let scriptsAppended = 0;
globalThis.document = {
    activeElement: input,
    getElementById: id => elements[id] || null,
    addEventListener() {},
    querySelector: () => null,
    head: { appendChild() { scriptsAppended++; } }
};
let fetchCalls = 0;
globalThis.fetch = () => { fetchCalls++; throw new Error('External suggest API must not be called'); };

initSearchSuggestions();
assert.equal(clear.hidden, true, 'clear button starts hidden when input is empty');

input.value = '東京';
input.fire('input');
assert.equal(fetchCalls, 0, 'search input never calls external fetch');
assert.equal(scriptsAppended, 0, 'search input never injects JSONP script tags');
assert.equal(clear.hidden, false, 'clear button appears when query text is entered');

clear.fire('click');
assert.equal(input.value, '', 'clear button empties search query');
assert.equal(clear.hidden, true, 'clear button hides after clearing');
assert.equal(input.focused, true, 'clear button returns focus to search input');

assert.equal(form.fire('submit'), true, 'empty search submission is prevented');
input.value = 'LifeTop';
assert.equal(form.fire('submit'), false, 'non-empty search submission proceeds normally');

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
assert.doesNotMatch(html, /id="search-suggestions"/, 'search suggestions container is removed from index.html');
assert.doesNotMatch(html, /id="advanced-searchShape"/, 'search shape selector is removed (fixed to capsule)');

console.log('PASS: search suggestions removed, capsule search locked, clear button and zero external API calls verified');
