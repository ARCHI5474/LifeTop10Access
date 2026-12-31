/* LifeTop - Enhanced Integrated Search Engine (Pure & Offline)
 * Cross-indexes Tasks, Quick Memo lines, User Bookmarks & Folders, 160 Curated Category Sites,
 * Calendar Events, Workspace Projects/Files, GameBox+ 12 Titles, and System Quick Actions.
 */
import { escapeHTML as esc } from './mini-model.js?v=1';

export const SEARCH_KIND_META = Object.freeze({
    '': { label: 'すべて', glyph: 'search' },
    task: { label: 'タスク', glyph: 'check_circle' },
    memo: { label: 'メモ', glyph: 'edit_note' },
    bookmark: { label: 'サイト', glyph: 'bookmarks' },
    event: { label: '予定', glyph: 'calendar_month' },
    game: { label: 'ゲーム', glyph: 'sports_esports' },
    tool: { label: '設定', glyph: 'dashboard_customize' },
    workspace: { label: 'ファイル', glyph: 'folder_open' }
});

const BUILTIN_TOOLS = Object.freeze([
    {
        id: 'timer',
        title: 'タイマーを開く',
        subtitle: 'Quickクロック · カウントダウン計測・プリセット',
        keywords: 'timer タイマー アラーム ポモドーロ 時間 計測 clock',
        glyph: 'timer',
        cta: '移動'
    },
    {
        id: 'stopwatch',
        title: 'ストップウォッチを開く',
        subtitle: 'Quickクロック · ラップタイム計測',
        keywords: 'stopwatch ストップウォッチ ラップ 秒時計 計測 clock',
        glyph: 'pace',
        cta: '移動'
    },
    {
        id: 'add-bookmark',
        title: 'サイトを追加',
        subtitle: 'Quickアクセス · 新しいブックマークを登録',
        keywords: 'bookmark ブックマーク サイト リンク url 追加 登録',
        glyph: 'add_link',
        cta: '開く'
    },
    {
        id: 'add-folder',
        title: 'ブックマークフォルダを作成',
        subtitle: 'Quickアクセス · サイトをまとめる新規フォルダ',
        keywords: 'folder フォルダ ブックマーク 整理 作成 追加',
        glyph: 'create_new_folder',
        cta: '開く'
    },
    {
        id: 'add-task',
        title: '新しいタスクを追加',
        subtitle: 'Quickタスク · 期限・優先度付きタスクを作成',
        keywords: 'task todo タスク やること 追加 作成 期限',
        glyph: 'check_circle',
        cta: '作成'
    },
    {
        id: 'add-memo',
        title: '新しいKeepメモを作成',
        subtitle: 'Keepメモ · テキスト・チェックリスト・色分けノートを作成',
        keywords: 'keep memo メモ ノート チェックリスト 追加 作成',
        glyph: 'lightbulb',
        cta: '作成'
    },
    {
        id: 'add-event',
        title: '新しい予定を作成',
        subtitle: 'カレンダー · 日時・繰り返し・通知を設定',
        keywords: 'event calendar カレンダー 予定 スケジュール 追加 登録',
        glyph: 'calendar_month',
        cta: '作成'
    },
    {
        id: 'calendar',
        title: 'カレンダーを開く',
        subtitle: '月・週・一覧ビューで予定とタスク期限を確認',
        keywords: 'calendar カレンダー 予定 月間 週間 スケジュール',
        glyph: 'calendar_month',
        cta: '開く'
    },
    {
        id: 'gamebox',
        title: 'GameBox + カタログを開く',
        subtitle: '本格チェス・本格数独9×9と10の定番ミニゲーム',
        keywords: 'gamebox ゲーム ミニゲーム 本格 遊び リフレッシュ',
        glyph: 'sports_esports',
        cta: '起動'
    },
    {
        id: 'stability',
        title: '安定性チェックを実行',
        subtitle: '描画FPS・応答遅延・端末保存の5軸リアルタイム診断',
        keywords: 'stability 安定性 診断 チェック パフォーマンス fps 保存 テスト',
        glyph: 'check_circle',
        cta: '診断'
    },
    {
        id: 'appearance',
        title: 'カラーコンビ・壁紙を変更',
        subtitle: 'Quickパネル · 8種のOKLCH配色と12種の空間壁紙',
        keywords: 'theme color wallpaper カラー テーマ 壁紙 背景 ダーク ライト 配色 設定',
        glyph: 'contrast',
        cta: '設定'
    },
    {
        id: 'profile',
        title: 'プロフィール・表示名を編集',
        subtitle: 'Quickパネル · ユーザー名とアバターアイコン設定',
        keywords: 'profile user プロフィール 名前 アイコン アバター 設定',
        glyph: 'person',
        cta: '設定'
    },
    {
        id: 'clock-settings',
        title: '時計フォント・表示形式の設定',
        subtitle: 'Quickパネル · 12時間表記・秒表示・時計書体',
        keywords: 'clock font 時計 フォント 12時間 秒 表示密度 設定',
        glyph: 'schedule',
        cta: '設定'
    }
]);

