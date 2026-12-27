/* ==========================================================================
   LifeTop — PDS5 Keep Memo Suite (Google Keep-inspired Multi-Functional Notes)
   Features:
   - Expandable Quick Composer (Rich Text & Interactive Checklist modes)
   - Pinned ("固定済み") & Others ("その他") dual-section board
   - 8 PDS5 semantic note colors (Light/Dark WCAG 2.2 AA adaptive)
   - Custom Labels (create, assign, filter, delete)
   - Real-time search across titles, text, checklist items & labels
   - Grid (Masonry-like multi-column) & List view toggle
   - Full Edit Modal, Duplicate, Clipboard Copy, Archive & Trash with Undo Toast
   - Seamless legacy userConfig.memo sync for Smart Flow & Integrated Search
   ========================================================================== */
import { userConfig } from "./config.js?v=9.0";
import { save } from "./storage.js?v=9.0";
import { confirmDialog } from "./ui-dialog.js";
import { showToast, triggerLuminaSweep } from "./ui-system.js?v=10-access-plus";

export const KEEP_NOTE_COLORS = Object.freeze([
    { id: 'default', label: '標準' },
    { id: 'aether', label: 'ブルー' },
    { id: 'verbena', label: 'セージ' },
    { id: 'terracotta', label: 'テラコッタ' },
    { id: 'amber', label: 'アンバー' },
    { id: 'iris', label: 'アイリス' },
    { id: 'rose', label: 'ローズ' },
    { id: 'slate', label: 'スレート' }
]);

const ALLOWED_TAGS = new Set([
    'B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'DEL', 'MARK',
    'SPAN', 'H3', 'H4', 'UL', 'OL', 'LI', 'BLOCKQUOTE', 'P', 'DIV', 'BR', 'CODE', 'FONT'
]);

const HIGHLIGHT_COLORS = [
    { id: 'yellow', bg: 'rgba(250, 204, 21, 0.36)' },
    { id: 'green', bg: 'rgba(52, 211, 153, 0.32)' },
    { id: 'blue', bg: 'rgba(56, 189, 248, 0.32)' },
    { id: 'pink', bg: 'rgba(244, 114, 182, 0.32)' }
];

let currentHighlightIdx = 0;
let savedSelectionRange = null;
let activeRichEditorId = 'memo-editor';

// Keep UI State
let keepScope = 'notes'; // 'notes' | 'archive' | 'trash' | 'label:<name>'
let keepSearchQuery = '';
let composerOpen = false;
let composerState = createBlankDraft();
let composerShowColors = false;
let composerShowLabels = false;

let modalNoteId = null;
let modalDraft = null;
let cardPaletteOpenId = null;

function uid(prefix = 'note') {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function createBlankDraft(type = 'text', pinned = false) {
    return {
        title: '',
        type,
        content: '',
        html: '',
        items: type === 'checklist' ? [{ id: uid('item'), text: '', checked: false }] : [],
        color: 'default',
        pinned,
        labels: []
    };
}

function escapeHtml(str) {
    return String(str ?? "").replace(/[&<>'"]/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#x27;', '"': '&quot;'
    })[ch]);
}

function plainTextToHtml(text) {
    if (!text) return '';
    return String(text)
        .split(/\r?\n/)
        .map(line => line ? `<div>${escapeHtml(line)}</div>` : '<div><br></div>')
        .join('');
}

export function sanitizeMemoHtml(rawHtml) {
    if (!rawHtml || typeof rawHtml !== 'string') return '';
    if (typeof DOMParser === 'undefined') {
        return escapeHtml(rawHtml.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<[^>]+>/g, ''));
    }
    try {
        const parser = new DOMParser();
        const doc = parser.parseFromString(`<div>${rawHtml}</div>`, 'text/html');
        const root = doc.body.firstElementChild;
        if (!root) return '';

        const cleanNode = (node) => {
            const children = Array.from(node.childNodes || []);
            for (const child of children) {
                if (child.nodeType === 3) continue;
                if (child.nodeType !== 1) {
                    child.remove();
                    continue;
                }
                const tag = child.tagName.toUpperCase();
                if (!ALLOWED_TAGS.has(tag)) {
                    const text = doc.createTextNode(child.textContent || '');
                    child.replaceWith(text);
                    continue;
                }
                const attrs = Array.from(child.attributes || []);
                for (const attr of attrs) {
                    const name = attr.name.toLowerCase();
                    if (name === 'style') {
                        const safeRules = [];
                        const styleStr = attr.value || '';
                        const bgMatch = styleStr.match(/background(?:-color)?\s*:\s*([^;]+)/i);
                        if (bgMatch && !/url|expression|javascript/i.test(bgMatch[1])) {
                            safeRules.push(`background-color: ${bgMatch[1].trim()}`);
                        }
                        const colorMatch = styleStr.match(/(?:^|;)\s*color\s*:\s*([^;]+)/i);
                        if (colorMatch && !/url|expression|javascript/i.test(colorMatch[1])) {
                            safeRules.push(`color: ${colorMatch[1].trim()}`);
                        }
                        const weightMatch = styleStr.match(/font-weight\s*:\s*(bold|[5-9]00)/i);
                        if (weightMatch) safeRules.push(`font-weight: ${weightMatch[1]}`);
                        const styleMatch = styleStr.match(/font-style\s*:\s*(italic)/i);
                        if (styleMatch) safeRules.push(`font-style: italic`);
                        const decMatch = styleStr.match(/text-decoration(?:-line)?\s*:\s*([^;]+)/i);
                        if (decMatch && !/url|expression|javascript/i.test(decMatch[1])) {
                            safeRules.push(`text-decoration: ${decMatch[1].trim()}`);
                        }
                        if (safeRules.length > 0) child.setAttribute('style', safeRules.join('; '));
                        else child.removeAttribute('style');
                    } else if (name === 'class' && child.classList.contains('memo-check-item')) {
                        child.setAttribute('class', 'memo-check-item');
                    } else if (name === 'color' && tag === 'FONT') {
                        // keep execCommand font color
                    } else {
                        child.removeAttribute(attr.name);
                    }
                }
                cleanNode(child);
            }
        };

        cleanNode(root);
        return root.innerHTML;
    } catch {
        return '';
    }
}

function ensureKeepNotesInitialized() {
    if (!Array.isArray(userConfig.keepNotes)) userConfig.keepNotes = [];
    if (!Array.isArray(userConfig.keepLabels) || userConfig.keepLabels.length === 0) {
        userConfig.keepLabels = ['仕事', '個人', 'アイデア', '買い物'];
    }
    // Migrate legacy single Quickメモ if keepNotes is empty and legacy memo exists
    const legacyPlain = (userConfig.memo || '').trim();
    if (userConfig.keepNotes.length === 0 && legacyPlain) {
        userConfig.keepNotes.push({
            id: uid('note'),
            title: 'クイックメモ',
            type: 'text',
            content: legacyPlain,
            html: userConfig.memoHtml ? sanitizeMemoHtml(userConfig.memoHtml) : plainTextToHtml(legacyPlain),
            items: [],
            color: 'default',
            pinned: true,
            archived: false,
            trashed: false,
            labels: [],
            createdAt: Date.now(),
            updatedAt: Date.now()
        });
        save();
    }
}

function noteToPlainText(note) {
    const parts = [];
    if (note.title) parts.push(note.title);
    if (note.type === 'checklist') {
        for (const it of (note.items || [])) {
            if (it.text) parts.push(`${it.checked ? '☑' : '☐'} ${it.text}`);
        }
    } else if (note.content) {
        parts.push(note.content);
    }
    if (note.labels?.length) {
        parts.push(note.labels.map(l => `#${l}`).join(' '));
    }
    return parts.join('\n').trim();
}

function syncKeepDigestToLegacyMemo() {
    const activeNotes = (userConfig.keepNotes || []).filter(n => !n.trashed);
    const digest = activeNotes
        .map(n => {
            const head = n.title ? `【${n.title}】` : '';
            const body = n.type === 'checklist'
                ? (n.items || []).map(i => `${i.checked ? '☑' : '☐'} ${i.text}`).join(' / ')
                : (n.content || '').replace(/\s+/g, ' ').trim();
            const tags = n.labels?.length ? ` (${n.labels.map(l => '#' + l).join(' ')})` : '';
            return [head, body, tags].filter(Boolean).join(' ').trim();
        })
        .filter(Boolean)
        .join('\n');
    userConfig.memo = digest;
    userConfig.memoHtml = plainTextToHtml(digest);
}

