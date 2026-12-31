import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { APP_VIEWS, switchAppView, getActiveAppView } from '../js/app-nav.js';
import { toDayKey } from '../js/schedule.js';
import { KEEP_NOTE_COLORS, sanitizeMemoHtml } from '../js/memo.js?v=9.0';
import { mergeUserConfig, userConfig } from '../js/config.js?v=9.0';
import { setCustomTimer, initClockTools } from '../js/clock-tools.js?v=9.0';
import { isKagamimochiSeason, WALLPAPER_RANKS } from '../js/kagamimochi-game.js?v=1.0';
import { GAMEBOX_TITLES, getActiveGameBoxTitles } from '../js/gamebox-plus.js?v=1';

// 1. Verify 5 Capsule Menu Views routing
assert.deepEqual(APP_VIEWS, ['home', 'schedule', 'memo', 'clock', 'games']);
switchAppView('schedule');
assert.equal(getActiveAppView(), 'schedule');
switchAppView('memo');
assert.equal(getActiveAppView(), 'memo');
switchAppView('clock');
assert.equal(getActiveAppView(), 'clock');
switchAppView('games');
assert.equal(getActiveAppView(), 'games');
switchAppView('invalid-view');
assert.equal(getActiveAppView(), 'home');

// 2. Verify Calendar date key formatting
assert.equal(toDayKey(new Date(2026, 11, 28)), '2026-12-28');
assert.equal(toDayKey(new Date(2026, 0, 5)), '2026-01-05');

// 3. Verify Keep Memo data model sanitization & persistence in mergeUserConfig
assert.equal(KEEP_NOTE_COLORS.length, 8);
mergeUserConfig({
    keepNotes: [
        {
            id: 'note_1',
            title: '買い物メモ',
            type: 'checklist',
            items: [
                { id: 'i1', text: '牛乳', checked: false },
                { id: 'i2', text: 'コーヒー豆', checked: true }
            ],
            color: 'verbena',
            pinned: true,
            archived: false,
            trashed: false,
            labels: ['買い物', '個人']
        },
        {
            id: 'note_2',
            title: '会議アイデア',
            type: 'text',
            content: 'PDS5 Liquid Glass の導入',
            html: '<b>PDS5 Liquid Glass</b> の導入<script>alert(1)</script>',
            color: 'invalid-color',
            pinned: false,
            labels: ['仕事', '仕事']
        }
    ],
    keepLabels: ['仕事', '買い物', 'アイデア'],
    keepViewMode: 'list'
});

assert.equal(userConfig.keepNotes.length, 2);
assert.equal(userConfig.keepNotes[0].type, 'checklist');
assert.equal(userConfig.keepNotes[0].items.length, 2);
assert.equal(userConfig.keepNotes[0].items[1].checked, true);
assert.equal(userConfig.keepNotes[0].color, 'verbena');
assert.equal(userConfig.keepNotes[0].pinned, true);
assert.equal(userConfig.keepNotes[1].color, 'default', 'invalid note color falls back to default');
assert.deepEqual(userConfig.keepNotes[1].labels, ['仕事'], 'duplicate labels are deduplicated');
assert.equal(userConfig.keepViewMode, 'list');

const cleaned = sanitizeMemoHtml('<b>重要</b><script>evil()</script><mark style="background-color: rgba(250,204,21,0.36)">強調</mark>');
assert.doesNotMatch(cleaned, /<script/i);

// 4. Verify Clock custom timer setter
const els = new Map();
const getEl = id => {
    if (!els.has(id)) els.set(id, { innerText: '', innerHTML: '', style: { setProperty() {} }, setAttribute() {}, classList: { toggle() {}, remove() {}, add() {} } });
    return els.get(id);
};
globalThis.document = { getElementById: getEl };
try {
    initClockTools();
    setCustomTimer(2, 35);
    assert.equal(getEl('timer-display').innerText, '02:35');
} finally {
    delete globalThis.document;
}

// 5. Verify limited-time New Year Kagamimochi game availability (until Jan 20 JST)
assert.equal(WALLPAPER_RANKS.length, 6, 'Kagamimochi game includes all 6 smartphone wallpaper ranks');
assert.deepEqual(WALLPAPER_RANKS.map(r => r.minScore), [0, 30, 60, 100, 150, 200]);

assert.equal(isKagamimochiSeason(new Date('2026-12-28T07:54:28+09:00')), true, 'Active in late December');
assert.equal(isKagamimochiSeason(new Date('2027-01-01T00:00:00+09:00')), true, 'Active on New Year Day');
assert.equal(isKagamimochiSeason(new Date('2027-01-20T23:59:59+09:00')), true, 'Active until Jan 20 23:59:59 JST');
assert.equal(isKagamimochiSeason(new Date('2027-01-21T00:00:00+09:00')), false, 'Automatically ends on Jan 21 00:00:00 JST');
assert.equal(isKagamimochiSeason(new Date('2027-03-01T12:00:00+09:00')), false, 'Inactive outside season');

const inSeasonTitles = getActiveGameBoxTitles(new Date('2027-01-15T12:00:00+09:00'));
assert.equal(inSeasonTitles.length, 13);
assert.equal(inSeasonTitles[0][0], 'kagamimochi');

const postSeasonTitles = getActiveGameBoxTitles(new Date('2027-01-21T00:00:00+09:00'));
assert.equal(postSeasonTitles.length, 12);
assert.deepEqual(postSeasonTitles, GAMEBOX_TITLES);

// 6. Verify Full-Screen Integrated Search & Responsive CSS architecture
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pds5AppCss = readFileSync(path.join(rootDir, 'css/pds5-app.css'), 'utf8');
assert.match(pds5AppCss, /#cc-dialog\.cc-dialog\.cc-app-popup\.cc-search-palette[\s\S]*?inline-size:\s*100vw\s*!important/, 'Integrated Search must use full-screen 100vw width');
assert.match(pds5AppCss, /#cc-dialog\.cc-dialog\.cc-app-popup\.cc-search-palette[\s\S]*?block-size:\s*var\(--visual-height,\s*100dvh\)\s*!important/, 'Integrated Search must track visual viewport height');
assert.match(pds5AppCss, /#cc-dialog\.cc-dialog\.cc-app-popup\.cc-search-palette[\s\S]*?border-radius:\s*0\s*!important/, 'Full-screen Integrated Search must remove popup border-radius');
for (const bp of ['@media (max-width: 919px)', '@media (max-width: 639px)', '@media (max-width: 390px)', 'orientation: landscape']) {
    assert.ok(pds5AppCss.includes(bp), `pds5-app.css must define responsive breakpoint: ${bp}`);
}

console.log('PASS: PDS5 5-view navigation, Full-Screen Integrated Search & responsive breakpoints, Schedule, Keep Memo, Clock, and Kagamimochi game verified');
