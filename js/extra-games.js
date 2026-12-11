/* Local two-player board games (Go 9x9, Shogi) and solo deduction (Hit & Blow). */
import { confirmDialog } from './ui-dialog.js';

const EXTRA_RECORDS_KEY = 'lifetop_extra_game_records_v1';
const GO_STARS = new Set([20, 24, 40, 56, 60]); // (2,2), (2,6), (4,4), (6,2), (6,6) on 9x9

function updateExtraRecord(key, val, lowerIsBetter = true) {
    try {
        const data = JSON.parse(localStorage.getItem(EXTRA_RECORDS_KEY) || '{}') || {};
        if (data[key] == null || (lowerIsBetter ? val < data[key] : val > data[key])) {
            data[key] = val;
            localStorage.setItem(EXTRA_RECORDS_KEY, JSON.stringify(data));
            document.dispatchEvent?.(new Event('lifetop:gamestats'));
        }
    } catch {}
}

export const neighbors = (i, size = 9) => [
    i % size ? i - 1 : -1,
    i % size < size - 1 ? i + 1 : -1,
    i >= size ? i - size : -1,
    i < size * (size - 1) ? i + size : -1
].filter(n => n >= 0);

function group(board, i) {
    const stones = new Set([i]), liberties = new Set(), queue = [i];
    for (const p of queue) for (const n of neighbors(p)) {
        if (!board[n]) liberties.add(n);
        else if (board[n] === board[i] && !stones.has(n)) { stones.add(n); queue.push(n); }
    }
    return { stones, liberties };
}

export function goMove(board, i, turn, previous) {
    if (board[i] || !Number.isInteger(i) || i < 0 || i >= 81) return null;
    const next = [...board]; next[i] = turn;
    for (const n of neighbors(i)) if (next[n] === -turn) {
        const g = group(next, n);
        if (!g.liberties.size) for (const p of g.stones) next[p] = 0;
    }
    if (!group(next, i).liberties.size || next.join(',') === previous) return null;
    return next;
}

export function goScore(board) {
    const score = { 1: board.filter(x => x === 1).length, '-1': board.filter(x => x === -1).length + 6.5 }, seen = new Set();
    for (let i = 0; i < 81; i++) if (!board[i] && !seen.has(i)) {
        const region = [i], borders = new Set(); seen.add(i);
        for (const p of region) for (const n of neighbors(p)) {
            if (board[n]) borders.add(board[n]);
            else if (!seen.has(n)) { seen.add(n); region.push(n); }
        }
        if (borders.size === 1) score[[...borders][0]] += region.length;
    }
    return score;
}

const labels = { K: '玉', R: '飛', B: '角', G: '金', S: '銀', N: '桂', L: '香', P: '歩', '+R': '龍', '+B': '馬', '+S': '全', '+N': '圭', '+L': '杏', '+P': 'と' };
const gold = [[0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0], [0, -1]];

export function shogiTargets(board, from) {
    const p = board[from]; if (!p) return [];
    let steps = [], rays = [];
    const t = p.t;
    if (t === 'K') steps = [...gold, [1, -1], [-1, -1]];
    else if (t === 'G' || ['+S', '+N', '+L', '+P'].includes(t)) steps = gold;
    else if (t === 'P') steps = [[0, 1]];
    else if (t === 'N') steps = [[-1, 2], [1, 2]];
    else if (t === 'S') steps = [[0, 1], [-1, 1], [1, 1], [-1, -1], [1, -1]];
    if (t === 'L') rays = [[0, 1]];
    if (t === 'B' || t === '+B') { rays = [[-1, -1], [1, -1], [-1, 1], [1, 1]]; if (t === '+B') steps = [[0, 1], [0, -1], [1, 0], [-1, 0]]; }
    if (t === 'R' || t === '+R') { rays = [[0, 1], [0, -1], [1, 0], [-1, 0]]; if (t === '+R') steps = [[-1, -1], [1, -1], [-1, 1], [1, 1]]; }
    const result = [];
    for (const [dx, dy] of [...steps, ...rays]) {
        const slide = rays.some(([x, y]) => x === dx && y === dy);
        for (let k = 1; k <= (slide ? 8 : 1); k++) {
            const x = from % 9 + dx * k, y = Math.floor(from / 9) - dy * p.c * k; if (x < 0 || x > 8 || y < 0 || y > 8) break;
            const to = y * 9 + x; if (board[to]?.c === p.c) break; result.push(to); if (board[to]) break;
        }
    }
    return result;
}