function extractDomain(url) {
    try {
        return url ? new URL(url).hostname.replace(/^www\./, '') : '';
    } catch {
        return '';
    }
}

function formatEventDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (!Number.isFinite(+d)) return '';
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function tokenizeSearchQuery(query) {
    return String(query ?? '')
        .toLocaleLowerCase()
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 8);
}

export function highlightSearchText(text, query) {
    const raw = String(text ?? '');
    const tokens = tokenizeSearchQuery(query);
    if (!tokens.length || !raw) return esc(raw);

    const escapedTokens = [...new Set(tokens)]
        .sort((a, b) => b.length - a.length)
        .map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    if (!escapedTokens.length) return esc(raw);

    const regex = new RegExp(`(${escapedTokens.join('|')})`, 'gi');
    const parts = raw.split(regex);
    if (parts.length === 1) return esc(raw);

    const tokenSet = new Set(tokens);
    return parts.map(part => {
        if (!part) return '';
        return tokenSet.has(part.toLocaleLowerCase())
            ? `<mark class="cc-highlight">${esc(part)}</mark>`
            : esc(part);
    }).join('');
}

const WEB_SEARCH_ENGINES = Object.freeze({
    google: { name: 'Google', baseUrl: 'https://www.google.com/search', param: 'q' },
    bing: { name: 'Bing', baseUrl: 'https://www.bing.com/search', param: 'q' },
    duckduckgo: { name: 'DuckDuckGo', baseUrl: 'https://duckduckgo.com/', param: 'q' },
    yahoo: { name: 'Yahoo! JAPAN', baseUrl: 'https://search.yahoo.co.jp/search', param: 'p' }
});

export function buildWebSearchAction(query, engineKey = 'google') {
    const trimmed = String(query ?? '').trim();
    if (!trimmed) return null;
    const engine = WEB_SEARCH_ENGINES[engineKey] || WEB_SEARCH_ENGINES.google;
    const url = new URL(engine.baseUrl);
    url.searchParams.set(engine.param, trimmed);
    return {
        engineName: engine.name,
        query: trimmed,
        url: url.href,
        title: `${engine.name}で「${trimmed}」をWeb検索`,
        subtitle: `${engine.name} 検索結果を新しいタブで開きます`
    };
}

