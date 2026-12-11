import { createMaterialIcon } from './icons.js?v=9.0';
import { animateSlideSwitch, triggerLuminaSweep } from './ui-system.js?v=10-access-plus';
import { switchGameTab, suspendGames } from './games.js?v=10-access-plus';

const ORBIT_SAVE_KEY = 'lifetop_orbit_progress_v2';
const EXTRA_RECORDS_KEY = 'lifetop_extra_game_records_v1';
const MAIN_STATS_KEY = 'lifetop_v4_game_stats';

const games = [
    ['orbit', '軌道リレー', 'パズル', 'STAGE · 5面', 'conversion_path', '中継点を順につなぎ、最短ルートで出口へ導く一筆パズル。'],
    ['snake', 'ヘビゲーム', 'アクション', '60FPS · COMBO', 'conversion_path', '連続捕食コンボでハイスコアを狙う滑らかなアーケード。'],
    ['puzzle', 'スライドパズル', 'パズル', '3×3 – 5×5', 'grid_view', '複数枚まとめスライド対応のスピードナンバーパズル。'],
    ['othello', 'オセロ', 'ボード', 'AI / 2P', 'contrast', '3段階の思考AIまたは2人でじっくり対局する本格リバーシ。'],
    ['go', '囲碁', 'ボード', '9路盤 · 2P', 'grid_on', 'コウ・自殺手判定と中国式面積計算を備えた9路盤対局。'],
    ['shogi', '将棋', 'ボード', '本格駒台 · 2P', 'account_balance', '成り・王手・二歩・打ち歩詰め・千日手を自動判定する本格将棋。'],
    ['hitblow', 'ヒット＆ブロー', 'パズル', '4桁推理', 'pin', 'テンキーとHit/Blow履歴から隠された4桁を推理する論理ゲーム。'],
    ['lights', 'ライツアウト', 'パズル', 'SOLO', 'sunny', '隣接ライトの連鎖反転を読み切り、全灯消去を目指すパズル。'],
    ['memory', '神経衰弱', 'パズル', 'COMBO', 'star', '連続正解コンボで最小手数クリアを狙うメモリーカード。'],
    ['tictactoe', '三目並べ', 'ボード', 'AI / 2P', 'grid_on', '無敗AIへの挑戦と2人対戦を切り替えられるスピード勝負。']
];

const ORBIT_STAGES = [
    {
        size: 5,
        par: 12,
        stations: [0, 12, 22, 24],
        labels: ['出発', '中継1', '中継2', '出口'],
        blocked: [4, 7, 11, 16, 18, 19]
    },
    {
        size: 5,
        par: 14,
        stations: [2, 10, 14, 22],
        labels: ['出発', '中継1', '中継2', '出口'],
        blocked: [6, 8, 12, 16, 18]
    },
    {
        size: 5,
        par: 16,
        stations: [20, 6, 8, 24],
        labels: ['出発', '中継1', '中継2', '出口'],
        blocked: [1, 7, 11, 13, 17]
    },
    {
        size: 6,
        par: 19,
        stations: [0, 9, 26, 31, 35],
        labels: ['出発', '中継1', '中継2', '中継3', '出口'],
        blocked: [4, 7, 14, 16, 19, 21, 28]
    },
    {
        size: 6,
        par: 22,
        stations: [5, 13, 22, 25, 30],
        labels: ['出発', '中継1', '中継2', '中継3', '出口'],
        blocked: [1, 8, 10, 15, 20, 27, 33]
    }
];

