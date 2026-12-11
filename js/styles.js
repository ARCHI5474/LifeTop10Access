/* LifeTop - PDS4 visual style application */
import { bgGradients, colorCombos, bgPresets, userConfig } from "./config.js?v=9.0";
import { applyUISystemPreferences } from "./ui-system.js?v=10-access-plus";

export function applyStyles() {
    const root = document.documentElement;
    applyUISystemPreferences(userConfig);

    root.style.setProperty('--p', 'var(--pasidea-primary)');
    root.style.setProperty('--p-strong', 'var(--pasidea-primary)');
    root.style.setProperty('--p-deep', 'var(--pasidea-primary-container)');
    root.style.setProperty('--p-soft', 'var(--pasidea-primary-container)');
    root.style.setProperty('--p-glow', 'var(--pasidea-lumina-aura)');
    root.style.setProperty('--glass-border', 'var(--pasidea-outline-variant)');
    root.style.setProperty('--clock-f', userConfig.fontFamily);

    const hasBgImage = Boolean(userConfig.bgImage);
    const background = hasBgImage
        ? `url("${userConfig.bgImage.replace(/["\\]/g, '\\$&')}") center / cover no-repeat, var(--pasidea-surface)`
        : 'var(--pasidea-surface)';
    root.style.setProperty('--bg-gradient', background);
    root.style.setProperty('--bg-size', 'cover');
    document.getElementById('bg-overlay')?.classList.toggle('has-background-image', hasBgImage);
    document.body?.classList?.toggle('has-background-image', hasBgImage);
}

export function hexToRgb(hex) {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
    } : null;
}

export function renderBgSelector() {
    const container = document.getElementById('bg-selector-grid');
    if (!container) return;

    container.innerHTML = Object.keys(bgGradients).map(key => {
        const activeClass = (!userConfig.bgImage && userConfig.bgType === key) ? 'active' : '';
        return `<button type="button" class="bg-option ${activeClass}" aria-pressed="${Boolean(activeClass)}" onclick="setBg('${key}', this)"></button>`;
    }).join('');
}

export function renderColorCombos() {
    const container = document.getElementById('color-combos');
    if (!container) return;

    const currentCombo = userConfig.colorCombo || 'blue-breeze';
    container.className = 'pasidea-choice-group color-combo-grid';
    container.innerHTML = colorCombos.map((combo, index) => {
        const isActive = currentCombo === combo.id;
        return `<label class="pasidea-choice-card pds4-combo-card ${isActive ? 'active' : ''}" data-combo-id="${combo.id}">
            <input type="radio" name="pds4-color-combo" value="${combo.id}" ${isActive ? 'checked' : ''} onchange="setColorCombo(${index}, this)">
            <span class="pds4-combo-swatch" data-combo-preview="${combo.id}" aria-hidden="true">
                <span class="pds4-combo-swatch-dot"></span>
            </span>
            <span class="pasidea-choice-content">
                <strong>${combo.name}${combo.id === 'blue-breeze' ? '（既定）' : ''}</strong>
                <span class="pasidea-caption">${combo.desc}</span>
            </span>
            <span class="pds4-choice-indicator" aria-hidden="true">${isActive ? '<span class="material-symbols-outlined">check</span>' : ''}</span>
        </label>`;
    }).join('');
}

export function renderBgPresets() {
    const container = document.getElementById('bg-presets');
    if (!container) return;

    container.innerHTML = bgPresets.map((preset, index) => {
        const isActive = userConfig.bgImage === preset.url;
        const activeClass = isActive ? 'active' : '';
        return `<button type="button" class="bg-preset-card ${activeClass}" aria-pressed="${isActive}" onclick="setPresetWallpaper(${index}, this)">
            <span class="bg-preset-thumb" style="background-image:url('${preset.thumb}');">
                <span class="bg-preset-accent" data-combo-preview="${preset.combo || 'blue-breeze'}" aria-hidden="true"></span>
                <span class="bg-preset-check material-symbols-outlined" aria-hidden="true">check</span>
            </span>
            <span class="bg-preset-name">${preset.name}</span>
        </button>`;
    }).join('');

    const clearBtn = document.getElementById('background-image-clear');
    if (clearBtn) {
        clearBtn.disabled = !userConfig.bgImage;
    }
}
