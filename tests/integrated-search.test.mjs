import assert from 'node:assert/strict';
import { FIXED_BOOKMARKS } from '../js/config.js?v=9.0';
import { GAMEBOX_TITLES } from '../js/gamebox-plus.js?v=1';
import {
    buildSearchCatalog,
    queryIntegratedSearch,
    highlightSearchText
} from '../js/integrated-search.js?v=1.0';

const catalog = buildSearchCatalog({
    todoList: [
        { id: 101, text: '確定申告の書類を整理する', description: '医療費控除の領収書', completed: false, priority: true, due: '2027-02-15' },
        { id: 102, text: '牛乳を買う', description: '', completed: true }
    ],
    memo: 'プロジェクト会議の議事録\nデザインシステム Pasidea Loom 1.0 の確認事項\n週末の読書リスト',
    bookmarks: [
        { title: 'Google', url: 'https://www.google.com/' },
        {
            id: 'folder_work',
            type: 'folder',
            title: '開発ワークスペース',
            children: [
                { title: '社内Wiki', url: 'https://wiki.example.com/docs' }
            ]
        }
    ],
    fixedBookmarks: FIXED_BOOKMARKS,
    events: [
        { id: 'ev_1', title: '歯科検診', start: '2026-12-25T10:30:00.000Z', location: '駅前クリニック', category: '健康' }
    ],
    games: GAMEBOX_TITLES
});

// 1. Default empty query returns curated quick-launch feed without flooding all 160 fixed bookmarks
const emptyRes = queryIntegratedSearch(catalog, { query: '' });
assert.equal(emptyRes.hasQuery, false);
assert.ok(emptyRes.total >= 8 && emptyRes.total <= 30, 'Empty query surfaces concise quick-launch feed');
assert.ok(emptyRes.items.some(i => i.kind === 'task' && i.id === '101'), 'Active priority task appears in quick feed');
assert.ok(emptyRes.items.some(i => i.kind === 'game' && i.id === 'chess'), 'Featured game appears in quick feed');

// 2. Multi-keyword AND search across GameBox+ 12 titles
const sudokuRes = queryIntegratedSearch(catalog, { query: '本格 数独' });
assert.ok(sudokuRes.total >= 1);
assert.equal(sudokuRes.items[0].kind, 'game');
assert.equal(sudokuRes.items[0].id, 'sudoku');

// 3. Pinpoint line-level Quick Memo search
const memoRes = queryIntegratedSearch(catalog, { query: '議事録' });
assert.equal(memoRes.items[0].kind, 'memo');
assert.match(memoRes.items[0].subtitle, /1行目/);

// 4. Folder & nested bookmark + 160 curated FIXED_BOOKMARKS indexing & URL deduplication
const folderRes = queryIntegratedSearch(catalog, { query: '開発ワークスペース' });
assert.ok(folderRes.items.some(i => i.action === 'result-bm-folder' && i.id === 'folder_work'));
assert.ok(folderRes.items.some(i => i.action === 'result-bookmark' && i.title === '社内Wiki'));

const fixedSiteRes = queryIntegratedSearch(catalog, { query: 'NotebookLM' });
assert.ok(fixedSiteRes.items.some(i => i.kind === 'bookmark' && i.title === 'NotebookLM'), 'Curated FIXED_BOOKMARKS sites are searchable');

const googleMatches = queryIntegratedSearch(catalog, { query: 'Google', kind: 'bookmark' })
    .items.filter(i => i.id === 'https://www.google.com/' || i.id === 'https://www.google.com');
assert.equal(googleMatches.length, 1, 'Duplicate personal + fixed bookmark URLs are deduplicated');
assert.match(googleMatches[0].subtitle, /マイブックマーク/, 'Personal bookmark takes priority over fixed category entry');

// 5. System tool / Quick Panel shortcut search
const toolRes = queryIntegratedSearch(catalog, { query: 'ストップウォッチ', kind: 'tool' });
assert.equal(toolRes.total, 1);
assert.equal(toolRes.items[0].id, 'stopwatch');

// 6. Safe XSS-proof match highlighting
const highlighted = highlightSearchText('Design <script>alert(1)</script> Loom', 'loom <script>');
assert.doesNotMatch(highlighted, /<script>/, 'HTML tags must always be escaped before highlighting');
assert.match(highlighted, /<mark class="cc-highlight">Loom<\/mark>/);

console.log('PASS: Integrated Search cross-indexing, multi-token ranking, URL deduplication, GameBox+/tool shortcuts, and XSS-safe highlighting');
