const EXTRA_RECORDS_KEY = 'lifetop_extra_game_records_v1';
const WIN_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

function saveRecord(key, val, lowerIsBetter = true) {
    try {
        const data = JSON.parse(localStorage.getItem(EXTRA_RECORDS_KEY) || '{}') || {};
        if (data[key] == null || (lowerIsBetter ? val < data[key] : val > data[key])) {
            data[key] = val;
            localStorage.setItem(EXTRA_RECORDS_KEY, JSON.stringify(data));
            document.dispatchEvent?.(new Event('lifetop:gamestats'));
        }
    } catch {}
}

function findWinningTriple(board) {
    for (const line of WIN_LINES) {
        const [a, b, c] = line;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) return line;
    }
    return null;
}

export function lineWinner(board) {
    const triple = findWinningTriple(board);
    return triple ? board[triple[0]] : null;
}

export function toggleLights(board, index, size = 4) {
    const next = [...board];
    for (const i of [index, index % size ? index - 1 : -1, index % size < size - 1 ? index + 1 : -1, index - size, index + size]) {
        if (i >= 0 && i < next.length) next[i] = !next[i];
    }
    return next;
}

export function shuffledPairs(random = Math.random) {
    const cards = [...Array(8).keys(), ...Array(8).keys()];
    for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return cards;
}

// Smart Minimax CPU for Tic-Tac-Toe ('×')
function pickCpuTicTacToeMove(board) {
    const empty = board.map((v, i) => v ? -1 : i).filter(i => i >= 0);
    if (empty.length === 0) return -1;
    if (empty.length === 9) return 4;

    function minimax(b, isCpu) {
        const w = lineWinner(b);
        if (w === '×') return 10;
        if (w === '○') return -10;
        if (b.every(Boolean)) return 0;
        let best = isCpu ? -Infinity : Infinity;
        for (let i = 0; i < 9; i++) {
            if (b[i]) continue;
            b[i] = isCpu ? '×' : '○';
            const score = minimax(b, !isCpu);
            b[i] = null;
            best = isCpu ? Math.max(best, score) : Math.min(best, score);
        }
        return best;
    }

    let bestMove = empty[0];
    let bestScore = -Infinity;
    const copy = [...board];
    for (const idx of empty) {
        copy[idx] = '×';
        const score = minimax(copy, false);
        copy[idx] = null;
        if (score > bestScore) {
            bestScore = score;
            bestMove = idx;
        }
    }
    return bestMove;
}