function persistKeepState(statusMessage = '自動保存済み') {
    syncKeepDigestToLegacyMemo();
    const ok = save();
    const statusEl = globalThis.document?.getElementById?.('memo-save-status');
    if (statusEl) {
        statusEl.textContent = ok ? statusMessage : '保存容量を確認してください';
    }
    globalThis.document?.dispatchEvent?.(new CustomEvent('lifetop:notes-rendered'));
    return ok;
}

function formatNoteTimestamp(ts) {
    if (!Number.isFinite(ts) || ts <= 0) return '';
    const d = new Date(ts);
    const now = new Date();
    const sameDay = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    if (sameDay) {
        return `今日 ${d.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })}`;
    }
    return d.toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' });
}

// ==========================================================================
// Rich Text Selection & Formatting (Shared between Composer & Edit Modal)
// ==========================================================================
function getActiveEditorEl() {
    if (typeof document === 'undefined') return null;
    return document.getElementById(activeRichEditorId) || document.getElementById('memo-editor');
}

function saveSelection(editorEl) {
    if (typeof window === 'undefined' || !window.getSelection) return;
    const editor = editorEl || getActiveEditorEl();
    if (!editor) return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        if (editor.contains(range.commonAncestorContainer)) {
            savedSelectionRange = range.cloneRange();
            activeRichEditorId = editor.id;
        }
    }
}

function restoreSelection() {
    const editor = getActiveEditorEl();
    if (!editor) return;
    editor.focus({ preventScroll: true });
    if (savedSelectionRange && window.getSelection) {
        try {
            const sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(savedSelectionRange);
        } catch {}
    }
}

function getSelectionBlockTag(editor) {
    if (typeof window === 'undefined' || !window.getSelection) return '';
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return '';
    let node = sel.anchorNode;
    while (node && node !== editor) {
        if (node.nodeType === 1) {
            const tag = node.tagName.toUpperCase();
            if (['H3', 'H4', 'BLOCKQUOTE', 'DIV', 'P', 'LI'].includes(tag)) return tag;
        }
        node = node.parentNode;
    }
    return '';
}

function updateEditorEmptyState(editor) {
    if (!editor) return;
    const text = (editor.innerText || editor.textContent || '').replace(/\u200B/g, '').trim();
    editor.classList?.toggle?.('is-empty', text.length === 0 && !editor.querySelector?.('ul, ol, blockquote, h3'));
}

export function formatMemo(command, value = null, targetEditorId = null) {
    if (targetEditorId) activeRichEditorId = targetEditorId;
    const editor = getActiveEditorEl();
    if (!editor) return;
    restoreSelection();

    switch (command) {
        case 'bold':
        case 'italic':
        case 'underline':
        case 'strikeThrough':
        case 'insertUnorderedList':
        case 'insertOrderedList':
            document.execCommand(command, false, null);
            break;
        case 'heading': {
            const tag = getSelectionBlockTag(editor);
            document.execCommand('formatBlock', false, tag === 'H3' ? 'DIV' : 'H3');
            break;
        }
        case 'quote': {
            const tag = getSelectionBlockTag(editor);
            document.execCommand('formatBlock', false, tag === 'BLOCKQUOTE' ? 'DIV' : 'BLOCKQUOTE');
            break;
        }
        case 'highlight': {
            const colorObj = value
                ? (HIGHLIGHT_COLORS.find(c => c.id === value) || HIGHLIGHT_COLORS[0])
                : HIGHLIGHT_COLORS[currentHighlightIdx];
            if (!value) currentHighlightIdx = (currentHighlightIdx + 1) % HIGHLIGHT_COLORS.length;
            const sel = window.getSelection?.();
            if (sel && !sel.isCollapsed) {
                document.execCommand('hiliteColor', false, colorObj.bg);
            } else {
                document.execCommand('insertHTML', false, `<mark style="background-color: ${colorObj.bg}; padding: 0 3px; border-radius: 4px;">強調</mark>&#8203;`);
            }
            break;
        }
        case 'foreColor': {
            const accent = value || getComputedStyle(document.documentElement).getPropertyValue('--pasidea-primary').trim() || '#1d5cd6';
            document.execCommand('foreColor', false, accent);
            break;
        }
        case 'checklist': {
            if (editor.id === 'keep-modal-editor') toggleModalChecklistMode();
            else toggleComposerChecklistMode();
            return;
        }
        case 'removeFormat': {
            document.execCommand('removeFormat', false, null);
            const blockTag = getSelectionBlockTag(editor);
            if (blockTag === 'H3' || blockTag === 'BLOCKQUOTE') {
                document.execCommand('formatBlock', false, 'DIV');
            }
            break;
        }
        default:
            break;
    }

    saveSelection(editor);
    updateEditorEmptyState(editor);
    if (editor.id === 'keep-modal-editor' && modalDraft) {
        modalDraft.content = (editor.innerText || editor.textContent || '').replace(/\r\n/g, '\n').replace(/\n$/, '');
        modalDraft.html = sanitizeMemoHtml(editor.innerHTML);
        updateModalCharCount();
    } else {
        composerState.content = (editor.innerText || editor.textContent || '').replace(/\r\n/g, '\n').replace(/\n$/, '');
        composerState.html = sanitizeMemoHtml(editor.innerHTML);
        updateMemoStatus();
    }
}

// ==========================================================================
// Legacy Compatibility Hooks (Smart Flow & Status)
// ==========================================================================
export function syncMemoFromConfig() {
    if (typeof document === 'undefined') return;
    ensureKeepNotesInitialized();
    // If Smart Flow appended lines to userConfig.memo that aren't in keepNotes yet
    const plain = (userConfig.memo || '').trim();
    if (plain && userConfig.keepNotes.length === 0) {
        ensureKeepNotesInitialized();
    }
    renderKeepApp();
}

export function syncMemoToConfig() {
    persistKeepState();
}

export function updateMemoStatus() {
    if (typeof document === 'undefined') return;
    const countEl = document.getElementById('memo-count');
    if (!countEl) return;
    const text = composerState.type === 'checklist'
        ? composerState.items.map(i => i.text).join('')
        : (composerState.content || '');
    const len = Array.from(text.replace(/\n/g, '')).length;
    countEl.textContent = `${len.toLocaleString('ja-JP')}文字`;
}

export async function copyMemoContent(noteId = '') {
    let text = '';
    if (noteId) {
        const note = (userConfig.keepNotes || []).find(n => n.id === noteId);
        if (note) text = noteToPlainText(note);
    } else if (modalDraft) {
        text = noteToPlainText(modalDraft);
    } else {
        text = noteToPlainText(composerState) || (userConfig.memo || '').trim();
    }
    if (!text) {
        showToast('コピーする内容がありません');
        return;
    }
    try {
        await navigator.clipboard.writeText(text);
        showToast('メモをクリップボードにコピーしました');
    } catch {
        const ta = document.getElementById('memo-area');
        if (ta) {
            ta.hidden = false;
            ta.value = text;
            ta.select();
            document.execCommand('copy');
            ta.hidden = true;
            showToast('メモをクリップボードにコピーしました');
        }
    }
}

// ==========================================================================
// Composer Operations (Google Keep Expandable Quick Take)
// ==========================================================================
function syncComposerDomFromState() {
    const collapsed = document.getElementById('keep-composer-collapsed');
    const expanded = document.getElementById('keep-composer-expanded');
    const shell = document.getElementById('keep-composer-shell');
    if (!collapsed || !expanded || !shell) return;

    collapsed.hidden = composerOpen;
    expanded.hidden = !composerOpen;
    shell.dataset.noteColor = composerState.color || 'default';

    if (!composerOpen) return;

    const titleInput = document.getElementById('keep-compose-title');
    if (titleInput && titleInput.value !== composerState.title) {
        titleInput.value = composerState.title;
    }

    const pinBtn = document.getElementById('keep-compose-pin');
    if (pinBtn) {
        pinBtn.setAttribute('aria-pressed', String(composerState.pinned));
        pinBtn.classList.toggle('is-pinned', composerState.pinned);
    }

    const textWrap = document.getElementById('keep-compose-text-wrap');
    const listWrap = document.getElementById('keep-compose-list-wrap');
    const modeBtnLabel = document.getElementById('keep-compose-mode-label');

    if (composerState.type === 'checklist') {
        if (textWrap) textWrap.hidden = true;
        if (listWrap) listWrap.hidden = false;
        if (modeBtnLabel) modeBtnLabel.textContent = 'テキスト表示';
        renderChecklistEditor('keep-compose-checklist', composerState.items, 'composer');
    } else {
        if (textWrap) textWrap.hidden = false;
        if (listWrap) listWrap.hidden = true;
        if (modeBtnLabel) modeBtnLabel.textContent = 'リスト表示';
        const editor = document.getElementById('memo-editor');
        if (editor && document.activeElement !== editor) {
            editor.innerHTML = composerState.html || plainTextToHtml(composerState.content);
            updateEditorEmptyState(editor);
        }
    }

    renderDraftSelectedLabels('keep-compose-active-labels', composerState.labels, 'composer');

    const colorTray = document.getElementById('keep-compose-color-tray');
    if (colorTray) {
        colorTray.hidden = !composerShowColors;
        if (composerShowColors) {
            colorTray.innerHTML = renderColorPaletteButtons(composerState.color, 'data-compose-color');
        }
    }

    const labelTray = document.getElementById('keep-compose-label-tray');
    if (labelTray) {
        labelTray.hidden = !composerShowLabels;
        if (composerShowLabels) {
            labelTray.innerHTML = renderLabelPickerHtml(composerState.labels, 'data-compose-label', 'keep-compose-new-label');
        }
    }

    updateMemoStatus();
}

