/* ==========================================================================
   LifeTop — PDS5 GameBox 5.0 (Inline Liquid Glass Arcade & Board Suite)
   Features:
   - Full-page inline workspace inside the "ゲーム" view (zero modal lock)
   - Achievement progress bar & KPI dashboard across all 12 titles
   - Favorites (★ お気に入り) pinning, Category segmented filter, & Real-time search
   - 1-tap Quick Resume ("直近プレイを再開") & Quick In-Game Title Switcher
   - Inline collapsible Rules panel (no popover clipping on mobile)
   ========================================================================== */
import { createMaterialIcon } from './icons.js?v=9.0';
import { animateSlideSwitch, runViewTransition, triggerLuminaSweep } from './ui-system.js?v=10-access-plus';
import { switchGameTab, suspendGames } from './games.js?v=10-access-plus';
import { FEATURED_RECORDS_KEY, formatFeaturedTime } from './featured-games.js?v=1.0';
import { KAGAMIMOCHI_RECORD_KEY, isKagamimochiSeason } from './kagamimochi-game.js?v=1.0';

const ORBIT_SAVE_KEY = 'lifetop_orbit_progress_v2';
const EXTRA_RECORDS_KEY = 'lifetop_extra_game_records_v1';
const MAIN_STATS_KEY = 'lifetop_v4_game_stats';
const FAV_GAMES_KEY = 'lifetop_gamebox_favs_v5';
const LAST_GAME_KEY = 'lifetop_gamebox_last_v5';

export const SEASONAL_KAGAMIMOCHI_TITLE = [
    'kagamimochi',
    '高速鏡餅キャッチ！',
    'アクション',
    '1/20まで限定 · 壁紙特典',
    'rocket_launch',
    '制限時間10秒！高速で飛び回る鏡餅を連打キャッチ。逃走・分解・50個増殖フィーバー＆特製スマホ壁紙全6種つき！'
];

export const GAMEBOX_TITLES = [
    ['chess', '本格チェス', '本格', 'AI 3段階 · 棋譜', 'account_balance', 'キャスリング・アンパッサン・昇格・王手/詰みを完全実装したフルルール対局。'],
    ['sudoku', '本格数独 9×9', '本格', '一意解保証 · 候補メモ', 'grid_on', '3段階の一意解自動生成と候補メモ・重複検出・論理ヒントを備えた本格ナンプレ。'],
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

export function getActiveGameBoxTitles(now = new Date()) {
    return isKagamimochiSeason(now)
        ? [SEASONAL_KAGAMIMOCHI_TITLE, ...GAMEBOX_TITLES]
        : [...GAMEBOX_TITLES];
}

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
        if (typeof localStorage === 'undefined') return fallback;
        const parsed = JSON.parse(localStorage.getItem(key) || 'null');
        return parsed !== null ? parsed : fallback;
    } catch {
        return fallback;
    }
}

function getFavoriteSet() {
    const arr = readJson(FAV_GAMES_KEY, []);
    return new Set(Array.isArray(arr) ? arr.filter(id => typeof id === 'string') : []);
}

function saveFavoriteSet(set) {
    try {
        localStorage.setItem(FAV_GAMES_KEY, JSON.stringify([...set]));
    } catch {}
}

function getLastPlayedId() {
    try {
        const val = localStorage.getItem(LAST_GAME_KEY) || '';
        return getActiveGameBoxTitles().some(([id]) => id === val) ? val : '';
    } catch {
        return '';
    }
}

function setLastPlayedId(id) {
    try {
        localStorage.setItem(LAST_GAME_KEY, id);
    } catch {}
}

