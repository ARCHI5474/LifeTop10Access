import { setAgencyState, triggerLuminaSweep } from './ui-system.js?v=10-access-plus';
import { createMaterialIcon } from './icons.js?v=9.0';

const RING_CIRCUMFERENCE = 2 * Math.PI * 46; // r = 46 -> ~289.03
const WAVEFORM_BARS = 24;

export function percentile(samples, fraction) {
    const values = samples.filter(value => Number.isFinite(value) && value >= 0).sort((a, b) => a - b);
    return values.length ? values[Math.max(0, Math.ceil(values.length * fraction) - 1)] : null;
}

export function probeStorage(storage, key) {
    let success = false;
    let owned = false;
    try {
        if (storage.getItem(key) !== null) return false;
        storage.setItem(key, 'LifeTop stability check');
        owned = true;
        success = storage.getItem(key) === 'LifeTop stability check';
    } catch {
        /* Storage may be blocked or full. */
    } finally {
        if (owned) {
            try { storage.removeItem(key); } catch { success = false; }
        }
    }
    return success;
}

export function measureStorageHealth(storage, key, nowFn = () => Date.now()) {
    const t0 = nowFn();
    let ok = false;
    try {
        ok = probeStorage(storage, key);
    } catch {
        ok = false;
    }
    const latencyMs = Math.max(0, nowFn() - t0);
    let usedBytes = 0;
    let keyCount = 0;
    try {
        if (storage && typeof storage.length === 'number' && typeof storage.key === 'function') {
            keyCount = storage.length;
            for (let i = 0; i < storage.length; i++) {
                const k = storage.key(i) || '';
                const v = storage.getItem(k) || '';
                usedBytes += (k.length + v.length) * 2;
            }
        }
    } catch {}
    return { ok, latencyMs, usedBytes, keyCount };
}

