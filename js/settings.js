/* LifeTop - PDS4 settings panel controls */
import { colorCombos, bgPresets, fontStyles, userConfig } from "./config.js?v=9.0";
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
    document.body.style.overflow = isOpen ? 'hidden' : '';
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

// ピッカーの初期化
export function initPickers() {
    initSettingsCategories();
    renderColorCombos();
    renderBgPresets();
    ['settings-panel', 'game-modal', 'help-modal', 'weather-detail-modal', 'bookmark-dialog'].forEach(id => {
        bindDialogFocusTrap(document.getElementById(id));
    });

    const fontsContainer = document.getElementById('font-styles');
    if (fontsContainer) {
        fontsContainer.innerHTML = fontStyles.map(f => {
            const activeClass = (f.family === userConfig.fontFamily) ? 'active' : '';
            return `<button type="button" class="pasidea-button pasidea-button-outline font-btn ${activeClass}" aria-pressed="${f.family === userConfig.fontFamily}" style="font-family:${f.family}" onclick="setFontFamily(${JSON.stringify(f.family).replace(/"/g, '&quot;')}, this)"><span class="pasidea-button-face">${f.name}</span></button>`;
        }).join('');
    }

    const imageUrlInput = document.getElementById('background-image-url');
    const imageUpload = document.getElementById('background-image-upload');
    const applyImageUrl = document.getElementById('background-image-url-apply');
    const clearImage = document.getElementById('background-image-clear');
    if (!imageUrlInput || !imageUpload || !applyImageUrl || !clearImage) return;

    const isPresetImage = bgPresets.some(preset => preset.url === userConfig.bgImage);
    imageUrlInput.value = userConfig.bgImage.startsWith('https://') && !isPresetImage ? userConfig.bgImage : '';
    applyImageUrl.onclick = () => setBackgroundImageUrl(imageUrlInput.value);
    imageUrlInput.onkeydown = event => {
        if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) {
            event.preventDefault();
            setBackgroundImageUrl(imageUrlInput.value);
        }
    };
    imageUpload.onchange = event => setBackgroundImageFile(event.target.files?.[0]);
    clearImage.onclick = clearBackgroundImage;
}

function initSettingsCategories() {
    const body = document.querySelector('.settings-body');
    if (!body || body.querySelector('.settings-category-tabs')) return;
    const sections = [...body.querySelectorAll(':scope > .settings-section, :scope > .settings-about')];
    const tabs = document.createElement('div');
    tabs.className = 'settings-category-tabs pasidea-segmented-track';
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', '設定カテゴリ');
    const labels = { profile: 'プロフィール', appearance: '外観', clock: '時計', advanced: '詳細' };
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
    tabs.innerHTML = Object.entries(labels).map(([key, label]) =>
        `<button type="button" id="settings-tab-${key}" class="pasidea-segment" role="tab" aria-controls="settings-category-${key}">${label}</button>`).join('');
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
    body.insertBefore(tabs, panels[0]);

    const adaptiveSection = document.createElement('section');
    adaptiveSection.className = 'settings-section pasidea-card pasidea-stack';
    adaptiveSection.innerHTML = `
        <h3 class="pasidea-heading settings-label">テーマとレイアウト</h3>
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

        <fieldset class="pasidea-segmented" id="advanced-comfort">
            <legend class="pasidea-label">視覚効果</legend>
            <div class="pasidea-segmented-track">
                <label class="pasidea-segment">
                    <input type="radio" name="comfort" value="standard" onchange="setAdvancedSetting('comfort',this.value)">
                    <span>標準</span>
                </label>
                <label class="pasidea-segment">
                    <input type="radio" name="comfort" value="calm" onchange="setAdvancedSetting('comfort',this.value)">
                    <span>控えめ</span>
                </label>
            </div>
        </fieldset>

        <div class="pasidea-field">
            <label class="pasidea-label" for="advanced-density">情報密度</label>
            <select id="advanced-density" class="pasidea-select settings-input" onchange="setAdvancedSetting('density',this.value)">
                <option value="comfortable">標準</option>
                <option value="spacious">ゆったり</option>
                <option value="compact">コンパクト</option>
                <option value="focus">集中（時計・検索中心）</option>
            </select>
        </div>
    `;
    panels[1].prepend(adaptiveSection);

    const display = document.createElement('section');
    display.className = 'settings-section pasidea-card pasidea-stack';
    display.innerHTML = `<h3 class="pasidea-heading settings-label">表示</h3>
        <div class="pasidea-field">
            <label class="pasidea-label" for="advanced-textSize">文字サイズ</label>
            <select id="advanced-textSize" class="pasidea-select settings-input" onchange="setAdvancedSetting('textSize',this.value)">
                <option value="standard">標準</option>
                <option value="large">大きめ</option>
                <option value="larger">さらに大きく</option>
            </select>
        </div>
        ${[
            ['highContrast', 'コントラストを強める', '境界線と文字を強調'],
            ['showNews', 'Quickニュースを表示', 'ホームにニュースを表示']
        ].map(([key, label, caption]) => `
            <label class="pasidea-settings-row" for="advanced-${key}">
                <span class="pasidea-settings-description">
                    <strong>${label}</strong>
                    <span class="pasidea-caption">${caption}</span>
                </span>
                <input type="checkbox" class="pasidea-switch" role="switch" id="advanced-${key}" onchange="setAdvancedSetting('${key}',this.checked)">
            </label>
        `).join('')}`;
    panels[1].append(display);
    select(0);
}