export function buildSearchCatalog({
    todoList = [],
    keepNotes = [],
    memo = '',
    bookmarks = [],
    fixedBookmarks = {},
    events = [],
    projects = [],
    folders = [],
    files = [],
    games = []
} = {}) {
    const items = [];

    // 1. Tasks
    for (const t of (todoList || [])) {
        if (!t || !t.text) continue;
        const statusLabel = t.completed ? '完了' : t.status === 'doing' ? '進行中' : '未完了';
        const metaParts = [statusLabel];
        if (t.priority) metaParts.push('★ 優先');
        if (t.due) metaParts.push(`期限 ${t.due}`);
        if (t.description) metaParts.push(t.description.slice(0, 60));
        items.push({
            kind: 'task',
            action: 'result-task',
            id: String(t.id),
            secondaryAction: 'toggle',
            secondaryLabel: t.completed ? '未完了に戻す' : '完了にする',
            completed: Boolean(t.completed),
            title: String(t.text),
            subtitle: metaParts.join(' · '),
            keywords: `${t.text} ${t.description || ''} ${statusLabel} ${t.due || ''} タスク todo`,
            glyph: 'check_circle',
            cta: '編集',
            basePriority: t.completed ? 65 : (t.priority ? 96 : 90)
        });
    }

    // 2. Keep Notes (multi-functional PDS5 notes) with fallback to legacy Quick Memo lines
    const liveKeepNotes = Array.isArray(keepNotes)
        ? keepNotes.filter(n => n && typeof n === 'object' && !n.trashed)
        : [];
    if (liveKeepNotes.length > 0) {
        liveKeepNotes.forEach((n, pos) => {
            const checkItems = Array.isArray(n.items) ? n.items.filter(i => i && String(i.text || '').trim()) : [];
            const checklistSummary = checkItems
                .map(i => `${i.checked ? '☑' : '☐'} ${String(i.text).trim()}`)
                .join(' · ');
            const plainBody = n.type === 'checklist'
                ? checklistSummary
                : String(n.content || '').replace(/\s+/g, ' ').trim();
            const firstLine = plainBody.split(/[\r\n]+/)[0] || '';
            const titleText = String(n.title || '').trim() || firstLine.slice(0, 80) || '無題のメモ';
            const labels = Array.isArray(n.labels) ? n.labels.filter(Boolean) : [];
            const labelTags = labels.map(l => `#${l}`).join(' ');
            const metaParts = [
                n.pinned ? '固定メモ' : (n.archived ? 'アーカイブ' : 'Keepメモ')
            ];
            if (n.type === 'checklist') {
                const doneCnt = checkItems.filter(i => i.checked).length;
                metaParts.push(`リスト ${doneCnt}/${checkItems.length}`);
            }
            if (labelTags) metaParts.push(labelTags);
            if (plainBody && plainBody !== titleText) metaParts.push(plainBody.slice(0, 72));

            items.push({
                kind: 'memo',
                action: 'result-keep-note',
                id: String(n.id || ''),
                title: titleText.slice(0, 120),
                subtitle: metaParts.join(' · '),
                keywords: `${n.title || ''} ${plainBody} ${labelTags} keep メモ memo ノート ${n.pinned ? '固定' : ''}`,
                glyph: n.type === 'checklist' ? 'check_box' : 'lightbulb',
                cta: '開く',
                basePriority: n.archived ? 68 : (n.pinned ? 92 : 85),
                defaultVisible: !n.archived && pos < 6
            });
        });
    } else {
        const rawMemo = String(memo || '').trim();
        if (rawMemo) {
            const lines = rawMemo.split(/\r?\n/).map((line, idx) => ({ line: line.trim(), idx: idx + 1 })).filter(x => x.line);
            lines.slice(0, 60).forEach(({ line, idx }, pos) => {
                items.push({
                    kind: 'memo',
                    action: 'result-memo',
                    id: String(idx),
                    title: line.slice(0, 120),
                    subtitle: `Quickメモ · ${idx}行目（全${rawMemo.length}文字）`,
                    keywords: `${line} メモ memo ノート`,
                    glyph: 'edit_note',
                    cta: 'メモへ移動',
                    basePriority: pos === 0 ? 86 : 74,
                    defaultVisible: pos === 0
                });
            });
        } else {
            items.push({
                kind: 'memo',
                action: 'result-memo',
                id: '',
                title: 'Keepメモを開く',
                subtitle: 'テキスト・チェックリスト・ラベル対応ノートに書き留める',
                keywords: 'Keepメモ Quickメモ メモ ノート 下書き memo',
                glyph: 'lightbulb',
                cta: '入力する',
                basePriority: 70,
                defaultVisible: true
            });
        }
    }

    // 3. Personal Bookmarks & Bookmark Folders
    for (const entry of (bookmarks || [])) {
        if (!entry) continue;
        if (entry.type === 'folder') {
            const children = Array.isArray(entry.children) ? entry.children : [];
            items.push({
                kind: 'bookmark',
                action: 'result-bm-folder',
                id: String(entry.id || ''),
                title: String(entry.title || 'フォルダ'),
                subtitle: `ブックマークフォルダ · ${children.length}サイト収録`,
                keywords: `${entry.title || ''} フォルダ ブックマーク ${children.map(c => c?.title || '').join(' ')}`,
                glyph: 'folder',
                cta: 'フォルダを開く',
                basePriority: 88
            });
            for (const child of children) {
                if (!child?.url) continue;
                const domain = extractDomain(child.url);
                items.push({
                    kind: 'bookmark',
                    action: 'result-bookmark',
                    id: String(child.url),
                    title: String(child.title || domain || child.url),
                    subtitle: `📁 ${entry.title || 'フォルダ'}${domain ? ` · ${domain}` : ''}`,
                    keywords: `${child.title || ''} ${entry.title || ''} ${domain} ${child.url} ブックマーク`,
                    glyph: 'bookmarks',
                    cta: '新しいタブ',
                    external: true,
                    basePriority: 87
                });
            }
        } else if (entry.url) {
            const domain = extractDomain(entry.url);
            items.push({
                kind: 'bookmark',
                action: 'result-bookmark',
                id: String(entry.url),
                title: String(entry.title || domain || entry.url),
                subtitle: `マイブックマーク${domain ? ` · ${domain}` : ''}`,
                keywords: `${entry.title || ''} ${domain} ${entry.url} マイブックマーク`,
                glyph: 'bookmarks',
                cta: '新しいタブ',
                external: true,
                basePriority: 89
            });
        }
    }

    // 4. Built-in Curated Categories & 160 Sites (FIXED_BOOKMARKS)
    for (const [catName, list] of Object.entries(fixedBookmarks || {})) {
        items.push({
            kind: 'bookmark',
            action: 'result-bm-cat',
            id: catName,
            title: `Quickアクセス「${catName}」カテゴリ`,
            subtitle: `定番サイト集 · ${(list || []).length}サイトを表示`,
            keywords: `${catName} カテゴリ ブックマーク 一覧`,
            glyph: 'folder_open',
            cta: '切替',
            basePriority: 56,
            defaultVisible: false
        });
        for (const site of (list || [])) {
            if (!site?.url) continue;
            const domain = extractDomain(site.url);
            items.push({
                kind: 'bookmark',
                action: 'result-bookmark',
                id: String(site.url),
                title: String(site.title || domain),
                subtitle: `カテゴリ: ${catName}${domain ? ` · ${domain}` : ''}`,
                keywords: `${site.title || ''} ${catName} ${domain}`,
                glyph: 'open_in_new',
                cta: '開く',
                external: true,
                basePriority: 52,
                defaultVisible: false
            });
        }
    }

    // 5. Calendar Events
    for (const e of (events || [])) {
        if (!e || !e.title) continue;
        const when = formatEventDate(e.start);
        const meta = [when, e.location, e.category].filter(Boolean).join(' · ') || 'カレンダー予定';
        items.push({
            kind: 'event',
            action: 'result-event',
            id: String(e.id),
            title: String(e.title),
            subtitle: meta,
            keywords: `${e.title} ${e.description || ''} ${e.location || ''} ${e.category || ''} ${when} 予定`,
            glyph: 'calendar_month',
            cta: '詳細',
            basePriority: 88
        });
    }

    // 6. Workspace Projects & Files (if present)
    for (const p of (projects || []).filter(x => x && !x.deletedAt)) {
        items.push({
            kind: 'workspace',
            action: 'result-project',
            id: String(p.id),
            title: String(p.name),
            subtitle: `プロジェクト · 進捗 ${p.progress || 0}%`,
            keywords: `${p.name} ${p.description || ''} プロジェクト workspace`,
            glyph: 'folder_open',
            cta: '開く',
            basePriority: 78
        });
    }
    for (const f of (files || []).filter(x => x && !x.deletedAt)) {
        items.push({
            kind: 'workspace',
            action: 'all-files',
            id: String(f.id),
            title: String(f.name),
            subtitle: 'Workspace ファイル',
            keywords: `${f.name} ${f.app || ''} ファイル studio`,
            glyph: 'edit_note',
            cta: '開く',
            basePriority: 76
        });
    }
    for (const fl of (folders || []).filter(x => x && !x.deletedAt)) {
        items.push({
            kind: 'workspace',
            action: 'folder-open',
            id: String(fl.id),
            title: String(fl.name),
            subtitle: 'Workspace フォルダ',
            keywords: `${fl.name} フォルダ workspace`,
            glyph: 'folder',
            cta: '開く',
            basePriority: 72,
            defaultVisible: false
        });
    }

    // 7. GameBox+ 12 Titles
    for (const entry of (games || [])) {
        const [id, title, category, tag, glyph, desc] = entry;
        const isFeatured = category === '本格';
        items.push({
            kind: 'game',
            action: 'result-game',
            id: String(id),
            title: String(title),
            subtitle: `GameBox+ (${category} · ${tag}) — ${desc}`,
            keywords: `${title} ${category} ${tag} ${desc} ${id} ゲーム gamebox`,
            glyph: glyph || 'sports_esports',
            cta: 'プレイ',
            basePriority: isFeatured ? 82 : 64,
            defaultVisible: isFeatured
        });
    }

    // 8. System Tools & Quick Panel Shortcuts
    BUILTIN_TOOLS.forEach((tool, idx) => {
        items.push({
            kind: 'tool',
            action: 'result-tool',
            id: tool.id,
            title: tool.title,
            subtitle: tool.subtitle,
            keywords: `${tool.title} ${tool.subtitle} ${tool.keywords}`,
            glyph: tool.glyph,
            cta: tool.cta,
            basePriority: 75 - idx,
            defaultVisible: idx < 5
        });
    });

    return items;
}

