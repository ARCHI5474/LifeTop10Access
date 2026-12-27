/* LifeTop - PDS4 settings panel controls */
import { colorCombos, bgPresets, WALLPAPER_VARIATIONS, fontStyles, userConfig } from "./config.js?v=9.0";
import { applyStyles, renderColorCombos, renderBgPresets, renderBgSelector } from "./styles.js?v=9.0";
import { save } from "./storage.js?v=9.0";
import { updateClock, updateGreeting } from "./clock.js?v=9.0";
import { showToast, animateSlideSwitch } from "./ui-system.js?v=10-access-plus";

let settingsTrigger;
let helpTrigger;

export function toggleHelp() {
    const modal = document.getElementById('help-modal') || document.getElementById('game-modal');
    const overlay = document.getElementById('help-overlay') || document.getElementById('game-overlay');
    if (!modal) return;
    const isOpen = modal.classList.toggle('active');
    modal.inert = !isOpen;
    overlay?.classList.toggle('active', isOpen);
    if (isOpen) {
        helpTrigger = document.activeElement;
        modal.querySelector('button')?.focus();
    } else {
        helpTrigger?.focus();
    }
}

function bindDialogFocusTrap(dialogEl) {
    if (!dialogEl) return;
    dialogEl.addEventListener('keydown', event => {
        if (event.key !== 'Tab') return;
        const controls = [...event.currentTarget.querySelectorAll('button, input, select, textarea, summary, a[href]')]
            .filter(control => !control.disabled && control.getClientRects().length && control.tabIndex >= 0);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first?.focus();
        }
    });
}

function escapeAttr(str) {
    return String(str ?? '').replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
}

function renderFontStyles() {
    const fontsContainer = document.getElementById('font-styles');
    if (!fontsContainer) return;
    const matched = fontStyles.some(f => f.family === userConfig.fontFamily);
    fontsContainer.innerHTML = fontStyles.map((f, idx) => {
        const isActive = matched ? f.family === userConfig.fontFamily : idx === 0;
        const callArg = JSON.stringify(f.family).replace(/"/g, '&quot;');
        return `<button type="button" class="clock-font-card font-btn ${isActive ? 'active' : ''}" aria-pressed="${isActive}" onclick="setFontFamily(${callArg}, this)">
            <span class="clock-font-check" aria-hidden="true"><span class="material-symbols-outlined">check</span></span>
            <span class="clock-font-specimen loom-tabular" style="font-family:${escapeAttr(f.family)}">12:34</span>
            <span class="clock-font-meta">
                <strong>${f.label || f.name}</strong>
                <small>${f.tag || f.name}</small>
            </span>
        </button>`;
    }).join('');
}

function updateClockSettingsPreview() {
    const previewEl = document.getElementById('settings-clock-preview');
    const secPreviewEl = document.getElementById('settings-clock-sec-preview');
    if (!previewEl) return;
    const now = new Date();
    let h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, '0');
    const s = String(now.getSeconds()).padStart(2, '0');
    let suffix = '';
    if (userConfig.clock12h) {
        suffix = h >= 12 ? ' PM' : ' AM';
        h = h % 12 || 12;
    }
    previewEl.textContent = `${String(h).padStart(2, '0')}:${m}${suffix}`;
    const activeFont = fontStyles.find(item => item.family === userConfig.fontFamily);
    previewEl.style.fontFamily = activeFont ? activeFont.family : 'var(--loom-font-display)';
    if (secPreviewEl) {
        secPreviewEl.textContent = s;
        secPreviewEl.hidden = !userConfig.clockShowSec;
    }
}

// ピッカーの初期化
export function initPickers() {
    initSettingsCategories();
    renderColorCombos();
    renderBgPresets();
    renderBgSelector();
    renderFontStyles();
    updateClockSettingsPreview();
    ['settings-panel', 'game-modal', 'help-modal', 'weather-detail-modal', 'bookmark-dialog'].forEach(id => {
        bindDialogFocusTrap(document.getElementById(id));
    });

    const imageUrlInput = document.getElementById('background-image-url');
    const imageUpload = document.getElementById('background-image-upload');
    const applyImageUrl = document.getElementById('background-image-url-apply');
    const clearImage = document.getElementById('background-image-clear');

    if (imageUrlInput && applyImageUrl) {
        const isPresetImage = bgPresets.some(preset => preset.url === userConfig.bgImage);
        imageUrlInput.value = userConfig.bgImage.startsWith('https://') && !isPresetImage ? userConfig.bgImage : '';
        applyImageUrl.onclick = () => setBackgroundImageUrl(imageUrlInput.value);
        imageUrlInput.onkeydown = event => {
            if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) {
                event.preventDefault();
                setBackgroundImageUrl(imageUrlInput.value);
            }
        };
    }
    if (imageUpload) imageUpload.onchange = event => setBackgroundImageFile(event.target.files?.[0]);
    if (clearImage) clearImage.onclick = clearBackgroundImage;
}

