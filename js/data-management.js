import { userConfig, DEFAULT_SETTINGS, STORAGE_KEY, PDS4_COMBO_IDS, LEGACY_COMBO_IDS, LEGACY_FONT_FAMILIES, themes, colorCombos, fontStyles, bgGradients } from './config.js?v=9.0';
import { writeStoredConfig } from './storage.js?v=9.0';
import { confirmDialog } from './ui-dialog.js';

export const MAX_BACKUP_BYTES = 10 * 1024 * 1024;
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

export function createBackup(config = userConfig) {
    return JSON.stringify({ format: 'lifetop-backup', version: 1, appVersion: 'LifeTop10 LTS Access', createdAt: new Date().toISOString(), data: config }, null, 2);
}

export function resetSettingsSnapshot(config = userConfig) {
    return { ...config, ...DEFAULT_SETTINGS };
}

export function parseBackup(text) {
    if (new Blob([text]).size > MAX_BACKUP_BYTES) throw new Error('バックアップは10MB以下のファイルを選んでください。');
    let backup;
    try {
        backup = JSON.parse(text, (key, value) => {
            if (['__proto__', 'prototype', 'constructor'].includes(key)) throw new Error('unsafe key');
            return value;
        });
    } catch { throw new Error('JSON形式のバックアップを読み込めませんでした。'); }
    if (!isObject(backup) || backup.format !== 'lifetop-backup' || backup.version !== 1 || !isObject(backup.data)) {
        throw new Error('対応するLifeTopバックアップではありません。');
    }
    const data = backup.data;
    // Backups created before PDS4 or synchronization timing existed remain restorable.
    if (!Object.hasOwn(data, 'syncTiming')) data.syncTiming = DEFAULT_SETTINGS.syncTiming;
    if (!Object.hasOwn(data, 'colorCombo')) data.colorCombo = DEFAULT_SETTINGS.colorCombo;
    if (!Object.hasOwn(data, 'surfaceMode')) data.surfaceMode = DEFAULT_SETTINGS.surfaceMode;
    if (!Object.hasOwn(data, 'density')) data.density = data.compactLayout ? 'compact' : DEFAULT_SETTINGS.density;
    if (!Object.hasOwn(data, 'comfort')) data.comfort = DEFAULT_SETTINGS.comfort;
    if (!Object.hasOwn(data, 'motionMode')) data.motionMode = data.reduceMotion ? 'reduced' : DEFAULT_SETTINGS.motionMode;

    for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
        if (typeof data[key] !== typeof value) throw new Error('設定データが不足しているか、形式が正しくありません。');
    }
    const choices = {
        textSize: ['standard', 'large', 'larger'],
        searchShape: ['pill', 'rounded', 'square'],
        searchEngine: ['google', 'bing', 'duckduckgo', 'yahoo'],
        syncTiming: ['every3', 'everyVisit', 'live', 'manual'],
        colorMode: ['system', 'light', 'dark'],
        surfaceMode: ['liquid', 'solid'],
        colorCombo: [...PDS4_COMBO_IDS, ...LEGACY_COMBO_IDS],
        density: ['comfortable', 'spacious', 'compact', 'focus'],
        comfort: ['standard', 'calm', 'flow', 'focus', 'quiet'],
        motionMode: ['standard', 'reduced', 'expressive']
    };
    const allowedFonts = new Set([...fontStyles.map(font => font.family), ...LEGACY_FONT_FAMILIES]);
    if (Object.entries(choices).some(([key, values]) => !values.includes(data[key])) ||
        ![...themes, ...colorCombos.map(combo => combo.theme)].includes(data.theme) ||
        !allowedFonts.has(data.fontFamily) || !Object.hasOwn(bgGradients, data.bgType)) {
        throw new Error('対応していない設定値が含まれています。');
    }
    if (typeof data.memo !== 'string' || typeof data.memoHtml !== 'string' || !Array.isArray(data.todoList) || !Array.isArray(data.bookmarks)) {
        throw new Error('メモ・タスク・ブックマークの形式が正しくありません。');
    }
    const ids = new Set();
    for (const todo of data.todoList) {
        if (!isObject(todo) || !Number.isSafeInteger(todo.id) || ids.has(todo.id) || typeof todo.text !== 'string' || typeof todo.completed !== 'boolean') {
            throw new Error('タスクの形式や識別番号が正しくありません。');
        }
        ids.add(todo.id);
    }
    const validLink = item => {
        if (!isObject(item) || typeof item.title !== 'string' || typeof item.url !== 'string') return false;
        try { return ['http:', 'https:'].includes(new URL(item.url).protocol); } catch { return false; }
    };
    const folders = new Set();
    for (const item of data.bookmarks) {
        if (item?.type === 'folder') {
            if (typeof item.id !== 'string' || !/^[a-zA-Z0-9_-]+$/.test(item.id) || folders.has(item.id) || typeof item.title !== 'string' || !Array.isArray(item.children) || !item.children.every(validLink)) {
                throw new Error('ブックマークフォルダの形式が正しくありません。');
            }
            folders.add(item.id);
        } else if (!validLink(item)) throw new Error('ブックマークには有効なHTTP／HTTPSのURLが必要です。');
    }
    return data;
}

// One storage write: validation or quota failures leave the existing data intact.
export function storeSnapshot(config, storage) {
    if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(config));
    else writeStoredConfig(config);
}

export function initDataManagement() {
    // バックアップ保存・復元機能は停止しています（設定の初期化のみ有効）
    const reset = document.getElementById('settings-reset-all');
    const resetStatus = document.getElementById('settings-reset-status');
    if (!reset) return;
    reset.addEventListener('click', async () => {
        const accepted = await confirmDialog({
            title: 'すべての設定を初期化しますか？',
            message: 'プロフィール・外観・時計・表示設定を既定値に戻します。ブックマーク・タスク・メモは残ります。',
            confirmLabel: '初期化する',
            cancelLabel: 'キャンセル',
            danger: true
        });
        if (!accepted) return;
        if (resetStatus) resetStatus.textContent = '';
        try {
            storeSnapshot(resetSettingsSnapshot());
            window.location.reload();
        } catch { if (resetStatus) resetStatus.textContent = '設定を保存できませんでした。現在の内容は変更していません。'; }
    });
}