export function openKeepComposer(mode = 'text', pinned = false) {
    composerOpen = true;
    composerState = createBlankDraft(mode, pinned);
    if (keepScope.startsWith('label:')) {
        const activeLabel = keepScope.slice(6);
        if (activeLabel) composerState.labels = [activeLabel];
    }
    composerShowColors = false;
    composerShowLabels = false;
    syncComposerDomFromState();

    if (mode === 'checklist') {
        const firstInput = document.querySelector('#keep-compose-checklist input[type="text"]');
        firstInput?.focus();
    } else {
        const editor = document.getElementById('memo-editor');
        if (editor) {
            editor.innerHTML = '';
            updateEditorEmptyState(editor);
            editor.focus();
        }
    }
}

function toggleComposerChecklistMode() {
    if (composerState.type === 'text') {
        const editor = document.getElementById('memo-editor');
        const raw = editor ? (editor.innerText || editor.textContent || '') : composerState.content;
        const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        composerState.type = 'checklist';
        composerState.items = lines.length > 0
            ? lines.map(line => ({
                id: uid('item'),
                text: line.replace(/^[☐☑✓]\s*/, ''),
                checked: /^[☑✓]/.test(line)
            }))
            : [{ id: uid('item'), text: '', checked: false }];
    } else {
        const lines = (composerState.items || []).map(i => i.text.trim()).filter(Boolean);
        composerState.type = 'text';
        composerState.content = lines.join('\n');
        composerState.html = plainTextToHtml(composerState.content);
    }
    syncComposerDomFromState();
}

function hasDraftContent(draft) {
    if (draft.title && draft.title.trim()) return true;
    if (draft.type === 'checklist') {
        return (draft.items || []).some(it => it.text && it.text.trim());
    }
    return Boolean(draft.content && draft.content.trim());
}

export function saveAndCloseKeepComposer() {
    if (!composerOpen) return;
    const titleEl = document.getElementById('keep-compose-title');
    if (titleEl) composerState.title = titleEl.value.trim();

    if (composerState.type === 'text') {
        const editor = document.getElementById('memo-editor');
        if (editor) {
            composerState.content = (editor.innerText || editor.textContent || '').replace(/\r\n/g, '\n').trim();
            composerState.html = sanitizeMemoHtml(editor.innerHTML);
        }
    } else {
        composerState.items = (composerState.items || [])
            .map(it => ({ ...it, text: (it.text || '').trim() }))
            .filter(it => it.text.length > 0);
    }

    if (hasDraftContent(composerState)) {
        const now = Date.now();
        const newNote = {
            id: uid('note'),
            title: composerState.title,
            type: composerState.type,
            content: composerState.type === 'text' ? composerState.content : '',
            html: composerState.type === 'text' ? composerState.html : '',
            items: composerState.type === 'checklist' ? composerState.items : [],
            color: composerState.color || 'default',
            pinned: Boolean(composerState.pinned),
            archived: keepScope === 'archive',
            trashed: false,
            labels: [...(composerState.labels || [])],
            createdAt: now,
            updatedAt: now
        };
        userConfig.keepNotes.unshift(newNote);
        persistKeepState('メモを保存しました');
        showToast('新しいメモを作成しました');
        triggerLuminaSweep(document.getElementById('keep-composer-shell'));
    }

    composerOpen = false;
    composerState = createBlankDraft();
    composerShowColors = false;
    composerShowLabels = false;
    syncComposerDomFromState();
    renderKeepApp();
}

export function cancelKeepComposer() {
    composerOpen = false;
    composerState = createBlankDraft();
    composerShowColors = false;
    composerShowLabels = false;
    syncComposerDomFromState();
}

// ==========================================================================
// Checklist Editor Shared Renderer (Composer & Modal)
// ==========================================================================
function renderChecklistEditor(containerId, items, contextKey) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const activeItems = items.filter(it => !it.checked);
    const doneItems = items.filter(it => it.checked);

    const rowHtml = (it) => `
        <div class="keep-check-edit-row ${it.checked ? 'is-checked' : ''}" data-item-id="${escapeHtml(it.id)}">
            <input type="checkbox" class="todo-checkbox" ${it.checked ? 'checked' : ''} data-cl-check="${escapeHtml(it.id)}" data-cl-ctx="${contextKey}" aria-label="項目の完了切替">
            <input type="text" class="keep-check-edit-input" value="${escapeHtml(it.text)}" placeholder="リスト項目..." maxlength="500" data-cl-text="${escapeHtml(it.id)}" data-cl-ctx="${contextKey}">
            <button type="button" class="pasidea-icon-button keep-check-remove-btn" data-cl-remove="${escapeHtml(it.id)}" data-cl-ctx="${contextKey}" aria-label="項目を削除" title="削除">
                <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">close</span></span>
            </button>
        </div>
    `;

    container.innerHTML = `
        <div class="keep-check-active-rows">
            ${activeItems.map(rowHtml).join('')}
        </div>
        <button type="button" class="keep-add-check-row-btn" data-cl-add="${contextKey}">
            <span class="material-symbols-outlined" aria-hidden="true">add</span>
            <span>リスト項目を追加</span>
        </button>
        ${doneItems.length > 0 ? `
            <div class="keep-check-done-group">
                <div class="keep-check-done-divider pasidea-caption">完了した項目（${doneItems.length}件）</div>
                ${doneItems.map(rowHtml).join('')}
            </div>
        ` : ''}
    `;
}

function renderColorPaletteButtons(selectedColor, attrName) {
    return `<div class="keep-color-palette" role="radiogroup" aria-label="メモの背景色">
        ${KEEP_NOTE_COLORS.map(c => {
            const active = (selectedColor || 'default') === c.id;
            return `<button type="button" class="keep-color-dot ${active ? 'is-selected' : ''}" data-swatch-tone="${c.id}" ${attrName}="${c.id}" role="radio" aria-checked="${active}" aria-label="${c.label}" title="${c.label}">
                ${active ? '<span class="material-symbols-outlined" aria-hidden="true">check</span>' : ''}
            </button>`;
        }).join('')}
    </div>`;
}

function renderLabelPickerHtml(selectedLabels, attrName, inputId) {
    const allLabels = userConfig.keepLabels || [];
    return `
        <div class="keep-label-picker">
            <div class="keep-label-picker-add">
                <input type="text" id="${inputId}" class="pasidea-input keep-label-new-input" placeholder="新しいラベル名を入力..." maxlength="24" aria-label="新しいラベル名">
                <button type="button" class="pasidea-button pasidea-button-secondary pasidea-ripple-host" data-create-label-for="${inputId}">
                    <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">add</span><span>追加</span></span>
                </button>
            </div>
            <div class="keep-label-picker-list">
                ${allLabels.map(lbl => {
                    const checked = selectedLabels.includes(lbl);
                    return `<label class="keep-label-check-pill ${checked ? 'is-checked' : ''}">
                        <input type="checkbox" ${checked ? 'checked' : ''} ${attrName}="${escapeHtml(lbl)}">
                        <span>#${escapeHtml(lbl)}</span>
                    </label>`;
                }).join('')}
            </div>
        </div>
    `;
}