function initSettingsCategories() {
    const body = document.querySelector('.settings-body');
    if (!body || body.querySelector('.settings-category-tabs')) return;
    const sections = [...body.querySelectorAll(':scope > .settings-section, :scope > .settings-about')];
    const tabs = document.createElement('div');
    tabs.className = 'settings-category-tabs pasidea-segmented-track';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', '設定カテゴリ');
    const labels = {
        profile: ['プロフィール', 'person'],
        appearance: ['外観', 'contrast'],
        clock: ['時計', 'schedule'],
        advanced: ['詳細', 'settings']
    };
    const panels = Object.keys(labels).map(category => {
        const panel = document.createElement('div');
        panel.id = `settings-category-${category}`;
        panel.className = 'settings-category-panel pasidea-stack';
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', `settings-tab-${category}`);
        sections.forEach(section => {
            if (section.dataset.settingCategory === category) panel.append(section);
        });
        body.append(panel);
        return panel;
    });
    tabs.innerHTML = Object.entries(labels).map(([key, [label, glyph]]) =>
        `<button type="button" id="settings-tab-${key}" class="pasidea-segment quickpanel-tab" role="tab" aria-controls="settings-category-${key}"><span class="material-symbols-outlined" aria-hidden="true">${glyph}</span><span>${label}</span></button>`).join('');
    const buttons = [...tabs.children];
    let prevCategoryIdx = 0;
    const select = index => {
        const changed = !buttons[index].classList.contains('active');
        const dir = index >= prevCategoryIdx ? 1 : -1;
        prevCategoryIdx = index;
        buttons.forEach((button, i) => {
            button.classList.toggle('active', i === index);
            button.setAttribute('aria-selected', String(i === index));
            button.tabIndex = i === index ? 0 : -1;
            panels[i].hidden = i !== index;
            if (i !== index) panels[i].classList.remove('pds4-slide-enter');
        });
        if (changed) {
            body.scrollTop = 0;
            animateSlideSwitch(panels[index], dir);
        }
    };
    buttons.forEach((button, index) => {
        button.addEventListener('click', () => select(index));
        button.addEventListener('keydown', event => {
            let next;
            if (event.key === 'ArrowRight') next = (index + 1) % buttons.length;
            else if (event.key === 'ArrowLeft') next = (index + buttons.length - 1) % buttons.length;
            else if (event.key === 'Home') next = 0;
            else if (event.key === 'End') next = buttons.length - 1;
            else return;
            event.preventDefault();
            select(next);
            buttons[next].focus();
        });
    });
    body.prepend(tabs);
    const noticeArea = document.getElementById('notice-area');
    const releaseNotes = body.querySelector('.settings-release-notes');
    if (noticeArea) body.append(noticeArea);
    if (releaseNotes) body.append(releaseNotes);

    const adaptiveSection = document.createElement('section');
    adaptiveSection.className = 'settings-section loom-weave pasidea-card pasidea-glass pasidea-stack';
    adaptiveSection.innerHTML = `
        <div class="quickpanel-section-head">
            <h3 class="pasidea-heading settings-label"><span class="material-symbols-outlined" aria-hidden="true">wb_sunny</span> テーマ・質感・快適性</h3>
            <p class="pasidea-caption settings-help">PDS5 の明暗テーマ・Liquid Glass 質感・刺激抑制モードを切り替えます</p>
        </div>
        <fieldset class="pasidea-segmented" id="advanced-colorMode">
            <legend class="pasidea-label">テーマ</legend>
            <div class="pasidea-segmented-track">
                <label class="pasidea-segment">
                    <input type="radio" name="colorMode" value="system" onchange="setAdvancedSetting('colorMode',this.value)">
                    <span>自動</span>
                </label>
                <label class="pasidea-segment">
                    <input type="radio" name="colorMode" value="light" onchange="setAdvancedSetting('colorMode',this.value)">
                    <span>ライト</span>
                </label>
                <label class="pasidea-segment">
                    <input type="radio" name="colorMode" value="dark" onchange="setAdvancedSetting('colorMode',this.value)">
                    <span>ダーク</span>
                </label>
            </div>
        </fieldset>

        <fieldset class="pasidea-segmented" id="advanced-surfaceMode">
            <legend class="pasidea-label">サーフェス質感（Surface）</legend>
            <div class="pasidea-segmented-track">
                <label class="pasidea-segment" title="光学的奥行きとエッジ反射を持つ流体ガラス">
                    <input type="radio" name="surfaceMode" value="liquid" onchange="setAdvancedSetting('surfaceMode',this.value)">
                    <span>Liquid Glass</span>
                </label>
                <label class="pasidea-segment" title="Material 3 標準の5段階不透明サーフェス">
                    <input type="radio" name="surfaceMode" value="solid" onchange="setAdvancedSetting('surfaceMode',this.value)">
                    <span>Solid</span>
                </label>
            </div>
        </fieldset>

        <fieldset class="pasidea-choice-group" id="advanced-comfort">
            <legend class="pasidea-label">快適性モード（Comfort）</legend>
            <label class="pasidea-choice-card">
                <input type="radio" name="comfort" value="standard" onchange="setAdvancedSetting('comfort',this.value)">
                <span class="pasidea-choice-content">
                    <strong>Standard（標準）</strong>
                    <span class="pasidea-caption">適度な弾性・Liquid Glass・流光を使用します。</span>
                </span>
            </label>
            <label class="pasidea-choice-card">
                <input type="radio" name="comfort" value="calm" onchange="setAdvancedSetting('comfort',this.value)">
                <span class="pasidea-choice-content">
                    <strong>Calm（刺激抑制）</strong>
                    <span class="pasidea-caption">透過・光沢・動きを抑え、落ち着いた不透明表示にします。</span>
                </span>
            </label>
        </fieldset>
    `;

    const densitySection = document.createElement('section');
    densitySection.className = 'settings-section loom-weave pasidea-card pasidea-stack';
    densitySection.innerHTML = `
        <div class="quickpanel-section-head">
            <h3 class="pasidea-heading settings-label"><span class="material-symbols-outlined" aria-hidden="true">grid_view</span> 表示密度</h3>
            <p class="pasidea-caption settings-help">余白と情報のまとまりを用途に合わせて選べます</p>
        </div>
        <fieldset class="density-selector-grid" id="advanced-density">
            <legend class="pasidea-sr-only">表示密度</legend>
            <label class="loom-density-card" data-density-option="comfortable">
                <input type="radio" name="density" value="comfortable" onchange="setAdvancedSetting('density',this.value)">
                <span class="density-card-check" aria-hidden="true"><span class="material-symbols-outlined">check</span></span>
                <span class="density-diagram" data-diagram="comfortable" aria-hidden="true">
                    <span class="dd-hero"></span>
                    <span class="dd-cols"><span></span><span></span></span>
                </span>
                <span class="density-card-copy">
                    <strong>標準</strong>
                    <small>バランスの良い余白</small>
                </span>
            </label>
            <label class="loom-density-card" data-density-option="spacious">
                <input type="radio" name="density" value="spacious" onchange="setAdvancedSetting('density',this.value)">
                <span class="density-card-check" aria-hidden="true"><span class="material-symbols-outlined">check</span></span>
                <span class="density-diagram" data-diagram="spacious" aria-hidden="true">
                    <span class="dd-hero"></span>
                    <span class="dd-cols"><span></span><span></span></span>
                </span>
                <span class="density-card-copy">
                    <strong>ゆったり</strong>
                    <small>開放的な広い間隔</small>
                </span>
            </label>
            <label class="loom-density-card" data-density-option="compact">
                <input type="radio" name="density" value="compact" onchange="setAdvancedSetting('density',this.value)">
                <span class="density-card-check" aria-hidden="true"><span class="material-symbols-outlined">check</span></span>
                <span class="density-diagram" data-diagram="compact" aria-hidden="true">
                    <span class="dd-hero"></span>
                    <span class="dd-cols"><span></span><span></span></span>
                </span>
                <span class="density-card-copy">
                    <strong>コンパクト</strong>
                    <small>一覧性の高い凝縮配置</small>
                </span>
            </label>
            <label class="loom-density-card" data-density-option="focus">
                <input type="radio" name="density" value="focus" onchange="setAdvancedSetting('density',this.value)">
                <span class="density-card-check" aria-hidden="true"><span class="material-symbols-outlined">check</span></span>
                <span class="density-diagram" data-diagram="focus" aria-hidden="true">
                    <span class="dd-hero"></span>
                    <span class="dd-cols"><span></span><span></span></span>
                </span>
                <span class="density-card-copy">
                    <strong>集中</strong>
                    <small>時計と検索を中心に整理</small>
                </span>
            </label>
        </fieldset>
    `;
    panels[1].prepend(adaptiveSection, densitySection);

    const display = document.createElement('section');
    display.className = 'settings-section loom-weave pasidea-card pasidea-stack';
    display.innerHTML = `
        <div class="quickpanel-section-head">
            <h3 class="pasidea-heading settings-label"><span class="material-symbols-outlined" aria-hidden="true">contrast</span> 文字とアクセシビリティ</h3>
            <p class="pasidea-caption settings-help">文字サイズ・境界線コントラスト・省モーションを調整します</p>
        </div>
        <fieldset class="pasidea-segmented" id="advanced-textSize">
            <legend class="pasidea-label">文字サイズ</legend>
            <div class="pasidea-segmented-track">
                <label class="pasidea-segment">
                    <input type="radio" name="textSize" value="standard" onchange="setAdvancedSetting('textSize',this.value)">
                    <span>標準</span>
                </label>
                <label class="pasidea-segment">
                    <input type="radio" name="textSize" value="large" onchange="setAdvancedSetting('textSize',this.value)">
                    <span>大きめ</span>
                </label>
                <label class="pasidea-segment">
                    <input type="radio" name="textSize" value="larger" onchange="setAdvancedSetting('textSize',this.value)">
                    <span>さらに大きく</span>
                </label>
            </div>
        </fieldset>
        <label class="pasidea-settings-row" for="advanced-highContrast">
            <span class="pasidea-settings-description">
                <strong>コントラストを強める</strong>
                <span class="pasidea-caption">境界線と文字の輪郭を強調します</span>
            </span>
            <input type="checkbox" class="pasidea-switch loom-switch" role="switch" id="advanced-highContrast" onchange="setAdvancedSetting('highContrast',this.checked)">
        </label>
        <label class="pasidea-settings-row" for="advanced-reduceMotion">
            <span class="pasidea-settings-description">
                <strong>動きを減らす</strong>
                <span class="pasidea-caption">物理スプリング・流光・画面遷移の動きを停止します</span>
            </span>
            <input type="checkbox" class="pasidea-switch loom-switch" role="switch" id="advanced-reduceMotion" onchange="setAdvancedSetting('reduceMotion',this.checked)">
        </label>`;
    panels[1].append(display);
    select(0);
}

