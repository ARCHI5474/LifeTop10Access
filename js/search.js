/* LifeTop - local search input & offline suggestions (external suggest APIs disabled) */
let activeIndex = -1;
let suggestions = [];
let lastRenderedSignature = '';

const DEFAULT_QUICK_SUGGESTIONS = [
    'Google 翻訳',
    '乗換案内',
    '地図',
    '辞書',
    '電卓',
    '周辺のカフェ'
];

function buildLocalSuggestions(query) {
    const trimmed = String(query || '').trim();
    if (!trimmed) return [];
    const lower = trimmed.toLowerCase();
    const seen = new Set([lower]);
    const results = [trimmed];
    for (const item of DEFAULT_QUICK_SUGGESTIONS) {
        const clean = item.trim();
        const itemLower = clean.toLowerCase();
        if (itemLower.includes(lower) && !seen.has(itemLower)) {
            seen.add(itemLower);
            results.push(clean);
        }
        if (results.length >= 6) break;
    }
    return results;
}

export function initSearchSuggestions() {
    const input = document.getElementById('search-input');
    const list = document.getElementById('search-suggestions');
    const form = document.getElementById('search-form');
    const clearBtn = document.getElementById('search-clear-btn');
    if (!input || !list || !form) return;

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
        clearSuggestions(input, list);
        input.focus();
    });

    document.addEventListener('keydown', event => {
        if (event.key !== '/' || event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.target.closest('input, textarea, select, [contenteditable="true"]')) return;
        if (document.querySelector('.settings-panel.active, .help-modal.active, .weather-modal.active, #bookmark-dialog.active, #game-modal.active')) return;
        event.preventDefault();
        input.focus();
    });

    const updateSuggestions = (event) => {
        syncClearButton();
        const rawVal = input.value || '';
        const composingData = typeof event?.data === 'string' ? event.data : '';
        const query = (rawVal || composingData).trim();

        if (!query) {
            if (document.activeElement === input) {
                suggestions = DEFAULT_QUICK_SUGGESTIONS;
                renderSuggestions(input, list);
            } else {
                clearSuggestions(input, list);
            }
            return;
        }

        suggestions = buildLocalSuggestions(query);
        renderSuggestions(input, list);
    };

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

    input.addEventListener('input', event => updateSuggestions(event));
    input.addEventListener('compositionupdate', event => updateSuggestions(event));
    input.addEventListener('compositionend', event => updateSuggestions(event));
    input.addEventListener('keyup', event => {
        if (!['ArrowDown', 'ArrowUp', 'Enter', 'Escape'].includes(event.key)) {
            updateSuggestions(event);
        }
    });
    input.addEventListener('focus', () => {
        ensureVisibleOnMobile();
        updateSuggestions();
    });

    input.addEventListener('keydown', event => handleKeyboard(event, input, list));
    input.addEventListener('blur', () => window.setTimeout(() => {
        if (!input.closest('.search-container')?.contains(document.activeElement)) {
            clearSuggestions(input, list);
        }
    }, 180));

    let pointerStartPos = null;
    document.addEventListener('pointerdown', event => {
        pointerStartPos = { x: event.clientX, y: event.clientY, target: event.target };
    }, { passive: true });

    document.addEventListener('pointerup', event => {
        if (!pointerStartPos) return;
        const dx = Math.abs(event.clientX - pointerStartPos.x);
        const dy = Math.abs(event.clientY - pointerStartPos.y);
        const startTarget = pointerStartPos.target;
        pointerStartPos = null;
        if (dx < 10 && dy < 10 && !startTarget?.closest?.('.search-container') && !event.target?.closest?.('.search-container')) {
            clearSuggestions(input, list);
        }
    }, { passive: true });

    form.addEventListener('submit', event => {
        if (!input.value.trim()) event.preventDefault();
        else clearSuggestions(input, list);
    });
}

function renderSuggestions(input, list) {
    const signature = suggestions.join('\u0000');
    if (signature === lastRenderedSignature && list.classList.contains('active') === (suggestions.length > 0)) {
        return;
    }
    lastRenderedSignature = signature;
    activeIndex = -1;
    input.removeAttribute('aria-activedescendant');
    list.replaceChildren(...suggestions.map((suggestion, index) => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'search-suggestion';
        item.id = `search-suggestion-${index}`;
        item.role = 'option';
        item.tabIndex = -1;
        item.setAttribute('aria-selected', 'false');
        item.textContent = suggestion;
        item.addEventListener('pointerdown', event => {
            if (event.pointerType === 'mouse') event.preventDefault();
        });
        item.addEventListener('click', () => {
            input.value = suggestion;
            clearSuggestions(input, list);
            input.form.requestSubmit();
        });
        return item;
    }));
    list.classList.toggle('active', suggestions.length > 0);
    input.setAttribute('aria-expanded', String(suggestions.length > 0));
}

function handleKeyboard(event, input, list) {
    if (event.isComposing || event.keyCode === 229) return;
    if (!suggestions.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        activeIndex = event.key === 'ArrowDown'
            ? (activeIndex + 1) % suggestions.length
            : (activeIndex < 0 ? suggestions.length - 1 : (activeIndex - 1 + suggestions.length) % suggestions.length);
        updateActiveSuggestion(input, list);
    } else if (event.key === 'Escape') {
        clearSuggestions(input, list);
    } else if (event.key === 'Enter' && activeIndex >= 0) {
        event.preventDefault();
        input.value = suggestions[activeIndex];
        clearSuggestions(input, list);
        input.form?.requestSubmit();
    }
}

function updateActiveSuggestion(input, list) {
    list.querySelectorAll('.search-suggestion').forEach((item, index) => {
        item.classList.toggle('active', index === activeIndex);
        item.setAttribute('aria-selected', String(index === activeIndex));
    });
    input.setAttribute('aria-activedescendant', `search-suggestion-${activeIndex}`);
    list.querySelector('.search-suggestion.active')?.scrollIntoView({ block: 'nearest' });
}

function clearSuggestions(input, list) {
    suggestions = [];
    lastRenderedSignature = '';
    activeIndex = -1;
    list.replaceChildren();
    list.classList.remove('active');
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
}
