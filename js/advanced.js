import { userConfig, resolveComfortMode } from './config.js?v=9.0';
import { save } from './storage.js?v=9.0';
import { updateClock } from './clock.js?v=9.0';
import { applyUISystemPreferences, showToast } from './ui-system.js?v=10-access-plus';

const engines = {
    google: ['Google', 'https://www.google.com/search', 'q'],
    bing: ['Bing', 'https://www.bing.com/search', 'q'],
    duckduckgo: ['DuckDuckGo', 'https://duckduckgo.com/', 'q'],
    yahoo: ['Yahoo! JAPAN', 'https://search.yahoo.co.jp/search', 'p']
};
const defaults = {
    clockShowSec: false,
    reduceMotion: false,
    motionMode: 'standard',
    surfaceMode: 'liquid',
    searchShape: 'pill',
    searchEngine: 'google',
    textSize: 'standard',
    highContrast: false,
    compactLayout: false,
    density: 'comfortable',
    comfort: 'standard',
    colorMode: 'system',
    showNews: true
};

export function applyAdvancedSettings() {
    const root = document.documentElement;
    userConfig.searchShape = 'pill';
    root.style.setProperty('--search-radius', 'var(--loom-radius-full)');
    root.dataset.textSize = userConfig.textSize;
    root.classList.toggle('high-contrast', userConfig.highContrast);
    root.classList.toggle('compact-layout', userConfig.density === 'compact' || userConfig.compactLayout);
    applyUISystemPreferences(userConfig);

    for (const [key, selector] of [['showNews', '.news-card']]) {
        const card = document.querySelector(selector);
        if (card) card.hidden = !userConfig[key];
    }
    for (const key of ['textSize', 'highContrast', 'compactLayout', 'showNews', 'syncTiming', 'density']) {
        const control = document.getElementById('advanced-' + key);
        if (control) {
            if (control.type === 'checkbox') control.checked = Boolean(userConfig[key]);
            else control.value = userConfig[key];
        }
    }
    for (const key of ['reduceMotion', 'searchEngine', 'colorMode', 'surfaceMode', 'comfort', 'density', 'textSize', 'motionMode']) {
        const control = document.getElementById('advanced-' + key);
        if (!control) continue;
        const currentValue = key === 'comfort'
            ? resolveComfortMode(userConfig.comfort)
            : key === 'surfaceMode'
                ? (userConfig.surfaceMode === 'solid' ? 'solid' : 'liquid')
                : userConfig[key];
        if (control.type === 'checkbox') {
            control.checked = Boolean(currentValue);
        } else if (control.tagName === 'SELECT') {
            control.value = currentValue;
        } else {
            control.querySelectorAll('input[type="radio"]').forEach(option => {
                option.checked = option.value === currentValue;
            });
        }
    }
    const seconds = document.getElementById('clock-show-sec-toggle');
    if (seconds) seconds.checked = userConfig.clockShowSec;
    const secondsDisplay = document.getElementById('clock-sec');
    if (secondsDisplay) secondsDisplay.style.display = userConfig.clockShowSec ? 'block' : 'none';
    const [name, url, param] = engines[userConfig.searchEngine] || engines.google;
    const form = document.getElementById('search-form');
    const input = document.getElementById('search-input');
    if (form && input) {
        form.action = url;
        input.name = param;
        input.placeholder = name + 'で検索';
        form.querySelector('.search-button')?.setAttribute('aria-label', name + 'で検索');
    }
}

export function setAdvancedSetting(key, value) {
    if (key === 'syncTiming') {
        if (!['every3', 'everyVisit', 'live', 'manual'].includes(value)) return;
    } else if (key === 'textSize') {
        if (!['standard', 'large', 'larger'].includes(value)) return;
    } else if (key === 'searchShape') {
        value = 'pill';
    } else if (key === 'searchEngine') {
        if (!Object.hasOwn(engines, value)) return;
    } else if (key === 'colorMode') {
        if (!['system', 'light', 'dark'].includes(value)) return;
    } else if (key === 'surfaceMode') {
        if (!['liquid', 'solid'].includes(value)) return;
    } else if (key === 'density') {
        if (!['comfortable', 'spacious', 'compact', 'focus'].includes(value)) return;
        userConfig.compactLayout = value === 'compact';
    } else if (key === 'comfort') {
        if (!['standard', 'calm', 'flow', 'focus', 'quiet'].includes(value)) return;
        value = resolveComfortMode(value);
    } else if (key === 'motionMode') {
        if (!['standard', 'reduced', 'expressive'].includes(value)) return;
        userConfig.reduceMotion = value === 'reduced';
    } else if (['reduceMotion', 'highContrast', 'compactLayout', 'showNews'].includes(key)) {
        value = Boolean(value);
        if (key === 'reduceMotion') userConfig.motionMode = value ? 'reduced' : 'standard';
        if (key === 'compactLayout') userConfig.density = value ? 'compact' : 'comfortable';
    } else return;
    userConfig[key] = value;
    applyAdvancedSettings();
    save();
}

export function resetAdvancedSettings() {
    Object.assign(userConfig, defaults);
    applyAdvancedSettings();
    updateClock();
    if (save()) {
        const msg = '表示・検索・快適性設定を初期値に戻しました。';
        const statusEl = document.getElementById('advanced-reset-status');
        if (statusEl) statusEl.textContent = msg;
        showToast(msg);
    }
}