export function inCheck(board, c) {
    const king = board.findIndex(p => p?.c === c && p.t === 'K');
    return king < 0 || board.some((p, i) => p?.c === -c && shogiTargets(board, i).includes(king));
}

function moved(board, from, to, promote = false) {
    const b = board.map(p => p ? { ...p } : null);
    b[to] = b[from]; b[from] = null;
    if (promote) b[to].t = '+' + b[to].t;
    return b;
}

function deadRank(t, c, to) {
    const rank = c === 1 ? Math.floor(to / 9) : 8 - Math.floor(to / 9);
    return (['P', 'L'].includes(t) && rank === 0) || (t === 'N' && rank <= 1);
}

function dropAllowed(board, t, c, to) {
    return !board[to] && !deadRank(t, c, to) && !(t === 'P' && board.some((p, i) => i % 9 === to % 9 && p?.c === c && p.t === 'P'));
}

function legalDrop(board, t, c, to, hands, checkPawnMate = true) {
    if (!dropAllowed(board, t, c, to)) return false;
    const b = [...board]; b[to] = { t, c }; if (inCheck(b, c)) return false;
    if (t === 'P' && checkPawnMate && shogiTargets(b, to).some(i => b[i]?.t === 'K' && b[i].c === -c) && !hasMove(b, -c, hands, false)) return false;
    return true;
}

function hasMove(board, c, hands, checkPawnMate = true) {
    for (let from = 0; from < 81; from++) if (board[from]?.c === c) for (const to of shogiTargets(board, from)) if (board[to]?.t !== 'K' && !inCheck(moved(board, from, to), c)) return true;
    for (const t of Object.keys(hands[c])) if (hands[c][t] > 0) for (let to = 0; to < 81; to++) if (legalDrop(board, t, c, to, hands, checkPawnMate)) return true;
    return false;
}

export function initialShogi() {
    const b = Array(81).fill(null);
    const back = ['L', 'N', 'S', 'G', 'K', 'G', 'S', 'N', 'L'];
    for (let x = 0; x < 9; x++) { b[x] = { t: back[x], c: -1 }; b[72 + x] = { t: back[x], c: 1 }; b[18 + x] = { t: 'P', c: -1 }; b[54 + x] = { t: 'P', c: 1 }; }
    for (const [i, t, c] of [[10, 'R', -1], [16, 'B', -1], [64, 'B', 1], [70, 'R', 1]]) b[i] = { t, c };
    return b;
}

export function hitResult(answer, guess) {
    const hit = [...guess].filter((x, i) => answer[i] === x).length;
    return { hit, blow: [...guess].filter(x => answer.includes(x)).length - hit };
}

let go, shogi, hit;
const el = id => document.getElementById(id);
const name = c => c === 1 ? '先手' : '後手';

function replaceBoard(id, html) {
    const board = el(id);
    if (!board) return;
    const active = document.activeElement;
    const cell = board.contains(active) ? active.dataset.cell : null;
    board.innerHTML = html;
    if (cell != null) {
        const next = board.querySelector('[data-cell="' + cell + '"]');
        (next && !next.disabled ? next : board).focus({ preventScroll: true });
    }
}

function pdsBtn(id, label, variant = 'secondary') {
    return `<button id="${id}" type="button" class="pasidea-button pasidea-button-${variant}"><span class="pasidea-button-face">${label}</span></button>`;
}

// --- 1. GO 9x9 ---
function resetGo() {
    go = { board: Array(81).fill(0), turn: 1, previous: null, lastMove: -1, passes: 0, over: false, history: [] };
    renderGo();
}

function renderGo(note = '') {
    replaceBoard('go-board', go.board.map((v, i) => {
        const r = Math.floor(i / 9), c = i % 9;
        const edge = [r === 0 ? 'top' : r === 8 ? 'bottom' : '', c === 0 ? 'left' : c === 8 ? 'right' : ''].filter(Boolean).join(' ');
        const isStar = GO_STARS.has(i);
        const isLast = go.lastMove === i;
        return `<button type="button" class="go-cell ${edge}" data-cell="${i}" data-star="${isStar}" aria-label="${r + 1}行${c + 1}列 ${v === 1 ? '黒' : v === -1 ? '白' : '空点'}" ${go.over ? 'disabled' : ''}>
            ${isStar && !v ? '<span class="go-star" aria-hidden="true"></span>' : ''}
            ${v === 1 ? `<span class="go-stone go-stone-black ${isLast ? 'is-last' : ''}"></span>` : v === -1 ? `<span class="go-stone go-stone-white ${isLast ? 'is-last' : ''}"></span>` : ''}
        </button>`;
    }).join(''));
    const s = goScore(go.board);
    if (el('go-black-score')) el('go-black-score').textContent = String(s[1]);
    if (el('go-white-score')) el('go-white-score').textContent = String(s[-1]);
    if (el('go-undo')) el('go-undo').disabled = go.history.length === 0;
    el('go-status').textContent = note || `${go.turn === 1 ? '● 黒' : '○ 白'}の番`;
}

