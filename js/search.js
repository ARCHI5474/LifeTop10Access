/* LifeTop - search input controls (search suggestions removed) */

export function initSearchSuggestions() {
    const input = document.getElementById('search-input');
    const legacyList = document.getElementById('search-suggestions');
    const form = document.getElementById('search-form');
    const clearBtn = document.getElementById('search-clear-btn');

    if (legacyList) {
        legacyList.replaceChildren?.();
        legacyList.classList?.remove?.('active');
        legacyList.hidden = true;
    }
    if (!input || !form) return;

    input.removeAttribute?.('aria-expanded');
    input.removeAttribute?.('aria-activedescendant');
    input.removeAttribute?.('aria-controls');

    form.action = 'https://www.google.com/search';
    input.placeholder = 'Googleで検索';
    form.querySelector('.search-button')?.setAttribute('aria-label', 'Googleで検索');

    const syncClearButton = () => {
        if (clearBtn) clearBtn.hidden = input.value.length === 0;
    };
    syncClearButton();

    clearBtn?.addEventListener('click', () => {
        input.value = '';
        syncClearButton();
        input.focus();
    });

    document.addEventListener('keydown', event => {
        if (event.key !== '/' || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
        if (document.querySelector('.settings-panel.active, .help-modal.active, .weather-modal.active, #bookmark-dialog.active, #game-modal.active')) return;
        event.preventDefault();
        input.focus();
    });

    const ensureVisibleOnMobile = () => {
        if (typeof window !== 'undefined' && window.matchMedia?.('(max-width: 760px), (pointer: coarse)')?.matches) {
            const container = input.closest('.search-container');
            window.setTimeout(() => {
                const rect = container?.getBoundingClientRect?.();
                if (rect && rect.top > 110) {
                    container.scrollIntoView?.({ block: 'start', behavior: 'auto' });
                }
            }, 120);
        }
    };

    input.addEventListener('input', syncClearButton);
    input.addEventListener('focus', ensureVisibleOnMobile);

    form.addEventListener('submit', event => {
        if (!input.value.trim()) event.preventDefault();
    });
}