function renderDraftSelectedLabels(containerId, labels, contextKey) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!labels || labels.length === 0) {
        el.innerHTML = '';
        el.hidden = true;
        return;
    }
    el.hidden = false;
    el.innerHTML = labels.map(lbl => `
        <span class="pasidea-badge pasidea-badge-primary keep-label-chip">
            <span>#${escapeHtml(lbl)}</span>
            <button type="button" class="keep-label-chip-remove" data-remove-draft-label="${escapeHtml(lbl)}" data-label-ctx="${contextKey}" aria-label="ラベル ${escapeHtml(lbl)} を外す">×</button>
        </span>
    `).join('');
}

// ==========================================================================
// Main Board Rendering (Filter Chips, Pinned Section, Others Section)
// ==========================================================================
export function renderKeepApp() {
    if (typeof document === 'undefined') return;
    ensureKeepNotesInitialized();

    const notes = userConfig.keepNotes || [];
    const labels = userConfig.keepLabels || [];

    // 1. Render Scope & Label Filter Bar
    const filterHost = document.getElementById('keep-filter-bar');
    if (filterHost) {
        const activeCount = notes.filter(n => !n.trashed && !n.archived).length;
        const archiveCount = notes.filter(n => !n.trashed && n.archived).length;
        const trashCount = notes.filter(n => n.trashed).length;

        const scopePills = [
            `<button type="button" class="keep-scope-pill ${keepScope === 'notes' ? 'is-active' : ''}" data-keep-scope="notes" aria-pressed="${keepScope === 'notes'}">
                <span class="material-symbols-outlined" aria-hidden="true">lightbulb</span>
                <span>メモ</span>
                <span class="keep-pill-count">${activeCount}</span>
            </button>`,
            ...labels.map(lbl => {
                const key = `label:${lbl}`;
                const cnt = notes.filter(n => !n.trashed && (n.labels || []).includes(lbl)).length;
                const isActive = keepScope === key;
                return `<button type="button" class="keep-scope-pill ${isActive ? 'is-active' : ''}" data-keep-scope="${escapeHtml(key)}" aria-pressed="${isActive}">
                    <span>#${escapeHtml(lbl)}</span>
                    ${cnt > 0 ? `<span class="keep-pill-count">${cnt}</span>` : ''}
                </button>`;
            }),
            `<button type="button" class="keep-scope-pill ${keepScope === 'archive' ? 'is-active' : ''}" data-keep-scope="archive" aria-pressed="${keepScope === 'archive'}">
                <span class="material-symbols-outlined" aria-hidden="true">folder</span>
                <span>アーカイブ</span>
                ${archiveCount > 0 ? `<span class="keep-pill-count">${archiveCount}</span>` : ''}
            </button>`,
            `<button type="button" class="keep-scope-pill ${keepScope === 'trash' ? 'is-active' : ''}" data-keep-scope="trash" aria-pressed="${keepScope === 'trash'}">
                <span class="material-symbols-outlined" aria-hidden="true">delete</span>
                <span>ゴミ箱</span>
                ${trashCount > 0 ? `<span class="keep-pill-count">${trashCount}</span>` : ''}
            </button>`,
            `<button type="button" class="keep-scope-pill keep-manage-labels-btn" id="keep-manage-labels-btn">
                <span class="material-symbols-outlined" aria-hidden="true">edit</span>
                <span>ラベル管理</span>
            </button>`
        ];
        filterHost.innerHTML = scopePills.join('');
    }

    // Toggle composer visibility (hide composer when viewing Trash)
    const composerShell = document.getElementById('keep-composer-shell');
    if (composerShell) {
        composerShell.hidden = keepScope === 'trash';
    }

    // Trash banner
    const trashBanner = document.getElementById('keep-trash-banner');
    if (trashBanner) {
        const hasTrash = notes.some(n => n.trashed);
        trashBanner.hidden = keepScope !== 'trash';
        const emptyBtn = document.getElementById('keep-empty-trash-btn');
        if (emptyBtn) emptyBtn.hidden = !hasTrash;
    }

    // Update Grid / List view toggle buttons
    const viewMode = userConfig.keepViewMode === 'list' ? 'list' : 'grid';
    document.querySelectorAll('[data-keep-view]').forEach(btn => {
        const active = btn.dataset.keepView === viewMode;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', String(active));
    });

    // 2. Filter notes by scope & search query
    const qTokens = keepSearchQuery.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    const filtered = notes.filter(note => {
        if (keepScope === 'trash') {
            if (!note.trashed) return false;
        } else if (keepScope === 'archive') {
            if (note.trashed || !note.archived) return false;
        } else if (keepScope.startsWith('label:')) {
            const targetLabel = keepScope.slice(6);
            if (note.trashed || !(note.labels || []).includes(targetLabel)) return false;
        } else {
            if (note.trashed || note.archived) return false;
        }

        if (qTokens.length > 0) {
            const haystack = [
                note.title,
                note.content,
                ...(note.items || []).map(i => i.text),
                ...(note.labels || [])
            ].join(' ').toLocaleLowerCase();
            return qTokens.every(tok => haystack.includes(tok));
        }
        return true;
    });

    const boardHost = document.getElementById('keep-notes-board');
    if (!boardHost) return;
    boardHost.dataset.layout = viewMode;

    if (filtered.length === 0) {
        const emptyTitle = keepSearchQuery
            ? '一致するメモが見つかりません'
            : keepScope === 'trash'
                ? 'ゴミ箱にメモはありません'
                : keepScope === 'archive'
                    ? 'アーカイブされたメモはありません'
                    : keepScope.startsWith('label:')
                        ? `ラベル「#${keepScope.slice(6)}」のメモはまだありません`
                        : 'まだメモがありません';
        const emptyDesc = keepSearchQuery
            ? '検索キーワードを変えるか、すべてのメモに切り替えてください。'
            : keepScope === 'trash'
                ? '削除したメモはここに移動し、いつでも復元できます。'
                : '上の「メモを入力...」からテキストメモやチェックリストを作成できます。';
        const emptyGlyph = keepScope === 'trash' ? 'delete' : 'lightbulb';
        boardHost.innerHTML = `
            <div class="pasidea-empty pasidea-glass keep-empty-state">
                <span class="material-symbols-outlined pds5-empty-glyph" aria-hidden="true">${emptyGlyph}</span>
                <h3 class="pasidea-title">${escapeHtml(emptyTitle)}</h3>
                <p class="pasidea-body">${escapeHtml(emptyDesc)}</p>
            </div>
        `;
        return;
    }

    if (keepScope !== 'trash') {
        const pinned = filtered.filter(n => n.pinned);
        const others = filtered.filter(n => !n.pinned);

        if (pinned.length > 0 && others.length > 0) {
            boardHost.innerHTML = `
                <section class="keep-section" aria-label="固定済みのメモ">
                    <h3 class="keep-section-heading pasidea-caption">固定済み（${pinned.length}）</h3>
                    <div class="keep-cards-grid ${viewMode === 'list' ? 'is-list' : ''}">
                        ${pinned.map(renderKeepCardHtml).join('')}
                    </div>
                </section>
                <section class="keep-section" aria-label="その他のメモ">
                    <h3 class="keep-section-heading pasidea-caption">その他（${others.length}）</h3>
                    <div class="keep-cards-grid ${viewMode === 'list' ? 'is-list' : ''}">
                        ${others.map(renderKeepCardHtml).join('')}
                    </div>
                </section>
            `;
            return;
        }
        if (pinned.length > 0) {
            boardHost.innerHTML = `
                <section class="keep-section" aria-label="固定済みのメモ">
                    <h3 class="keep-section-heading pasidea-caption">固定済み（${pinned.length}）</h3>
                    <div class="keep-cards-grid ${viewMode === 'list' ? 'is-list' : ''}">
                        ${pinned.map(renderKeepCardHtml).join('')}
                    </div>
                </section>
            `;
            return;
        }
    }

    boardHost.innerHTML = `
        <div class="keep-cards-grid ${viewMode === 'list' ? 'is-list' : ''}">
            ${filtered.map(renderKeepCardHtml).join('')}
        </div>
    `;
}