function playGo(i) {
    if (go.over) return;
    const b = goMove(go.board, i, go.turn, go.previous);
    if (!b) { el('go-status').textContent = '着手禁止点です（コウ・自殺手）'; return; }
    go.history.push(JSON.stringify({ ...go, history: [] }));
    go.previous = go.board.join(',');
    go.board = b;
    go.lastMove = i;
    go.turn = -go.turn;
    go.passes = 0;
    renderGo();
}

function passGo() {
    if (go.over) return;
    go.history.push(JSON.stringify({ ...go, history: [] }));
    go.previous = go.board.join(',');
    go.turn = -go.turn;
    if (++go.passes === 2) {
        go.over = true;
        const s = goScore(go.board);
        renderGo(`終局 · 黒 ${s[1]}目 / 白 ${s[-1]}目（${s[1] > s[-1] ? '黒' : '白'}の勝ち）`);
    } else {
        renderGo(`パス · ${go.turn === 1 ? '● 黒' : '○ 白'}の番`);
    }
}

// --- 2. SHOGI ---
function resetShogi() {
    shogi = { board: initialShogi(), turn: 1, hands: { 1: {}, '-1': {} }, selected: null, drop: null, lastMove: -1, over: false, history: [], positions: [] };
    shogi.positions.push({ key: JSON.stringify([shogi.board, shogi.hands, shogi.turn]), check: false, mover: -1 });
    renderShogi();
}

function renderShogi(note = '') {
    const focusedHand = document.activeElement?.dataset.hand;
    let targets = [];
    if (shogi.selected !== null) targets = shogiTargets(shogi.board, shogi.selected).filter(to => shogi.board[to]?.t !== 'K' && !inCheck(moved(shogi.board, shogi.selected, to), shogi.turn));
    if (shogi.drop) targets = Array.from({ length: 81 }, (_, i) => i).filter(i => legalDrop(shogi.board, shogi.drop, shogi.turn, i, shogi.hands));
    const checkedKing = inCheck(shogi.board, shogi.turn) ? shogi.board.findIndex(p => p?.c === shogi.turn && p.t === 'K') : -1;

    replaceBoard('shogi-board', shogi.board.map((p, i) => {
        const promoted = p?.t.startsWith('+');
        const classes = [
            'shogi-cell',
            shogi.selected === i ? 'selected' : '',
            targets.includes(i) ? 'legal' : '',
            shogi.lastMove === i ? 'last-move' : '',
            checkedKing === i ? 'in-check' : ''
        ].filter(Boolean).join(' ');
        return `<button type="button" data-cell="${i}" data-owner="${p?.c || 0}" class="${classes}" aria-label="${Math.floor(i / 9) + 1}行${i % 9 + 1}列 ${p ? name(p.c) + labels[p.t] : '空き'}" ${shogi.over ? 'disabled' : ''}>
            ${p ? `<span class="shogi-koma" data-promoted="${Boolean(promoted)}">${labels[p.t]}</span>` : ''}
        </button>`;
    }).join(''));

    const handsRoot = el('shogi-hands');
    handsRoot.replaceChildren();
    for (const c of [-1, 1]) {
        const tray = document.createElement('div');
        tray.className = `shogi-hand-tray ${c === shogi.turn && !shogi.over ? 'is-turn' : ''}`;
        const title = document.createElement('span');
        title.className = 'shogi-hand-label';
        title.textContent = `${c === 1 ? '▲ 先手' : '△ 後手'}の持ち駒`;
        const items = document.createElement('div');
        items.className = 'shogi-hand-pieces';
        const entries = Object.entries(shogi.hands[c]).filter(([, cnt]) => cnt > 0);
        if (entries.length === 0) {
            const none = document.createElement('span');
            none.className = 'shogi-hand-empty';
            none.textContent = 'なし';
            items.append(none);
        } else {
            for (const [t, count] of entries) {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'shogi-hand-btn';
                btn.dataset.hand = t;
                btn.innerHTML = `<span class="shogi-hand-char">${labels[t]}</span><span class="shogi-hand-count">${count}</span>`;
                btn.disabled = c !== shogi.turn || shogi.over;
                btn.setAttribute('aria-pressed', String(shogi.drop === t && c === shogi.turn));
                btn.onclick = () => { shogi.drop = shogi.drop === t ? null : t; shogi.selected = null; renderShogi(); };
                items.append(btn);
            }
        }
        tray.append(title, items);
        handsRoot.append(tray);
    }
    if (focusedHand) {
        const button = handsRoot.querySelector('[data-hand="' + focusedHand + '"]');
        (button && !button.disabled ? button : el('shogi-board')).focus({ preventScroll: true });
    }
    if (el('shogi-undo')) el('shogi-undo').disabled = shogi.history.length === 0;
    el('shogi-status').textContent = note || `${shogi.turn === 1 ? '▲ 先手' : '△ 後手'}の番${checkedKing >= 0 ? ' · 王手！' : ''}${shogi.drop ? `（${labels[shogi.drop]}を打つマスを選択）` : ''}`;
}