function getRecordInfo(id) {
    const rawMain = readJson(MAIN_STATS_KEY, {});
    const mainStats = rawMain && typeof rawMain === 'object' ? rawMain : {};
    const rawOrbit = readJson(ORBIT_SAVE_KEY, { cleared: {} });
    const orbitSave = rawOrbit && typeof rawOrbit === 'object' ? rawOrbit : { cleared: {} };
    const rawExtra = readJson(EXTRA_RECORDS_KEY, {});
    const extra = rawExtra && typeof rawExtra === 'object' ? rawExtra : {};
    const rawFeat = readJson(FEATURED_RECORDS_KEY, {});
    const featured = rawFeat && typeof rawFeat === 'object' ? rawFeat : {};

    if (id === 'kagamimochi') {
        const km = readJson(KAGAMIMOCHI_RECORD_KEY, null);
        if (km && Number(km.plays) > 0) {
            return { label: `BEST ${km.bestScore || 0}pt`, achieved: true };
        }
        return { label: 'スマホ壁紙全6種', achieved: false };
    }
    if (id === 'chess') {
        const wins = featured.chess?.wins || 0;
        const draws = featured.chess?.draws || 0;
        if (wins > 0) return { label: `AI戦 ${wins}勝${draws ? ` · ${draws}分` : ''}`, achieved: true };
        return { label: 'フルルール対局', achieved: false };
    }
    if (id === 'sudoku') {
        const bests = featured.sudokuBest || {};
        const pick = bests.hard
            ? ['上級', bests.hard]
            : bests.medium
                ? ['中級', bests.medium]
                : bests.easy
                    ? ['初級', bests.easy]
                    : null;
        if (pick) return { label: `${pick[0]}最短 ${formatFeaturedTime(pick[1])}`, achieved: true };
        return { label: '初級 / 中級 / 上級', achieved: false };
    }
    if (id === 'orbit') {
        const clearedCount = Object.keys(orbitSave.cleared || {}).length;
        return clearedCount > 0
            ? { label: `クリア ${clearedCount}/${ORBIT_STAGES.length}`, achieved: true }
            : { label: '全5ステージ', achieved: false };
    }
    if (id === 'snake') {
        const best = Math.max(0, mainStats.snakeBest?.normal || 0, mainStats.snakeBest?.fast || 0, mainStats.snakeBest?.portal || 0);
        return best > 0 ? { label: `BEST ${best}点`, achieved: true } : { label: 'ハイスコア挑戦', achieved: false };
    }
    if (id === 'puzzle') {
        const b4 = mainStats.puzzleBest?.['4'] || mainStats.puzzleBest?.[4];
        return b4 ? { label: `4×4最短 ${b4.moves}手`, achieved: true } : { label: '3×3〜5×5対応', achieved: false };
    }
    if (id === 'othello') {
        const w = mainStats.othelloRecord?.win || 0;
        return w > 0 ? { label: `AI戦 ${w}勝`, achieved: true } : { label: 'AI / 2人対局', achieved: false };
    }
    if (id === 'hitblow') {
        return extra.hitblowBest
            ? { label: `最短 ${extra.hitblowBest}回`, achieved: true }
            : { label: '10回制限', achieved: false };
    }
    if (id === 'lights') {
        return extra.lightsBest
            ? { label: `最短 ${extra.lightsBest}手`, achieved: true }
            : { label: '全消灯パズル', achieved: false };
    }
    if (id === 'memory') {
        return extra.memoryBest
            ? { label: `最短 ${extra.memoryBest}回`, achieved: true }
            : { label: '8ペア記憶', achieved: false };
    }
    if (id === 'tictactoe') {
        return extra.tttWins
            ? { label: `AI戦 ${extra.tttWins}勝`, achieved: true }
            : { label: 'AI / 2人対戦', achieved: false };
    }
    return { label: 'ローカル2人対局', achieved: false };
}

