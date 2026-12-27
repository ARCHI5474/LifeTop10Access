/* ==========================================================================
   LifeTop — PDS5 Capsule Bottom Dock & 5-View Navigation Controller
   Views: home (ホーム) | schedule (予定) | memo (メモ) | clock (時計) | games (ゲーム)
   ========================================================================== */
import { animateSlideSwitch, runViewTransition } from './ui-system.js?v=10-access-plus';
import { suspendGames } from './games.js?v=10-access-plus';
import { userConfig } from './config.js?v=9.0';

export const APP_VIEWS = Object.freeze(['home', 'schedule', 'memo', 'clock', 'games']);

const HASH_TO_VIEW = Object.freeze({
    '#home': 'home',
    '#schedule': 'schedule',
    '#calendar': 'schedule',
    '#todo': 'schedule',
    '#tasks': 'schedule',
    '#memo': 'memo',
    '#keep': 'memo',
    '#notes': 'memo',
    '#clock': 'clock',
    '#timer': 'clock',
    '#stopwatch': 'clock',
    '#games': 'games',
    '#gamebox': 'games'
});

let currentView = 'home';

export function getActiveAppView() {
    return currentView;
}

export function updateDockBadges() {
    if (typeof document === 'undefined') return;
    // Schedule badge: incomplete tasks count
    const scheduleBadge = document.getElementById('dock-badge-schedule');
    if (scheduleBadge) {
        const activeTodos = (userConfig.todoList || []).filter(t => !t.completed).length;
        if (activeTodos > 0) {
            scheduleBadge.textContent = activeTodos > 99 ? '99+' : String(activeTodos);
            scheduleBadge.hidden = false;
        } else {
            scheduleBadge.hidden = true;
        }
    }

    // Memo badge: active pinned/unarchived notes count
    const memoBadge = document.getElementById('dock-badge-memo');
    if (memoBadge) {
        const activeNotes = (userConfig.keepNotes || []).filter(n => !n.trashed && !n.archived).length;
        if (activeNotes > 0) {
            memoBadge.textContent = activeNotes > 99 ? '99+' : String(activeNotes);
            memoBadge.hidden = false;
        } else {
            memoBadge.hidden = true;
        }
    }
}

export function switchAppView(viewId, options = {}) {
    if (!APP_VIEWS.includes(viewId)) viewId = 'home';
    if (typeof document === 'undefined') {
        currentView = viewId;
        return;
    }

    const prevView = currentView;
    const prevIdx = APP_VIEWS.indexOf(prevView);
    const nextIdx = APP_VIEWS.indexOf(viewId);
    const changed = prevView !== viewId;

    if (prevView === 'games' && viewId !== 'games') {
        suspendGames();
    }

    currentView = viewId;

    const applyDom = () => {
        document.body.dataset.activeView = viewId;

        for (const id of APP_VIEWS) {
            const section = document.getElementById(`view-${id}`);
            if (!section) continue;
            const isActive = id === viewId;
            section.hidden = !isActive;
            section.classList.toggle('is-active-view', isActive);
            if (isActive && changed && options.animate !== false) {
                animateSlideSwitch(section, nextIdx >= prevIdx ? 1 : -1);
            }
        }

        document.querySelectorAll('[data-nav-target]').forEach(btn => {
            const isTarget = btn.dataset.navTarget === viewId;
            if (isTarget) {
                btn.setAttribute('aria-current', 'page');
                btn.classList.add('is-active');
            } else {
                btn.removeAttribute('aria-current');
                btn.classList.remove('is-active');
            }
        });

        if (changed && typeof window !== 'undefined') {
            window.scrollTo?.({ top: 0, behavior: 'auto' });
            if (options.updateHash !== false) {
                try {
                    const targetHash = viewId === 'home' ? '#home' : `#${viewId}`;
                    if (window.location.hash !== targetHash) {
                        window.history?.replaceState?.(null, '', targetHash);
                    }
                } catch {}
            }
        }

        document.dispatchEvent(new CustomEvent('lifetop:view-changed', {
            detail: { view: viewId, previousView: prevView, options }
        }));

        if (options.focusId) {
            const focusTarget = document.getElementById(options.focusId);
            focusTarget?.focus?.({ preventScroll: false });
        }
    };

    if (changed && options.animate !== false && options.transition !== false) {
        runViewTransition(applyDom);
    } else {
        applyDom();
    }
}

export function initAppNavigation() {
    if (typeof document === 'undefined') return;

    const dock = document.getElementById('lifetop-capsule-dock');
    if (dock) {
        const buttons = [...dock.querySelectorAll('[data-nav-target]')];
        buttons.forEach((btn, idx) => {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                switchAppView(btn.dataset.navTarget);
            });
            btn.addEventListener('keydown', (e) => {
                let targetIdx = -1;
                if (e.key === 'ArrowRight') targetIdx = (idx + 1) % buttons.length;
                else if (e.key === 'ArrowLeft') targetIdx = (idx - 1 + buttons.length) % buttons.length;
                else if (e.key === 'Home') targetIdx = 0;
                else if (e.key === 'End') targetIdx = buttons.length - 1;
                if (targetIdx >= 0) {
                    e.preventDefault();
                    const nextBtn = buttons[targetIdx];
                    nextBtn?.focus();
                    switchAppView(nextBtn.dataset.navTarget);
                }
            });
        });
    }

    // Determine initial view from location.hash
    const initialHash = (typeof window !== 'undefined' && window.location?.hash || '').toLowerCase();
    const initialView = HASH_TO_VIEW[initialHash] || 'home';
    switchAppView(initialView, { animate: false, transition: false, updateHash: false });

    window.addEventListener?.('hashchange', () => {
        const nextHash = (window.location?.hash || '').toLowerCase();
        if (HASH_TO_VIEW[nextHash] && HASH_TO_VIEW[nextHash] !== currentView) {
            switchAppView(HASH_TO_VIEW[nextHash], { updateHash: false });
        }
    });

    document.addEventListener('lifetop:tasks-rendered', updateDockBadges);
    document.addEventListener('lifetop:notes-rendered', updateDockBadges);
    updateDockBadges();
}