async function playShogi(to) {
    if (shogi.over || shogi.promoting) return;
    const { board, turn, selected, drop } = shogi;
    if (board[to]?.c === turn) { shogi.selected = shogi.selected === to ? null : to; shogi.drop = null; renderShogi(); return; }
    let next;
    if (drop) {
        if (!legalDrop(board, drop, turn, to, shogi.hands)) {
            el('shogi-status').textContent = 'そこには打てません（二歩・行き所なし・打ち歩詰め・王手放置）';
            return;
        }
        next = [...board]; next[to] = { t: drop, c: turn };
    } else {
        if (selected === null || !shogiTargets(board, selected).includes(to) || board[to]?.t === 'K' || inCheck(moved(board, selected, to), turn)) return;
        const t = board[selected].t;
        const zone = i => turn === 1 ? Math.floor(i / 9) < 3 : Math.floor(i / 9) > 5;
        let promote = false;
        if (!t.startsWith('+') && !['K', 'G'].includes(t)) {
            if (deadRank(t, turn, to)) promote = true;
            else if (zone(selected) || zone(to)) {
                shogi.promoting = true;
                try {
                    promote = await confirmDialog({
                        title: '駒を成りますか？',
                        message: `「${labels[t]}」を「${labels['+' + t] || labels[t]}」に成りますか？`,
                        confirmLabel: '成る',
                        cancelLabel: '成らない'
                    });
                } finally { shogi.promoting = false; }
            }
        }
        next = moved(board, selected, to, promote);
    }
    shogi.history.push(JSON.stringify({ ...shogi, history: [] }));
    if (drop) shogi.hands[turn][drop]--;
    else if (board[to]) { const t = board[to].t.replace('+', ''); shogi.hands[turn][t] = (shogi.hands[turn][t] || 0) + 1; }
    shogi.board = next; shogi.turn = -turn; shogi.selected = null; shogi.drop = null; shogi.lastMove = to;
    const position = JSON.stringify([next, shogi.hands, shogi.turn]);
    shogi.positions.push({ key: position, check: inCheck(next, -turn), mover: turn });
    if (!hasMove(next, -turn, shogi.hands)) {
        shogi.over = true;
        renderShogi(`${name(turn)}の勝ち${inCheck(next, -turn) ? '（詰み）' : ''}`);
        return;
    }
    const occurrences = shogi.positions.map((p, i) => p.key === position ? i : -1).filter(i => i >= 0);
    if (occurrences.length >= 4) {
        const cycle = shogi.positions.slice(occurrences[occurrences.length - 4] + 1);
        const checker = [1, -1].find(c => cycle.filter(p => p.mover === c).every(p => p.check));
        shogi.over = true;
        renderShogi(checker ? `連続王手の千日手 · ${name(-checker)}の勝ち` : '千日手（引き分け）');
        return;
    }
    renderShogi();
}