export function summarizeStability({
    frames,
    delays,
    storageOK,
    missing = [],
    storageLatencyMs = null,
    storageUsedBytes = null,
    domNodes = null,
    memoryMB = null,
    supportedFeatures = null
}) {
    const cleanFrames = (frames || []).filter(value => Number.isFinite(value) && value > 0);
    const cleanDelays = (delays || []).filter(value => Number.isFinite(value) && value >= 0);

    const median = percentile(cleanFrames, 0.5);
    const frame95 = percentile(cleanFrames, 0.95);
    const delayMedian = percentile(cleanDelays, 0.5);
    const delay95 = percentile(cleanDelays, 0.95);
    const enough = cleanFrames.length >= 20 && cleanDelays.length >= 10;

    const jitterMs = (median !== null && frame95 !== null) ? Math.max(0, frame95 - median) : null;
    const fpsApprox = median ? Math.min(240, Math.round(1000 / median)) : null;
    const slowFrames = cleanFrames.filter(value => value > Math.max(50, (median || 16.7) * 2.5)).length / Math.max(1, cleanFrames.length);

    const drawing = !enough ? 'unknown' : (median > 45 || frame95 > 100 || slowFrames > 0.1) ? 'attention' : 'good';
    const response = !enough ? 'unknown' : delay95 > 100 ? 'attention' : 'good';
    const storageState = storageOK ? (storageUsedBytes && storageUsedBytes > 4.2 * 1024 * 1024 ? 'attention' : 'good') : 'problem';
    const domState = (domNodes !== null && domNodes > 4800) ? 'attention' : 'good';
    const engineState = missing.length ? 'attention' : 'good';

    // Weighted 100-point diagnostic score
    let framePts = 35;
    if (!enough) {
        framePts = 0;
    } else {
        if (median > 45) framePts -= Math.min(18, Math.round((median - 45) * 0.45));
        if (jitterMs > 6) framePts -= Math.min(14, Math.round((jitterMs - 6) * 0.35));
        if (slowFrames > 0.02) framePts -= Math.min(14, Math.round(slowFrames * 110));
        framePts = Math.max(6, framePts);
    }

    let respPts = 25;
    if (!enough) {
        respPts = 0;
    } else if (delay95 > 12) {
        respPts = Math.max(5, 25 - Math.round((delay95 - 12) * 0.14));
    }

    let storagePts = storageOK ? 20 : 0;
    if (storageOK && storageLatencyMs !== null && storageLatencyMs > 18) {
        storagePts = Math.max(12, storagePts - Math.round((storageLatencyMs - 18) * 0.25));
    }
    if (storageOK && storageUsedBytes !== null && storageUsedBytes > 4 * 1024 * 1024) {
        storagePts = Math.max(10, storagePts - 6);
    }

    let domPts = 10;
    if (domNodes !== null && domNodes > 3500) {
        domPts = Math.max(4, 10 - Math.round((domNodes - 3500) / 500));
    }

    const enginePts = Math.max(2, 10 - missing.length * 4);

    const totalScore = enough
        ? Math.max(0, Math.min(100, framePts + respPts + storagePts + domPts + enginePts))
        : null;

    const state = !storageOK
        ? 'problem'
        : (missing.length || drawing === 'attention' || response === 'attention' || storageState === 'attention')
            ? 'attention'
            : !enough
                ? 'unknown'
                : 'good';

    let grade = '—';
    let gradeLabel = '測定不足';
    if (totalScore !== null) {
        if (state === 'problem') { grade = 'C'; gradeLabel = '保存設定の確認が必要'; }
        else if (totalScore >= 92 && state === 'good') { grade = 'S'; gradeLabel = '極めて快適・理想的'; }
        else if (totalScore >= 80 && state === 'good') { grade = 'A'; gradeLabel = '安定した快適動作'; }
        else if (totalScore >= 65) { grade = 'B'; gradeLabel = '軽微な負荷あり'; }
        else { grade = 'C'; gradeLabel = '負荷軽減を推奨'; }
    }

    const usedKB = storageUsedBytes !== null ? (storageUsedBytes / 1024).toFixed(1) : null;
    const quotaPct = storageUsedBytes !== null ? Math.min(100, (storageUsedBytes / (5 * 1024 * 1024)) * 100).toFixed(1) : null;

    const rows = [
        {
            id: 'drawing',
            glyph: 'smart_display',
            name: '描画の滑らかさ・フレーム波形',
            state: drawing,
            score: framePts,
            maxScore: 35,
            barPct: enough ? Math.round((framePts / 35) * 100) : 0,
            value: median === null
                ? '測定できませんでした'
                : `約 ${fpsApprox} FPS · 中央値 ${median.toFixed(1)}ms / P95 ${frame95.toFixed(1)}ms（揺らぎ ±${jitterMs.toFixed(1)}ms）`,
            advice: drawing === 'good'
                ? 'フレーム間隔の揺らぎは極小で、スプリングアニメーションも滑らかに描画されています。'
                : '背面の重いタブや省電力制限でフレーム遅延が見られます。Quickパネルの「動きを減らす」も有効です。'
        },
        {
            id: 'response',
            glyph: 'pace',
            name: '操作への応答・イベントループ',
            state: response,
            score: respPts,
            maxScore: 25,
            barPct: enough ? Math.round((respPts / 25) * 100) : 0,
            value: delay95 === null
                ? '測定できませんでした'
                : `応答遅延 中央値 ${(delayMedian ?? 0).toFixed(1)}ms / 95%値 ${delay95.toFixed(1)}ms`,
            advice: response === 'good'
                ? 'メインスレッドの待ち時間は極めて小さく、クリックや文字入力に即座に応答できる状態です。'
                : 'ブラウザ拡張機能やバックグラウンド処理がメインスレッドを占有している可能性があります。'
        },
        {
            id: 'storage',
            glyph: 'check_circle',
            name: '端末内ストレージ健全性・I/O',
            state: storageState,
            score: storagePts,
            maxScore: 20,
            barPct: Math.round((storagePts / 20) * 100),
            value: storageOK
                ? `書込・照合・削除 OK${storageLatencyMs !== null ? ` (${storageLatencyMs.toFixed(2)}ms)` : ''}${usedKB !== null ? ` · 使用量 ${usedKB}KB (${quotaPct}%)` : ''}`
                : '端末内ストレージへの保存を確認できませんでした',
            advice: !storageOK
                ? 'ブラウザのサイトデータ保存を許可し、プライベートブラウズや容量制限がないか確認してください。'
                : (storageState === 'attention'
                    ? '保存データ量が増えています。不要な背景画像や古い項目を整理すると余裕が生まれます。'
                    : '隔離プローブによる読み書きと即時クリーンアップを確認しました。容量にも十分な余裕があります。')
        },
        {
            id: 'dom',
            glyph: 'dashboard_customize',
            name: 'DOM構造・メモリ効率',
            state: domState,
            score: domPts,
            maxScore: 10,
            barPct: Math.round((domPts / 10) * 100),
            value: domNodes !== null
                ? `DOM要素 ${domNodes.toLocaleString('ja-JP')} ノード${memoryMB !== null ? ` · JSヒープ ${memoryMB.toFixed(1)} MB` : ' · 軽量Bento構成'}`
                : '軽量ドキュメント構成を確認',
            advice: domState === 'good'
                ? '分離型ホームカードと遅延マウントにより、ブラウザのレイアウト計算負荷は低く抑えられています。'
                : '開いているパネルや履歴項目が多くなっています。不要な完了タスクの整理をおすすめします。'
        },
        {
            id: 'engine',
            glyph: 'sunny',
            name: 'Loom 1.0 空間・色彩エンジン対応',
            state: engineState,
            score: enginePts,
            maxScore: 10,
            barPct: Math.round((enginePts / 10) * 100),
            value: missing.length
                ? `未対応機能：${missing.join('・')}`
                : `OKLCH色空間・@container・物理スプリングすべて対応${supportedFeatures ? ` (${supportedFeatures})` : ''}`,
            advice: missing.length
                ? 'ブラウザを最新版のChrome・Edge・Safari・Firefoxへ更新すると全表現が有効になります。'
                : 'Pasidea Loom 1.0 の知覚均等カラーと空間レイヤー描画に完全対応しています。'
        }
    ];

    const titles = {
        good: 'このブラウザ環境では極めて安定した動作が確認されました',
        attention: '基本動作は可能ですが、さらに快適にできる項目があります',
        problem: '端末内へのデータ保存に確認が必要です',
        unknown: '十分なサンプル数を測定できませんでした（画面を表示したまま再実行してください）'
    };

    return {
        state,
        title: titles[state],
        score: totalScore,
        grade,
        gradeLabel,
        metrics: {
            fpsApprox,
            frameMedian: median,
            frame95,
            jitterMs,
            dropRatio: slowFrames,
            delayMedian,
            delay95,
            storageLatencyMs,
            storageUsedKB: usedKB !== null ? Number(usedKB) : null,
            domNodes,
            sampleCount: cleanFrames.length
        },
        rows
    };
}