function renderKeepCardHtml(note) {
    const id = escapeHtml(note.id);
    const isTrashed = Boolean(note.trashed);

    let bodyHtml = '';
    if (note.type === 'checklist') {
        const allItems = note.items || [];
        const unchecked = allItems.filter(i => !i.checked);
        const checked = allItems.filter(i => i.checked);
        const visibleUnchecked = unchecked.slice(0, 8);
        const hiddenCount = unchecked.length - visibleUnchecked.length;

        bodyHtml = `
            <div class="keep-card-checklist">
                ${visibleUnchecked.map(it => `
                    <label class="keep-card-check-item">
                        <input type="checkbox" class="todo-checkbox" data-card-check-note="${id}" data-card-check-item="${escapeHtml(it.id)}">
                        <span>${escapeHtml(it.text)}</span>
                    </label>
                `).join('')}
                ${hiddenCount > 0 ? `<span class="pasidea-caption keep-card-more">+ 他 ${hiddenCount} 件の未完了項目</span>` : ''}
                ${checked.length > 0 ? `
                    <div class="keep-card-checked-summary">
                        ${checked.slice(0, 3).map(it => `
                            <label class="keep-card-check-item is-checked">
                                <input type="checkbox" class="todo-checkbox" checked data-card-check-note="${id}" data-card-check-item="${escapeHtml(it.id)}">
                                <span>${escapeHtml(it.text)}</span>
                            </label>
                        `).join('')}
                        ${checked.length > 3 ? `<span class="pasidea-caption">+ 完了済み 他 ${checked.length - 3} 件</span>` : ''}
                    </div>
                ` : ''}
            </div>
        `;
    } else {
        const safeHtml = note.html ? sanitizeMemoHtml(note.html) : plainTextToHtml(note.content);
        bodyHtml = `<div class="keep-card-rich-body" data-open-note="${id}">${safeHtml || '<span class="pasidea-caption">空白のメモ</span>'}</div>`;
    }

    const labelsHtml = (note.labels || []).length > 0
        ? `<div class="keep-card-labels">
            ${note.labels.map(lbl => `<button type="button" class="pasidea-badge keep-card-label-pill" data-keep-scope="label:${escapeHtml(lbl)}">#${escapeHtml(lbl)}</button>`).join('')}
            ${note.archived ? '<span class="pasidea-badge">アーカイブ</span>' : ''}
        </div>`
        : (note.archived ? '<div class="keep-card-labels"><span class="pasidea-badge">アーカイブ</span></div>' : '');

    const paletteOpen = cardPaletteOpenId === note.id;

    return `
        <article class="keep-note-card ${note.color === 'default' ? 'pasidea-glass' : ''}" data-note-id="${id}" data-note-color="${escapeHtml(note.color || 'default')}">
            <header class="keep-card-header">
                <button type="button" class="keep-card-title-btn" data-open-note="${id}">
                    ${note.title ? `<strong class="keep-card-title">${escapeHtml(note.title)}</strong>` : '<span class="keep-card-untitled pasidea-caption">無題のメモ</span>'}
                </button>
                ${!isTrashed ? `
                    <button type="button" class="pasidea-icon-button keep-pin-btn ${note.pinned ? 'is-pinned' : ''}" data-pin-note="${id}" aria-pressed="${Boolean(note.pinned)}" aria-label="${note.pinned ? '固定を解除' : '上部に固定'}" title="${note.pinned ? '固定を解除' : '上部に固定'}">
                        <span class="pasidea-button-face"><svg class="pasidea-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M16 3H8v2l2 2v5l-3 3v2h4v4l1 1 1-1v-4h4v-2l-3-3V7l2-2V3Z"/></svg></span>
                    </button>
                ` : ''}
            </header>

            <div class="keep-card-content">
                ${bodyHtml}
            </div>

            ${labelsHtml}

            ${paletteOpen && !isTrashed ? `
                <div class="keep-card-inline-palette">
                    ${renderColorPaletteButtons(note.color, `data-card-set-color="${id}" data-color-val`)}
                </div>
            ` : ''}

            <footer class="keep-card-footer">
                <span class="pasidea-caption keep-card-time">${escapeHtml(formatNoteTimestamp(note.updatedAt))}</span>
                <div class="keep-card-actions">
                    ${isTrashed ? `
                        <button type="button" class="pasidea-button pasidea-button-secondary keep-card-text-btn" data-restore-note="${id}">
                            <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">undo</span><span>復元</span></span>
                        </button>
                        <button type="button" class="pasidea-button pasidea-button-danger keep-card-text-btn" data-purge-note="${id}">
                            <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">delete</span><span>完全削除</span></span>
                        </button>
                    ` : `
                        <button type="button" class="pasidea-icon-button" data-toggle-card-palette="${id}" aria-label="背景色を変更" title="背景色">
                            <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">contrast</span></span>
                        </button>
                        <button type="button" class="pasidea-icon-button" data-open-note="${id}" aria-label="メモを編集" title="編集">
                            <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">edit</span></span>
                        </button>
                        <button type="button" class="pasidea-icon-button" data-copy-note="${id}" aria-label="テキストをコピー" title="コピー">
                            <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">content_copy</span></span>
                        </button>
                        <button type="button" class="pasidea-icon-button" data-duplicate-note="${id}" aria-label="メモを複製" title="複製">
                            <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">bookmark_add</span></span>
                        </button>
                        <button type="button" class="pasidea-icon-button" data-archive-note="${id}" aria-label="${note.archived ? 'アーカイブ解除' : 'アーカイブ'}" title="${note.archived ? 'アーカイブ解除' : 'アーカイブ'}">
                            <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">${note.archived ? 'folder_open' : 'folder'}</span></span>
                        </button>
                        <button type="button" class="pasidea-icon-button" data-trash-note="${id}" aria-label="ゴミ箱へ移動" title="削除">
                            <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">delete</span></span>
                        </button>
                    `}
                </div>
            </footer>
        </article>
    `;
}

// ==========================================================================
// Card & Note Mutations
// ==========================================================================
function findNote(id) {
    return (userConfig.keepNotes || []).find(n => n.id === id);
}

function toggleNotePin(id) {
    const note = findNote(id);
    if (!note) return;
    note.pinned = !note.pinned;
    if (note.pinned && note.archived) note.archived = false;
    note.updatedAt = Date.now();
    persistKeepState();
    renderKeepApp();
    showToast(note.pinned ? 'メモを上部に固定しました' : '固定を解除しました');
}

function toggleNoteArchive(id) {
    const note = findNote(id);
    if (!note) return;
    const wasArchived = note.archived;
    note.archived = !wasArchived;
    if (note.archived) note.pinned = false;
    note.updatedAt = Date.now();
    persistKeepState();
    renderKeepApp();
    showToast(note.archived ? 'メモをアーカイブしました' : 'メモを一覧に戻しました', {
        actionLabel: '元に戻す',
        onAction: () => {
            note.archived = wasArchived;
            persistKeepState();
            renderKeepApp();
        }
    });
}

function moveNoteToTrash(id) {
    const note = findNote(id);
    if (!note) return;
    const prevPinned = note.pinned;
    note.trashed = true;
    note.pinned = false;
    note.updatedAt = Date.now();
    cardPaletteOpenId = null;
    persistKeepState();
    renderKeepApp();
    showToast('メモをゴミ箱に移動しました', {
        actionLabel: '元に戻す',
        onAction: () => {
            note.trashed = false;
            note.pinned = prevPinned;
            persistKeepState();
            renderKeepApp();
        }
    });
}

function restoreNoteFromTrash(id) {
    const note = findNote(id);
    if (!note) return;
    note.trashed = false;
    note.updatedAt = Date.now();
    persistKeepState();
    renderKeepApp();
    showToast('メモを復元しました');
}

async function purgeNotePermanently(id) {
    const note = findNote(id);
    if (!note) return;
    const ok = await confirmDialog({
        title: 'メモを完全に削除しますか？',
        message: `「${note.title || '無題のメモ'}」を完全に削除します。この操作は取り消せません。`,
        confirmLabel: '完全に削除',
        cancelLabel: 'キャンセル',
        danger: true
    });
    if (!ok) return;
    userConfig.keepNotes = (userConfig.keepNotes || []).filter(n => n.id !== id);
    persistKeepState();
    renderKeepApp();
    showToast('メモを完全に削除しました');
}

async function emptyKeepTrash() {
    const trashedCount = (userConfig.keepNotes || []).filter(n => n.trashed).length;
    if (trashedCount === 0) return;
    const ok = await confirmDialog({
        title: 'ゴミ箱を空にしますか？',
        message: `ゴミ箱内のメモ ${trashedCount}件をすべて完全に削除します。この操作は取り消せません。`,
        confirmLabel: 'すべて削除',
        cancelLabel: 'キャンセル',
        danger: true
    });
    if (!ok) return;
    userConfig.keepNotes = (userConfig.keepNotes || []).filter(n => !n.trashed);
    persistKeepState();
    renderKeepApp();
    showToast('ゴミ箱を空にしました');
}

function duplicateNote(id) {
    const note = findNote(id);
    if (!note) return;
    const now = Date.now();
    const clone = {
        ...structuredClone(note),
        id: uid('note'),
        title: note.title ? `${note.title}（コピー）` : 'メモのコピー',
        items: (note.items || []).map(it => ({ ...it, id: uid('item') })),
        createdAt: now,
        updatedAt: now
    };
    const idx = userConfig.keepNotes.findIndex(n => n.id === id);
    userConfig.keepNotes.splice(Math.max(0, idx + 1), 0, clone);
    persistKeepState();
    renderKeepApp();
    showToast('メモを複製しました');
}

// ==========================================================================
// Full Note Edit Modal (PDS5 Dialog)
// ==========================================================================
export function openKeepNoteModal(noteId) {
    const note = findNote(noteId);
    const dialog = document.getElementById('keep-edit-dialog');
    if (!note || !dialog) return;

    modalNoteId = note.id;
    modalDraft = structuredClone(note);
    if (modalDraft.type === 'checklist' && modalDraft.items.length === 0) {
        modalDraft.items = [{ id: uid('item'), text: '', checked: false }];
    }

    syncModalDomFromDraft(true);
    if (!dialog.open) dialog.showModal();
    document.getElementById('keep-modal-title')?.focus();
}

function syncModalDomFromDraft(resetEditorHtml = false) {
    const dialog = document.getElementById('keep-edit-dialog');
    if (!dialog || !modalDraft) return;

    dialog.dataset.noteColor = modalDraft.color || 'default';

    const titleInput = document.getElementById('keep-modal-title');
    if (titleInput && titleInput.value !== modalDraft.title) {
        titleInput.value = modalDraft.title || '';
    }

    const pinBtn = document.getElementById('keep-modal-pin');
    if (pinBtn) {
        pinBtn.setAttribute('aria-pressed', String(Boolean(modalDraft.pinned)));
        pinBtn.classList.toggle('is-pinned', Boolean(modalDraft.pinned));
    }

    const textStage = document.getElementById('keep-modal-text-stage');
    const listStage = document.getElementById('keep-modal-list-stage');
    const modeLabel = document.getElementById('keep-modal-mode-label');

    if (modalDraft.type === 'checklist') {
        if (textStage) textStage.hidden = true;
        if (listStage) listStage.hidden = false;
        if (modeLabel) modeLabel.textContent = 'テキストに変換';
        renderChecklistEditor('keep-modal-checklist', modalDraft.items, 'modal');
    } else {
        if (textStage) textStage.hidden = false;
        if (listStage) listStage.hidden = true;
        if (modeLabel) modeLabel.textContent = 'リストに変換';
        const editor = document.getElementById('keep-modal-editor');
        if (editor && resetEditorHtml) {
            editor.innerHTML = modalDraft.html || plainTextToHtml(modalDraft.content);
            updateEditorEmptyState(editor);
        }
    }

    const colorsHost = document.getElementById('keep-modal-colors');
    if (colorsHost) {
        colorsHost.innerHTML = renderColorPaletteButtons(modalDraft.color, 'data-modal-color');
    }

    const labelsHost = document.getElementById('keep-modal-labels');
    if (labelsHost) {
        labelsHost.innerHTML = renderLabelPickerHtml(modalDraft.labels || [], 'data-modal-label', 'keep-modal-new-label');
    }

    renderDraftSelectedLabels('keep-modal-active-labels', modalDraft.labels || [], 'modal');
    updateModalCharCount();
}

function updateModalCharCount() {
    const metaEl = document.getElementById('keep-modal-meta');
    if (!metaEl || !modalDraft) return;
    const text = modalDraft.type === 'checklist'
        ? (modalDraft.items || []).map(i => i.text).join('')
        : (modalDraft.content || '');
    const count = Array.from(text.replace(/\n/g, '')).length;
    metaEl.textContent = `${count.toLocaleString('ja-JP')}文字 · 更新 ${formatNoteTimestamp(modalDraft.updatedAt)}`;
}

function toggleModalChecklistMode() {
    if (!modalDraft) return;
    if (modalDraft.type === 'text') {
        const editor = document.getElementById('keep-modal-editor');
        const raw = editor ? (editor.innerText || editor.textContent || '') : (modalDraft.content || '');
        const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
        modalDraft.type = 'checklist';
        modalDraft.items = lines.length > 0
            ? lines.map(line => ({
                id: uid('item'),
                text: line.replace(/^[☐☑✓]\s*/, ''),
                checked: /^[☑✓]/.test(line)
            }))
            : [{ id: uid('item'), text: '', checked: false }];
    } else {
        const lines = (modalDraft.items || []).map(i => i.text.trim()).filter(Boolean);
        modalDraft.type = 'text';
        modalDraft.content = lines.join('\n');
        modalDraft.html = plainTextToHtml(modalDraft.content);
    }
    syncModalDomFromDraft(true);
}

export function saveAndCloseKeepModal() {
    const dialog = document.getElementById('keep-edit-dialog');
    if (!modalNoteId || !modalDraft) {
        if (dialog?.open) dialog.close();
        return;
    }

    const titleEl = document.getElementById('keep-modal-title');
    if (titleEl) modalDraft.title = titleEl.value.trim();

    if (modalDraft.type === 'text') {
        const editor = document.getElementById('keep-modal-editor');
        if (editor) {
            modalDraft.content = (editor.innerText || editor.textContent || '').replace(/\r\n/g, '\n').trim();
            modalDraft.html = sanitizeMemoHtml(editor.innerHTML);
        }
    } else {
        modalDraft.items = (modalDraft.items || [])
            .map(i => ({ ...i, text: (i.text || '').trim() }))
            .filter(i => i.text.length > 0);
    }

    const target = findNote(modalNoteId);
    if (target) {
        Object.assign(target, {
            title: modalDraft.title,
            type: modalDraft.type,
            content: modalDraft.type === 'text' ? modalDraft.content : '',
            html: modalDraft.type === 'text' ? modalDraft.html : '',
            items: modalDraft.type === 'checklist' ? modalDraft.items : [],
            color: modalDraft.color,
            pinned: modalDraft.pinned,
            labels: [...(modalDraft.labels || [])],
            updatedAt: Date.now()
        });
        persistKeepState('変更を保存しました');
    }

    modalNoteId = null;
    modalDraft = null;
    if (dialog?.open) dialog.close();
    renderKeepApp();
}

// ==========================================================================
// Label Management Dialog
// ==========================================================================
function openLabelManagerDialog() {
    const dialog = document.getElementById('keep-labels-dialog');
    if (!dialog) return;
    renderLabelManagerList();
    if (!dialog.open) dialog.showModal();
    document.getElementById('keep-manager-new-label')?.focus();
}

function renderLabelManagerList() {
    const host = document.getElementById('keep-manager-label-list');
    if (!host) return;
    const labels = userConfig.keepLabels || [];
    if (labels.length === 0) {
        host.innerHTML = '<p class="pasidea-caption">ラベルはまだありません。</p>';
        return;
    }
    host.innerHTML = labels.map(lbl => {
        const count = (userConfig.keepNotes || []).filter(n => !n.trashed && (n.labels || []).includes(lbl)).length;
        return `
            <div class="keep-manager-row">
                <span class="keep-manager-name"><strong>#${escapeHtml(lbl)}</strong> <span class="pasidea-caption">(${count}件)</span></span>
                <button type="button" class="pasidea-icon-button" data-delete-global-label="${escapeHtml(lbl)}" aria-label="ラベル ${escapeHtml(lbl)} を削除">
                    <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">delete</span></span>
                </button>
            </div>
        `;
    }).join('');
}

function createNewLabel(rawName, attachDraft = null) {
    const clean = String(rawName || '').replace(/^#+/, '').trim().slice(0, 24);
    if (!clean) return false;
    if (!Array.isArray(userConfig.keepLabels)) userConfig.keepLabels = [];
    if (!userConfig.keepLabels.includes(clean)) {
        userConfig.keepLabels.push(clean);
    }
    if (attachDraft && Array.isArray(attachDraft.labels) && !attachDraft.labels.includes(clean)) {
        attachDraft.labels.push(clean);
    }
    persistKeepState();
    return true;
}

// ==========================================================================
// Checklist Event Helpers
// ==========================================================================
function getChecklistContextTarget(ctx) {
    if (ctx === 'modal' && modalDraft) {
        return {
            items: modalDraft.items,
            containerId: 'keep-modal-checklist',
            onUpdate: () => updateModalCharCount()
        };
    }
    return {
        items: composerState.items,
        containerId: 'keep-compose-checklist',
        onUpdate: () => updateMemoStatus()
    };
}

function bindChecklistDelegation(rootEl) {
    if (!rootEl) return;

    rootEl.addEventListener('input', (e) => {
        const textInput = e.target.closest('[data-cl-text]');
        if (!textInput) return;
        const ctx = getChecklistContextTarget(textInput.dataset.clCtx);
        const item = ctx.items.find(i => i.id === textInput.dataset.clText);
        if (item) {
            item.text = textInput.value;
            ctx.onUpdate();
        }
    });

    rootEl.addEventListener('change', (e) => {
        const checkInput = e.target.closest('[data-cl-check]');
        if (!checkInput) return;
        const ctxKey = checkInput.dataset.clCtx;
        const ctx = getChecklistContextTarget(ctxKey);
        const item = ctx.items.find(i => i.id === checkInput.dataset.clCheck);
        if (item) {
            item.checked = checkInput.checked;
            renderChecklistEditor(ctx.containerId, ctx.items, ctxKey);
            ctx.onUpdate();
        }
    });

    rootEl.addEventListener('click', (e) => {
        const addBtn = e.target.closest('[data-cl-add]');
        if (addBtn) {
            const ctxKey = addBtn.dataset.clAdd;
            const ctx = getChecklistContextTarget(ctxKey);
            const newItem = { id: uid('item'), text: '', checked: false };
            ctx.items.push(newItem);
            renderChecklistEditor(ctx.containerId, ctx.items, ctxKey);
            document.querySelector(`#${ctx.containerId} [data-cl-text="${newItem.id}"]`)?.focus();
            return;
        }
        const remBtn = e.target.closest('[data-cl-remove]');
        if (remBtn) {
            const ctxKey = remBtn.dataset.clCtx;
            const ctx = getChecklistContextTarget(ctxKey);
            const idx = ctx.items.findIndex(i => i.id === remBtn.dataset.clRemove);
            if (idx >= 0) ctx.items.splice(idx, 1);
            if (ctx.items.length === 0) ctx.items.push({ id: uid('item'), text: '', checked: false });
            renderChecklistEditor(ctx.containerId, ctx.items, ctxKey);
            ctx.onUpdate();
        }
    });

    rootEl.addEventListener('keydown', (e) => {
        const textInput = e.target.closest('[data-cl-text]');
        if (!textInput || e.isComposing || e.keyCode === 229) return;
        const ctxKey = textInput.dataset.clCtx;
        const ctx = getChecklistContextTarget(ctxKey);
        const idx = ctx.items.findIndex(i => i.id === textInput.dataset.clText);
        if (idx < 0) return;

        if (e.key === 'Enter') {
            e.preventDefault();
            const newItem = { id: uid('item'), text: '', checked: false };
            ctx.items.splice(idx + 1, 0, newItem);
            renderChecklistEditor(ctx.containerId, ctx.items, ctxKey);
            document.querySelector(`#${ctx.containerId} [data-cl-text="${newItem.id}"]`)?.focus();
        } else if (e.key === 'Backspace' && textInput.value === '' && ctx.items.length > 1) {
            e.preventDefault();
            const prevItem = ctx.items[Math.max(0, idx - 1)];
            ctx.items.splice(idx, 1);
            renderChecklistEditor(ctx.containerId, ctx.items, ctxKey);
            const focusEl = document.querySelector(`#${ctx.containerId} [data-cl-text="${prevItem.id}"]`);
            if (focusEl) {
                focusEl.focus();
                focusEl.setSelectionRange(focusEl.value.length, focusEl.value.length);
            }
        }
    });
}