// --- 3. HIT & BLOW ---
function syncHitSlots() {
    const val = (el('hit-input')?.value || '').replace(/\D/g, '').slice(0, 4);
    if (el('hit-input') && el('hit-input').value !== val) el('hit-input').value = val;
    document.querySelectorAll('#hit-slots .hit-slot').forEach((slot, idx) => {
        const ch = val[idx] || '';
        slot.textContent = ch || '•';
        slot.dataset.filled = String(Boolean(ch));
        slot.dataset.active = String(!hit?.over && idx === Math.min(3, val.length));
    });
    const used = new Set(val);
    document.querySelectorAll('#hit-keypad [data-digit]').forEach(btn => {
        btn.disabled = Boolean(hit?.over) || used.has(btn.dataset.digit) || val.length >= 4;
    });
    if (el('hit-submit')) el('hit-submit').disabled = Boolean(hit?.over) || val.length !== 4 || used.size !== 4;
    if (el('hit-back')) el('hit-back').disabled = Boolean(hit?.over) || val.length === 0;
}

function resetHit() {
    const digits = Array.from({ length: 10 }, (_, i) => String(i));
    for (let i = 9; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [digits[i], digits[j]] = [digits[j], digits[i]]; }
    hit = { answer: digits.slice(0, 4).join(''), count: 0, over: false };
    el('hit-history').innerHTML = '';
    el('hit-input').value = '';
    el('hit-input').disabled = false;
    if (el('hit-rem')) el('hit-rem').textContent = '10';
    el('hit-status').textContent = '異なる4つの数字を選んで判定';
    syncHitSlots();
}

function guessHit(e) {
    e?.preventDefault?.();
    if (hit.over) return;
    const value = el('hit-input').value.trim();
    if (!/^\d{4}$/.test(value) || new Set(value).size !== 4) {
        el('hit-status').textContent = '重複のない4桁を入力してください';
        return;
    }
    const { hit: h, blow } = hitResult(hit.answer, value);
    hit.count++;
    const pegs = '●'.repeat(h) + '○'.repeat(blow);
    const row = document.createElement('tr');
    row.className = h === 4 ? 'is-solved' : '';
    row.innerHTML = `<td class="hit-try-num">#${hit.count}</td><td class="hit-try-code">${value}</td><td class="hit-try-badge"><span class="hit-pill">${h}H</span> <span class="blow-pill">${blow}B</span> <span class="hit-pegs" aria-hidden="true">${pegs}</span></td>`;
    el('hit-history').prepend(row);
    hit.over = h === 4 || hit.count === 10;
    if (h === 4) updateExtraRecord('hitblowBest', hit.count, true);
    if (el('hit-rem')) el('hit-rem').textContent = String(10 - hit.count);
    el('hit-status').textContent = h === 4
        ? `正解！ ${hit.count}手で解読成功（${hit.answer}）`
        : hit.over
            ? `ゲーム終了 · 正解は ${hit.answer}`
            : `${h} Hit / ${blow} Blow · 残り${10 - hit.count}回`;
    el('hit-input').value = h === 4 ? hit.answer : '';
    el('hit-input').disabled = hit.over;
    syncHitSlots();
}