export function initCasualGames() {
    const host = document.querySelector('[data-extra-games]');
    if (!host) return;
    const definitions = [
        ['tictactoe', '三目並べ', 3],
        ['memory', '神経衰弱', 4],
        ['lights', 'ライツアウト', 4]
    ];
    const states = new Map();
    const symbols = ['★', '◆', '♠', '♥', '☀', '☾', '♣', '♬'];
    let mismatchTimer;
    let cpuTimer;

    for (const [id, label, size] of definitions) {
        const pane = document.createElement('section');
        pane.className = 'game-pane';
        pane.dataset.gamePane = id;
        pane.hidden = true;
        pane.setAttribute('role', 'tabpanel');

        const modeSwitchHtml = id === 'tictactoe' ? `
            <div class="game-option-group">
                <span class="game-option-label pasidea-label">対戦モード</span>
                <div class="game-segmented pasidea-segmented-track">
                    <button type="button" class="game-seg-btn pasidea-segment active" data-ttt-mode="cpu" aria-pressed="true">AI対戦</button>
                    <button type="button" class="game-seg-btn pasidea-segment" data-ttt-mode="2p" aria-pressed="false">2人対戦</button>
                </div>
            </div>
        ` : '';

        const statsHtml = id === 'tictactoe' ? `
            <div class="game-stats-grid">
                <div class="game-stat-box"><span class="game-stat-label pasidea-caption">○ WIN</span><strong class="game-stat-val pasidea-number" data-stat="o">0</strong></div>
                <div class="game-stat-box"><span class="game-stat-label pasidea-caption">DRAW</span><strong class="game-stat-val pasidea-number" data-stat="d">0</strong></div>
                <div class="game-stat-box"><span class="game-stat-label pasidea-caption">× WIN</span><strong class="game-stat-val pasidea-number" data-stat="x">0</strong></div>
            </div>
        ` : id === 'memory' ? `
            <div class="game-stats-grid">
                <div class="game-stat-box"><span class="game-stat-label pasidea-caption">PAIRS</span><strong class="game-stat-val pasidea-number" data-stat="pairs">0 / 8</strong></div>
                <div class="game-stat-box"><span class="game-stat-label pasidea-caption">MOVES</span><strong class="game-stat-val pasidea-number" data-stat="moves">0</strong></div>
                <div class="game-stat-box"><span class="game-stat-label pasidea-caption">COMBO</span><strong class="game-stat-val pasidea-number" data-stat="combo">0</strong></div>
            </div>
        ` : `
            <div class="game-stats-grid go-stats-grid">
                <div class="game-stat-box"><span class="game-stat-label pasidea-caption">MOVES</span><strong class="game-stat-val pasidea-number" data-stat="moves">0手</strong></div>
                <div class="game-stat-box"><span class="game-stat-label pasidea-caption">LIT</span><strong class="game-stat-val pasidea-number" data-stat="lit">0灯</strong></div>
            </div>
        `;

        pane.innerHTML = `
            <div class="game-layout casual-game-layout">
                <div class="game-stage-wrap">
                    <div class="casual-board extra-board casual-board-${id}" role="group" aria-label="${label}の盤面" style="grid-template-columns:repeat(${size},minmax(0,1fr));grid-template-rows:repeat(${size},minmax(0,1fr))"></div>
                </div>
                <div class="game-sidebar">
                    ${statsHtml}
                    ${modeSwitchHtml}
                    <p class="casual-status game-status-banner pasidea-caption" role="status" aria-live="polite"></p>
                    <div class="game-action-row extra-controls">
                        <button type="button" class="pasidea-button pasidea-button-primary" data-reset><span class="pasidea-button-face">新しいゲーム</span></button>
                    </div>
                </div>
            </div>
        `;
        host.append(pane);

        const status = pane.querySelector('.casual-status');
        const board = pane.querySelector('.casual-board');
        const cells = Array.from({ length: size * size }, (_, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.onclick = () => play(index);
            board.append(button);
            return button;
        });

        let tttMode = 'cpu';
        const tttScore = { o: 0, x: 0, d: 0 };

        const render = () => {
            const s = states.get(id);
            const winLine = id === 'tictactoe' ? findWinningTriple(s.board) : null;
            cells.forEach((button, i) => {
                const open = id === 'memory' && (s.open.includes(i) || s.matched.includes(i));
                button.textContent = id === 'memory'
                    ? (open ? symbols[s.board[i]] : '')
                    : id === 'lights'
                        ? ''
                        : (s.board[i] || '');
                button.classList.toggle('is-open', open);
                button.classList.toggle('is-matched', id === 'memory' && s.matched.includes(i));
                button.classList.toggle('is-lit', id === 'lights' && Boolean(s.board[i]));
                button.classList.toggle('is-o', id === 'tictactoe' && s.board[i] === '○');
                button.classList.toggle('is-x', id === 'tictactoe' && s.board[i] === '×');
                button.classList.toggle('is-win-cell', Boolean(winLine?.includes(i)));
                button.disabled = s.over || s.busy || (id === 'tictactoe' && !!s.board[i]) || (id === 'memory' && (s.open.length === 2 || open));
                button.setAttribute(
                    'aria-label',
                    `${Math.floor(i / size) + 1}行${(i % size) + 1}列 ${
                        id === 'memory'
                            ? (open ? symbols[s.board[i]] + (s.matched.includes(i) ? ' ペア成立' : '') : '裏向き')
                            : id === 'lights'
                                ? (s.board[i] ? '点灯' : '消灯')
                                : (s.board[i] || '空き')
                    }`
                );
            });

            if (id === 'tictactoe') {
                pane.querySelector('[data-stat="o"]').textContent = String(tttScore.o);
                pane.querySelector('[data-stat="d"]').textContent = String(tttScore.d);
                pane.querySelector('[data-stat="x"]').textContent = String(tttScore.x);
            } else if (id === 'memory') {
                pane.querySelector('[data-stat="pairs"]').textContent = `${s.matched.length / 2} / 8`;
                pane.querySelector('[data-stat="moves"]').textContent = `${s.moves}回`;
                pane.querySelector('[data-stat="combo"]').textContent = `×${s.combo}`;
            } else if (id === 'lights') {
                pane.querySelector('[data-stat="moves"]').textContent = `${s.moves}手`;
                pane.querySelector('[data-stat="lit"]').textContent = `${s.board.filter(Boolean).length}灯`;
            }

            status.textContent = s.message;
            if (cells.includes(document.activeElement) && document.activeElement.disabled) {
                (cells.find(button => !button.disabled) || pane.querySelector('[data-reset]')).focus({ preventScroll: true });
            }
        };

        const reset = () => {
            if (id === 'memory') clearTimeout(mismatchTimer);
            if (id === 'tictactoe') clearTimeout(cpuTimer);
            let initial = Array(size * size).fill(id === 'lights' ? false : null);
            if (id === 'lights') {
                for (let i = 0; i < 16; i++) if (Math.random() < 0.5) initial = toggleLights(initial, i);
                if (!initial.some(Boolean)) initial = toggleLights(initial, Math.floor(Math.random() * 16));
            }
            states.set(id, {
                board: id === 'memory' ? shuffledPairs() : initial,
                turn: '○',
                open: [],
                matched: [],
                moves: 0,
                combo: 0,
                busy: false,
                over: false,
                message: id === 'tictactoe'
                    ? (tttMode === 'cpu' ? 'あなたの番（○）' : '○の番 · 2人対戦')
                    : id === 'memory'
                        ? 'カードを2枚めくってペアを揃える'
                        : 'すべてのライトを消灯するとクリア'
            });
            render();
        };

        const finishTicTacToeMove = s => {
            const winner = lineWinner(s.board);
            s.over = !!winner || s.board.every(Boolean);
            if (winner === '○') {
                tttScore.o++;
                if (tttMode === 'cpu') saveRecord('tttWins', tttScore.o, false);
            } else if (winner === '×') {
                tttScore.x++;
            } else if (s.over) {
                tttScore.d++;
            }
            s.turn = s.turn === '○' ? '×' : '○';
            s.message = winner
                ? `${winner}の勝ち！`
                : s.over
                    ? '引き分け'
                    : (tttMode === 'cpu' && s.turn === '×' ? 'AI思考中…' : `${s.turn}の番`);
        };

        const play = i => {
            const s = states.get(id);
            if (s.over || s.busy || cells[i].disabled) return;
            if (id === 'tictactoe') {
                s.board[i] = s.turn;
                finishTicTacToeMove(s);
                if (!s.over && tttMode === 'cpu' && s.turn === '×') {
                    s.busy = true;
                    render();
                    cpuTimer = setTimeout(() => {
                        if (states.get(id) !== s) return;
                        s.busy = false;
                        const cpuIdx = pickCpuTicTacToeMove(s.board);
                        if (cpuIdx >= 0) {
                            s.board[cpuIdx] = '×';
                            finishTicTacToeMove(s);
                        }
                        render();
                    }, 240);
                    return;
                }
            } else if (id === 'lights') {
                s.board = toggleLights(s.board, i);
                s.moves++;
                s.over = !s.board.some(Boolean);
                if (s.over) saveRecord('lightsBest', s.moves, true);
                s.message = s.over ? `CLEAR！ ${s.moves}手で全消灯！` : `残り ${s.board.filter(Boolean).length}灯`;
            } else {
                s.open.push(i);
                if (s.open.length === 2) {
                    s.moves++;
                    const [a, b] = s.open;
                    if (s.board[a] === s.board[b]) {
                        s.matched.push(a, b);
                        s.open = [];
                        s.combo++;
                        s.over = s.matched.length === 16;
                        if (s.over) saveRecord('memoryBest', s.moves, true);
                    } else {
                        s.combo = 0;
                        mismatchTimer = setTimeout(() => {
                            if (states.get(id) !== s) return;
                            s.open = [];
                            render();
                        }, 720);
                    }
                }
                s.message = s.over
                    ? `COMPLETE！ ${s.moves}回で全ペア達成！`
                    : s.combo > 1
                        ? `${s.combo}連続ペア成立！`
                        : s.open.length === 1
                            ? 'もう1枚を選択'
                            : 'ペアを探しましょう';
            }
            render();
        };

        pane.querySelectorAll('[data-ttt-mode]').forEach(btn => {
            btn.onclick = () => {
                tttMode = btn.dataset.tttMode;
                pane.querySelectorAll('[data-ttt-mode]').forEach(b => {
                    const on = b.dataset.tttMode === tttMode;
                    b.classList.toggle('active', on);
                    b.setAttribute('aria-pressed', String(on));
                });
                reset();
            };
        });

        pane.querySelector('[data-reset]').onclick = reset;
        reset();
    }
}