function bindRichEditorEvents(editorId, onSync) {
    const editor = document.getElementById(editorId);
    if (!editor) return;
    editor.addEventListener('focus', () => {
        activeRichEditorId = editorId;
    });
    editor.addEventListener('input', () => {
        saveSelection(editor);
        updateEditorEmptyState(editor);
        onSync(editor);
    });
    editor.addEventListener('keyup', () => saveSelection(editor));
    editor.addEventListener('mouseup', () => saveSelection(editor));
    editor.addEventListener('keydown', (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
            event.preventDefault();
            if (editorId === 'keep-modal-editor') saveAndCloseKeepModal();
            else saveAndCloseKeepComposer();
            return;
        }
        if ((event.ctrlKey || event.metaKey) && !event.shiftKey) {
            const key = event.key.toLowerCase();
            if (key === 'b') { event.preventDefault(); formatMemo('bold', null, editorId); }
            else if (key === 'i') { event.preventDefault(); formatMemo('italic', null, editorId); }
            else if (key === 'u') { event.preventDefault(); formatMemo('underline', null, editorId); }
        }
    });
}

// ==========================================================================
// Initialization
// ==========================================================================
export function initMemoEditor() {
    if (typeof document === 'undefined') return;
    ensureKeepNotesInitialized();

    const memoRoot = document.getElementById('view-memo');
    if (!memoRoot) return;

    // Prevent toolbar buttons from stealing contenteditable selection
    document.querySelectorAll('.memo-toolbar').forEach(tb => {
        tb.addEventListener('mousedown', (e) => {
            if (e.target?.closest?.('button')) e.preventDefault();
        });
    });

    // Bind Rich Text Editors
    bindRichEditorEvents('memo-editor', (editor) => {
        composerState.content = (editor.innerText || editor.textContent || '').replace(/\r\n/g, '\n').replace(/\n$/, '');
        composerState.html = sanitizeMemoHtml(editor.innerHTML);
        updateMemoStatus();
    });
    bindRichEditorEvents('keep-modal-editor', (editor) => {
        if (!modalDraft) return;
        modalDraft.content = (editor.innerText || editor.textContent || '').replace(/\r\n/g, '\n').replace(/\n$/, '');
        modalDraft.html = sanitizeMemoHtml(editor.innerHTML);
        updateModalCharCount();
    });

    // Bind Checklist containers
    bindChecklistDelegation(document.getElementById('keep-compose-list-wrap'));
    bindChecklistDelegation(document.getElementById('keep-modal-list-stage'));

    // Quick Composer Triggers
    document.getElementById('keep-quick-take')?.addEventListener('click', () => openKeepComposer('text', false));
    document.getElementById('keep-quick-checklist-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openKeepComposer('checklist', false);
    });
    document.getElementById('keep-quick-pinned-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openKeepComposer('text', true);
    });

    document.getElementById('keep-compose-title')?.addEventListener('input', (e) => {
        composerState.title = e.target.value;
    });
    document.getElementById('keep-compose-title')?.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            e.preventDefault();
            saveAndCloseKeepComposer();
        }
    });

    document.getElementById('keep-compose-pin')?.addEventListener('click', () => {
        composerState.pinned = !composerState.pinned;
        syncComposerDomFromState();
    });
    document.getElementById('keep-compose-mode-btn')?.addEventListener('click', toggleComposerChecklistMode);
    document.getElementById('keep-compose-color-btn')?.addEventListener('click', () => {
        composerShowColors = !composerShowColors;
        if (composerShowColors) composerShowLabels = false;
        syncComposerDomFromState();
    });
    document.getElementById('keep-compose-label-btn')?.addEventListener('click', () => {
        composerShowLabels = !composerShowLabels;
        if (composerShowLabels) composerShowColors = false;
        syncComposerDomFromState();
    });
    document.getElementById('keep-compose-save-btn')?.addEventListener('click', saveAndCloseKeepComposer);
    document.getElementById('keep-compose-cancel-btn')?.addEventListener('click', cancelKeepComposer);

    // Search & View Mode Toggle
    const searchInput = document.getElementById('keep-search-input');
    const searchClear = document.getElementById('keep-search-clear');
    searchInput?.addEventListener('input', () => {
        keepSearchQuery = searchInput.value;
        if (searchClear) searchClear.hidden = !keepSearchQuery;
        renderKeepApp();
    });
    searchClear?.addEventListener('click', () => {
        keepSearchQuery = '';
        if (searchInput) {
            searchInput.value = '';
            searchInput.focus();
        }
        searchClear.hidden = true;
        renderKeepApp();
    });

    document.querySelectorAll('[data-keep-view]').forEach(btn => {
        btn.addEventListener('click', () => {
            userConfig.keepViewMode = btn.dataset.keepView === 'list' ? 'list' : 'grid';
            save();
            renderKeepApp();
        });
    });

    document.getElementById('keep-empty-trash-btn')?.addEventListener('click', () => void emptyKeepTrash());

    // Delegated clicks inside Memo View
    memoRoot.addEventListener('click', (e) => {
        const scopeBtn = e.target.closest('[data-keep-scope]');
        if (scopeBtn) {
            keepScope = scopeBtn.dataset.keepScope || 'notes';
            renderKeepApp();
            return;
        }

        if (e.target.closest('#keep-manage-labels-btn')) {
            openLabelManagerDialog();
            return;
        }

        const composeColorBtn = e.target.closest('[data-compose-color]');
        if (composeColorBtn) {
            composerState.color = composeColorBtn.dataset.composeColor;
            syncComposerDomFromState();
            return;
        }

        const createLblBtn = e.target.closest('[data-create-label-for]');
        if (createLblBtn) {
            const inputId = createLblBtn.dataset.createLabelFor;
            const inp = document.getElementById(inputId);
            if (inp && createNewLabel(inp.value, composerState)) {
                inp.value = '';
                syncComposerDomFromState();
                renderKeepApp();
            }
            return;
        }

        const remDraftLbl = e.target.closest('[data-remove-draft-label]');
        if (remDraftLbl) {
            const lbl = remDraftLbl.dataset.removeDraftLabel;
            if (remDraftLbl.dataset.labelCtx === 'composer') {
                composerState.labels = composerState.labels.filter(l => l !== lbl);
                syncComposerDomFromState();
            }
            return;
        }

        // Card actions
        const pinBtn = e.target.closest('[data-pin-note]');
        if (pinBtn) { toggleNotePin(pinBtn.dataset.pinNote); return; }

        const palToggle = e.target.closest('[data-toggle-card-palette]');
        if (palToggle) {
            const id = palToggle.dataset.toggleCardPalette;
            cardPaletteOpenId = cardPaletteOpenId === id ? null : id;
            renderKeepApp();
            return;
        }

        const cardSetColor = e.target.closest('[data-card-set-color]');
        if (cardSetColor) {
            const note = findNote(cardSetColor.dataset.cardSetColor);
            if (note) {
                note.color = cardSetColor.dataset.colorVal || 'default';
                note.updatedAt = Date.now();
                cardPaletteOpenId = null;
                persistKeepState();
                renderKeepApp();
            }
            return;
        }

        const copyBtn = e.target.closest('[data-copy-note]');
        if (copyBtn) { void copyMemoContent(copyBtn.dataset.copyNote); return; }

        const dupBtn = e.target.closest('[data-duplicate-note]');
        if (dupBtn) { duplicateNote(dupBtn.dataset.duplicateNote); return; }

        const archBtn = e.target.closest('[data-archive-note]');
        if (archBtn) { toggleNoteArchive(archBtn.dataset.archiveNote); return; }

        const trashBtn = e.target.closest('[data-trash-note]');
        if (trashBtn) { moveNoteToTrash(trashBtn.dataset.trashNote); return; }

        const restoreBtn = e.target.closest('[data-restore-note]');
        if (restoreBtn) { restoreNoteFromTrash(restoreBtn.dataset.restoreNote); return; }

        const purgeBtn = e.target.closest('[data-purge-note]');
        if (purgeBtn) { void purgeNotePermanently(purgeBtn.dataset.purgeNote); return; }

        const openBtn = e.target.closest('[data-open-note]');
        if (openBtn && !e.target.closest('a, input, .keep-card-check-item')) {
            const targetNote = findNote(openBtn.dataset.openNote);
            if (targetNote && !targetNote.trashed) openKeepNoteModal(targetNote.id);
        }
    });

    memoRoot.addEventListener('change', (e) => {
        const composeLblCheck = e.target.closest('[data-compose-label]');
        if (composeLblCheck) {
            const lbl = composeLblCheck.dataset.composeLabel;
            if (composeLblCheck.checked) {
                if (!composerState.labels.includes(lbl)) composerState.labels.push(lbl);
            } else {
                composerState.labels = composerState.labels.filter(l => l !== lbl);
            }
            renderDraftSelectedLabels('keep-compose-active-labels', composerState.labels, 'composer');
            return;
        }

        // Direct checkbox toggle on Keep Card
        const cardCheck = e.target.closest('[data-card-check-note]');
        if (cardCheck) {
            const note = findNote(cardCheck.dataset.cardCheckNote);
            const item = note?.items?.find(i => i.id === cardCheck.dataset.cardCheckItem);
            if (note && item) {
                item.checked = cardCheck.checked;
                note.updatedAt = Date.now();
                persistKeepState();
                renderKeepApp();
            }
        }
    });

    // Modal Events
    const editDialog = document.getElementById('keep-edit-dialog');
    if (editDialog) {
        document.getElementById('keep-modal-title')?.addEventListener('input', (e) => {
            if (modalDraft) modalDraft.title = e.target.value;
        });
        document.getElementById('keep-modal-pin')?.addEventListener('click', () => {
            if (!modalDraft) return;
            modalDraft.pinned = !modalDraft.pinned;
            syncModalDomFromDraft(false);
        });
        document.getElementById('keep-modal-mode-btn')?.addEventListener('click', toggleModalChecklistMode);
        document.getElementById('keep-modal-copy-btn')?.addEventListener('click', () => void copyMemoContent());
        document.getElementById('keep-modal-save-btn')?.addEventListener('click', saveAndCloseKeepModal);
        document.getElementById('keep-modal-close-btn')?.addEventListener('click', saveAndCloseKeepModal);

        editDialog.querySelectorAll('[data-modal-fmt]').forEach(btn => {
            btn.addEventListener('click', () => formatMemo(btn.dataset.modalFmt, null, 'keep-modal-editor'));
        });

        editDialog.addEventListener('click', (e) => {
            const colBtn = e.target.closest('[data-modal-color]');
            if (colBtn && modalDraft) {
                modalDraft.color = colBtn.dataset.modalColor;
                syncModalDomFromDraft(false);
                return;
            }
            const createBtn = e.target.closest('[data-create-label-for="keep-modal-new-label"]');
            if (createBtn && modalDraft) {
                const inp = document.getElementById('keep-modal-new-label');
                if (inp && createNewLabel(inp.value, modalDraft)) {
                    inp.value = '';
                    syncModalDomFromDraft(false);
                    renderKeepApp();
                }
                return;
            }
            const remLbl = e.target.closest('[data-remove-draft-label]');
            if (remLbl && modalDraft) {
                modalDraft.labels = (modalDraft.labels || []).filter(l => l !== remLbl.dataset.removeDraftLabel);
                syncModalDomFromDraft(false);
            }
        });

        editDialog.addEventListener('change', (e) => {
            const lblCheck = e.target.closest('[data-modal-label]');
            if (lblCheck && modalDraft) {
                const lbl = lblCheck.dataset.modalLabel;
                if (!Array.isArray(modalDraft.labels)) modalDraft.labels = [];
                if (lblCheck.checked) {
                    if (!modalDraft.labels.includes(lbl)) modalDraft.labels.push(lbl);
                } else {
                    modalDraft.labels = modalDraft.labels.filter(l => l !== lbl);
                }
                renderDraftSelectedLabels('keep-modal-active-labels', modalDraft.labels, 'modal');
            }
        });
    }

    // Label Manager Dialog Events
    const labelsDialog = document.getElementById('keep-labels-dialog');
    if (labelsDialog) {
        document.getElementById('keep-labels-dialog-close')?.addEventListener('click', () => labelsDialog.close());
        document.getElementById('keep-labels-dialog-done')?.addEventListener('click', () => labelsDialog.close());
        document.getElementById('keep-manager-add-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const inp = document.getElementById('keep-manager-new-label');
            if (inp && createNewLabel(inp.value)) {
                inp.value = '';
                renderLabelManagerList();
                renderKeepApp();
            }
        });
        labelsDialog.addEventListener('click', (e) => {
            const delBtn = e.target.closest('[data-delete-global-label]');
            if (!delBtn) return;
            const targetLbl = delBtn.dataset.deleteGlobalLabel;
            userConfig.keepLabels = (userConfig.keepLabels || []).filter(l => l !== targetLbl);
            for (const n of (userConfig.keepNotes || [])) {
                if (Array.isArray(n.labels)) n.labels = n.labels.filter(l => l !== targetLbl);
            }
            if (keepScope === `label:${targetLbl}`) keepScope = 'notes';
            persistKeepState();
            renderLabelManagerList();
            renderKeepApp();
        });
    }

    syncComposerDomFromState();
    renderKeepApp();
}