export function setColorCombo(index) {
    const combo = colorCombos[index];
    if (!combo) return;
    userConfig.colorCombo = combo.id;
    if (!userConfig.bgType || !userConfig.bgType.startsWith('loom-')) {
        userConfig.bgType = combo.bgType;
    }
    userConfig.theme = combo.theme;
    applyStyles();
    save();
    renderColorCombos();
    renderBgPresets();
    renderBgSelector();
    showToast(`カラーコンビ「${combo.name}」を適用しました`);
}

export function setPresetWallpaper(index) {
    const preset = bgPresets[index];
    if (!preset) return;
    if (preset.combo) userConfig.colorCombo = preset.combo;
    userConfig.bgType = preset.bgType;
    userConfig.theme = preset.theme;
    userConfig.bgImage = preset.url;
    applyStyles();
    save();
    renderColorCombos();
    renderBgPresets();
    renderBgSelector();
    const urlInput = document.getElementById('background-image-url');
    const uploadInput = document.getElementById('background-image-upload');
    if (urlInput) urlInput.value = '';
    if (uploadInput) uploadInput.value = '';
    showToast(`壁紙「${preset.name}」を設定しました`);
}

// 設定変更
export function setTheme(c, element) {
    userConfig.theme = c;
    applyStyles();
    save();

    document.querySelectorAll('#theme-colors .color-dot').forEach(el => el.classList.remove('active'));
    if (element) element.classList.add('active');
}