function scoreCatalogItem(item, tokens, fullQuery) {
    if (!tokens.length) {
        return item.defaultVisible === false ? -1 : item.basePriority;
    }
    const titleLower = item.title.toLocaleLowerCase();
    const subLower = (item.subtitle || '').toLocaleLowerCase();
    const hay = `${titleLower} ${subLower} ${(item.keywords || '').toLocaleLowerCase()}`;

    for (const tok of tokens) {
        if (!hay.includes(tok)) return -1;
    }

    let score = item.basePriority;
    if (titleLower === fullQuery) score += 220;
    else if (titleLower.startsWith(fullQuery)) score += 150;
    else if (titleLower.includes(fullQuery)) score += 95;
    else if (subLower.includes(fullQuery)) score += 45;

    for (const tok of tokens) {
        if (titleLower.startsWith(tok)) score += 35;
        else if (titleLower.includes(tok)) score += 22;
        else if (subLower.includes(tok)) score += 10;
    }
    return score;
}

export function queryIntegratedSearch(catalog, { query = '', kind = '', limit = 80 } = {}) {
    const tokens = tokenizeSearchQuery(query);
    const fullQuery = tokens.join(' ');
    const counts = { '': 0, task: 0, memo: 0, bookmark: 0, event: 0, game: 0, tool: 0, workspace: 0 };
    const matchedAllKinds = [];

    // Deduplicate external bookmark URLs when personal bookmark & fixed bookmark share exact URL
    const seenUrls = new Set();

    for (const item of catalog) {
        const score = scoreCatalogItem(item, tokens, fullQuery);
        if (score < 0) continue;
        if (item.action === 'result-bookmark' && item.id) {
            const normUrl = item.id.replace(/\/$/, '').toLocaleLowerCase();
            if (seenUrls.has(normUrl)) continue;
            seenUrls.add(normUrl);
        }
        counts['']++;
        if (Object.hasOwn(counts, item.kind)) counts[item.kind]++;
        matchedAllKinds.push({ item, score });
    }

    const filtered = kind
        ? matchedAllKinds.filter(entry => entry.item.kind === kind)
        : matchedAllKinds;

    filtered.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'ja'));

    return {
        total: filtered.length,
        counts,
        hasQuery: tokens.length > 0,
        items: filtered.slice(0, limit).map(entry => entry.item)
    };
}