// A bounded, light check of the current page, never a CPU stress test.
export function collectStabilitySamples({ signal, onProgress = () => {}, onSample = null, duration = 3000, runtime }) {
    return new Promise((resolve, reject) => {
        const frames = [];
        const delays = [];
        const start = runtime.now();
        let previous = null, raf, tick, finish, settled = false;

        const cleanup = () => {
            runtime.cancelFrame(raf);
            runtime.clearTimer(tick);
            runtime.clearTimer(finish);
            signal?.removeEventListener('abort', abort);
        };
        const abort = () => {
            if (settled) return;
            settled = true;
            cleanup();
            const error = new Error('検証を中断しました');
            error.name = 'AbortError';
            reject(error);
        };
        const frame = () => {
            if (settled) return;
            const now = runtime.now();
            if (previous !== null && now - start >= 400) {
                const dt = now - previous;
                frames.push(dt);
                onSample?.({ dt, framesCount: frames.length, elapsed: now - start });
            }
            previous = now;
            raf = runtime.frame(frame);
        };
        const scheduleTick = () => {
            const expected = runtime.now() + 80;
            tick = runtime.timer(() => {
                if (settled) return;
                const now = runtime.now();
                if (now - start >= 400) delays.push(Math.max(0, now - expected));
                onProgress(Math.min(1, (now - start) / duration));
                scheduleTick();
            }, 80);
        };

        if (signal?.aborted) { abort(); return; }
        signal?.addEventListener('abort', abort, { once: true });
        raf = runtime.frame(frame);
        scheduleTick();
        finish = runtime.timer(() => {
            if (settled) return;
            settled = true;
            cleanup();
            onProgress(1);
            resolve({ frames, delays });
        }, duration);
    });
}

