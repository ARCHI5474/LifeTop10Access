import { createMaterialIcon } from './icons.js?v=9.0';
import { userConfig } from './config.js?v=9.0';
import { save } from './storage.js?v=9.0';
import { updateGreeting } from './clock.js?v=9.0';
import { triggerLuminaSweep } from './ui-system.js?v=10-access-plus';

const icons = {
    person: 'ひと',
    face: 'スマイル',
    pets: '足あと',
    eco: '葉',
    rocket_launch: 'ロケット',
    favorite: 'ハート',
    star: '星',
    sports_esports: 'ゲーム'
};
let uploadRevision = 0;

function syncNameControls() {
    const nameInput = globalThis.document?.getElementById?.('username-input');
    const previewEl = globalThis.document?.getElementById?.('profile-name-preview');
    const countEl = globalThis.document?.getElementById?.('username-char-count');
    const clearBtn = globalThis.document?.getElementById?.('username-clear-btn');

    const effectiveName = userConfig.username || 'ゲスト';
    if (previewEl) previewEl.textContent = effectiveName;

    const rawInput = nameInput ? String(nameInput.value || '') : effectiveName;
    const trimmedLen = [...rawInput.trim()].length;
    if (countEl) {
        countEl.textContent = trimmedLen === 0
            ? '未入力（ゲスト）'
            : `${Math.min(20, trimmedLen)} / 20文字`;
    }
    if (clearBtn) {
        clearBtn.hidden = rawInput.length === 0;
    }
}

function setProfileStatus(message = '', isError = false) {
    const status = globalThis.document?.getElementById?.('profile-icon-status');
    if (!status) return;
    status.textContent = message;
    status.hidden = !message;
    if (isError) status.dataset.error = 'true';
    else delete status.dataset.error;
}

export function renderProfile() {
    syncNameControls();

    const isCustomPhoto = typeof userConfig.profileIcon === 'string' && userConfig.profileIcon.startsWith('data:image/');
    const badge = globalThis.document?.getElementById?.('profile-icon-badge');
    if (badge) {
        badge.textContent = isCustomPhoto ? 'カスタム画像' : (icons[userConfig.profileIcon] || 'ひと');
    }

    for (const avatar of globalThis.document?.querySelectorAll?.('#user-badge .user-avatar, #profile-avatar-preview') || []) {
        avatar.replaceChildren();
        if (isCustomPhoto) {
            const img = document.createElement('img');
            img.src = userConfig.profileIcon;
            img.alt = '';
            avatar.append(img);
        } else {
            avatar.append(createMaterialIcon(userConfig.profileIcon));
        }
    }

    for (const button of globalThis.document?.querySelectorAll?.('[data-profile-icon]') || []) {
        const selected = button.dataset.profileIcon === userConfig.profileIcon;
        button.setAttribute('aria-pressed', String(selected));
        button.classList?.toggle?.('is-selected', selected);
        const checkEl = button.querySelector?.('.profile-icon-check');
        if (checkEl) checkEl.hidden = !selected;
    }

    const resetBtn = globalThis.document?.getElementById?.('profile-icon-reset');
    if (resetBtn) {
        resetBtn.disabled = userConfig.profileIcon === 'person';
    }
}

export function initProfile() {
    const picker = document.getElementById('profile-icon-picker');
    const upload = document.getElementById('profile-icon-upload');
    const avatarPreview = document.getElementById('profile-avatar-preview');
    picker.replaceChildren();

    for (const [key, label] of Object.entries(icons)) {
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.profileIcon = key;
        button.setAttribute('aria-label', label);

        const checkBadge = document.createElement('span');
        checkBadge.className = 'profile-icon-check';
        checkBadge.setAttribute('aria-hidden', 'true');
        checkBadge.hidden = true;
        checkBadge.append(createMaterialIcon('check'));

        const symbol = createMaterialIcon(key);
        const caption = document.createElement('span');
        caption.className = 'profile-icon-caption';
        caption.textContent = label;

        button.append(checkBadge, symbol, caption);
        button.onclick = () => {
            uploadRevision++;
            userConfig.profileIcon = key;
            upload.value = '';
            setProfileStatus(`アイコンを「${label}」に変更しました。`, false);
            renderProfile();
            triggerLuminaSweep(avatarPreview);
            save();
        };
        picker.append(button);
    }

    upload.onchange = () => {
        const file = upload.files?.[0];
        if (!file) return;
        const revision = ++uploadRevision;
        if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
            setProfileStatus('PNG・JPEG・WebP形式の2MB以下の画像を選択してください。', true);
            upload.value = '';
            return;
        }
        const reader = new FileReader();
        reader.onerror = () => {
            if (revision === uploadRevision) setProfileStatus('画像を読み込めませんでした。', true);
        };
        reader.onload = () => {
            const image = new Image();
            image.onerror = () => {
                if (revision === uploadRevision) setProfileStatus('画像を読み込めませんでした。別の画像を選択してください。', true);
            };
            image.onload = () => {
                if (revision !== uploadRevision) return;
                // Store a small raster avatar, with a centered square crop.
                const canvas = document.createElement('canvas');
                canvas.width = canvas.height = 192;
                const size = Math.min(image.naturalWidth, image.naturalHeight);
                canvas.getContext('2d').drawImage(
                    image,
                    (image.naturalWidth - size) / 2,
                    (image.naturalHeight - size) / 2,
                    size,
                    size,
                    0,
                    0,
                    192,
                    192
                );
                userConfig.profileIcon = canvas.toDataURL('image/png');
                renderProfile();
                triggerLuminaSweep(avatarPreview);
                if (save()) setProfileStatus('プロフィール画像を保存しました。', false);
            };
            image.src = String(reader.result);
        };
        reader.readAsDataURL(file);
    };

    document.getElementById('profile-icon-reset').onclick = () => {
        uploadRevision++;
        userConfig.profileIcon = 'person';
        upload.value = '';
        renderProfile();
        triggerLuminaSweep(avatarPreview);
        save();
        setProfileStatus('プロフィールアイコンを標準に戻しました。', false);
    };

    document.getElementById('profile-icon-choose').onclick = () => upload.click();

    const nameInput = document.getElementById('username-input');
    const clearBtn = document.getElementById('username-clear-btn');
    if (nameInput && userConfig.username === 'ゲスト' && nameInput.value === 'ゲスト') {
        nameInput.value = '';
    }
    nameInput?.addEventListener('input', syncNameControls);
    clearBtn?.addEventListener('click', () => {
        if (!nameInput) return;
        nameInput.value = '';
        userConfig.username = 'ゲスト';
        save();
        updateGreeting();
        syncNameControls();
        nameInput.focus({ preventScroll: true });
    });

    renderProfile();
}