export function initGameBox() {
    const host = document.getElementById('gamebox-workspace') || document.getElementById('game-modal');
    const catalog = document.getElementById('gamebox-catalog');
    const featuredSection = document.getElementById('gamebox-featured-section');
    const featuredGrid = document.getElementById('gamebox-featured-grid');
    const miniSection = document.getElementById('gamebox-mini-section');
    const miniHeading = document.getElementById('gamebox-mini-heading');
    const miniCount = document.getElementById('gamebox-mini-count');
    const grid = document.getElementById('gamebox-grid');
    const emptyEl = document.getElementById('gamebox-empty-filter');
    const filterTabs = document.getElementById('gamebox-category-tabs');
    const searchInput = document.getElementById('gamebox-search-input');
    const play = document.getElementById('gamebox-play');
    const titleEl = document.getElementById('game-modal-title');
    const brandMark = document.getElementById('gamebox-brand-mark');
    const activeBadge = document.getElementById('gamebox-active-badge');
    const summaryBadge = document.getElementById('gamebox-summary-badge');
    const progressFill = document.getElementById('gamebox-achievement-bar');
    const resumeBtn = document.getElementById('gamebox-resume-btn');
    const resumeLabel = document.getElementById('gamebox-resume-label');
    const quickSelect = document.getElementById('gamebox-quick-select');
    const name = document.getElementById('gamebox-game-name');
    const back = document.getElementById('gamebox-back');
    const rulesBtn = document.getElementById('gamebox-rules-btn');
    const rulesPanel = document.getElementById('game-rules-panel');
    if (!host || !catalog || !grid || !play) return;

    let currentCategory = '';
    let searchQuery = '';
    let prevCatIdx = 0;
    let lastCard = null;
    let favorites = getFavoriteSet();

    const catButtons = filterTabs ? [...filterTabs.querySelectorAll('[data-game-cat]')] : [];

    function syncQuickSelectOptions() {
        if (!quickSelect) return;
        const activeTitles = getActiveGameBoxTitles();
        quickSelect.innerHTML = activeTitles.map(([id, title, cat]) =>
            `<option value="${id}">${id === 'kagamimochi' ? '🎍 ' : ''}${title}（${cat}）</option>`
        ).join('');
    }

    if (quickSelect) {
        syncQuickSelectOptions();
        quickSelect.addEventListener('change', () => {
            const found = getActiveGameBoxTitles().find(([id]) => id === quickSelect.value);
            if (found) openGame(found[0], found[1], found[2], null);
        });
    }

    function updateResumeButton() {
        if (!resumeBtn || !resumeLabel) return;
        const lastId = getLastPlayedId();
        const found = lastId ? getActiveGameBoxTitles().find(([id]) => id === lastId) : null;
        if (found) {
            resumeLabel.textContent = `再開: ${found[1]}`;
            resumeBtn.hidden = false;
            resumeBtn.onclick = () => openGame(found[0], found[1], found[2], resumeBtn);
        } else {
            resumeBtn.hidden = true;
        }
    }

    function showCatalog({ restoreFocus = true, animate = true } = {}) {
        const apply = () => {
            suspendGames();
            if (rulesPanel) rulesPanel.hidden = true;
            if (rulesBtn) rulesBtn.setAttribute('aria-expanded', 'false');
            host.classList.remove('is-playing');
            play.hidden = true;
            if (back) back.hidden = true;
            if (quickSelect?.parentElement) quickSelect.parentElement.hidden = true;
            if (brandMark) brandMark.hidden = false;
            if (rulesBtn) rulesBtn.hidden = true;
            if (activeBadge) activeBadge.hidden = true;
            if (summaryBadge) summaryBadge.hidden = false;
            if (titleEl) titleEl.innerHTML = 'GameBox <span>5.0</span>';
            catalog.hidden = false;
            renderCatalog();
            updateResumeButton();
            if (animate) animateSlideSwitch(catalog, -1);
            if (restoreFocus) {
                const focusTarget = lastCard?.isConnected ? lastCard : catButtons[0];
                focusTarget?.focus({ preventScroll: true });
            }
        };
        if (animate) runViewTransition(apply);
        else apply();
    }

    function openGame(id, title, category, card) {
        if (card) lastCard = card;
        setLastPlayedId(id);
        runViewTransition(() => {
            if (name) name.textContent = title;
            if (titleEl) titleEl.textContent = title;
            if (brandMark) brandMark.hidden = true;
            if (summaryBadge) summaryBadge.hidden = true;
            if (resumeBtn) resumeBtn.hidden = true;
            if (activeBadge) {
                activeBadge.textContent = id === 'kagamimochi'
                    ? '🎍 1月20日まで限定'
                    : category === '本格' ? '本格ゲーム' : category;
                activeBadge.hidden = false;
            }
            if (quickSelect) {
                syncQuickSelectOptions();
                quickSelect.value = id;
                if (quickSelect.parentElement) quickSelect.parentElement.hidden = false;
            }
            if (rulesPanel) rulesPanel.hidden = true;
            if (rulesBtn) {
                rulesBtn.hidden = false;
                rulesBtn.setAttribute('aria-expanded', 'false');
            }
            catalog.hidden = true;
            play.hidden = false;
            if (back) back.hidden = false;
            host.classList.add('is-playing');
            switchGameTab(id);
            animateSlideSwitch(play, 1);
            name?.focus?.({ preventScroll: true });
        });
    }

    function toggleFavorite(id) {
        if (favorites.has(id)) favorites.delete(id);
        else favorites.add(id);
        saveFavoriteSet(favorites);
        renderCatalog();
    }

    function buildGameCard([id, title, category, tag, glyph, description], isShowcase = false) {
        const { label: recordLabel, achieved } = getRecordInfo(id);
        const isFav = favorites.has(id);
        const isSeasonal = id === 'kagamimochi';

        const wrapper = document.createElement('article');
        wrapper.className = isSeasonal
            ? 'gamebox-card gamebox-seasonal'
            : isShowcase
                ? 'gamebox-card gamebox-showcase'
                : 'gamebox-card';
        wrapper.dataset.gameId = id;
        wrapper.dataset.gameCat = category;

        const topBar = document.createElement('div');
        topBar.className = 'gamebox-card-topbar';

        const iconWrap = document.createElement('span');
        iconWrap.className = 'gamebox-card-icon';
        iconWrap.append(createMaterialIcon(glyph));

        const badgesWrap = document.createElement('div');
        badgesWrap.className = 'gamebox-card-badges';

        if (isSeasonal) {
            const seasonPill = document.createElement('span');
            seasonPill.className = 'pasidea-badge gamebox-seasonal-pill';
            seasonPill.textContent = '🎍 1月20日まで期間限定';
            badgesWrap.append(seasonPill);
        } else if (isShowcase) {
            const crown = document.createElement('span');
            crown.className = 'pasidea-badge pasidea-badge-primary gamebox-crown-pill';
            crown.textContent = '★ 本格ゲーム';
            badgesWrap.append(crown);
        }

        const metaTag = document.createElement('span');
        metaTag.className = 'pasidea-badge gamebox-card-tag';
        metaTag.textContent = tag;
        badgesWrap.append(metaTag);

        const favBtn = document.createElement('button');
        favBtn.type = 'button';
        favBtn.className = `pasidea-icon-button gamebox-fav-btn ${isFav ? 'is-fav' : ''}`;
        favBtn.setAttribute('aria-pressed', String(isFav));
        favBtn.setAttribute('aria-label', `${title}をお気に入り${isFav ? 'から外す' : 'に登録'}`);
        favBtn.title = isFav ? 'お気に入り解除' : 'お気に入り登録';
        const favFace = document.createElement('span');
        favFace.className = 'pasidea-button-face';
        favFace.append(createMaterialIcon('star'));
        favBtn.append(favFace);
        favBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            toggleFavorite(id);
        });

        topBar.append(iconWrap, badgesWrap, favBtn);

        const copy = document.createElement('div');
        copy.className = 'gamebox-card-copy';

        const heading = document.createElement('h4');
        heading.className = 'pasidea-heading gamebox-card-title';
        heading.textContent = title;

        const detail = document.createElement('p');
        detail.className = 'pasidea-caption gamebox-card-desc';
        detail.textContent = description;

        copy.append(heading, detail);

        const footerRow = document.createElement('div');
        footerRow.className = 'gamebox-card-foot';

        const record = document.createElement('span');
        record.className = `pasidea-badge ${achieved ? 'pasidea-badge-success is-achieved' : ''} gamebox-card-record`;
        record.textContent = recordLabel;

        const playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = `pasidea-button ${isShowcase || isSeasonal ? 'pasidea-button-primary' : 'pasidea-button-secondary'} pasidea-ripple-host gamebox-play-cta`;
        const playFace = document.createElement('span');
        playFace.className = 'pasidea-button-face';
        playFace.append(
            document.createTextNode('プレイ'),
            createMaterialIcon('arrow_forward')
        );
        playBtn.append(playFace);
        playBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            openGame(id, title, category, playBtn);
        });

        footerRow.append(record, playBtn);
        wrapper.append(topBar, copy, footerRow);

        wrapper.addEventListener('click', (e) => {
            if (e.target.closest('button')) return;
            openGame(id, title, category, playBtn);
        });
        return wrapper;
    }

    function matchesQuery([id, title, category, tag, , desc]) {
        if (!searchQuery) return true;
        const q = searchQuery.toLocaleLowerCase().trim();
        const hay = `${id} ${title} ${category} ${tag} ${desc}`.toLocaleLowerCase();
        return q.split(/\s+/).every(tok => hay.includes(tok));
    }

    function matchesCategory([id, , cat]) {
        if (!currentCategory) return true;
        if (currentCategory === 'fav') return favorites.has(id);
        return cat === currentCategory;
    }

    function renderCatalog() {
        favorites = getFavoriteSet();
        const activeTitles = getActiveGameBoxTitles();
        const seasonalSection = document.getElementById('gamebox-seasonal-section');
        const seasonalGrid = document.getElementById('gamebox-seasonal-grid');
        const heroHeading = document.getElementById('gamebox-hero-heading');

        let achievedTotal = 0;
        for (const [id] of activeTitles) {
            if (getRecordInfo(id).achieved) achievedTotal++;
        }
        if (summaryBadge) {
            summaryBadge.textContent = `全${activeTitles.length}種 · 達成 ${achievedTotal}/${activeTitles.length}`;
        }
        if (heroHeading) {
            heroHeading.textContent = activeTitles.some(([id]) => id === 'kagamimochi')
                ? `期間限定お正月イベント開催中 · 全${activeTitles.length}タイトル`
                : `本格対局・論理パズルから定番アーケードまで全${activeTitles.length}種`;
        }
        if (progressFill) {
            const ratio = achievedTotal / Math.max(1, activeTitles.length);
            progressFill.style.setProperty('--pasidea-progress-value', String(ratio));
        }

        const matchedAll = activeTitles.filter(item => matchesCategory(item) && matchesQuery(item));
        const seasonalItems = matchedAll.filter(([id]) => id === 'kagamimochi');
        const featuredItems = matchedAll.filter(([id, , cat]) => id !== 'kagamimochi' && cat === '本格');
        const miniItems = matchedAll.filter(([id, , cat]) => id !== 'kagamimochi' && cat !== '本格');

        const showSeasonal = seasonalItems.length > 0;
        const showFeatured = featuredItems.length > 0;
        const showMini = miniItems.length > 0;

        if (seasonalSection && seasonalGrid) {
            seasonalSection.hidden = !showSeasonal;
            seasonalGrid.replaceChildren();
            for (const item of seasonalItems) {
                seasonalGrid.append(buildGameCard(item, true));
            }
        }

        if (featuredSection && featuredGrid) {
            featuredSection.hidden = !showFeatured;
            featuredGrid.replaceChildren();
            for (const item of featuredItems) {
                featuredGrid.append(buildGameCard(item, true));
            }
        }

        if (miniSection) miniSection.hidden = !showMini;
        grid.replaceChildren();
        if (showMini) {
            if (miniHeading) {
                miniHeading.textContent = currentCategory === 'fav'
                    ? 'お気に入りゲーム'
                    : currentCategory
                        ? `${currentCategory}ゲーム`
                        : 'ミニゲームコレクション';
            }
            if (miniCount) {
                miniCount.textContent = `${miniItems.length}タイトル`;
            }
            for (const item of miniItems) {
                grid.append(buildGameCard(item, false));
            }
        }

        if (emptyEl) {
            emptyEl.hidden = showSeasonal || showFeatured || showMini;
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
            const targetAnim = nextCat === '本格' && featuredGrid ? featuredGrid : grid;
            animateSlideSwitch(targetAnim, dir);
        });
    });

    searchInput?.addEventListener('input', () => {
        searchQuery = searchInput.value;
        renderCatalog();
    });

    rulesBtn?.addEventListener('click', () => {
        if (!rulesPanel) return;
        const nextOpen = rulesPanel.hidden;
        rulesPanel.hidden = !nextOpen;
        rulesBtn.setAttribute('aria-expanded', String(nextOpen));
    });
    document.getElementById('game-rules-close')?.addEventListener('click', () => {
        if (rulesPanel) rulesPanel.hidden = true;
        rulesBtn?.setAttribute('aria-expanded', 'false');
    });

    back?.addEventListener('click', () => showCatalog());

    document.addEventListener('lifetop:gamestats', () => {
        if (!catalog.hidden) renderCatalog();
    });

    document.addEventListener('lifetop:view-changed', (e) => {
        if (e.detail?.view === 'games') {
            const requestedGame = e.detail?.options?.gameId;
            if (requestedGame) {
                const found = getActiveGameBoxTitles().find(([id]) => id === requestedGame);
                if (found) {
                    openGame(found[0], found[1], found[2], null);
                    return;
                }
            }
            if (!play.hidden) return;
            renderCatalog();
            updateResumeButton();
        }
    });

    // Global helper for Integrated Search & external shortcuts
    globalThis.window.openGameBoxGame = (gameId) => {
        if (typeof globalThis.window.switchAppView === 'function') {
            globalThis.window.switchAppView('games', { gameId });
        }
        if (gameId) {
            const found = getActiveGameBoxTitles().find(([id]) => id === gameId);
            if (found) openGame(found[0], found[1], found[2], null);
            else showCatalog({ restoreFocus: false, animate: false });
        } else {
            showCatalog({ restoreFocus: false, animate: false });
        }
    };

    const legacyLaunch = document.getElementById('gamebox-launch');
    legacyLaunch?.addEventListener('click', () => {
        globalThis.window.switchAppView?.('games');
    });

    initOrbitRelay();
    updateResumeButton();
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
    if (!board) return;

    const rawProg = readJson(ORBIT_SAVE_KEY, { cleared: {} });
    let progress = rawProg && typeof rawProg === 'object' ? rawProg : { cleared: {} };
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