function inspectEnvironmentFeatures() {
    const missing = [];
    let supportedCount = 0;
    const totalChecks = 5;

    if (typeof ResizeObserver !== 'undefined') supportedCount++;
    else missing.push('自動レイアウト調整');

    if (globalThis.CSS?.supports?.('container-type', 'inline-size')) supportedCount++;
    else missing.push('コンテナ駆動レイアウト');

    if (globalThis.CSS?.supports?.('color', 'oklch(50% 0.15 248)')) supportedCount++;
    else missing.push('OKLCH知覚均等カラー');

    if (globalThis.CSS?.supports?.('transition-timing-function', 'linear(0, 1)')) supportedCount++;
    if (typeof indexedDB !== 'undefined') supportedCount++;

    const domNodes = typeof document !== 'undefined' ? document.querySelectorAll('*').length : null;
    const rawHeap = globalThis.performance?.memory?.usedJSHeapSize;
    const memoryMB = Number.isFinite(rawHeap) ? rawHeap / (1024 * 1024) : null;

    return {
        missing,
        supportedFeatures: `${supportedCount}/${totalChecks}機能`,
        domNodes,
        memoryMB
    };
}

export function initStabilityCheck() {
    const trigger = document.getElementById('stability-check-open');
    const dialog = document.getElementById('stability-check');
    const start = document.getElementById('stability-check-start');
    const stopBtn = document.getElementById('stability-check-stop');
    const closeBtn = document.getElementById('stability-check-close');
    const headCloseBtn = document.getElementById('stability-check-head-close');
    const actingRegion = document.getElementById('stability-check-acting-region');
    const cockpit = document.getElementById('stability-cockpit');
    const ringArc = document.getElementById('stability-ring-arc');
    const ringValue = document.getElementById('stability-ring-value');
    const ringSub = document.getElementById('stability-ring-sub');
    const phaseSteps = document.getElementById('stability-phase-steps');
    const waveformEl = document.getElementById('stability-waveform');
    const kpiStrip = document.getElementById('stability-kpi-strip');
    const lastPill = document.getElementById('stability-last-pill');
    const title = document.getElementById('stability-check-status');
    const results = document.getElementById('stability-check-results');
    const progress = document.getElementById('stability-check-progress');
    const progressFill = document.getElementById('stability-check-progress-bar');
    if (!trigger || !dialog || !start) return;

    let controller = null;
    let waveBars = [];

    function initRingAndWaveform() {
        if (ringArc) {
            ringArc.style.strokeDasharray = `${RING_CIRCUMFERENCE.toFixed(2)}`;
            ringArc.style.strokeDashoffset = `${RING_CIRCUMFERENCE.toFixed(2)}`;
        }
        if (waveformEl && !waveBars.length) {
            waveformEl.replaceChildren();
            waveBars = Array.from({ length: WAVEFORM_BARS }, () => {
                const bar = document.createElement('span');
                bar.className = 'stability-wave-bar';
                bar.style.setProperty('--bar-h', '18%');
                waveformEl.append(bar);
                return bar;
            });
        }
    }

    function setRingProgress(fraction, labelTop, labelSub) {
        const clamped = Math.max(0, Math.min(1, fraction));
        if (ringArc) {
            const offset = RING_CIRCUMFERENCE * (1 - clamped);
            ringArc.style.strokeDashoffset = `${offset.toFixed(2)}`;
        }
        if (ringValue && labelTop !== undefined) ringValue.textContent = labelTop;
        if (ringSub && labelSub !== undefined) ringSub.textContent = labelSub;
    }

    function setPhase(activePhase) {
        phaseSteps?.querySelectorAll('[data-phase]').forEach(pill => {
            const p = Number(pill.dataset.phase);
            pill.dataset.status = p < activePhase ? 'done' : p === activePhase ? 'active' : 'pending';
        });
    }

    function pushWaveSample(dt) {
        if (!waveBars.length) return;
        // Map dt (8ms..60ms) into visual height (26%..96%) and flag spikes > 38ms
        const norm = Math.max(22, Math.min(96, Math.round(18 + (Math.min(dt, 64) / 64) * 78)));
        const spike = dt > 38;
        for (let i = 0; i < waveBars.length - 1; i++) {
            waveBars[i].style.setProperty('--bar-h', waveBars[i + 1].style.getPropertyValue('--bar-h') || '22%');
            waveBars[i].dataset.spike = waveBars[i + 1].dataset.spike || 'false';
        }
        const last = waveBars[waveBars.length - 1];
        last.style.setProperty('--bar-h', `${norm}%`);
        last.dataset.spike = String(spike);
    }

    function setStartButtonLabel(text, glyph = 'play_arrow') {
        const face = start.querySelector('.loom-button-face, .pasidea-button-face');
        if (face) {
            face.replaceChildren(createMaterialIcon(glyph), Object.assign(document.createElement('span'), { textContent: text }));
        } else {
            start.textContent = text;
        }
    }

    const stop = () => controller?.abort();
    const close = () => {
        stop();
        setAgencyState(dialog, 'observing');
        dialog.close();
        trigger.focus({ preventScroll: true });
    };

    initRingAndWaveform();

    trigger.addEventListener('click', () => {
        initRingAndWaveform();
        dialog.showModal();
    });
    closeBtn?.addEventListener('click', close);
    headCloseBtn?.addEventListener('click', close);
    stopBtn?.addEventListener('click', stop);
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('keydown', event => { if (event.key === 'Escape') event.stopPropagation(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });

    start.addEventListener('click', async () => {
        if (controller) return;
        initRingAndWaveform();
        controller = new AbortController();
        start.disabled = true;
        results.replaceChildren();
        if (kpiStrip) { kpiStrip.hidden = true; kpiStrip.replaceChildren(); }
        if (cockpit) cockpit.dataset.state = 'running';
        waveBars.forEach(b => { b.style.setProperty('--bar-h', '20%'); b.dataset.spike = 'false'; });
        setRingProgress(0.04, '0%', 'SCANNING');
        setPhase(1);

        if (actingRegion) actingRegion.hidden = false;
        progress.hidden = false;
        if (progress.tagName === 'PROGRESS') progress.value = 0;
        else {
            progress.setAttribute('aria-valuenow', '0');
            if (progressFill) progressFill.style.inlineSize = '0%';
        }
        title.textContent = 'フェーズ 1/3：端末内ストレージI/Oと空間エンジン対応を検査しています…';
        dialog.setAttribute('aria-busy', 'true');
        setAgencyState(dialog, 'acting');

        let completed = false;
        try {
            const key = `lifetop_stability_probe_${globalThis.crypto?.randomUUID?.() || Date.now() + '_' + Math.random().toString(36).slice(2)}`;
            const storageMetrics = measureStorageHealth(localStorage, key, () => performance.now());
            const envMetrics = inspectEnvironmentFeatures();

            const samples = await collectStabilitySamples({
                signal: controller.signal,
                onSample: ({ dt, framesCount }) => {
                    if (framesCount % 2 === 1) pushWaveSample(dt);
                },
                onProgress: value => {
                    const pct = Math.round(value * 100);
                    if (progress.tagName === 'PROGRESS') progress.value = value;
                    else {
                        progress.setAttribute('aria-valuenow', String(pct));
                        if (progressFill) progressFill.style.inlineSize = `${pct}%`;
                    }
                    setRingProgress(value, `${pct}%`, 'MEASURING');
                    if (value < 0.25) {
                        setPhase(1);
                        title.textContent = 'フェーズ 1/3：端末内ストレージI/Oと空間エンジン対応を検査中…';
                    } else if (value < 0.72) {
                        setPhase(2);
                        title.textContent = 'フェーズ 2/3：リアルタイム描画フレーム波形とジッターを計測中…';
                    } else {
                        setPhase(3);
                        title.textContent = 'フェーズ 3/3：メインスレッド応答遅延と総合スコアを算出中…';
                    }
                },
                runtime: {
                    now: () => performance.now(),
                    frame: callback => requestAnimationFrame(callback),
                    cancelFrame: id => cancelAnimationFrame(id),
                    timer: (fn, ms) => setTimeout(fn, ms),
                    clearTimer: id => clearTimeout(id)
                }
            });

            const report = summarizeStability({
                ...samples,
                storageOK: storageMetrics.ok,
                storageLatencyMs: storageMetrics.latencyMs,
                storageUsedBytes: storageMetrics.usedBytes,
                ...envMetrics
            });

            setPhase(4);
            if (cockpit) cockpit.dataset.state = report.state;
            if (report.score !== null) {
                setRingProgress(report.score / 100, String(report.score), `RANK ${report.grade}`);
            } else {
                setRingProgress(0, '--', 'UNKNOWN');
            }

            title.textContent = `${report.title}（${report.gradeLabel}）`;
            results.dataset.state = report.state;

            if (lastPill && report.score !== null) {
                lastPill.textContent = `SCORE ${report.score} · ${report.grade}`;
                lastPill.classList.add('pasidea-badge-primary');
            }

            if (kpiStrip && report.metrics) {
                const m = report.metrics;
                const kpis = [
                    ['平均フレーム', m.fpsApprox !== null ? `${m.fpsApprox} FPS` : '—'],
                    ['描画揺らぎ', m.jitterMs !== null ? `±${m.jitterMs.toFixed(1)} ms` : '—'],
                    ['応答遅延 P95', m.delay95 !== null ? `${m.delay95.toFixed(1)} ms` : '—'],
                    ['保存データ量', m.storageUsedKB !== null ? `${m.storageUsedKB.toFixed(1)} KB` : (storageMetrics.ok ? '正常' : '要確認')]
                ];
                kpiStrip.innerHTML = kpis.map(([label, val]) => `
                    <div class="stability-kpi-box">
                        <span class="pasidea-caption">${label}</span>
                        <strong class="loom-tabular">${val}</strong>
                    </div>
                `).join('');
                kpiStrip.hidden = false;
            }

            const labels = { good: '良好', attention: '見直しの目安', problem: '要確認', unknown: '測定不足' };
            report.rows.forEach((row, idx) => {
                const card = document.createElement('section');
                card.className = 'stability-result';
                card.dataset.state = row.state;
                card.style.setProperty('--card-idx', String(idx));

                const head = document.createElement('div');
                head.className = 'stability-result-head';

                const titleWrap = document.createElement('div');
                titleWrap.className = 'stability-result-title';
                const iconWrap = document.createElement('span');
                iconWrap.className = 'stability-result-icon';
                iconWrap.append(createMaterialIcon(row.glyph || 'check_circle'));
                const heading = document.createElement('h3');
                heading.textContent = row.name;
                titleWrap.append(iconWrap, heading);

                const rightMeta = document.createElement('div');
                rightMeta.className = 'stability-result-badges';
                const scoreTag = document.createElement('span');
                scoreTag.className = 'stability-score-chip loom-tabular';
                scoreTag.textContent = `${row.score} / ${row.maxScore}`;
                const stateBadge = document.createElement('span');
                stateBadge.className = 'stability-state-pill';
                stateBadge.dataset.state = row.state;
                stateBadge.textContent = labels[row.state];
                rightMeta.append(scoreTag, stateBadge);

                head.append(titleWrap, rightMeta);

                const meter = document.createElement('div');
                meter.className = 'stability-mini-meter';
                const meterFill = document.createElement('div');
                meterFill.className = 'stability-mini-meter-fill';
                meterFill.style.inlineSize = `${row.barPct}%`;
                meter.append(meterFill);

                const value = document.createElement('p');
                value.className = 'stability-metric loom-tabular';
                value.textContent = row.value;

                const advice = document.createElement('p');
                advice.className = 'stability-advice';
                advice.textContent = row.advice;

                card.append(head, meter, value, advice);
                results.append(card);
            });

            const time = document.createElement('p');
            time.className = 'settings-help stability-footnote loom-tabular';
            time.textContent = `診断完了：${new Date().toLocaleTimeString('ja-JP')}（サンプル ${report.metrics.sampleCount}フレーム）· 結果は外部送信されずこの画面にのみ表示されます。`;
            results.append(time);

            completed = true;
            triggerLuminaSweep(cockpit || dialog);
        } catch (error) {
            if (cockpit) cockpit.dataset.state = 'idle';
            setPhase(0);
            setRingProgress(0, '--', 'STOPPED');
            title.textContent = error.name === 'AbortError'
                ? '診断を停止しました。画面を開いたまま、いつでも再計測できます。'
                : '診断を完了できませんでした。ページを再読み込みしてお試しください。';
        } finally {
            controller = null;
            start.disabled = false;
            setStartButtonLabel('もう一度診断する', 'replay');
            if (actingRegion) actingRegion.hidden = true;
            progress.hidden = true;
            dialog.setAttribute('aria-busy', 'false');
            setAgencyState(dialog, completed ? 'settled' : 'observing');
        }
    });
}