function readJson(key, fallback) {
    try {
        const parsed = JSON.parse(localStorage.getItem(key) || 'null');
        return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch {
        return fallback;
    }
}

function getRecordBadge(id) {
    const mainStats = readJson(MAIN_STATS_KEY, {});
    const orbitSave = readJson(ORBIT_SAVE_KEY, { cleared: {} });
    const extra = readJson(EXTRA_RECORDS_KEY, {});
    if (id === 'orbit') {
        const clearedCount = Object.keys(orbitSave.cleared || {}).length;
        return clearedCount > 0 ? `クリア ${clearedCount}/${ORBIT_STAGES.length}` : '全5ステージ';
    }
    if (id === 'snake') {
        const best = Math.max(0, mainStats.snakeBest?.normal || 0, mainStats.snakeBest?.fast || 0, mainStats.snakeBest?.portal || 0);
        return best > 0 ? `BEST ${best}点` : '記録なし';
    }
    if (id === 'puzzle') {
        const b4 = mainStats.puzzleBest?.['4'] || mainStats.puzzleBest?.[4];
        return b4 ? `4×4最短 ${b4.moves}手` : '記録なし';
    }
    if (id === 'othello') {
        const w = mainStats.othelloRecord?.win || 0;
        return w > 0 ? `AI戦 ${w}勝` : 'AI / 2人';
    }
    if (id === 'hitblow') return extra.hitblowBest ? `最短 ${extra.hitblowBest}回` : '10回制限';
    if (id === 'lights') return extra.lightsBest ? `最短 ${extra.lightsBest}手` : '全消灯パズル';
    if (id === 'memory') return extra.memoryBest ? `最短 ${extra.memoryBest}回` : '8ペア';
    if (id === 'tictactoe') return extra.tttWins ? `AI戦 ${extra.tttWins}勝` : 'AI / 2人';
    return 'ローカル対局';
}

export function initGameBox() {
    const dialog = document.getElementById('game-modal');
    const launch = document.getElementById('gamebox-launch');
    const catalog = document.getElementById('gamebox-catalog');
    const grid = document.getElementById('gamebox-grid');
    const filterTabs = document.getElementById('gamebox-category-tabs');
    const play = document.getElementById('gamebox-play');
    const titleEl = document.getElementById('game-modal-title');
    const activeBadge = document.getElementById('gamebox-active-badge');
    const name = document.getElementById('gamebox-game-name');
    const back = document.getElementById('gamebox-back');
    const rulesBtn = document.getElementById('gamebox-rules-btn');
    const rules = document.getElementById('game-rules');
    const close = document.getElementById('gamebox-close');
    let currentCategory = '';
    let prevCatIdx = 0;
    let lastCard;
    let previousOverflow;

    const catButtons = filterTabs ? [...filterTabs.querySelectorAll('[data-game-cat]')] : [];

    function showCatalog({ restoreFocus = true, animate = true } = {}) {
        suspendGames();
        if (rules.matches(':popover-open')) rules.hidePopover();
        dialog.classList.remove('is-playing');
        play.hidden = true;
        back.hidden = true;
        if (rulesBtn) rulesBtn.hidden = true;
        if (activeBadge) activeBadge.hidden = true;
        if (titleEl) titleEl.innerHTML = 'GameBox <span>+</span>';
        catalog.hidden = false;
        renderCatalog();
        if (animate) animateSlideSwitch(catalog, -1);
        if (restoreFocus) {
            const focusTarget = lastCard?.isConnected ? lastCard : (catButtons[0] || close);
            focusTarget?.focus({ preventScroll: true });
        }
    }

    function openGame(id, title, category, card) {
        lastCard = card;
        name.textContent = title;
        if (titleEl) titleEl.textContent = title;
        if (activeBadge) {
            activeBadge.textContent = category;
            activeBadge.hidden = false;
        }
        catalog.hidden = true;
        play.hidden = false;
        back.hidden = false;
        if (rulesBtn) rulesBtn.hidden = false;
        dialog.classList.add('is-playing');
        switchGameTab(id);
        animateSlideSwitch(play, 1);
        name.focus({ preventScroll: true });
    }

    function renderCatalog() {
        grid.replaceChildren();
        for (const [id, title, category, tag, glyph, description] of games) {
            if (currentCategory && category !== currentCategory) continue;
            const card = document.createElement('button');
            card.type = 'button';
            card.className = (!currentCategory && id === 'orbit') ? 'gamebox-card gamebox-feature' : 'gamebox-card';
            card.dataset.gameId = id;

            const iconWrap = document.createElement('span');
            iconWrap.className = 'gamebox-card-icon';
            iconWrap.append(createMaterialIcon(glyph));

            const copy = document.createElement('span');
            copy.className = 'gamebox-card-copy';

            const topRow = document.createElement('span');
            topRow.className = 'gamebox-card-head';
            const heading = document.createElement('strong');
            heading.textContent = title;
            const metaTag = document.createElement('span');
            metaTag.className = 'gamebox-card-tag';
            metaTag.textContent = tag;
            topRow.append(heading, metaTag);

            const detail = document.createElement('span');
            detail.className = 'gamebox-card-desc';
            detail.textContent = description;

            const record = document.createElement('span');
            record.className = 'gamebox-card-record';
            record.textContent = getRecordBadge(id);

            copy.append(topRow, detail, record);
            card.append(iconWrap, copy);
            card.addEventListener('click', () => openGame(id, title, category, card));
            grid.append(card);
        }
    }

    catButtons.forEach((btn, idx) => {
        btn.addEventListener('click', () => {
            const nextCat = btn.dataset.gameCat || '';
            if (nextCat === currentCategory) return;
            const dir = idx >= prevCatIdx ? 1 : -1;
            prevCatIdx = idx;
            currentCategory = nextCat;
            catButtons.forEach((b, i) => {
                b.classList.toggle('active', i === idx);
                b.setAttribute('aria-selected', String(i === idx));
            });
            renderCatalog();
            animateSlideSwitch(grid, dir);
        });
    });

    document.addEventListener('lifetop:gamestats', () => {
        if (!catalog.hidden) renderCatalog();
    });

    launch.addEventListener('click', () => {
        if (dialog.open) return;
        previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        renderCatalog();
        dialog.classList.add('active');
        dialog.showModal();
        (catButtons[0] || close)?.focus({ preventScroll: true });
    });
    close.addEventListener('click', () => dialog.close());
    back.addEventListener('click', () => showCatalog());
    dialog.addEventListener('close', () => {
        showCatalog({ restoreFocus: false, animate: false });
        dialog.classList.remove('active');
        document.body.style.overflow = previousOverflow;
        launch.focus({ preventScroll: true });
    });

    initOrbitRelay();
    renderCatalog();
}

function initOrbitRelay() {
    const board = document.getElementById('orbit-board');
    const status = document.getElementById('orbit-status');
    const undo = document.getElementById('orbit-undo');
    const reset = document.getElementById('orbit-reset');
    const nextBtn = document.getElementById('orbit-next');
    const stageNumEl = document.getElementById('orbit-stage-num');
    const stepsEl = document.getElementById('orbit-steps');
    const parEl = document.getElementById('orbit-par');
    const stageTabs = document.getElementById('orbit-stage-tabs');

    let progress = readJson(ORBIT_SAVE_KEY, { cleared: {} });
    if (!progress.cleared || typeof progress.cleared !== 'object') progress = { cleared: {} };

    let stageIndex = 0;
    let path = [];
    let focusIndex = 0;
    let cells = [];

    function saveOrbitProgress(idx, steps) {
        const prev = progress.cleared[idx];
        if (!prev || steps < prev) {
            progress.cleared[idx] = steps;
            try { localStorage.setItem(ORBIT_SAVE_KEY, JSON.stringify(progress)); } catch {}
            document.dispatchEvent(new Event('lifetop:gamestats'));
        }
    }

    function renderStageTabs() {
        if (!stageTabs) return;
        stageTabs.innerHTML = ORBIT_STAGES.map((_, idx) => {
            const active = idx === stageIndex;
            const cleared = Boolean(progress.cleared[idx]);
            return `<button type="button" class="game-seg-btn pasidea-segment ${active ? 'active' : ''}" data-orbit-stage="${idx}" aria-pressed="${active}">${idx + 1}${cleared ? ' ★' : ''}</button>`;
        }).join('');
        stageTabs.querySelectorAll('[data-orbit-stage]').forEach(btn => {
            btn.onclick = () => loadStage(Number(btn.dataset.orbitStage));
        });
    }

    function loadStage(idx) {
        stageIndex = Math.max(0, Math.min(ORBIT_STAGES.length - 1, idx));
        const stage = ORBIT_STAGES[stageIndex];
        board.style.setProperty('--orbit-size', String(stage.size));
        board.replaceChildren();
        cells = Array.from({ length: stage.size * stage.size }, (_, index) => {
            const cell = document.createElement('button');
            cell.type = 'button';
            cell.addEventListener('click', () => move(index));
            cell.addEventListener('focus', () => setFocus(index));
            board.append(cell);
            return cell;
        });
        path = [stage.stations[0]];
        focusIndex = stage.stations[0];
        renderStageTabs();
        render();
    }

    function setFocus(index) {
        if (cells[focusIndex]) cells[focusIndex].tabIndex = -1;
        focusIndex = index;
        if (cells[index]) cells[index].tabIndex = 0;
    }

    function nextStationIndex() {
        const stage = ORBIT_STAGES[stageIndex];
        return stage.stations.findIndex(station => !path.includes(station));
    }

    function render(message) {
        const stage = ORBIT_STAGES[stageIndex];
        const blocked = new Set(stage.blocked);
        const next = nextStationIndex();
        const steps = path.length - 1;

        if (stageNumEl) stageNumEl.textContent = `${stageIndex + 1} / ${ORBIT_STAGES.length}`;
        if (stepsEl) stepsEl.textContent = `${steps}手`;
        if (parEl) parEl.textContent = `${stage.par}手`;
        if (nextBtn) nextBtn.hidden = !(next < 0 && stageIndex < ORBIT_STAGES.length - 1);

        cells.forEach((cell, index) => {
            const station = stage.stations.indexOf(index);
            const stepOrder = path.indexOf(index);
            const current = index === path.at(-1);
            const visited = stepOrder >= 0;
            const isNextTarget = station === next;
            cell.dataset.current = String(current);
            cell.dataset.visited = String(visited);
            cell.dataset.station = String(station >= 0);
            cell.dataset.nextTarget = String(isNextTarget);
            cell.dataset.blocked = String(blocked.has(index));
            cell.textContent = stage.labels[station] || (blocked.has(index) ? '×' : visited ? String(stepOrder) : '');
            const position = `${Math.floor(index / stage.size) + 1}行 ${index % stage.size + 1}列`;
            const state = blocked.has(index) ? '障害物' : current ? '現在地' : visited ? `通過(${stepOrder})` : '未通過';
            cell.setAttribute('aria-label', [position, stage.labels[station], state].filter(Boolean).join('、'));
            cell.tabIndex = index === focusIndex ? 0 : -1;
        });
        undo.disabled = path.length === 1;
        if (message) {
            status.textContent = message;
        } else if (next < 0) {
            const rank = steps <= stage.par ? '★ 最短ランク達成！' : 'クリア！';
            status.textContent = `STAGE ${stageIndex + 1} ${rank}（${steps}手）`;
        } else {
            status.textContent = `次の目標：${stage.labels[next]}（隣接マスを選択）`;
        }
    }

    function move(index) {
        const stage = ORBIT_STAGES[stageIndex];
        const blocked = new Set(stage.blocked);
        const next = nextStationIndex();
        if (next < 0) return;
        const current = path.at(-1);
        const size = stage.size;
        const distance = Math.abs((current % size) - (index % size)) + Math.abs(Math.floor(current / size) - Math.floor(index / size));
        if (distance !== 1 || blocked.has(index) || path.includes(index) || stage.stations.indexOf(index) > next) {
            render('上下左右の未通過マスへ進み、中継点を順番に通過してください。');
            return;
        }
        path.push(index);
        if (nextStationIndex() < 0) {
            saveOrbitProgress(stageIndex, path.length - 1);
            renderStageTabs();
            triggerLuminaSweep(board);
        }
        render();
    }

    board.addEventListener('keydown', event => {
        const size = ORBIT_STAGES[stageIndex].size;
        const deltas = { ArrowUp: -size, ArrowDown: size, ArrowLeft: -1, ArrowRight: 1 };
        if (!Object.hasOwn(deltas, event.key)) return;
        event.preventDefault();
        const next = focusIndex + deltas[event.key];
        if (!cells[next] || (Math.abs(deltas[event.key]) === 1 && Math.floor(next / size) !== Math.floor(focusIndex / size))) return;
        cells[next].focus();
    });
    undo.addEventListener('click', () => {
        if (path.length <= 1) return;
        path.pop();
        setFocus(path.at(-1));
        render();
    });
    reset.addEventListener('click', () => {
        const stage = ORBIT_STAGES[stageIndex];
        path = [stage.stations[0]];
        setFocus(path[0]);
        render();
    });
    nextBtn?.addEventListener('click', () => {
        if (stageIndex < ORBIT_STAGES.length - 1) loadStage(stageIndex + 1);
    });

    loadStage(0);
}