export function setFontFamily(f) {
    userConfig.fontFamily = f;
    applyStyles();
    save();
    renderFontStyles();
    updateClockSettingsPreview();
    const chosen = fontStyles.find(item => item.family === f);
    if (chosen) showToast(`時計フォント「${chosen.label || chosen.name}」を適用しました`);
}

export function saveUsername(val) {
    const nextName = String(val ?? "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 20) || "ゲスト";

    userConfig.username = nextName;
    save();
    updateGreeting();
}

export function toggleClock12h(checked) {
    userConfig.clock12h = checked;
    save();
    updateClock();
    updateClockSettingsPreview();
}

export function toggleClockSec(checked) {
    userConfig.clockShowSec = checked;
    save();

    const secEl = document.getElementById('clock-sec');
    if (secEl) secEl.style.display = checked ? 'block' : 'none';
    updateClock();
    updateClockSettingsPreview();
}

// 背景バリエーションの選択
export function setBg(type) {
    userConfig.bgType = type;
    userConfig.bgImage = '';
    applyStyles();
    save();
    renderBgSelector();
    renderBgPresets();
    const status = document.getElementById('background-image-status');
    const wp = WALLPAPER_VARIATIONS.find(item => item.id === type);
    if (status) {
        delete status.dataset.error;
        status.textContent = wp ? `壁紙「${wp.name}」を適用しています。` : '';
    }
    if (wp) showToast(`壁紙「${wp.name}」を適用しました`);
}

function reportWallpaperError(message) {
    const status = document.getElementById('background-image-status');
    if (status) {
        status.textContent = message;
        status.dataset.error = 'true';
    }
    const urlInput = document.getElementById('background-image-url');
    if (urlInput) urlInput.setAttribute('aria-invalid', 'true');
    showToast(message);
}

function setBackgroundImageUrl(value) {
    const url = value.trim();
    let parsed;
    try { parsed = new URL(url); } catch { parsed = null; }
    if (parsed?.protocol !== 'https:' || !parsed.hostname) {
        reportWallpaperError('HTTPSで始まる画像URLを入力してください。');
        return;
    }
    document.getElementById('background-image-url')?.removeAttribute('aria-invalid');
    commitBackgroundImage(parsed.href);
}

function setBackgroundImageFile(file) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp', 'image/gif'].includes(file.type) || file.size > 2 * 1024 * 1024) {
        reportWallpaperError('PNG、JPEG、WebP、GIF形式の2MB以下の画像を選択してください。');
        return;
    }
    const reader = new FileReader();
    reader.onerror = () => reportWallpaperError('画像を読み込めませんでした。別の画像でお試しください。');
    reader.onload = () => {
        if (typeof reader.result !== 'string' || !reader.result.startsWith(`data:${file.type};base64,`)) {
            reportWallpaperError('画像を読み込めませんでした。別の画像でお試しください。');
            return;
        }
        if (commitBackgroundImage(reader.result)) {
            const urlInput = document.getElementById('background-image-url');
            const uploadInput = document.getElementById('background-image-upload');
            if (urlInput) urlInput.value = '';
            if (uploadInput) uploadInput.value = '';
        }
    };
    reader.readAsDataURL(file);
}

