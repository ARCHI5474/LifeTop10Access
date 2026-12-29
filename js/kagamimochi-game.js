/* ==========================================================================
   LifeTop GameBox — 期間限定お正月ミニゲーム「高速鏡餅キャッチ！」
   公開期間: 1月20日 23:59:59 (JST) まで期間限定公開
   仕様:
   - 制限時間10秒の高速タップアクション（S:+10pt / M:+6pt / L:+2pt、空振りペナルティ＆加速）
   - 3大ハプニング（逃走餅+15pt / 4パーツ分解 / 3秒間50個モチモチタイム）
   - スコアに応じた全6ランク 1080×1920px 特製スマホ壁紙Canvas生成・拡大表示・PNG保存
   ========================================================================== */
import { showToast } from './ui-system.js?v=10-access-plus';

export const KAGAMIMOCHI_RECORD_KEY = 'lifetop_kagamimochi_best_v1';

/**
 * 1月20日（JST 23:59:59.999）までの期間限定公開判定
 * 年末（12月）〜1月20日の間のみ true を返す
 */
export function isKagamimochiSeason(now = new Date()) {
    const d = now instanceof Date ? now : new Date(now);
    if (!Number.isFinite(d.getTime())) return false;
    const jst = new Date(d.getTime() + 9 * 60 * 60 * 1000);
    const month = jst.getUTCMonth() + 1;
    const day = jst.getUTCDate();
    return month === 12 || (month === 1 && day <= 20);
}

export function readKagamimochiRecord() {
    try {
        if (typeof localStorage === 'undefined') return null;
        const raw = JSON.parse(localStorage.getItem(KAGAMIMOCHI_RECORD_KEY) || 'null');
        return raw && typeof raw === 'object' ? raw : null;
    } catch {
        return null;
    }
}

function saveKagamimochiRecord(score, rankTitle) {
    try {
        if (typeof localStorage === 'undefined') return;
        const prev = readKagamimochiRecord();
        const prevBest = Number(prev?.bestScore ?? -1);
        const plays = Number(prev?.plays ?? 0) + 1;
        const next = {
            bestScore: score > prevBest ? score : Math.max(0, prevBest),
            bestRankTitle: score >= prevBest ? rankTitle : (prev?.bestRankTitle || rankTitle),
            plays,
            updatedAt: Date.now()
        };
        localStorage.setItem(KAGAMIMOCHI_RECORD_KEY, JSON.stringify(next));
        document.dispatchEvent?.(new Event('lifetop:gamestats'));
    } catch {}
}

const GAME_DURATION = 10.0;
const MAX_SPEED_MULTIPLIER = 2.2;
const SPEED_STEP = 0.1;
const ESCAPE_BONUS_PT = 15;
const MOCHIMOCHI_DURATION = 3.0;
const MOCHIMOCHI_COUNT = 50;

const MOCHI_TYPES = [
    { key: 'S', label: 'S', points: 10, sizeRatio: 0.084, speedRatio: 1.16, weight: 30, badgeBg: '#dc2626' },
    { key: 'M', label: 'M', points: 6, sizeRatio: 0.106, speedRatio: 0.90, weight: 40, badgeBg: '#d97706' },
    { key: 'L', label: 'L', points: 2, sizeRatio: 0.134, speedRatio: 0.69, weight: 30, badgeBg: '#ea580c' }
];

const SPLIT_PART_DEFS = [
    { kind: 'mikan', label: 'みかん', points: 5, sizeRatio: 0.068, speedRatio: 0.88 },
    { kind: 'topMochi', label: '上餅', points: 4, sizeRatio: 0.078, speedRatio: 0.82 },
    { kind: 'bottomMochi', label: '下餅', points: 4, sizeRatio: 0.086, speedRatio: 0.78 },
    { kind: 'sanpo', label: '三方', points: 3, sizeRatio: 0.086, speedRatio: 0.75 }
];

export const WALLPAPER_RANKS = [
    {
        id: 'burnt',
        minScore: 0,
        title: '焦げ餅',
        shortLabel: '焦げ餅',
        badge: 'こんがりキュート♡',
        fileSlug: 'kogemochi',
        comment: 'こんがり焼けた可愛い焦げ餅ちゃんをGET♡ 次は30pt以上を目指してみよう！'
    },
    {
        id: 'kirimochi',
        minScore: 30,
        title: '切り餅',
        shortLabel: '切り餅 (30pt〜)',
        badge: '香ばし初春',
        fileSlug: 'kirimochi',
        comment: 'こんがり美味しい切り餅をGET！鏡餅まであと一歩！'
    },
    {
        id: 'normal',
        minScore: 60,
        title: 'ノーマル鏡餅',
        shortLabel: '鏡餅 (60pt〜)',
        badge: '開運招福',
        fileSlug: 'normal_kagamimochi',
        comment: '見事な鏡餅さばき！幸先の良い一年になりそうです！'
    },
    {
        id: 'gold5',
        minScore: 100,
        title: '金の5段鏡餅',
        shortLabel: '金5段 (100pt〜)',
        badge: '黄金大吉',
        fileSlug: 'gold_5dan',
        comment: '圧巻のスピード！眩い黄金の5段鏡餅で金運爆上がり！'
    },
    {
        id: 'rainbow10',
        minScore: 150,
        title: 'レインボー10段鏡餅',
        shortLabel: '虹10段 (150pt〜)',
        badge: '極上神速',
        fileSlug: 'rainbow_10dan',
        comment: '神業レベルの動体視力！七色に輝く10段鏡餅を贈呈！'
    },
    {
        id: 'rainbow10_10y',
        minScore: 200,
        title: 'レインボー10段鏡餅10年分',
        shortLabel: '虹10段×10年 (200pt〜)',
        badge: '伝説の餅神',
        fileSlug: 'rainbow_10dan_10years',
        comment: '伝説達成！！これから10年分の特大福運を独り占め！'
    }
];

let controller = null;

export function activateKagamimochiGame() {
    controller?.activate();
}

export function suspendKagamimochiGame() {
    controller?.suspend();
}