export function setColorCombo(index) {
    const combo = colorCombos[index];
    if (!combo) return;
    userConfig.colorCombo = combo.id;
    userConfig.bgType = combo.bgType;
    userConfig.theme = combo.theme;
    userConfig.bgImage = '';
    applyStyles();
    save();
    renderColorCombos();
    renderBgPresets();
    const urlInput = document.getElementById('background-image-url');
    const uploadInput = document.getElementById('background-image-upload');
    if (urlInput) urlInput.value = '';
    if (uploadInput) uploadInput.value = '';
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

export function setFontFamily(f, element) {
    userConfig.fontFamily = f;
    applyStyles();
    save();

    document.querySelectorAll('#font-styles .font-btn').forEach(el => {
        const active = el === element;
        el.classList.toggle('active', active);
        el.setAttribute('aria-pressed', String(active));
    });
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
}

export function toggleClockSec(checked) {
    userConfig.clockShowSec = checked;
    save();

    const secEl = document.getElementById('clock-sec');
    if (secEl) secEl.style.display = checked ? 'block' : 'none';
    updateClock();
}

// 背景の選択
export function setBg(type, element) {
    userConfig.bgType = type;
    userConfig.bgImage = '';
    applyStyles();
    save();

    document.querySelectorAll('.bg-option').forEach(el => el.classList.remove('active'));
    if (element) {
        element.classList.add('active');
    } else {
        renderBgSelector();
    }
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
            document.getElementById('background-image-url').value = '';
            document.getElementById('background-image-upload').value = '';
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
    if (!commitBackgroundImage('')) return;
    document.getElementById('background-image-url')?.removeAttribute('aria-invalid');
    document.getElementById('background-image-url').value = '';
    document.getElementById('background-image-upload').value = '';
}

// 設定パネルトグル
export function toggleSettings() {
    const panel = document.getElementById('settings-panel');
    const overlay = document.getElementById('settings-overlay');
    const isOpen = panel.classList.toggle('active');
    panel.inert = !isOpen;
    document.querySelector('[aria-label="Quickパネル"]')?.setAttribute('aria-expanded', String(isOpen));
    overlay?.classList.toggle('active', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
    if (isOpen) {
        settingsTrigger = document.activeElement;
        panel.querySelector('button')?.focus({ preventScroll: true });
    } else {
        settingsTrigger?.focus({ preventScroll: true });
    }
}
