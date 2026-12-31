/* LifeTop - Pasidea Loom 1.0 visual style, color combos & wallpaper variations */
import { WALLPAPER_VARIATIONS, colorCombos, bgPresets, userConfig } from "./config.js?v=9.0";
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
    const matchedWp = !hasBgImage
        ? WALLPAPER_VARIATIONS.find(item => item.id === userConfig.bgType)
        : null;
    const background = hasBgImage
        ? `url("${userConfig.bgImage.replace(/["\\]/g, '\\$&')}") center / cover no-repeat, var(--loom-canvas)`
        : (matchedWp ? matchedWp.token : 'var(--loom-wp-clean)');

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

    const activeType = !userConfig.bgImage
        ? (WALLPAPER_VARIATIONS.some(w => w.id === userConfig.bgType) ? userConfig.bgType : 'canvas-clean')
        : '';

    container.innerHTML = WALLPAPER_VARIATIONS.map(wp => {
        const isActive = activeType === wp.id;
        return `<button type="button" class="pss-choice-card wallpaper-card bg-option ${isActive ? 'active' : ''}" data-wallpaper-id="${wp.id}" aria-pressed="${isActive}" onclick="setBg('${wp.id}', this)">
            <span class="wallpaper-thumb" style="--wp-preview:${wp.token}" aria-hidden="true">
                <span class="wallpaper-check"><span class="material-symbols-outlined">check</span></span>
            </span>
            <span class="wallpaper-meta">
                <strong>${wp.name}</strong>
                <small>${wp.tag}</small>
            </span>
        </button>`;
    }).join('');

    const clearBtn = document.getElementById('background-image-clear');
    if (clearBtn) {
        clearBtn.disabled = !userConfig.bgImage && activeType === 'canvas-clean';
    }
}

export function renderColorCombos() {
    const container = document.getElementById('color-combos');
    if (!container) return;

    const currentCombo = colorCombos.some(c => c.id === userConfig.colorCombo)
        ? userConfig.colorCombo
        : colorCombos[0].id;
    container.className = 'pasidea-choice-group color-combo-grid';
    container.innerHTML = colorCombos.map((combo, index) => {
        const isActive = currentCombo === combo.id;
        return `<label class="pss-choice-card pasidea-choice-card pds4-combo-card pds5-combo-card ${isActive ? 'active' : ''}" aria-checked="${isActive}" data-combo-id="${combo.id}" data-seed-id="${combo.seed}">
            <input type="radio" name="pds5-color-combo" value="${combo.id}" ${isActive ? 'checked' : ''} onchange="setColorCombo(${index}, this)">
            <span class="pds4-combo-swatch pds5-combo-swatch" data-combo-preview="${combo.id}" aria-hidden="true">
                <span class="pds4-combo-swatch-dot pds5-combo-swatch-dot"></span>
            </span>
            <span class="pasidea-choice-content">
                <strong>${combo.name}${index === 0 ? '（既定）' : ''}</strong>
                <span class="pasidea-caption">${combo.desc}</span>
            </span>
            <span class="pds4-choice-indicator" aria-hidden="true">${isActive ? '<span class="material-symbols-outlined">check</span>' : ''}</span>
        </label>`;
    }).join('');
}

export function renderBgPresets() {
    const container = document.getElementById('bg-presets');
    if (container) {
        container.innerHTML = bgPresets.map((preset, index) => {
            const isActive = userConfig.bgImage === preset.url;
            const activeClass = isActive ? 'active' : '';
            return `<button type="button" class="bg-preset-card ${activeClass}" aria-pressed="${isActive}" onclick="setPresetWallpaper(${index}, this)">
                <span class="bg-preset-thumb" style="background-image:url('${preset.thumb}');">
                    <span class="bg-preset-accent" data-combo-preview="${preset.combo || 'cobalt-silk'}" aria-hidden="true"></span>
                    <span class="bg-preset-check material-symbols-outlined" aria-hidden="true">check</span>
                </span>
                <span class="bg-preset-name">${preset.name}</span>
            </button>`;
        }).join('');
    }

    const clearBtn = document.getElementById('background-image-clear');
    if (clearBtn) {
        const isDefault = !userConfig.bgImage && (!userConfig.bgType || userConfig.bgType === 'canvas-clean');
        clearBtn.disabled = isDefault;
    }
}