export function initKagamimochiGame() {
    if (typeof document === 'undefined') return;
    const mountHost = document.querySelector('[data-extra-games]');
    if (!mountHost || document.querySelector('[data-game-pane="kagamimochi"]')) return;

    const pane = document.createElement('section');
    pane.className = 'game-pane km-pane';
    pane.dataset.gamePane = 'kagamimochi';
    pane.hidden = true;
    pane.innerHTML = `
        <div class="km-shell">
            <!-- タイトル画面 -->
            <div id="km-screen-title" class="km-screen km-screen-title">
                <div class="km-washi-card km-title-card">
                    <div class="km-season-ribbon">
                        <span>🎍 新春スピードアクション · 1月20日まで期間限定 🎍</span>
                    </div>
                    <h4 class="km-mincho km-main-heading">高速鏡餅キャッチ！</h4>
                    <p class="km-lead">制限時間10秒！高速で飛び回る鏡餅を連打＆タップで獲りまくれ！</p>
                    <div id="km-best-pill" class="km-best-pill" hidden></div>

                    <div class="km-tier-grid">
                        <div class="km-tier-box km-tier-s">
                            <span class="km-tier-name">Sサイズ（最速）</span>
                            <strong class="km-tier-pts pasidea-number">+10pt</strong>
                            <small class="km-tier-note">小さくて超高速！</small>
                        </div>
                        <div class="km-tier-box km-tier-m">
                            <span class="km-tier-name">Mサイズ（中速）</span>
                            <strong class="km-tier-pts pasidea-number">+6pt</strong>
                            <small class="km-tier-note">バランス型</small>
                        </div>
                        <div class="km-tier-box km-tier-l">
                            <span class="km-tier-name">Lサイズ（やや速い）</span>
                            <strong class="km-tier-pts pasidea-number">+2pt</strong>
                            <small class="km-tier-note">大きくて狙いやすい</small>
                        </div>
                    </div>

                    <div class="km-rules-box">
                        <div class="km-rules-title">📜 遊び方・特別イベント</div>
                        <ul class="km-rules-list">
                            <li><span>⚡</span><span>鏡餅は常に<strong>2〜3個</strong>同時出現！キャッチごとに移動速度が<strong>+10%加速</strong>（最大2.2倍）。</span></li>
                            <li><span>💥</span><span>背景を空振りすると<strong>-1pt（連続空振りで-2pt）</strong>＆さらに<strong>+10%加速</strong>！（0pt未満にはなりません）</span></li>
                            <li><span>💨</span><span>ハプニング<strong>「餅が逃げた！！」</strong>青いオーラの逃走餅を確保すると<strong>+15ptボーナス</strong>！</span></li>
                            <li><span>✨</span><span>ハプニング<strong>「餅が分解された！！」</strong>4パーツ（みかん・上餅・下餅・三方）を素早く回収！</span></li>
                            <li><span>🍡</span><span>フィーバー<strong>「モチモチタイム！！」</strong>3秒間、画面上の鏡餅が<strong>50個</strong>に大増殖！</span></li>
                            <li><span>🖼️</span><span>終了後は得点に応じた<strong>1080×1920px特製スマホ壁紙</strong>をプレゼント（全6種・無音仕様）</span></li>
                        </ul>
                    </div>

                    <div class="km-start-wrap">
                        <button id="km-btn-start" type="button" class="km-btn-wa-primary">
                            🎍 10秒チャレンジ開始！
                        </button>
                    </div>
                </div>
            </div>

            <!-- プレイ画面 -->
            <div id="km-screen-game" class="km-screen km-screen-game" hidden>
                <div id="km-hud-grid" class="km-hud-grid">
                    <div class="km-washi-card km-hud-box">
                        <span class="km-hud-label">残り時間</span>
                        <strong id="km-hud-time" class="km-hud-val km-hud-time pasidea-number">10.0s</strong>
                    </div>
                    <div class="km-washi-card km-hud-box">
                        <span class="km-hud-label">獲得総数</span>
                        <strong id="km-hud-count" class="km-hud-val pasidea-number">0個</strong>
                    </div>
                    <div class="km-washi-card km-hud-box">
                        <span class="km-hud-label">獲得ポイント</span>
                        <strong id="km-hud-score" class="km-hud-val km-hud-score pasidea-number">0pt</strong>
                    </div>
                    <div class="km-washi-card km-hud-box">
                        <span class="km-hud-label">スピード倍率</span>
                        <strong id="km-hud-speed" class="km-hud-val km-hud-speed pasidea-number">1.0x</strong>
                    </div>
                </div>

                <div id="km-stage-wrap" class="km-stage-wrap">
                    <canvas id="km-game-canvas" class="km-game-canvas" aria-label="高速鏡餅キャッチ プレイエリア"></canvas>
                    <div id="km-cutin-container" class="km-cutin-container"></div>
                    <div id="km-ready-overlay" class="km-ready-overlay" hidden>
                        <div id="km-ready-text" class="km-mincho km-ready-text">用意…</div>
                        <p class="km-ready-sub">2〜3個の鏡餅をタップでキャッチ！連続空振りには要注意！</p>
                    </div>
                </div>

                <div class="km-game-foot">
                    <span>🎯 S:10pt / M:6pt / L:2pt（空振り -1pt / 連続 -2pt）</span>
                    <button id="km-btn-abort" type="button" class="km-btn-abort">タイトルへ戻る</button>
                </div>
            </div>

            <!-- 結果＆壁紙プレゼント画面 -->
            <div id="km-screen-result" class="km-screen km-screen-result" hidden>
                <div class="km-washi-card km-result-card">
                    <div class="km-result-head">
                        <div class="km-season-ribbon"><span>🎊 10秒終了！結果発表 🎊</span></div>
                        <h4 id="km-result-rank-heading" class="km-mincho km-result-title">ノーマル鏡餅</h4>
                        <p id="km-result-rank-comment" class="km-result-comment">見事な鏡餅さばき！</p>

                        <div class="km-tier-grid km-result-kpis">
                            <div class="km-tier-box km-tier-s">
                                <span class="km-tier-name">獲得ポイント</span>
                                <strong id="km-res-score" class="km-tier-pts pasidea-number">0pt</strong>
                            </div>
                            <div class="km-tier-box km-tier-m">
                                <span class="km-tier-name">獲得総数</span>
                                <strong id="km-res-count" class="km-tier-pts pasidea-number">0個</strong>
                            </div>
                            <div class="km-tier-box km-tier-l">
                                <span class="km-tier-name">最高スピード</span>
                                <strong id="km-res-speed" class="km-tier-pts pasidea-number">1.0x</strong>
                            </div>
                        </div>
                    </div>

                    <div class="km-result-split">
                        <div class="km-wp-preview-col">
                            <button id="km-btn-open-modal" type="button" class="km-wp-preview-btn" aria-label="壁紙を全画面で拡大表示">
                                <img id="km-wallpaper-preview" alt="獲得したスマホ壁紙のプレビュー" class="km-wp-preview-img">
                                <span class="km-wp-preview-overlay">
                                    <span class="km-wp-zoom-pill">🔍 タップで拡大表示</span>
                                </span>
                            </button>
                            <p class="km-wp-spec">高解像度PNG出力（1080 × 1920px / 9:16）</p>
                        </div>

                        <div class="km-wp-controls-col">
                            <div class="km-wp-panel">
                                <div class="km-wp-panel-head">
                                    <strong>🎁 獲得した特製スマホ壁紙</strong>
                                    <span id="km-unlocked-count-badge" class="km-unlocked-badge">1 / 6種 解放</span>
                                </div>
                                <p class="km-wp-panel-note">上位ランクを達成すると、下位ランクの壁紙もすべてタブで切り替えて確認・保存できます。</p>

                                <div id="km-wallpaper-tabs" class="km-wp-tabs"></div>

                                <div class="km-selected-wp-info">
                                    <span class="km-selected-wp-eyebrow">現在プレビュー中の壁紙</span>
                                    <strong id="km-selected-wp-title" class="km-mincho km-selected-wp-title">焦げ餅</strong>
                                    <small id="km-selected-wp-req" class="km-selected-wp-req">獲得条件：30pt未満</small>
                                </div>

                                <div class="km-wp-action-row">
                                    <button id="km-btn-download-wp" type="button" class="km-btn-wa-gold">⬇️ この壁紙を保存（PNG）</button>
                                    <button id="km-btn-expand-wp" type="button" class="km-btn-wa-sub">🔍 拡大表示</button>
                                </div>
                            </div>

                            <div class="km-stat-panel">
                                <strong>📊 今回のプレイ記録</strong>
                                <div id="km-stat-breakdown" class="km-stat-breakdown"></div>
                            </div>

                            <div class="km-wp-action-row">
                                <button id="km-btn-retry" type="button" class="km-btn-wa-primary">🔥 もう一回挑戦する！</button>
                                <button id="km-btn-back-title" type="button" class="km-btn-wa-outline">タイトルへ</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    mountHost.append(pane);

    const modal = document.createElement('dialog');
    modal.id = 'km-wallpaper-modal';
    modal.className = 'km-wallpaper-dialog';
    modal.setAttribute('aria-label', '壁紙の拡大表示');
    modal.innerHTML = `
        <div class="km-modal-inner">
            <header class="km-modal-head">
                <strong id="km-modal-wp-title" class="km-mincho km-modal-title">壁紙プレビュー</strong>
                <button id="km-btn-close-modal" type="button" class="km-modal-close-btn">✕ 閉じる</button>
            </header>
            <div class="km-modal-body">
                <img id="km-modal-wallpaper-img" alt="拡大壁紙プレビュー" class="km-modal-img">
            </div>
            <footer class="km-modal-foot">
                <button id="km-btn-modal-download" type="button" class="km-btn-wa-gold">⬇️ 1080×1920pxで保存</button>
            </footer>
        </div>
    `;
    document.body.append(modal);

    const byId = id => document.getElementById(id);
    const screenTitle = byId('km-screen-title');
    const screenGame = byId('km-screen-game');
    const screenResult = byId('km-screen-result');
    const elBestPill = byId('km-best-pill');

    const elBtnStart = byId('km-btn-start');
    const elBtnAbort = byId('km-btn-abort');
    const elBtnRetry = byId('km-btn-retry');
    const elBtnBackTitle = byId('km-btn-back-title');

    const elHudTime = byId('km-hud-time');
    const elHudCount = byId('km-hud-count');
    const elHudScore = byId('km-hud-score');
    const elHudSpeed = byId('km-hud-speed');

    const elStageWrap = byId('km-stage-wrap');
    const canvas = byId('km-game-canvas');
    const ctx = canvas.getContext('2d');
    const elCutinContainer = byId('km-cutin-container');
    const elReadyOverlay = byId('km-ready-overlay');
    const elReadyText = byId('km-ready-text');

    const elResHeading = byId('km-result-rank-heading');
    const elResComment = byId('km-result-rank-comment');
    const elResScore = byId('km-res-score');
    const elResCount = byId('km-res-count');
    const elResSpeed = byId('km-res-speed');
    const elStatBreakdown = byId('km-stat-breakdown');

    const elWallpaperPreview = byId('km-wallpaper-preview');
    const elWallpaperTabs = byId('km-wallpaper-tabs');
    const elUnlockedBadge = byId('km-unlocked-count-badge');
    const elSelectedWpTitle = byId('km-selected-wp-title');
    const elSelectedWpReq = byId('km-selected-wp-req');

    const elBtnOpenModal = byId('km-btn-open-modal');
    const elBtnExpandWp = byId('km-btn-expand-wp');
    const elBtnDownloadWp = byId('km-btn-download-wp');

    const elModalTitle = byId('km-modal-wp-title');
    const elModalImg = byId('km-modal-wallpaper-img');
    const elBtnCloseModal = byId('km-btn-close-modal');
    const elBtnModalDownload = byId('km-btn-modal-download');

    const state = {
        phase: 'title',
        canvasW: 600,
        canvasH: 380,
        dpr: 1,
        timeLeft: GAME_DURATION,
        elapsed: 0,
        score: 0,
        caughtCount: 0,
        speedMult: 1.0,
        maxSpeedMult: 1.0,
        missCount: 0,
        missStreak: 0,
        escapeCaught: 0,
        partsCaught: 0,
        sizeCounts: { S: 0, M: 0, L: 0 },
        activeMochis: [],
        splitParts: [],
        particles: [],
        ripples: [],
        floatingTexts: [],
        targetMochiCount: 2,
        mochimochiTimeLeft: 0,
        happeningQueue: [],
        nextHappeningTime: 0,
        wallpaperCache: {},
        unlockedRankIndex: 0,
        selectedRankIndex: 0
    };

    let rafId = null;
    let lastTimestamp = 0;
    let readyTimerIds = [];
    let activePointerId = null;

    function clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    function randRange(min, max) {
        return min + Math.random() * (max - min);
    }

    function drawRoundedRectPath(c, x, y, w, h, r) {
        const radius = Math.min(r, w * 0.5, h * 0.5);
        c.beginPath();
        c.moveTo(x + radius, y);
        c.lineTo(x + w - radius, y);
        c.quadraticCurveTo(x + w, y, x + w, y + radius);
        c.lineTo(x + w, y + h - radius);
        c.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
        c.lineTo(x + radius, y + h);
        c.quadraticCurveTo(x, y + h, x, y + h - radius);
        c.lineTo(x, y + radius);
        c.quadraticCurveTo(x, y, x + radius, y);
        c.closePath();
    }

    function clearReadyTimers() {
        for (const tid of readyTimerIds) clearTimeout(tid);
        readyTimerIds = [];
    }

    function stopLoop() {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        lastTimestamp = 0;
    }

    function ensureLoop() {
        if (rafId !== null) return;
        lastTimestamp = 0;
        rafId = requestAnimationFrame(animateLoop);
    }

    function refreshBestPill() {
        if (!elBestPill) return;
        const rec = readKagamimochiRecord();
        if (rec && Number.isFinite(rec.bestScore) && rec.plays > 0) {
            elBestPill.textContent = `🏆 自己ベスト: ${rec.bestScore}pt（${rec.bestRankTitle || '記録済'}）`;
            elBestPill.hidden = false;
        } else {
            elBestPill.hidden = true;
        }
    }

    function switchScreen(target) {
        screenTitle.hidden = target !== 'title';
        screenGame.hidden = target !== 'game';
        screenResult.hidden = target !== 'result';
        if (target === 'title') {
            refreshBestPill();
        } else if (target === 'game') {
            pane.querySelector('.km-shell')?.scrollIntoView?.({ behavior: 'auto', block: 'start' });
            requestAnimationFrame(() => resizeCanvas());
        } else if (target === 'result') {
            pane.querySelector('.km-shell')?.scrollIntoView?.({ behavior: 'auto', block: 'start' });
        }
    }

    function computeMochiRadius(type) {
        const minDim = Math.min(state.canvasW, state.canvasH);
        return clamp(minDim * type.sizeRatio, 28, 70);
    }

    function computeBaseSpeed(type) {
        const minDim = Math.min(state.canvasW, state.canvasH);
        const refDim = Math.max(400, minDim);
        return refDim * type.speedRatio;
    }

    function computePartRadius(def) {
        const minDim = Math.min(state.canvasW, state.canvasH);
        return clamp(minDim * def.sizeRatio, 22, 50);
    }

    function pickRandomMochiType() {
        let totalWeight = 0;
        for (const t of MOCHI_TYPES) totalWeight += t.weight;
        let r = Math.random() * totalWeight;
        for (const t of MOCHI_TYPES) {
            r -= t.weight;
            if (r <= 0) return t;
        }
        return MOCHI_TYPES[1];
    }

    function pickRandomAngle() {
        let angle = randRange(0, Math.PI * 2);
        if (Math.abs(Math.sin(angle)) < 0.22 || Math.abs(Math.cos(angle)) < 0.22) {
            angle += 0.45;
        }
        return angle;
    }

    function resizeCanvas() {
        const rect = elStageWrap.getBoundingClientRect();
        if (!rect || rect.width < 10 || rect.height < 10) return;

        const prevW = state.canvasW || rect.width;
        const prevH = state.canvasH || rect.height;

        state.canvasW = rect.width;
        state.canvasH = rect.height;
        state.dpr = Math.min(window.devicePixelRatio || 1, 2);

        canvas.width = Math.round(state.canvasW * state.dpr);
        canvas.height = Math.round(state.canvasH * state.dpr);
        ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

        const scaleX = state.canvasW / Math.max(1, prevW);
        const scaleY = state.canvasH / Math.max(1, prevH);

        for (const m of state.activeMochis) {
            m.r = computeMochiRadius(m.type);
            m.baseSpeed = computeBaseSpeed(m.type);
            if (!m.escaping) {
                m.x = clamp(m.x * scaleX, m.r + 8, Math.max(m.r + 8, state.canvasW - m.r - 8));
                m.y = clamp(m.y * scaleY, m.r + 8, Math.max(m.r + 8, state.canvasH - m.r - 8));
            }
        }
        for (const p of state.splitParts) {
            p.r = computePartRadius(p.def);
            p.x = clamp(p.x * scaleX, p.r + 6, Math.max(p.r + 6, state.canvasW - p.r - 6));
            p.y = clamp(p.y * scaleY, p.r + 6, Math.max(p.r + 6, state.canvasH - p.r - 6));
        }

        renderGame();
    }

    function updateHud() {
        elHudTime.textContent = state.timeLeft.toFixed(1) + 's';
        elHudCount.textContent = state.caughtCount + '個';
        elHudScore.textContent = state.score + 'pt';
        elHudSpeed.textContent = state.speedMult.toFixed(1) + 'x';
        elHudTime.classList.toggle('is-urgent', state.timeLeft <= 3.0);
    }

    function addSpeedStep() {
        state.speedMult = Math.min(MAX_SPEED_MULTIPLIER, Math.round((state.speedMult + SPEED_STEP) * 10) / 10);
        if (state.speedMult > state.maxSpeedMult) {
            state.maxSpeedMult = state.speedMult;
        }
    }

    function addFloatingText(x, y, text, color, subText = '') {
        state.floatingTexts.push({
            x: clamp(x, 60, Math.max(60, state.canvasW - 60)),
            y: clamp(y, 40, Math.max(40, state.canvasH - 40)),
            text,
            subText,
            color,
            life: 0.78,
            maxLife: 0.78
        });
    }

    function spawnParticles(x, y, colors, count) {
        const safeCount = Math.min(count, 36);
        for (let i = 0; i < safeCount; i++) {
            const a = Math.random() * Math.PI * 2;
            const spd = randRange(70, 260);
            state.particles.push({
                x,
                y,
                vx: Math.cos(a) * spd,
                vy: Math.sin(a) * spd,
                size: randRange(3, 7),
                color: colors[i % colors.length],
                life: randRange(0.28, 0.56),
                maxLife: 0.56
            });
        }
    }

    function addRipple(x, y, color) {
        state.ripples.push({
            x,
            y,
            r: 8,
            maxR: 54,
            color,
            life: 0.34,
            maxLife: 0.34
        });
    }

    function triggerCutin(title, subtitle, theme) {
        const banner = document.createElement('div');
        banner.className = `km-cutin-banner km-cutin-${theme || 'gold'}`;
        const tEl = document.createElement('div');
        tEl.className = 'km-mincho km-cutin-title';
        tEl.textContent = title;
        const sEl = document.createElement('div');
        sEl.className = 'km-cutin-sub';
        sEl.textContent = subtitle;
        banner.append(tEl, sEl);
        elCutinContainer.replaceChildren(banner);
        setTimeout(() => {
            if (banner.parentNode) banner.remove();
        }, 1600);
    }

    function spawnSingleMochi(skipOverlapCheck) {
        const type = pickRandomMochiType();
        const r = computeMochiRadius(type);
        const padX = Math.min(r + 14, state.canvasW * 0.4);
        const padY = Math.min(r + 14, state.canvasH * 0.4);

        let bestX = randRange(padX, Math.max(padX + 1, state.canvasW - padX));
        let bestY = randRange(padY, Math.max(padY + 1, state.canvasH - padY));
        let bestMinDist = -1;

        if (!skipOverlapCheck) {
            for (let attempt = 0; attempt < 16; attempt++) {
                const cx = randRange(padX, Math.max(padX + 1, state.canvasW - padX));
                const cy = randRange(padY, Math.max(padY + 1, state.canvasH - padY));
                let minDist = Infinity;
                for (const other of state.activeMochis) {
                    const dist = Math.hypot(cx - other.x, cy - other.y) - (r + other.r);
                    if (dist < minDist) minDist = dist;
                }
                if (minDist > 24) {
                    bestX = cx;
                    bestY = cy;
                    break;
                }
                if (minDist > bestMinDist) {
                    bestMinDist = minDist;
                    bestX = cx;
                    bestY = cy;
                }
            }
        }

        const angle = pickRandomAngle();
        state.activeMochis.push({
            type,
            x: bestX,
            y: bestY,
            r,
            dirX: Math.cos(angle),
            dirY: Math.sin(angle),
            baseSpeed: computeBaseSpeed(type),
            scale: 0.25,
            escaping: false,
            escapeSpeedBoost: 1.0,
            auraPhase: Math.random() * Math.PI * 2,
            trail: []
        });
    }

    function ensureMochiCount() {
        if (state.phase !== 'playing') return;
        const isFever = state.mochimochiTimeLeft > 0;
        const minNeeded = isFever
            ? MOCHIMOCHI_COUNT
            : state.splitParts.length > 0
                ? 1
                : state.targetMochiCount;
        while (state.activeMochis.length < minNeeded) {
            spawnSingleMochi(isFever);
        }
    }

    function bounceRandomInside(obj, hitSide) {
        let angle;
        if (hitSide === 'left') angle = randRange(-Math.PI * 0.38, Math.PI * 0.38);
        else if (hitSide === 'right') angle = Math.PI + randRange(-Math.PI * 0.38, Math.PI * 0.38);
        else if (hitSide === 'top') angle = Math.PI * 0.5 + randRange(-Math.PI * 0.38, Math.PI * 0.38);
        else angle = -Math.PI * 0.5 + randRange(-Math.PI * 0.38, Math.PI * 0.38);
        obj.dirX = Math.cos(angle);
        obj.dirY = Math.sin(angle);
    }

    function triggerEscapeHappening() {
        if (state.activeMochis.length === 0) spawnSingleMochi(false);
        let target = null;
        let bestCenterDist = Infinity;
        for (const m of state.activeMochis) {
            if (m.escaping) continue;
            const d = Math.hypot(m.x - state.canvasW * 0.5, m.y - state.canvasH * 0.5);
            if (d < bestCenterDist) {
                bestCenterDist = d;
                target = m;
            }
        }
        if (!target) return;

        target.escaping = true;
        target.escapeSpeedBoost = 1.55;
        target.trail = [];

        const goRight = target.x < state.canvasW * 0.5;
        const goDown = target.y < state.canvasH * 0.5;
        const exitX = goRight ? state.canvasW + target.r * 2 : -target.r * 2;
        const exitY = goDown
            ? randRange(state.canvasH * 0.35, state.canvasH * 0.85)
            : randRange(state.canvasH * 0.15, state.canvasH * 0.65);
        const angle = Math.atan2(exitY - target.y, exitX - target.x);
        target.dirX = Math.cos(angle);
        target.dirY = Math.sin(angle);

        spawnParticles(target.x, target.y, ['#38bdf8', '#60a5fa', '#e0f2fe', '#ffffff'], 18);
        triggerCutin('💨 餅が逃げた！！', `青いオーラの逃走餅を画面外へ出る前に確保で +${ESCAPE_BONUS_PT}pt！`, 'blue');
    }

    function triggerSplitHappening() {
        let originX = state.canvasW * 0.5;
        let originY = state.canvasH * 0.5;
        const idx = state.activeMochis.findIndex(m => !m.escaping);
        if (idx >= 0) {
            originX = state.activeMochis[idx].x;
            originY = state.activeMochis[idx].y;
            state.activeMochis.splice(idx, 1);
        }

        const minDim = Math.min(state.canvasW, state.canvasH);
        const refDim = Math.max(400, minDim);
        for (let i = 0; i < SPLIT_PART_DEFS.length; i++) {
            const def = SPLIT_PART_DEFS[i];
            const angle = (Math.PI * 2 * i) / SPLIT_PART_DEFS.length + randRange(-0.35, 0.35);
            state.splitParts.push({
                def,
                x: originX,
                y: originY,
                r: computePartRadius(def),
                dirX: Math.cos(angle),
                dirY: Math.sin(angle),
                baseSpeed: refDim * def.speedRatio,
                rot: randRange(0, Math.PI * 2),
                rotSpd: randRange(-4.5, 4.5),
                ttl: 3.4
            });
        }

        spawnParticles(originX, originY, ['#f59e0b', '#fb923c', '#ffffff', '#ef4444'], 22);
        triggerCutin('✨ 餅が分解された！！', 'みかん・上餅・下餅・三方の4パーツを素早くタップ回収！', 'gold');
    }

    function triggerMochimochiTime() {
        state.mochimochiTimeLeft = MOCHIMOCHI_DURATION;
        ensureMochiCount();
        spawnParticles(state.canvasW * 0.5, state.canvasH * 0.5, ['#f472b6', '#fde047', '#ffffff', '#fb7185'], 32);
        triggerCutin('🍡 モチモチタイム！！', '3秒間限定！鏡餅が50個に大増殖！！連打で大量GET！', 'fever');
    }

    function endMochimochiTime() {
        state.mochimochiTimeLeft = 0;
        state.targetMochiCount = Math.random() < 0.55 ? 3 : 2;
        let kept = 0;
        const nextList = [];
        for (let i = 0; i < state.activeMochis.length; i++) {
            const m = state.activeMochis[i];
            if (m.escaping || kept < state.targetMochiCount) {
                nextList.push(m);
                if (!m.escaping) kept++;
            } else if (i % 5 === 0) {
                spawnParticles(m.x, m.y, ['#ffffff', '#fde047'], 3);
            }
        }
        state.activeMochis = nextList;
        ensureMochiCount();
    }

    function maybeTriggerHappening() {
        if (state.happeningQueue.length === 0) return;
        if (state.elapsed < state.nextHappeningTime) return;
        if (state.mochimochiTimeLeft > 0) return;
        if (state.timeLeft < 1.3) return;

        const nextEvent = state.happeningQueue.shift();
        if (nextEvent === 'mochimochi') {
            triggerMochimochiTime();
            state.nextHappeningTime = state.elapsed + MOCHIMOCHI_DURATION + 0.35;
        } else if (nextEvent === 'escape') {
            triggerEscapeHappening();
            state.nextHappeningTime = state.elapsed + randRange(2.0, 2.4);
        } else {
            triggerSplitHappening();
            state.nextHappeningTime = state.elapsed + randRange(2.0, 2.4);
        }
    }

    function handleStagePointerDown(ev) {
        if (state.phase !== 'playing') return;
        ev.preventDefault();
        if (activePointerId !== null) return;
        activePointerId = ev.pointerId;

        const rect = canvas.getBoundingClientRect();
        const px = ev.clientX - rect.left;
        const py = ev.clientY - rect.top;

        for (let i = state.splitParts.length - 1; i >= 0; i--) {
            const p = state.splitParts[i];
            if (Math.hypot(px - p.x, py - p.y) <= p.r * 1.24) {
                state.splitParts.splice(i, 1);
                state.score += p.def.points;
                state.caughtCount += 1;
                state.partsCaught += 1;
                state.missStreak = 0;
                addSpeedStep();
                addRipple(p.x, p.y, '#f59e0b');
                spawnParticles(p.x, p.y, ['#facc15', '#fb923c', '#ffffff'], 12);
                addFloatingText(p.x, p.y - 10, `+${p.def.points}pt`, '#b45309', `${p.def.label}回収！`);
                ensureMochiCount();
                updateHud();
                return;
            }
        }

        for (let i = state.activeMochis.length - 1; i >= 0; i--) {
            const m = state.activeMochis[i];
            const hitMargin = m.escaping ? 1.26 : 1.16;
            if (Math.hypot(px - m.x, py - m.y) <= m.r * hitMargin) {
                state.activeMochis.splice(i, 1);
                state.missStreak = 0;
                state.caughtCount += 1;
                state.sizeCounts[m.type.key] = (state.sizeCounts[m.type.key] || 0) + 1;

                let gained = m.type.points;
                let sub = `${m.type.label}サイズ`;
                let txtColor = '#b91c1c';

                if (m.escaping) {
                    gained += ESCAPE_BONUS_PT;
                    state.escapeCaught += 1;
                    sub = `逃走確保ボーナス +${ESCAPE_BONUS_PT}pt！`;
                    txtColor = '#0284c7';
                    addRipple(m.x, m.y, '#38bdf8');
                    spawnParticles(m.x, m.y, ['#38bdf8', '#fde047', '#ffffff'], 22);
                } else {
                    addRipple(m.x, m.y, '#ef4444');
                    spawnParticles(m.x, m.y, ['#ef4444', '#facc15', '#ffffff'], 14);
                }

                state.score += gained;
                addSpeedStep();
                addFloatingText(m.x, m.y - 12, `+${gained}pt`, txtColor, sub);

                if (state.mochimochiTimeLeft <= 0) {
                    state.targetMochiCount = Math.random() < 0.55 ? 3 : 2;
                }
                ensureMochiCount();
                updateHud();
                return;
            }
        }

        state.missCount += 1;
        state.missStreak += 1;
        const penalty = state.missStreak >= 2 ? 2 : 1;
        state.score = Math.max(0, state.score - penalty);
        addSpeedStep();

        addRipple(px, py, '#64748b');
        spawnParticles(px, py, ['#94a3b8', '#ef4444'], 6);
        if (state.missStreak >= 2) {
            addFloatingText(px, py - 8, '連続空振り -2pt', '#dc2626', `${state.missStreak}連続ミス！スピードUP!`);
        } else {
            addFloatingText(px, py - 8, '空振り -1pt', '#475569', 'スピードUP!');
        }
        updateHud();
    }

    function updateGame(dt) {
        if (state.phase === 'playing') {
            state.elapsed += dt;
            state.timeLeft = Math.max(0, GAME_DURATION - state.elapsed);
            if (state.timeLeft <= 0) {
                updateHud();
                finishGame();
                return;
            }

            if (state.mochimochiTimeLeft > 0) {
                state.mochimochiTimeLeft = Math.max(0, state.mochimochiTimeLeft - dt);
                if (state.mochimochiTimeLeft <= 0) endMochimochiTime();
            }

            maybeTriggerHappening();
            ensureMochiCount();

            for (let i = state.activeMochis.length - 1; i >= 0; i--) {
                const m = state.activeMochis[i];
                if (m.scale < 1) m.scale = Math.min(1, m.scale + dt * 7.5);
                m.auraPhase += dt * 11;

                const speed = m.baseSpeed * state.speedMult * (m.escaping ? m.escapeSpeedBoost : 1.0);
                m.x += m.dirX * speed * dt;
                m.y += m.dirY * speed * dt;

                if (m.escaping) {
                    m.trail.push({ x: m.x, y: m.y });
                    if (m.trail.length > 7) m.trail.shift();
                    const outMargin = m.r * 1.4;
                    if (
                        m.x < -outMargin ||
                        m.x > state.canvasW + outMargin ||
                        m.y < -outMargin ||
                        m.y > state.canvasH + outMargin
                    ) {
                        state.activeMochis.splice(i, 1);
                        addFloatingText(
                            clamp(m.x, 70, state.canvasW - 70),
                            clamp(m.y, 45, state.canvasH - 45),
                            '逃げられた…！',
                            '#0369a1',
                            '次の鏡餅を狙おう！'
                        );
                        ensureMochiCount();
                    }
                } else {
                    if (m.x - m.r < 6) {
                        m.x = 6 + m.r;
                        bounceRandomInside(m, 'left');
                    } else if (m.x + m.r > state.canvasW - 6) {
                        m.x = state.canvasW - 6 - m.r;
                        bounceRandomInside(m, 'right');
                    }
                    if (m.y - m.r < 6) {
                        m.y = 6 + m.r;
                        bounceRandomInside(m, 'top');
                    } else if (m.y + m.r > state.canvasH - 6) {
                        m.y = state.canvasH - 6 - m.r;
                        bounceRandomInside(m, 'bottom');
                    }
                }
            }

            for (let i = state.splitParts.length - 1; i >= 0; i--) {
                const p = state.splitParts[i];
                p.ttl -= dt;
                if (p.ttl <= 0) {
                    state.splitParts.splice(i, 1);
                    continue;
                }
                const speed = p.baseSpeed * state.speedMult;
                p.x += p.dirX * speed * dt;
                p.y += p.dirY * speed * dt;
                p.rot += p.rotSpd * dt;

                if (p.x - p.r < 6) {
                    p.x = 6 + p.r;
                    bounceRandomInside(p, 'left');
                } else if (p.x + p.r > state.canvasW - 6) {
                    p.x = state.canvasW - 6 - p.r;
                    bounceRandomInside(p, 'right');
                }
                if (p.y - p.r < 6) {
                    p.y = 6 + p.r;
                    bounceRandomInside(p, 'top');
                } else if (p.y + p.r > state.canvasH - 6) {
                    p.y = state.canvasH - 6 - p.r;
                    bounceRandomInside(p, 'bottom');
                }
            }

            updateHud();
        }

        for (let i = state.particles.length - 1; i >= 0; i--) {
            const pt = state.particles[i];
            pt.life -= dt;
            if (pt.life <= 0) {
                state.particles.splice(i, 1);
                continue;
            }
            pt.x += pt.vx * dt;
            pt.y += pt.vy * dt;
            pt.vx *= 0.94;
            pt.vy *= 0.94;
        }

        for (let i = state.ripples.length - 1; i >= 0; i--) {
            const rp = state.ripples[i];
            rp.life -= dt;
            if (rp.life <= 0) {
                state.ripples.splice(i, 1);
                continue;
            }
            const t = 1 - rp.life / rp.maxLife;
            rp.r = 8 + (rp.maxR - 8) * t;
        }

        for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
            const ft = state.floatingTexts[i];
            ft.life -= dt;
            if (ft.life <= 0) {
                state.floatingTexts.splice(i, 1);
                continue;
            }
            ft.y -= 44 * dt;
        }
    }

    function drawStageBackground() {
        const w = state.canvasW;
        const h = state.canvasH;
        const isFever = state.mochimochiTimeLeft > 0;

        const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
        if (isFever) {
            grad.addColorStop(0, '#fff5f7');
            grad.addColorStop(0.65, '#ffe4e6');
            grad.addColorStop(1, '#fecdd3');
        } else {
            grad.addColorStop(0, '#fffdf7');
            grad.addColorStop(0.7, '#fef5e4');
            grad.addColorStop(1, '#f8e3be');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        ctx.save();
        ctx.translate(w * 0.5, h * 0.5);
        if (isFever) ctx.rotate(state.elapsed * 0.8);
        const rayCount = 16;
        const maxLen = Math.hypot(w, h);
        ctx.fillStyle = isFever ? 'rgba(244, 63, 94, 0.085)' : 'rgba(220, 38, 38, 0.035)';
        for (let i = 0; i < rayCount; i++) {
            const a0 = (i * Math.PI * 2) / rayCount;
            const a1 = a0 + Math.PI / rayCount;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.arc(0, 0, maxLen, a0, a1);
            ctx.closePath();
            ctx.fill();
        }
        ctx.restore();

        ctx.save();
        ctx.strokeStyle = isFever ? 'rgba(244, 63, 94, 0.45)' : 'rgba(185, 28, 28, 0.16)';
        ctx.lineWidth = isFever ? 4 : 2;
        ctx.strokeRect(10, 10, Math.max(0, w - 20), Math.max(0, h - 20));
        ctx.restore();

        if (isFever) {
            ctx.save();
            const label = `🍡 モチモチタイム中！ 残り ${state.mochimochiTimeLeft.toFixed(1)}s（50個出現中）`;
            const fontSize = w < 420 ? 12 : 14;
            ctx.font = `900 ${fontSize}px "Noto Sans JP", system-ui, sans-serif`;
            const tw = ctx.measureText(label).width;
            const pw = Math.min(w - 28, tw + 26);
            const ph = fontSize + 14;
            const px = (w - pw) * 0.5;
            const py = h - ph - 14;

            ctx.fillStyle = 'rgba(159, 18, 57, 0.88)';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 2;
            drawRoundedRectPath(ctx, px, py, pw, ph, ph * 0.5);
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = '#fef08a';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, w * 0.5, py + ph * 0.5 + 0.5);
            ctx.restore();
        }
    }

    function drawKagamimochiEntity(c, m) {
        const r = m.r * m.scale;
        c.save();

        if (m.escaping) {
            for (let i = 0; i < m.trail.length; i++) {
                const tp = m.trail[i];
                const alpha = ((i + 1) / (m.trail.length + 1)) * 0.25;
                c.fillStyle = `rgba(56, 189, 248, ${alpha.toFixed(3)})`;
                c.beginPath();
                c.arc(tp.x, tp.y, r * 0.85, 0, Math.PI * 2);
                c.fill();
            }
            const pulse = 1.18 + Math.sin(m.auraPhase) * 0.1;
            const auraGrad = c.createRadialGradient(m.x, m.y, r * 0.3, m.x, m.y, r * pulse * 1.25);
            auraGrad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
            auraGrad.addColorStop(0.55, 'rgba(14, 165, 233, 0.32)');
            auraGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
            c.fillStyle = auraGrad;
            c.beginPath();
            c.arc(m.x, m.y, r * pulse * 1.25, 0, Math.PI * 2);
            c.fill();
        }

        c.translate(m.x, m.y);

        c.fillStyle = 'rgba(69, 26, 3, 0.16)';
        c.beginPath();
        c.ellipse(0, r * 0.78, r * 0.76, r * 0.2, 0, 0, Math.PI * 2);
        c.fill();

        c.fillStyle = '#e7c18c';
        c.strokeStyle = '#92400e';
        c.lineWidth = Math.max(1.5, r * 0.045);
        drawRoundedRectPath(c, -r * 0.44, r * 0.36, r * 0.88, r * 0.36, r * 0.06);
        c.fill();
        c.stroke();

        c.fillStyle = '#a16207';
        drawRoundedRectPath(c, -r * 0.14, r * 0.48, r * 0.28, r * 0.14, r * 0.04);
        c.fill();

        c.fillStyle = '#f3d4a0';
        drawRoundedRectPath(c, -r * 0.72, r * 0.2, r * 1.44, r * 0.2, r * 0.06);
        c.fill();
        c.stroke();

        c.fillStyle = '#fffbeb';
        c.strokeStyle = '#dc2626';
        c.lineWidth = Math.max(1.5, r * 0.05);
        c.beginPath();
        c.moveTo(0, r * 0.04);
        c.lineTo(r * 0.62, r * 0.23);
        c.lineTo(0, r * 0.42);
        c.lineTo(-r * 0.62, r * 0.23);
        c.closePath();
        c.fill();
        c.stroke();

        const bGrad = c.createRadialGradient(-r * 0.2, -r * 0.05, r * 0.06, 0, r * 0.06, r * 0.76);
        bGrad.addColorStop(0, '#ffffff');
        bGrad.addColorStop(0.75, '#faf5eb');
        bGrad.addColorStop(1, '#e7dcc8');
        c.fillStyle = bGrad;
        c.strokeStyle = '#b8a68a';
        c.lineWidth = Math.max(1.3, r * 0.04);
        c.beginPath();
        c.ellipse(0, r * 0.05, r * 0.68, r * 0.34, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        const tGrad = c.createRadialGradient(-r * 0.15, -r * 0.36, r * 0.05, 0, -r * 0.26, r * 0.56);
        tGrad.addColorStop(0, '#ffffff');
        tGrad.addColorStop(0.75, '#fdf9f0');
        tGrad.addColorStop(1, '#e6dac4');
        c.fillStyle = tGrad;
        c.beginPath();
        c.ellipse(0, -r * 0.27, r * 0.49, r * 0.27, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        const mGrad = c.createRadialGradient(-r * 0.07, -r * 0.64, r * 0.04, 0, -r * 0.58, r * 0.27);
        mGrad.addColorStop(0, '#fdba74');
        mGrad.addColorStop(0.45, '#f97316');
        mGrad.addColorStop(1, '#c2410c');
        c.fillStyle = mGrad;
        c.strokeStyle = '#9a3412';
        c.lineWidth = Math.max(1.2, r * 0.035);
        c.beginPath();
        c.ellipse(0, -r * 0.58, r * 0.24, r * 0.19, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        c.fillStyle = '#16a34a';
        c.beginPath();
        c.ellipse(r * 0.14, -r * 0.78, r * 0.14, r * 0.06, -0.45, 0, Math.PI * 2);
        c.fill();

        const badgeR = Math.max(11, r * 0.31);
        const bx = r * 0.58;
        const by = -r * 0.58;
        c.fillStyle = m.escaping ? '#0284c7' : m.type.badgeBg;
        c.strokeStyle = '#fef08a';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(bx, by, badgeR, 0, Math.PI * 2);
        c.fill();
        c.stroke();

        c.fillStyle = '#ffffff';
        c.font = `900 ${Math.round(badgeR * 0.92)}px "Noto Sans JP", system-ui, sans-serif`;
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(m.escaping ? '逃' : m.type.label, bx, by + 0.5);

        c.restore();
    }

    function drawSplitPart(c, p) {
        const r = p.r;
        c.save();
        c.translate(p.x, p.y);
        c.rotate(p.rot);
        if (p.ttl < 0.8 && Math.floor(p.ttl * 14) % 2 === 0) {
            c.globalAlpha = 0.45;
        }

        if (p.def.kind === 'mikan') {
            const g = c.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
            g.addColorStop(0, '#fdba74');
            g.addColorStop(0.55, '#f97316');
            g.addColorStop(1, '#c2410c');
            c.fillStyle = g;
            c.strokeStyle = '#9a3412';
            c.lineWidth = 2;
            c.beginPath();
            c.ellipse(0, 0, r * 0.85, r * 0.72, 0, 0, Math.PI * 2);
            c.fill();
            c.stroke();
            c.fillStyle = '#16a34a';
            c.beginPath();
            c.ellipse(r * 0.35, -r * 0.65, r * 0.4, r * 0.18, -0.4, 0, Math.PI * 2);
            c.fill();
        } else if (p.def.kind === 'topMochi' || p.def.kind === 'bottomMochi') {
            const rx = p.def.kind === 'topMochi' ? r * 0.88 : r * 1.02;
            const ry = p.def.kind === 'topMochi' ? r * 0.6 : r * 0.64;
            const g = c.createRadialGradient(-r * 0.2, -r * 0.2, r * 0.1, 0, 0, r);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.8, '#faf4e8');
            g.addColorStop(1, '#e5d8c0');
            c.fillStyle = g;
            c.strokeStyle = '#b49e7c';
            c.lineWidth = 2;
            c.beginPath();
            c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
            c.fill();
            c.stroke();
        } else {
            c.fillStyle = '#ecc892';
            c.strokeStyle = '#92400e';
            c.lineWidth = 2;
            drawRoundedRectPath(c, -r * 0.9, -r * 0.42, r * 1.8, r * 0.34, 4);
            c.fill();
            c.stroke();
            drawRoundedRectPath(c, -r * 0.56, -r * 0.08, r * 1.12, r * 0.56, 4);
            c.fill();
            c.stroke();
        }
        c.restore();

        c.save();
        c.fillStyle = '#9a3412';
        c.strokeStyle = '#ffffff';
        c.lineWidth = 3;
        c.font = '900 12px "Noto Sans JP", system-ui, sans-serif';
        c.textAlign = 'center';
        c.strokeText(`+${p.def.points}pt`, p.x, p.y - r - 5);
        c.fillText(`+${p.def.points}pt`, p.x, p.y - r - 5);
        c.restore();
    }

    function renderGame() {
        drawStageBackground();

        for (const rp of state.ripples) {
            const alpha = clamp(rp.life / rp.maxLife, 0, 1);
            ctx.save();
            ctx.strokeStyle = rp.color;
            ctx.globalAlpha = alpha * 0.7;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(rp.x, rp.y, rp.r, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        for (const m of state.activeMochis) drawKagamimochiEntity(ctx, m);
        for (const p of state.splitParts) drawSplitPart(ctx, p);

        for (const pt of state.particles) {
            ctx.save();
            ctx.globalAlpha = clamp(pt.life / pt.maxLife, 0, 1);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        for (const ft of state.floatingTexts) {
            const alpha = clamp(ft.life / ft.maxLife, 0, 1);
            const baseSize = state.canvasW < 420 ? 18 : 22;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.font = `900 ${baseSize}px "Noto Sans JP", system-ui, sans-serif`;
            ctx.lineWidth = 4;
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
            ctx.strokeText(ft.text, ft.x, ft.y);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
            if (ft.subText) {
                ctx.font = `700 ${state.canvasW < 420 ? 11 : 13}px "Noto Sans JP", system-ui, sans-serif`;
                ctx.lineWidth = 3;
                ctx.strokeText(ft.subText, ft.x, ft.y + baseSize * 0.95);
                ctx.fillText(ft.subText, ft.x, ft.y + baseSize * 0.95);
            }
            ctx.restore();
        }
    }

    function startGame() {
        clearReadyTimers();
        state.phase = 'ready';
        state.timeLeft = GAME_DURATION;
        state.elapsed = 0;
        state.score = 0;
        state.caughtCount = 0;
        state.speedMult = 1.0;
        state.maxSpeedMult = 1.0;
        state.missCount = 0;
        state.missStreak = 0;
        state.escapeCaught = 0;
        state.partsCaught = 0;
        state.sizeCounts = { S: 0, M: 0, L: 0 };
        state.activeMochis = [];
        state.splitParts = [];
        state.particles = [];
        state.ripples = [];
        state.floatingTexts = [];
        state.targetMochiCount = Math.random() < 0.55 ? 3 : 2;
        state.mochimochiTimeLeft = 0;

        const firstSpecial = Math.random() < 0.5 ? 'escape' : 'split';
        const secondSpecial = firstSpecial === 'escape' ? 'split' : 'escape';
        state.happeningQueue = [firstSpecial, 'mochimochi', secondSpecial];
        state.nextHappeningTime = randRange(1.5, 1.9);
        elCutinContainer.replaceChildren();

        switchScreen('game');
        updateHud();
        ensureLoop();

        elReadyOverlay.hidden = false;
        elReadyText.textContent = '用意…';
        elReadyText.classList.remove('is-pop');
        void elReadyText.offsetWidth;
        elReadyText.classList.add('is-pop');

        readyTimerIds.push(setTimeout(() => {
            if (state.phase !== 'ready') return;
            elReadyText.textContent = 'はじめ！！';
            elReadyText.classList.remove('is-pop');
            void elReadyText.offsetWidth;
            elReadyText.classList.add('is-pop');
        }, 520));

        readyTimerIds.push(setTimeout(() => {
            if (state.phase !== 'ready') return;
            elReadyOverlay.hidden = true;
            state.phase = 'playing';
            ensureMochiCount();
        }, 900));
    }

    function getAchievedRankIndex(score) {
        let idx = 0;
        for (let i = 0; i < WALLPAPER_RANKS.length; i++) {
            if (score >= WALLPAPER_RANKS[i].minScore) idx = i;
        }
        return idx;
    }

    function finishGame() {
        clearReadyTimers();
        stopLoop();
        state.phase = 'result';
        state.mochimochiTimeLeft = 0;
        elReadyOverlay.hidden = true;

        state.unlockedRankIndex = getAchievedRankIndex(state.score);
        state.selectedRankIndex = state.unlockedRankIndex;
        state.wallpaperCache = {};

        const achieved = WALLPAPER_RANKS[state.unlockedRankIndex];
        saveKagamimochiRecord(state.score, achieved.title);

        elResHeading.textContent = achieved.title;
        elResComment.textContent = achieved.comment;
        elResScore.textContent = `${state.score}pt`;
        elResCount.textContent = `${state.caughtCount}個`;
        elResSpeed.textContent = `${state.maxSpeedMult.toFixed(1)}x`;
        elUnlockedBadge.textContent = `${state.unlockedRankIndex + 1} / ${WALLPAPER_RANKS.length}種 解放`;

        elStatBreakdown.innerHTML =
            `Sサイズ：<strong>${state.sizeCounts.S}個</strong> ／ ` +
            `Mサイズ：<strong>${state.sizeCounts.M}個</strong> ／ ` +
            `Lサイズ：<strong>${state.sizeCounts.L}個</strong><br>` +
            `逃走確保：<strong>${state.escapeCaught}回</strong> ／ ` +
            `分解パーツ回収：<strong>${state.partsCaught}個</strong> ／ ` +
            `空振り：<strong>${state.missCount}回</strong>`;

        renderWallpaperTabs();
        selectWallpaperRank(state.selectedRankIndex);
        switchScreen('result');
    }

    /* =========================================================
       1080×1920px スマホ壁紙自動生成（Canvas・全6種）
       ========================================================= */
    function drawWallpaperCommonFrame(wctx, W, H, rank, palette) {
        const bg = wctx.createLinearGradient(0, 0, 0, H);
        bg.addColorStop(0, palette.bgTop);
        bg.addColorStop(0.55, palette.bgMid);
        bg.addColorStop(1, palette.bgBottom);
        wctx.fillStyle = bg;
        wctx.fillRect(0, 0, W, H);

        wctx.save();
        wctx.translate(W * 0.5, H * 0.44);
        const rays = 24;
        for (let i = 0; i < rays; i++) {
            const a0 = (i * Math.PI * 2) / rays;
            const a1 = a0 + Math.PI / rays;
            wctx.fillStyle = palette.rayColor;
            wctx.beginPath();
            wctx.moveTo(0, 0);
            wctx.arc(0, 0, H * 0.85, a0, a1);
            wctx.closePath();
            wctx.fill();
        }
        wctx.restore();

        wctx.save();
        for (let i = 0; i < 60; i++) {
            const sx = ((i * 197 + 83) % (W - 80)) + 40;
            const sy = ((i * 313 + 119) % (H - 80)) + 40;
            const sz = (i % 5) * 3.5 + 5;
            wctx.fillStyle = i % 2 === 0 ? palette.sparkle1 : palette.sparkle2;
            wctx.globalAlpha = 0.25 + (i % 4) * 0.12;
            wctx.beginPath();
            wctx.arc(sx, sy, sz, 0, Math.PI * 2);
            wctx.fill();
        }
        wctx.restore();

        wctx.save();
        wctx.strokeStyle = palette.frameOuter;
        wctx.lineWidth = 14;
        drawRoundedRectPath(wctx, 36, 36, W - 72, H - 72, 48);
        wctx.stroke();

        wctx.strokeStyle = palette.frameInner;
        wctx.lineWidth = 4;
        drawRoundedRectPath(wctx, 60, 60, W - 120, H - 120, 36);
        wctx.stroke();
        wctx.restore();

        wctx.save();
        const badgeW = 460;
        const badgeH = 74;
        wctx.fillStyle = palette.badgeBg;
        wctx.strokeStyle = palette.badgeBorder;
        wctx.lineWidth = 4;
        drawRoundedRectPath(wctx, (W - badgeW) * 0.5, 118, badgeW, badgeH, 37);
        wctx.fill();
        wctx.stroke();

        wctx.fillStyle = palette.badgeText;
        wctx.font = '900 34px "Noto Sans JP", system-ui, sans-serif';
        wctx.textAlign = 'center';
        wctx.textBaseline = 'middle';
        wctx.fillText(rank.badge, W * 0.5, 156);

        const titleSize = rank.title.length > 10 ? 58 : 76;
        wctx.font = `800 ${titleSize}px "Noto Serif JP", "Yu Mincho", "Hiragino Mincho ProN", Georgia, serif`;
        wctx.fillStyle = palette.titleShadow;
        wctx.fillText(rank.title, W * 0.5 + 4, 276 + 4);
        wctx.fillStyle = palette.titleText;
        wctx.fillText(rank.title, W * 0.5, 276);

        const plateW = 860;
        const plateH = 220;
        const plateX = (W - plateW) * 0.5;
        const plateY = H - 320;
        wctx.fillStyle = palette.plateBg;
        wctx.strokeStyle = palette.plateBorder;
        wctx.lineWidth = 5;
        drawRoundedRectPath(wctx, plateX, plateY, plateW, plateH, 34);
        wctx.fill();
        wctx.stroke();

        wctx.fillStyle = palette.plateSub;
        wctx.font = '700 30px "Noto Sans JP", system-ui, sans-serif';
        wctx.fillText('🎍 高速鏡餅キャッチ！ 記録認定壁紙 🎍', W * 0.5, plateY + 54);

        wctx.fillStyle = palette.plateMain;
        wctx.font = '900 58px "Noto Sans JP", system-ui, sans-serif';
        wctx.fillText(`${state.score}pt  /  ${state.caughtCount}個GET!`, W * 0.5, plateY + 128);

        wctx.fillStyle = palette.plateSub;
        wctx.font = '700 26px "Noto Sans JP", system-ui, sans-serif';
        wctx.fillText('HAPPY NEW YEAR • 謹賀新年', W * 0.5, plateY + 184);
        wctx.restore();
    }

    function drawCuteKogeMochiWallpaper(wctx, W, H) {
        const cx = W * 0.5;
        const cy = H * 0.52;

        function drawHeart(hx, hy, size, color, alpha, rot) {
            wctx.save();
            wctx.translate(hx, hy);
            wctx.rotate(rot || 0);
            wctx.globalAlpha = alpha;
            wctx.fillStyle = color;
            wctx.beginPath();
            wctx.moveTo(0, size * 0.3);
            wctx.bezierCurveTo(-size * 0.7, -size * 0.35, -size * 0.9, size * 0.45, 0, size * 0.95);
            wctx.bezierCurveTo(size * 0.9, size * 0.45, size * 0.7, -size * 0.35, 0, size * 0.3);
            wctx.fill();
            wctx.restore();
        }

        function drawSparkleStar(sx, sy, size, color) {
            wctx.save();
            wctx.translate(sx, sy);
            wctx.fillStyle = color;
            wctx.beginPath();
            for (let i = 0; i < 4; i++) {
                const a = (i * Math.PI) / 2;
                const aMid = a + Math.PI / 4;
                const px = Math.cos(a) * size;
                const py = Math.sin(a) * size;
                const mx = Math.cos(aMid) * size * 0.32;
                const my = Math.sin(aMid) * size * 0.32;
                if (i === 0) wctx.moveTo(px, py);
                else wctx.lineTo(px, py);
                wctx.lineTo(mx, my);
            }
            wctx.closePath();
            wctx.fill();
            wctx.restore();
        }

        const aura = wctx.createRadialGradient(cx, cy - 30, 40, cx, cy - 30, 440);
        aura.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        aura.addColorStop(0.6, 'rgba(254, 215, 170, 0.42)');
        aura.addColorStop(1, 'rgba(254, 215, 170, 0)');
        wctx.fillStyle = aura;
        wctx.beginPath();
        wctx.arc(cx, cy - 30, 440, 0, Math.PI * 2);
        wctx.fill();

        wctx.save();
        wctx.fillStyle = 'rgba(146, 64, 14, 0.14)';
        wctx.beginPath();
        wctx.ellipse(cx, cy + 255, 370, 74, 0, 0, Math.PI * 2);
        wctx.fill();

        const plateGrad = wctx.createLinearGradient(cx - 340, cy + 160, cx + 340, cy + 280);
        plateGrad.addColorStop(0, '#ffe4e6');
        plateGrad.addColorStop(0.5, '#fff1f2');
        plateGrad.addColorStop(1, '#fecdd3');
        wctx.fillStyle = plateGrad;
        wctx.strokeStyle = '#f59e0b';
        wctx.lineWidth = 8;
        wctx.beginPath();
        wctx.ellipse(cx, cy + 218, 355, 92, 0, 0, Math.PI * 2);
        wctx.fill();
        wctx.stroke();

        wctx.strokeStyle = 'rgba(244, 63, 94, 0.25)';
        wctx.lineWidth = 4;
        wctx.setLineDash([12, 10]);
        wctx.beginPath();
        wctx.ellipse(cx, cy + 218, 315, 70, 0, 0, Math.PI * 2);
        wctx.stroke();
        wctx.setLineDash([]);
        wctx.restore();

        wctx.save();
        wctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
        wctx.lineWidth = 14;
        wctx.lineCap = 'round';
        const steamOffsets = [-170, 0, 175];
        for (let i = 0; i < steamOffsets.length; i++) {
            const sx = cx + steamOffsets[i];
            const sy = cy - 230 - (i === 1 ? 35 : 0);
            wctx.beginPath();
            wctx.moveTo(sx, sy);
            wctx.bezierCurveTo(sx - 35, sy - 65, sx + 38, sy - 125, sx - 8, sy - 190);
            wctx.stroke();
        }
        wctx.restore();

        wctx.save();
        wctx.translate(cx, cy + 36);

        const bodyGrad = wctx.createRadialGradient(-65, -75, 45, 0, 15, 310);
        bodyGrad.addColorStop(0, '#fffdf7');
        bodyGrad.addColorStop(0.45, '#fde6c4');
        bodyGrad.addColorStop(0.78, '#d99152');
        bodyGrad.addColorStop(1, '#8b4a24');

        wctx.fillStyle = bodyGrad;
        wctx.strokeStyle = '#6b3416';
        wctx.lineWidth = 10;
        wctx.beginPath();
        wctx.moveTo(-225, -45);
        wctx.bezierCurveTo(-245, -175, -135, -215, 0, -215);
        wctx.bezierCurveTo(135, -215, 245, -175, 225, -45);
        wctx.bezierCurveTo(255, 115, 195, 185, 0, 185);
        wctx.bezierCurveTo(-195, 185, -255, 115, -225, -45);
        wctx.closePath();
        wctx.fill();
        wctx.stroke();

        const capGrad = wctx.createRadialGradient(0, -145, 20, 0, -130, 185);
        capGrad.addColorStop(0, '#5c2c12');
        capGrad.addColorStop(0.65, '#8c471e');
        capGrad.addColorStop(1, 'rgba(140, 71, 30, 0)');
        wctx.fillStyle = capGrad;
        wctx.beginPath();
        wctx.ellipse(0, -130, 175, 82, 0, 0, Math.PI * 2);
        wctx.fill();

        wctx.fillStyle = '#fffdf9';
        wctx.strokeStyle = '#9a5830';
        wctx.lineWidth = 6;
        wctx.beginPath();
        wctx.ellipse(212, 32, 48, 34, 0.28, 0, Math.PI * 2);
        wctx.fill();
        wctx.stroke();

        drawHeart(-112, -132, 26, '#5c2c12', 0.72, -0.25);

        const eyeY = -6;
        for (const ex of [-82, 82]) {
            wctx.fillStyle = '#3b1d0e';
            wctx.beginPath();
            wctx.ellipse(ex, eyeY, 27, 33, 0, 0, Math.PI * 2);
            wctx.fill();
            wctx.fillStyle = '#a15b31';
            wctx.beginPath();
            wctx.ellipse(ex, eyeY + 13, 16, 11, 0, 0, Math.PI * 2);
            wctx.fill();
            wctx.fillStyle = '#ffffff';
            wctx.beginPath();
            wctx.arc(ex - 9, eyeY - 12, 11, 0, Math.PI * 2);
            wctx.fill();
            wctx.beginPath();
            wctx.arc(ex + 10, eyeY + 6, 5.5, 0, Math.PI * 2);
            wctx.fill();
        }

        for (const bx of [-136, 136]) {
            const blush = wctx.createRadialGradient(bx, 36, 4, bx, 36, 44);
            blush.addColorStop(0, 'rgba(251, 113, 133, 0.75)');
            blush.addColorStop(1, 'rgba(251, 113, 133, 0)');
            wctx.fillStyle = blush;
            wctx.beginPath();
            wctx.ellipse(bx, 36, 46, 30, 0, 0, Math.PI * 2);
            wctx.fill();
        }

        wctx.strokeStyle = '#4a210f';
        wctx.lineWidth = 8;
        wctx.lineCap = 'round';
        wctx.lineJoin = 'round';
        wctx.beginPath();
        wctx.arc(-16, 26, 16, 0.12 * Math.PI, 0.92 * Math.PI);
        wctx.stroke();
        wctx.beginPath();
        wctx.arc(16, 26, 16, 0.08 * Math.PI, 0.88 * Math.PI);
        wctx.stroke();

        wctx.fillStyle = '#fb7185';
        wctx.beginPath();
        wctx.ellipse(0, 50, 14, 12, 0, 0, Math.PI);
        wctx.fill();

        wctx.fillStyle = '#f8dec0';
        wctx.strokeStyle = '#6b3416';
        wctx.lineWidth = 7;
        wctx.beginPath();
        wctx.ellipse(-148, 108, 30, 22, -0.35, 0, Math.PI * 2);
        wctx.fill();
        wctx.stroke();
        wctx.beginPath();
        wctx.ellipse(148, 108, 30, 22, 0.35, 0, Math.PI * 2);
        wctx.fill();
        wctx.stroke();

        const mikanGrad = wctx.createRadialGradient(-16, -248, 8, 0, -238, 66);
        mikanGrad.addColorStop(0, '#fed7aa');
        mikanGrad.addColorStop(0.45, '#fb923c');
        mikanGrad.addColorStop(1, '#ea580c');
        wctx.fillStyle = mikanGrad;
        wctx.strokeStyle = '#9a3412';
        wctx.lineWidth = 7;
        wctx.beginPath();
        wctx.ellipse(0, -236, 62, 48, 0, 0, Math.PI * 2);
        wctx.fill();
        wctx.stroke();

        wctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        wctx.beginPath();
        wctx.ellipse(-20, -252, 16, 9, -0.4, 0, Math.PI * 2);
        wctx.fill();

        wctx.fillStyle = '#22c55e';
        wctx.strokeStyle = '#15803d';
        wctx.lineWidth = 5;
        wctx.beginPath();
        wctx.ellipse(34, -284, 34, 16, -0.45, 0, Math.PI * 2);
        wctx.fill();
        wctx.stroke();
        wctx.restore();

        wctx.save();
        wctx.translate(cx - 255, cy + 168);
        wctx.rotate(-0.08);
        const miniGrad = wctx.createRadialGradient(-18, -20, 12, 0, 0, 92);
        miniGrad.addColorStop(0, '#fffdf7');
        miniGrad.addColorStop(0.55, '#f6cfa0');
        miniGrad.addColorStop(1, '#a05a2c');
        wctx.fillStyle = miniGrad;
        wctx.strokeStyle = '#6b3416';
        wctx.lineWidth = 7;
        drawRoundedRectPath(wctx, -78, -62, 156, 122, 54);
        wctx.fill();
        wctx.stroke();

        wctx.fillStyle = 'rgba(92, 44, 18, 0.55)';
        wctx.beginPath();
        wctx.ellipse(0, -40, 50, 22, 0, 0, Math.PI * 2);
        wctx.fill();

        wctx.strokeStyle = '#3b1d0e';
        wctx.lineWidth = 6;
        wctx.lineCap = 'round';
        wctx.beginPath();
        wctx.arc(-28, 4, 12, Math.PI * 1.15, Math.PI * 1.85);
        wctx.stroke();
        wctx.beginPath();
        wctx.arc(28, 4, 12, Math.PI * 1.15, Math.PI * 1.85);
        wctx.stroke();

        wctx.fillStyle = 'rgba(251, 113, 133, 0.65)';
        wctx.beginPath();
        wctx.ellipse(-46, 16, 14, 9, 0, 0, Math.PI * 2);
        wctx.fill();
        wctx.beginPath();
        wctx.ellipse(46, 16, 14, 9, 0, 0, Math.PI * 2);
        wctx.fill();

        wctx.beginPath();
        wctx.arc(0, 14, 8, 0.1 * Math.PI, 0.9 * Math.PI);
        wctx.stroke();
        wctx.restore();

        drawHeart(cx - 285, cy - 175, 42, '#fb7185', 0.85, -0.25);
        drawHeart(cx + 275, cy - 155, 36, '#f472b6', 0.82, 0.28);
        drawHeart(cx + 245, cy + 125, 28, '#fda4af', 0.85, 0.18);
        drawSparkleStar(cx - 235, cy - 280, 28, '#facc15');
        drawSparkleStar(cx + 235, cy - 265, 34, '#fde047');
        drawSparkleStar(cx + 315, cy + 18, 22, '#ffffff');
        drawSparkleStar(cx - 325, cy + 40, 24, '#fef08a');

        wctx.save();
        const msgW = 540;
        const msgH = 74;
        wctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        wctx.strokeStyle = '#fb7185';
        wctx.lineWidth = 4;
        drawRoundedRectPath(wctx, cx - msgW * 0.5, cy + 345, msgW, msgH, 37);
        wctx.fill();
        wctx.stroke();

        wctx.fillStyle = '#9f1239';
        wctx.font = '900 32px "Noto Sans JP", system-ui, sans-serif';
        wctx.textAlign = 'center';
        wctx.textBaseline = 'middle';
        wctx.fillText('♡ こんがりもちもち・しあわせ味 ♡', cx, cy + 383);
        wctx.restore();
    }

    function drawKirimochiWallpaper(wctx, W, H) {
        const cx = W * 0.5;
        const cy = H * 0.53;

        wctx.save();
        wctx.fillStyle = '#78350f';
        wctx.strokeStyle = '#fde047';
        wctx.lineWidth = 8;
        drawRoundedRectPath(wctx, cx - 350, cy + 160, 700, 120, 32);
        wctx.fill();
        wctx.stroke();

        const pieces = [
            { x: cx - 75, y: cy + 50, rot: -0.07 },
            { x: cx + 70, y: cy - 85, rot: 0.08 }
        ];
        for (const p of pieces) {
            wctx.save();
            wctx.translate(p.x, p.y);
            wctx.rotate(p.rot);

            wctx.fillStyle = 'rgba(69, 26, 3, 0.25)';
            drawRoundedRectPath(wctx, -188, -110, 396, 240, 42);
            wctx.fill();

            const g = wctx.createLinearGradient(-180, -110, 180, 110);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.7, '#fef8ec');
            g.addColorStop(1, '#e7d8be');
            wctx.fillStyle = g;
            wctx.strokeStyle = '#c4a982';
            wctx.lineWidth = 8;
            drawRoundedRectPath(wctx, -190, -118, 380, 236, 40);
            wctx.fill();
            wctx.stroke();

            const grill = wctx.createRadialGradient(0, -10, 18, 0, -10, 130);
            grill.addColorStop(0, 'rgba(217, 119, 6, 0.55)');
            grill.addColorStop(0.6, 'rgba(245, 158, 11, 0.22)');
            grill.addColorStop(1, 'rgba(245, 158, 11, 0)');
            wctx.fillStyle = grill;
            wctx.beginPath();
            wctx.ellipse(0, -10, 135, 76, 0, 0, Math.PI * 2);
            wctx.fill();

            wctx.strokeStyle = 'rgba(180, 140, 95, 0.55)';
            wctx.lineWidth = 5;
            wctx.beginPath();
            wctx.moveTo(-110, 0);
            wctx.lineTo(110, 0);
            wctx.stroke();

            wctx.restore();
        }
        wctx.restore();
    }

    function drawStackedKagamimochi(wctx, cx, baseY, tiers, baseWidth, styleMode, scale = 1) {
        wctx.save();
        wctx.translate(cx, baseY);
        wctx.scale(scale, scale);

        const sanpoW = baseWidth * 1.12;
        const sanpoH = 128;
        const woodGrad = wctx.createLinearGradient(-sanpoW * 0.5, 0, sanpoW * 0.5, sanpoH);
        if (styleMode === 'gold') {
            woodGrad.addColorStop(0, '#fef08a');
            woodGrad.addColorStop(0.5, '#d97706');
            woodGrad.addColorStop(1, '#92400e');
        } else {
            woodGrad.addColorStop(0, '#f3d5a5');
            woodGrad.addColorStop(1, '#c89b5e');
        }

        wctx.fillStyle = woodGrad;
        wctx.strokeStyle = '#78350f';
        wctx.lineWidth = 6;
        drawRoundedRectPath(wctx, -sanpoW * 0.34, 42, sanpoW * 0.68, sanpoH, 16);
        wctx.fill();
        wctx.stroke();

        wctx.fillStyle = '#78350f';
        drawRoundedRectPath(wctx, -sanpoW * 0.11, 82, sanpoW * 0.22, 44, 10);
        wctx.fill();

        wctx.fillStyle = woodGrad;
        drawRoundedRectPath(wctx, -sanpoW * 0.52, 0, sanpoW * 1.04, 52, 14);
        wctx.fill();
        wctx.stroke();

        wctx.fillStyle = '#fffbeb';
        wctx.strokeStyle = '#dc2626';
        wctx.lineWidth = 7;
        wctx.beginPath();
        wctx.moveTo(0, -34);
        wctx.lineTo(baseWidth * 0.56, 8);
        wctx.lineTo(0, 50);
        wctx.lineTo(-baseWidth * 0.56, 8);
        wctx.closePath();
        wctx.fill();
        wctx.stroke();

        let curY = -10;
        const tierStep = tiers <= 2 ? 128 : tiers <= 5 ? 92 : 68;
        const rainbowHues = [0, 26, 48, 92, 148, 186, 212, 246, 278, 318];

        for (let i = 0; i < tiers; i++) {
            const ratio = 1 - (i / Math.max(1, tiers)) * 0.58;
            const rx = baseWidth * 0.5 * ratio;
            const ry = Math.max(36, tierStep * 0.66);

            let fillGrad;
            let strokeColor;
            if (styleMode === 'gold') {
                fillGrad = wctx.createRadialGradient(-rx * 0.28, curY - ry * 0.3, rx * 0.08, 0, curY, rx * 1.1);
                fillGrad.addColorStop(0, '#fef9c3');
                fillGrad.addColorStop(0.45, '#facc15');
                fillGrad.addColorStop(0.85, '#d97706');
                fillGrad.addColorStop(1, '#92400e');
                strokeColor = '#78350f';
            } else if (styleMode === 'rainbow') {
                const hue = rainbowHues[i % rainbowHues.length];
                fillGrad = wctx.createRadialGradient(-rx * 0.28, curY - ry * 0.3, rx * 0.08, 0, curY, rx * 1.15);
                fillGrad.addColorStop(0, '#ffffff');
                fillGrad.addColorStop(0.35, `hsl(${hue}, 95%, 72%)`);
                fillGrad.addColorStop(0.85, `hsl(${hue}, 90%, 52%)`);
                fillGrad.addColorStop(1, `hsl(${hue}, 85%, 36%)`);
                strokeColor = 'rgba(255, 255, 255, 0.85)';
            } else {
                fillGrad = wctx.createRadialGradient(-rx * 0.25, curY - ry * 0.3, rx * 0.08, 0, curY, rx * 1.1);
                fillGrad.addColorStop(0, '#ffffff');
                fillGrad.addColorStop(0.75, '#fdf7ec');
                fillGrad.addColorStop(1, '#e2d4bc');
                strokeColor = '#b49b76';
            }

            wctx.fillStyle = fillGrad;
            wctx.strokeStyle = strokeColor;
            wctx.lineWidth = tiers > 5 ? 4.5 : 6;
            wctx.beginPath();
            wctx.ellipse(0, curY, rx, ry, 0, 0, Math.PI * 2);
            wctx.fill();
            wctx.stroke();

            wctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
            wctx.beginPath();
            wctx.ellipse(-rx * 0.28, curY - ry * 0.32, rx * 0.34, ry * 0.22, -0.2, 0, Math.PI * 2);
            wctx.fill();

            curY -= tierStep * 0.82;
        }

        const topR = Math.max(46, baseWidth * 0.14);
        const mGrad = wctx.createRadialGradient(-topR * 0.25, curY - topR * 0.25, topR * 0.1, 0, curY, topR * 1.1);
        mGrad.addColorStop(0, '#fed7aa');
        mGrad.addColorStop(0.45, '#f97316');
        mGrad.addColorStop(1, '#c2410c');
        wctx.fillStyle = mGrad;
        wctx.strokeStyle = '#9a3412';
        wctx.lineWidth = 5;
        wctx.beginPath();
        wctx.ellipse(0, curY, topR, topR * 0.82, 0, 0, Math.PI * 2);
        wctx.fill();
        wctx.stroke();

        wctx.fillStyle = '#16a34a';
        wctx.beginPath();
        wctx.ellipse(topR * 0.55, curY - topR * 0.86, topR * 0.58, topR * 0.24, -0.45, 0, Math.PI * 2);
        wctx.fill();

        wctx.restore();
    }

    function generateWallpaperDataUrl(rankIndex) {
        if (state.wallpaperCache[rankIndex]) return state.wallpaperCache[rankIndex];

        const rank = WALLPAPER_RANKS[rankIndex];
        const W = 1080;
        const H = 1920;
        const wpCanvas = document.createElement('canvas');
        wpCanvas.width = W;
        wpCanvas.height = H;
        const wctx = wpCanvas.getContext('2d');

        const palettes = {
            burnt: {
                bgTop: '#fff1f2', bgMid: '#ffedd5', bgBottom: '#fde68a',
                rayColor: 'rgba(251, 113, 133, 0.09)', sparkle1: '#fb7185', sparkle2: '#f59e0b',
                frameOuter: '#f59e0b', frameInner: '#fb7185',
                badgeBg: '#fb7185', badgeBorder: '#ffffff', badgeText: '#ffffff',
                titleText: '#7c2d12', titleShadow: 'rgba(255, 255, 255, 0.85)',
                plateBg: 'rgba(255, 255, 255, 0.92)', plateBorder: '#fb7185', plateMain: '#9f1239', plateSub: '#9a3412'
            },
            kirimochi: {
                bgTop: '#991b1b', bgMid: '#b91c1c', bgBottom: '#7c2d12',
                rayColor: 'rgba(254, 240, 138, 0.08)', sparkle1: '#fde047', sparkle2: '#fed7aa',
                frameOuter: '#facc15', frameInner: '#fef08a',
                badgeBg: '#fef3c7', badgeBorder: '#d97706', badgeText: '#78350f',
                titleText: '#fffbeb', titleShadow: 'rgba(69, 10, 10, 0.55)',
                plateBg: 'rgba(255, 251, 235, 0.94)', plateBorder: '#f59e0b', plateMain: '#991b1b', plateSub: '#78350f'
            },
            normal: {
                bgTop: '#b91c1c', bgMid: '#dc2626', bgBottom: '#7f1d1d',
                rayColor: 'rgba(254, 240, 138, 0.11)', sparkle1: '#fef08a', sparkle2: '#ffffff',
                frameOuter: '#fde047', frameInner: '#ffffff',
                badgeBg: '#7f1d1d', badgeBorder: '#fde047', badgeText: '#fef08a',
                titleText: '#fef08a', titleShadow: 'rgba(69, 10, 10, 0.65)',
                plateBg: 'rgba(255, 253, 245, 0.95)', plateBorder: '#eab308', plateMain: '#b91c1c', plateSub: '#78350f'
            },
            gold5: {
                bgTop: '#78350f', bgMid: '#b45309', bgBottom: '#451a03',
                rayColor: 'rgba(254, 240, 138, 0.16)', sparkle1: '#fef08a', sparkle2: '#facc15',
                frameOuter: '#fef08a', frameInner: '#f59e0b',
                badgeBg: '#fef08a', badgeBorder: '#ffffff', badgeText: '#78350f',
                titleText: '#fef9c3', titleShadow: 'rgba(69, 26, 3, 0.75)',
                plateBg: 'rgba(69, 26, 3, 0.85)', plateBorder: '#fde047', plateMain: '#fef08a', plateSub: '#fed7aa'
            },
            rainbow10: {
                bgTop: '#311042', bgMid: '#831843', bgBottom: '#1e1b4b',
                rayColor: 'rgba(255, 255, 255, 0.09)', sparkle1: '#f472b6', sparkle2: '#38bdf8',
                frameOuter: '#facc15', frameInner: '#f472b6',
                badgeBg: '#fde047', badgeBorder: '#ffffff', badgeText: '#581c87',
                titleText: '#ffffff', titleShadow: 'rgba(236, 72, 153, 0.75)',
                plateBg: 'rgba(24, 16, 46, 0.86)', plateBorder: '#fde047', plateMain: '#fef08a', plateSub: '#f9a8d4'
            },
            rainbow10_10y: {
                bgTop: '#0f172a', bgMid: '#581c87', bgBottom: '#7f1d1d',
                rayColor: 'rgba(254, 240, 138, 0.12)', sparkle1: '#fef08a', sparkle2: '#38bdf8',
                frameOuter: '#fef08a', frameInner: '#38bdf8',
                badgeBg: '#dc2626', badgeBorder: '#fef08a', badgeText: '#fef08a',
                titleText: '#fef08a', titleShadow: 'rgba(15, 23, 42, 0.85)',
                plateBg: 'rgba(15, 23, 42, 0.88)', plateBorder: '#facc15', plateMain: '#fef08a', plateSub: '#e0f2fe'
            }
        };

        drawWallpaperCommonFrame(wctx, W, H, rank, palettes[rank.id]);

        if (rank.id === 'burnt') {
            drawCuteKogeMochiWallpaper(wctx, W, H);
        } else if (rank.id === 'kirimochi') {
            drawKirimochiWallpaper(wctx, W, H);
        } else if (rank.id === 'normal') {
            drawStackedKagamimochi(wctx, W * 0.5, H * 0.65, 2, 540, 'normal', 1);
        } else if (rank.id === 'gold5') {
            drawStackedKagamimochi(wctx, W * 0.5, H * 0.69, 5, 500, 'gold', 1);
        } else if (rank.id === 'rainbow10') {
            drawStackedKagamimochi(wctx, W * 0.5, H * 0.72, 10, 440, 'rainbow', 1);
        } else {
            const positions = [
                { x: 205, y: 825, s: 0.42 }, { x: 425, y: 810, s: 0.42 },
                { x: 655, y: 810, s: 0.42 }, { x: 875, y: 825, s: 0.42 },
                { x: 255, y: 1125, s: 0.48 }, { x: 540, y: 1105, s: 0.52 }, { x: 825, y: 1125, s: 0.48 },
                { x: 245, y: 1455, s: 0.55 }, { x: 540, y: 1475, s: 0.62 }, { x: 835, y: 1455, s: 0.55 }
            ];
            for (const pos of positions) {
                drawStackedKagamimochi(wctx, pos.x, pos.y, 10, 410, 'rainbow', pos.s);
            }
            wctx.save();
            wctx.fillStyle = 'rgba(185, 28, 28, 0.92)';
            wctx.strokeStyle = '#fef08a';
            wctx.lineWidth = 6;
            drawRoundedRectPath(wctx, 180, 340, 720, 82, 41);
            wctx.fill();
            wctx.stroke();
            wctx.fillStyle = '#fef08a';
            wctx.font = '900 36px "Noto Sans JP", system-ui, sans-serif';
            wctx.textAlign = 'center';
            wctx.textBaseline = 'middle';
            wctx.fillText('✨ 圧巻の10基！10年分の特大福運進呈 ✨', W * 0.5, 382);
            wctx.restore();
        }

        const dataUrl = wpCanvas.toDataURL('image/png');
        state.wallpaperCache[rankIndex] = dataUrl;
        return dataUrl;
    }

    function renderWallpaperTabs() {
        elWallpaperTabs.replaceChildren();
        for (let i = 0; i <= state.unlockedRankIndex; i++) {
            const rank = WALLPAPER_RANKS[i];
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.dataset.rankIndex = String(i);
            btn.className = `km-rank-tab ${i === state.selectedRankIndex ? 'is-active' : ''}`;
            btn.textContent = rank.shortLabel;
            btn.addEventListener('click', () => selectWallpaperRank(i));
            elWallpaperTabs.append(btn);
        }
    }

    function selectWallpaperRank(index) {
        state.selectedRankIndex = index;
        const rank = WALLPAPER_RANKS[index];
        const dataUrl = generateWallpaperDataUrl(index);

        elWallpaperPreview.src = dataUrl;
        elModalImg.src = dataUrl;
        elSelectedWpTitle.textContent = rank.title;
        elModalTitle.textContent = `${rank.title}（1080×1920px）`;
        elSelectedWpReq.textContent = index === 0
            ? '獲得条件：30pt未満（コンプリート特典で上位達成時も解放）'
            : `獲得条件：${rank.minScore}pt以上`;

        elWallpaperTabs.querySelectorAll('button').forEach(btn => {
            btn.classList.toggle('is-active', Number(btn.dataset.rankIndex) === index);
        });
    }

    function downloadSelectedWallpaper() {
        try {
            const rank = WALLPAPER_RANKS[state.selectedRankIndex];
            const dataUrl = generateWallpaperDataUrl(state.selectedRankIndex);
            const a = document.createElement('a');
            a.href = dataUrl;
            a.download = `kagamimochi_wallpaper_${rank.fileSlug}_${state.score}pt.png`;
            document.body.append(a);
            a.click();
            a.remove();
            showToast(`「${rank.title}」の壁紙（1080×1920px）を保存しました！`);
        } catch {
            showToast('保存に失敗しました。プレビュー画像を右クリックまたは長押しして保存してください。');
        }
    }

    function openWallpaperModal() {
        if (!modal.open) modal.showModal();
    }

    function closeWallpaperModal() {
        if (modal.open) modal.close();
    }

    function animateLoop(timestamp) {
        if (state.phase !== 'ready' && state.phase !== 'playing') {
            rafId = null;
            return;
        }
        if (!lastTimestamp) lastTimestamp = timestamp;
        const dt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
        lastTimestamp = timestamp;

        updateGame(dt);
        renderGame();
        if (state.phase === 'ready' || state.phase === 'playing') {
            rafId = requestAnimationFrame(animateLoop);
        } else {
            rafId = null;
        }
    }

    function resetToTitle() {
        clearReadyTimers();
        stopLoop();
        state.phase = 'title';
        elReadyOverlay.hidden = true;
        activePointerId = null;
        closeWallpaperModal();
        switchScreen('title');
    }

    elBtnStart.addEventListener('click', startGame);
    elBtnRetry.addEventListener('click', startGame);
    elBtnAbort.addEventListener('click', resetToTitle);
    elBtnBackTitle.addEventListener('click', resetToTitle);

    function releaseActivePointer(ev) {
        if (activePointerId === ev.pointerId) activePointerId = null;
    }

    canvas.addEventListener('pointerdown', handleStagePointerDown, { passive: false });
    canvas.addEventListener('pointerup', releaseActivePointer);
    canvas.addEventListener('pointercancel', releaseActivePointer);
    canvas.addEventListener('pointerleave', releaseActivePointer);

    elBtnOpenModal.addEventListener('click', openWallpaperModal);
    elBtnExpandWp.addEventListener('click', openWallpaperModal);
    elBtnCloseModal.addEventListener('click', closeWallpaperModal);
    modal.addEventListener('click', ev => {
        if (ev.target === modal) closeWallpaperModal();
    });

    elBtnDownloadWp.addEventListener('click', downloadSelectedWallpaper);
    elBtnModalDownload.addEventListener('click', downloadSelectedWallpaper);

    if (typeof ResizeObserver !== 'undefined') {
        const ro = new ResizeObserver(() => {
            if (!pane.hidden && !screenGame.hidden) resizeCanvas();
        });
        ro.observe(elStageWrap);
    }

    refreshBestPill();

    controller = {
        activate() {
            refreshBestPill();
            if (state.phase === 'game') resizeCanvas();
        },
        suspend() {
            closeWallpaperModal();
            if (state.phase === 'ready' || state.phase === 'playing') {
                resetToTitle();
            } else {
                stopLoop();
            }
        }
    };
}