export function initExtraGames() {
    const host = document.querySelector('[data-extra-games]');
    if (!host) return;
    host.innerHTML = `
    <section class="game-pane" data-game-pane="go" role="tabpanel" aria-label="囲碁" hidden>
        <div class="game-layout extra-game-layout">
            <div class="game-stage-wrap"><div id="go-board" tabindex="0" role="group" aria-label="囲碁の盤面" class="extra-board go-goban"></div></div>
            <div class="game-sidebar">
                <div class="game-stats-grid go-stats-grid">
                    <div class="game-stat-box"><span class="game-stat-label pasidea-caption">● 黒（地+石）</span><strong class="game-stat-val pasidea-number" id="go-black-score">0</strong></div>
                    <div class="game-stat-box"><span class="game-stat-label pasidea-caption">○ 白（コミ6.5）</span><strong class="game-stat-val pasidea-number" id="go-white-score">6.5</strong></div>
                </div>
                <p id="go-status" class="game-status-banner pasidea-caption" role="status"></p>
                <div class="game-action-row extra-controls">
                    ${pdsBtn('go-pass', 'パス', 'secondary')}
                    ${pdsBtn('go-undo', '1手戻す', 'outline')}
                    ${pdsBtn('go-reset', '新規対局', 'primary')}
                </div>
            </div>
        </div>
    </section>
    <section class="game-pane" data-game-pane="shogi" role="tabpanel" aria-label="将棋" hidden>
        <div class="game-layout extra-game-layout">
            <div class="game-stage-wrap"><div id="shogi-board" tabindex="0" role="group" aria-label="将棋の盤面" class="extra-board shogi-ban"></div></div>
            <div class="game-sidebar">
                <p id="shogi-status" class="game-status-banner pasidea-caption" role="status"></p>
                <div id="shogi-hands" class="shogi-hands-wrap"></div>
                <div class="game-action-row extra-controls">
                    ${pdsBtn('shogi-undo', '待った', 'secondary')}
                    ${pdsBtn('shogi-resign', '投了', 'outline')}
                    ${pdsBtn('shogi-reset', '新規対局', 'primary')}
                </div>
            </div>
        </div>
    </section>
    <section class="game-pane" data-game-pane="hitblow" role="tabpanel" aria-label="ヒット＆ブロー" hidden>
        <div class="game-layout hitblow-layout">
            <div class="game-stage-wrap hitblow-stage">
                <div class="hitblow-console">
                    <div class="hit-slots" id="hit-slots" aria-hidden="true">
                        <span class="hit-slot">•</span><span class="hit-slot">•</span><span class="hit-slot">•</span><span class="hit-slot">•</span>
                    </div>
                    <form id="hit-form" class="hit-form">
                        <input id="hit-input" class="pasidea-input hit-raw-input" inputmode="numeric" maxlength="4" autocomplete="off" pattern="[0-9]{4}" placeholder="4桁を入力" aria-label="予想する4桁">
                        <div class="hit-keypad" id="hit-keypad" role="group" aria-label="数字キーパッド">
                            ${[1,2,3,4,5,6,7,8,9,0].map(d => `<button type="button" class="hit-key" data-digit="${d}">${d}</button>`).join('')}
                            <button type="button" class="hit-key hit-key-sub" id="hit-back" aria-label="1文字消す">⌫</button>
                            <button type="submit" class="hit-key hit-key-enter" id="hit-submit">判定</button>
                        </div>
                    </form>
                </div>
            </div>
            <div class="game-sidebar hitblow-sidebar">
                <div class="game-stats-grid go-stats-grid">
                    <div class="game-stat-box"><span class="game-stat-label pasidea-caption">残り回数</span><strong class="game-stat-val pasidea-number" id="hit-rem">10</strong></div>
                    <div class="game-stat-box"><span class="game-stat-label pasidea-caption">ルール</span><strong class="game-stat-val">重複なし4桁</strong></div>
                </div>
                <p id="hit-status" class="game-status-banner pasidea-caption" role="status"></p>
                <div class="hit-history-wrap">
                    <table class="hit-history" aria-label="推理履歴"><tbody id="hit-history"></tbody></table>
                </div>
                <div class="game-action-row extra-controls">
                    ${pdsBtn('hit-reset', '新しい問題', 'secondary')}
                </div>
            </div>
        </div>
    </section>`;

    el('go-board').onclick = e => { const cell = e.target.closest('[data-cell]'); if (cell) playGo(Number(cell.dataset.cell)); };
    el('shogi-board').onclick = e => { const cell = e.target.closest('[data-cell]'); if (cell) playShogi(Number(cell.dataset.cell)); };
    el('go-reset').onclick = resetGo;
    el('go-pass').onclick = passGo;
    el('go-undo').onclick = () => { if (!go.history.length) return; const history = go.history; go = { ...JSON.parse(history.pop()), history }; renderGo(); };
    el('shogi-reset').onclick = resetShogi;
    el('shogi-undo').onclick = () => { if (!shogi.history.length) return; const history = shogi.history; shogi = { ...JSON.parse(history.pop()), history, selected: null, drop: null }; renderShogi(); };
    el('shogi-resign').onclick = () => { if (shogi.over) return; shogi.over = true; renderShogi(`${name(shogi.turn)}投了 · ${name(-shogi.turn)}の勝ち`); };

    el('hit-form').onsubmit = guessHit;
    el('hit-reset').onclick = resetHit;
    el('hit-input').oninput = syncHitSlots;
    el('hit-keypad').onclick = e => {
        const key = e.target.closest('[data-digit]');
        if (!key || key.disabled || hit.over) return;
        const cur = el('hit-input').value;
        if (cur.length < 4 && !cur.includes(key.dataset.digit)) {
            el('hit-input').value = cur + key.dataset.digit;
            syncHitSlots();
        }
    };
    el('hit-back').onclick = () => {
        if (hit.over) return;
        el('hit-input').value = el('hit-input').value.slice(0, -1);
        syncHitSlots();
    };

    resetGo();
    resetShogi();
    resetHit();
}
