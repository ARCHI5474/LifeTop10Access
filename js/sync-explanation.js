import {userConfig} from './config.js?v=9.0';
import {normalizeSyncTiming} from './sync-timing.js?v=9.0';

export function initSyncExplanation() {
    const dialog = document.getElementById('sync-explanation');
    const trigger = document.getElementById('sync-explanation-open');
    const closeBtn = document.getElementById('sync-explanation-close');
    if (!dialog || !trigger || !closeBtn) return;
    trigger.addEventListener('click', () => {
        const labels = {every3:'アクセス3回に1回（標準）',everyVisit:'アクセスするたび',live:'リアルタイム',manual:'手動のみ'};
        const modeEl = document.getElementById('sync-explanation-mode');
        if (modeEl) modeEl.textContent = `現在の設定：${labels[normalizeSyncTiming(userConfig.syncTiming)]}`;
        dialog.showModal();
    });
    const close = () => { dialog.close(); trigger.focus({preventScroll:true}); };
    closeBtn.addEventListener('click', close);
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('keydown', event => { if (event.key === 'Escape') event.stopPropagation(); });
}