function commitBackgroundImage(image) {
    const previous = userConfig.bgImage;
    userConfig.bgImage = image;
    applyStyles();
    if (!save()) {
        userConfig.bgImage = previous;
        applyStyles();
        return false;
    }
    renderColorCombos();
    renderBgPresets();
    renderBgSelector();
    const status = document.getElementById('background-image-status');
    if (status) {
        delete status.dataset.error;
        status.textContent = image ? '壁紙を設定しました。カードとパネルに透過を適用しています。' : '画像の壁紙を解除しました。';
    }
    showToast(image ? '壁紙を設定しました' : '画像の壁紙を解除しました');
    return true;
}

function clearBackgroundImage() {
    userConfig.bgType = 'canvas-clean';
    if (!commitBackgroundImage('')) return;
    const urlInput = document.getElementById('background-image-url');
    const uploadInput = document.getElementById('background-image-upload');
    urlInput?.removeAttribute('aria-invalid');
    if (urlInput) urlInput.value = '';
    if (uploadInput) uploadInput.value = '';
}

// 設定パネルトグル
export function toggleSettings() {
    const panel = document.getElementById('settings-panel');
    const overlay = document.getElementById('settings-overlay');
    const isOpen = panel.classList.toggle('active');
    panel.inert = !isOpen;
    document.querySelector('[aria-label="Quickパネル"]')?.setAttribute('aria-expanded', String(isOpen));
    overlay?.classList.toggle('active', isOpen);
    if (isOpen) {
        settingsTrigger = document.activeElement;
        panel.querySelector('button')?.focus({ preventScroll: true });
    } else {
        settingsTrigger?.focus({ preventScroll: true });
    }
}
