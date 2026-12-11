
/* ========================    
LifeTop10 Access
   ======================== */
const UPDATE_CONFIG = {
    notice: "Pasidea DesignSystem 4.0（PDS4）へ刷新しました。",
    tag: "LifeTop10 Access"
};
/* ========================================= */

const STORAGE_KEY = 'lifetop_v1_0_data';
const themes = [
    "#2B5BB5", "#3B6E52", "#8A653E", "#6B589E", "#4A5D75",
    "#3e3f3f", "#7e7e7e", "#7279c5", "#E040FB", "#1cad67", "#FF2A6D",
    "#2F75A8", "#6C7A3D", "#A94F45", "#2E8B72", "#927C2F", "#A94D68",
    "#A76A3E", "#7054A0", "#936044", "#327D80", "#A13E5D", "#5C63A8",
    "#914D86", "#56804A", "#B66A2C", "#4E8A56", "#22B4BA", "#4962A8",
    "#C27339", "#B53957"
];
const fontStyles = [
    { name: 'Standard', family: "'Outfit', sans-serif" },
    { name: 'Digital', family: "'DotGothic16', sans-serif" },
    { name: 'Modern', family: "'Oswald', sans-serif" },
    { name: 'Mono', family: "'Roboto Mono', monospace" },
    { name: 'Classic', family: "'Courier Prime', monospace" },
    { name: 'Retro', family: "'Righteous', sans-serif" },
    { name: 'Elegant', family: "'Cinzel', serif" },
    { name: 'Bold', family: "'Bebas Neue', sans-serif" },
    { name: 'Cyber', family: "'Space Mono', monospace" },
    { name: 'Round', family: "'Comfortaa', sans-serif" }
];

const bgGradients = {
    'gradient-blue': '#203A52',
    'gradient-dark': '#292F3A',
    'gradient-sunset': '#4A2930',
    'gradient-aurora': '#23483F',
    'gradient-cyber': '#183D3A',
    'gradient-deepsea': '#263C58',
    'gradient-berry': '#42243B',
    'gradient-citrus': '#4A3B1D',
    'gradient-leaf': '#2B4630',
    'gradient-lavender': '#342A50',
    'gradient-cocoa': '#4A3028',
    'gradient-teal': '#1D4448',
    'gradient-rose': '#4A2737',
    'gradient-indigo': '#2D3159',
    'gradient-plum': '#40253F',
    'gradient-matcha': '#1F3324',
    'gradient-neon': '#112936',
    'gradient-midnight': '#181E38',
    'gradient-sunrise': '#482D20',
    'gradient-cherry': '#441B26'
};


const PDS4_COMBO_IDS = ['blue-breeze', 'forest-calm', 'sand-milk', 'lavender-mist', 'slate-modern'];

const colorCombos = [
    {
        id: 'blue-breeze',
        name: 'Blue Breeze',
        desc: '澄んだ青基調の標準カラー',
        bgType: 'gradient-blue',
        theme: '#2457B8'
    },
    {
        id: 'forest-calm',
        name: 'Forest Calm',
        desc: '目に優しい深緑のナチュラル配色',
        bgType: 'gradient-matcha',
        theme: '#286A4B'
    },
    {
        id: 'sand-milk',
        name: 'Sand Milk',
        desc: '温もりある琥珀とカフェラテ調',
        bgType: 'gradient-cocoa',
        theme: '#845B32'
    },
    {
        id: 'lavender-mist',
        name: 'Lavender Mist',
        desc: '上品で柔らかなラベンダー調',
        bgType: 'gradient-lavender',
        theme: '#634EA0'
    },
    {
        id: 'slate-modern',
        name: 'Slate Modern',
        desc: '引き締まった北欧スレート調',
        bgType: 'gradient-dark',
        theme: '#3D5673'
    }
];

const bgPresets = [
    {
        id: 'starry-alps',
        name: 'アルプスの星空',
        url: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=2400&q=85',
        thumb: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=360&q=75',
        bgType: 'gradient-midnight',
        combo: 'slate-modern',
        theme: '#4A5D75'
    },
    {
        id: 'northern-lights',
        name: 'オーロラの夜空',
        url: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=2400&q=85',
        thumb: 'https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=360&q=75',
        bgType: 'gradient-aurora',
        combo: 'forest-calm',
        theme: '#3B6E52'
    },
    {
        id: 'mirror-lake',
        name: '静かな湖畔',
        url: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=2400&q=85',
        thumb: 'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=360&q=75',
        bgType: 'gradient-blue',
        combo: 'blue-breeze',
        theme: '#2B5BB5'
    },
    {
        id: 'misty-forest',
        name: '朝霧の針葉樹林',
        url: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=2400&q=85',
        thumb: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=360&q=75',
        bgType: 'gradient-matcha',
        combo: 'forest-calm',
        theme: '#3B6E52'
    },
    {
        id: 'sunset-ridge',
        name: '夕暮れの稜線',
        url: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=2400&q=85',
        thumb: 'https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=360&q=75',
        bgType: 'gradient-sunrise',
        combo: 'sand-milk',
        theme: '#8A653E'
    },
    {
        id: 'twilight-coast',
        name: 'トワイライトの海',
        url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=2400&q=85',
        thumb: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=360&q=75',
        bgType: 'gradient-teal',
        combo: 'blue-breeze',
        theme: '#2B5BB5'
    },
    {
        id: 'night-cityscape',
        name: '夜の摩天楼',
        url: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=2400&q=85',
        thumb: 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=360&q=75',
        bgType: 'gradient-neon',
        combo: 'slate-modern',
        theme: '#4A5D75'
    },
    {
        id: 'spring-blossom',
        name: '桜と春の霞',
        url: 'https://images.unsplash.com/photo-1522383225653-ed111181a951?auto=format&fit=crop&w=2400&q=85',
        thumb: 'https://images.unsplash.com/photo-1522383225653-ed111181a951?auto=format&fit=crop&w=360&q=75',
        bgType: 'gradient-deepsea',
        combo: 'lavender-mist',
        theme: '#6B589E'
    }
];


// --- 固定ブックマーク（削除不可・フォルダ分け）の定義 ---
const FIXED_BOOKMARKS = {
    "検索関連": [
        { title: "Google", url: "https://www.google.com/" },
        { title: "Yahoo! JAPAN", url: "https://www.yahoo.co.jp/" },
        { title: "Bing", url: "https://www.bing.com/" },
        { title: "DuckDuckGo", url: "https://duckduckgo.com/" },
        { title: "Google画像検索", url: "https://images.google.com/" },
        { title: "Googleニュース", url: "https://news.google.com/?hl=ja&gl=JP&ceid=JP:ja" },
        { title: "Google Scholar", url: "https://scholar.google.co.jp/" },
        { title: "Googleブックス", url: "https://books.google.co.jp/" },
        { title: "Googleトレンド", url: "https://trends.google.co.jp/trends/" },
        { title: "Wikipedia", url: "https://ja.wikipedia.org/" },
        { title: "Weblio辞書", url: "https://www.weblio.jp/" },
        { title: "コトバンク", url: "https://kotobank.jp/" },
        { title: "英辞郎 on the WEB", url: "https://eow.alc.co.jp/" },
        { title: "漢字ペディア", url: "https://www.kanjipedia.jp/" },
        { title: "国立国会図書館サーチ", url: "https://ndlsearch.ndl.go.jp/" },
        { title: "CiNii Research", url: "https://cir.nii.ac.jp/" },
        { title: "J-STAGE", url: "https://www.jstage.jst.go.jp/browse/-char/ja" },
        { title: "カーリル", url: "https://calil.jp/" },
        { title: "価格.com", url: "https://kakaku.com/" },
        { title: "食べログ", url: "https://tabelog.com/" }
    ],

    "AI関連": [
        { title: "Gemini", url: "https://gemini.google.com/" },
        { title: "ChatGPT", url: "https://chatgpt.com/" },
        { title: "Claude", url: "https://claude.ai/" },
        { title: "Copilot", url: "https://copilot.microsoft.com/" },
        { title: "Perplexity", url: "https://www.perplexity.ai/" },
        { title: "Kinlove", url: "https://kinlove.ai/" },
        { title: "NotebookLM", url: "https://notebooklm.google.com/" },
        { title: "Google AI Studio", url: "https://aistudio.google.com/" },
        { title: "Felo", url: "https://felo.ai/ja/" },
        { title: "天秤AI", url: "https://tenbin.ai/" },
        { title: "Grok", url: "https://grok.com/" },
        { title: "Poe", url: "https://poe.com/" },
        { title: "DeepL翻訳", url: "https://www.deepl.com/ja/translator" },
        { title: "Notta 文字起こし", url: "https://www.notta.ai/ja" },
        { title: "Gamma 資料作成", url: "https://gamma.app/ja" },
        { title: "Canva AI", url: "https://www.canva.com/ja_jp/ai-assistant/" },
        { title: "Adobe Firefly", url: "https://firefly.adobe.com/" },
        { title: "Napkin AI 図解", url: "https://www.napkin.ai/" },
        { title: "Suno 音楽生成", url: "https://suno.com/" },
        { title: "ElevenLabs 音声生成", url: "https://elevenlabs.io/ja" }
    ],

    "交通": [
        { title: "Googleマップ", url: "https://www.google.co.jp/maps" },
        { title: "Bingマップ", url: "https://www.bing.com/maps" },
        { title: "Yahoo!マップ", url: "https://map.yahoo.co.jp/" },
        { title: "NAVITIME", url: "https://www.navitime.co.jp/" },
        { title: "Yahoo!路線情報", url: "https://transit.yahoo.co.jp/" },
        { title: "ジョルダン 乗換案内", url: "https://www.jorudan.co.jp/" },
        { title: "駅探", url: "https://ekitan.com/" },
        { title: "えきねっと", url: "https://www.eki-net.com/" },
        { title: "スマートEX", url: "https://smart-ex.jp/" },
        { title: "JRおでかけネット", url: "https://www.jr-odekake.net/" },
        { title: "JR九州 列車予約", url: "https://www.jrkyushu.co.jp/" },
        { title: "JRサイバーステーション", url: "https://www.jr.cyberstation.ne.jp/" },
        { title: "ANA", url: "https://www.ana.co.jp/" },
        { title: "JAL", url: "https://www.jal.co.jp/" },
        { title: "ドラぷら 高速料金", url: "https://www.driveplaza.com/" },
        { title: "JARTIC 道路交通情報", url: "https://www.jartic.or.jp/" },
        { title: "高速バスネット", url: "https://www.kousokubus.net/" },
        { title: "ハイウェイバスドットコム", url: "https://www.highwaybus.com/" },
        { title: "WILLER 高速バス", url: "https://travel.willer.co.jp/" },
        { title: "タイムズカー", url: "https://share.timescar.jp/" }
    ],

    "エンタメ&SNS": [
        { title: "YouTube", url: "https://www.youtube.com/" },
        { title: "YouTube Music", url: "https://music.youtube.com/" },
        { title: "Spotify", url: "https://open.spotify.com/" },
        { title: "Netflix", url: "https://www.netflix.com/jp/" },
        { title: "ニコニコ", url: "https://www.nicovideo.jp/" },
        { title: "TVer", url: "https://tver.jp/" },
        { title: "ABEMA", url: "https://abema.tv/" },
        { title: "radiko", url: "https://radiko.jp/" },
        { title: "DMM", url: "https://www.dmm.com/" },
        { title: "pixiv", url: "https://www.pixiv.net/" },
        { title: "Discord", url: "https://discord.com/" },
        { title: "Prime Video", url: "https://www.primevideo.com/" },
        { title: "Disney+", url: "https://www.disneyplus.com/ja-jp" },
        { title: "U-NEXT", url: "https://video.unext.jp/" },
        { title: "X", url: "https://x.com/" },
        { title: "Instagram", url: "https://www.instagram.com/" },
        { title: "TikTok", url: "https://www.tiktok.com/" },
        { title: "LINE", url: "https://www.line.me/ja/" },
        { title: "note", url: "https://note.com/" },
        { title: "Pinterest", url: "https://jp.pinterest.com/" }
    ],

    "ショッピング": [
        { title: "Amazon", url: "https://www.amazon.co.jp/" },
        { title: "楽天市場", url: "https://www.rakuten.co.jp/" },
        { title: "Yahoo!ショッピング", url: "https://shopping.yahoo.co.jp/" },
        { title: "メルカリ", url: "https://jp.mercari.com/" },
        { title: "ヨドバシ.com", url: "https://www.yodobashi.com/" },
        { title: "ビックカメラ.com", url: "https://www.biccamera.com/" },
        { title: "Yahoo!オークション", url: "https://auctions.yahoo.co.jp/" },
        { title: "楽天ラクマ", url: "https://fril.jp/" },
        { title: "Yahoo!フリマ", url: "https://paypayfleamarket.yahoo.co.jp/" },
        { title: "ZOZOTOWN", url: "https://zozo.jp/" },
        { title: "ユニクロ", url: "https://www.uniqlo.com/jp/ja/" },
        { title: "GU", url: "https://www.gu-global.com/jp/ja/" },
        { title: "無印良品", url: "https://www.muji.com/jp/ja/store" },
        { title: "ニトリネット", url: "https://www.nitori-net.jp/" },
        { title: "ロフトネットストア", url: "https://www.loft.co.jp/store/" },
        { title: "ハンズネットストア", url: "https://hands.net/" },
        { title: "アスクル", url: "https://www.askul.co.jp/" },
        { title: "モノタロウ", url: "https://www.monotaro.com/" },
        { title: "価格.com", url: "https://kakaku.com/" },
        { title: "イオンスタイルオンライン", url: "https://aeonretail.com/" }
    ],

    "クリエイティブ": [
        { title: "GitHub", url: "https://github.com/" },
        { title: "Replit", url: "https://replit.com/" },
        { title: "Netlify", url: "https://www.netlify.com/" },
        { title: "Figma", url: "https://www.figma.com/" },
        { title: "Canva", url: "https://www.canva.com/ja_jp/" },
        { title: "Adobe Express", url: "https://www.adobe.com/jp/express/" },
        { title: "Photopea 画像編集", url: "https://www.photopea.com/" },
        { title: "Pixlr 画像編集", url: "https://pixlr.com/jp/" },
        { title: "CLIP STUDIO", url: "https://www.clipstudio.net/ja/" },
        { title: "メディバンペイント", url: "https://medibangpaint.com/" },
        { title: "写真AC", url: "https://www.photo-ac.com/" },
        { title: "イラストAC", url: "https://www.ac-illust.com/" },
        { title: "シルエットAC", url: "https://www.silhouette-ac.com/" },
        { title: "いらすとや", url: "https://www.irasutoya.com/" },
        { title: "O-DAN 写真検索", url: "https://o-dan.net/ja/" },
        { title: "Unsplash", url: "https://unsplash.com/" },
        { title: "Coolors 配色", url: "https://coolors.co/" },
        { title: "Google Fonts", url: "https://fonts.google.com/" },
        { title: "CodePen", url: "https://codepen.io/" },
        { title: "Penpot", url: "https://penpot.app/" }
    ],

    "便利ツール": [
        { title: "プールスケッチ", url: "https://plsk.net/" },
        { title: "Writening", url: "https://writening.net/" },
        { title: "Google翻訳", url: "https://translate.google.com/" },
        { title: "ギガファイル便", url: "https://gigafile.nu/" },
        { title: "Notion", url: "https://www.notion.so/" },
        { title: "Google ToDo", url: "https://tasks.google.com/" },
        { title: "Googleカレンダー", url: "https://calendar.google.com/" },
        { title: "Dropbox", url: "https://www.dropbox.com/" },
        { title: "iCloud", url: "https://www.icloud.com/" },
        { title: "OneDrive", url: "https://onedrive.live.com/" },
        { title: "Googleドライブ", url: "https://drive.google.com/" },
        { title: "Gmail", url: "https://mail.google.com/" },
        { title: "Outlook", url: "https://outlook.live.com/" },
        { title: "Google Keep", url: "https://keep.google.com/" },
        { title: "Googleドキュメント", url: "https://docs.google.com/document/" },
        { title: "Googleスプレッドシート", url: "https://docs.google.com/spreadsheets/" },
        { title: "Googleスライド", url: "https://docs.google.com/presentation/" },
        { title: "iLovePDF", url: "https://www.ilovepdf.com/ja" },
        { title: "Smallpdf", url: "https://smallpdf.com/jp" },
        { title: "高精度計算サイト", url: "https://keisan.site/" }
    ],

    "暮らし・手続き": [
        { title: "マイナポータル", url: "https://myna.go.jp/" },
        { title: "e-Gov電子申請", url: "https://shinsei.e-gov.go.jp/" },
        { title: "e-Tax", url: "https://www.e-tax.nta.go.jp/" },
        { title: "国税庁", url: "https://www.nta.go.jp/" },
        { title: "日本年金機構", url: "https://www.nenkin.go.jp/" },
        { title: "ハローワーク", url: "https://www.hellowork.mhlw.go.jp/" },
        { title: "政府広報オンライン", url: "https://www.gov-online.go.jp/" },
        { title: "消費者庁", url: "https://www.caa.go.jp/" },
        { title: "国民生活センター", url: "https://www.kokusen.go.jp/" },
        { title: "気象庁", url: "https://www.jma.go.jp/" },
        { title: "ハザードマップポータル", url: "https://disaportal.gsi.go.jp/" },
        { title: "NHK防災", url: "https://www.nhk.or.jp/bousai/" },
        { title: "日本郵便", url: "https://www.post.japanpost.jp/" },
        { title: "ヤマト運輸", url: "https://www.kuronekoyamato.co.jp/" },
        { title: "佐川急便", url: "https://www.sagawa-exp.co.jp/" },
        { title: "ごみ・リサイクル（環境省）", url: "https://www.env.go.jp/recycle/" },
        { title: "食の安全（農林水産省）", url: "https://www.maff.go.jp/j/syouan/" },
        { title: "医療情報ネット", url: "https://www.iryou.teikyouseido.mhlw.go.jp/" },
        { title: "こども家庭庁", url: "https://www.cfa.go.jp/" },
        { title: "法テラス", url: "https://www.houterasu.or.jp/" }
    ]
};

let userConfig = {
    username: "ゲスト",
    memo: "",
    memoHtml: "",
    bookmarks: [
        { title: "Google", url: "https://www.google.com" },
        { title: "YouTube", url: "https://www.youtube.com" },
        { title: "GitHub", url: "https://github.com" }
    ],
    todoList: [
        { id: 1, text: "LifeTopを自分好みに設定する", completed: false }
    ],
    theme: colorCombos[0].theme,
    colorCombo: "blue-breeze",
    fontFamily: fontStyles[0].family,
    bgType: "gradient-blue",
    bgImage: "",
    colorMode: "system",
    density: "comfortable",
    comfort: "standard",
    motionMode: "standard",
    clock12h: false,
    clockShowSec: false,
    profileIcon: "person",
    hideClockBackground: false,
    searchShape: "pill",
    reduceMotion: false,
    textSize: 'standard',
    highContrast: false,
    compactLayout: false,
    showNews: true,
    showYoutube: true,
    searchEngine: "google",
    syncTiming: 'every3',
    healthLog: {
        meals: {},
        medications: []
    }
};

// Personal content is kept when resetting preferences.
export const DEFAULT_CONTENT = JSON.parse(JSON.stringify({memo:userConfig.memo, memoHtml:userConfig.memoHtml, bookmarks:userConfig.bookmarks, todoList:userConfig.todoList}));
const DEFAULT_SETTINGS = Object.freeze(Object.fromEntries(
    Object.entries(userConfig).filter(([key, value]) =>
        !['memo', 'memoHtml'].includes(key) && typeof value !== 'object')
));

function inferLegacyCombo(parsed) {
    if (PDS4_COMBO_IDS.includes(parsed.colorCombo)) return parsed.colorCombo;
    const bg = parsed.bgType || '';
    if (['gradient-matcha', 'gradient-aurora', 'gradient-leaf', 'gradient-teal', 'gradient-cyber'].includes(bg)) return 'forest-calm';
    if (['gradient-cocoa', 'gradient-citrus', 'gradient-sunrise', 'gradient-sunset', 'gradient-cherry'].includes(bg)) return 'sand-milk';
    if (['gradient-lavender', 'gradient-berry', 'gradient-plum', 'gradient-rose', 'gradient-indigo'].includes(bg)) return 'lavender-mist';
    if (['gradient-dark', 'gradient-midnight', 'gradient-neon'].includes(bg)) return 'slate-modern';
    return 'blue-breeze';
}

function mergeUserConfig(parsed) {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
    
    const defaultHealthLog = userConfig.healthLog || { meals: {}, medications: [] };
    const parsedHealthLog = parsed.healthLog && typeof parsed.healthLog === 'object'
        ? parsed.healthLog
        : {};
    
    const mergedHealthLog = {
        ...defaultHealthLog,
        ...parsedHealthLog,
        meals: {
            ...(defaultHealthLog.meals || {}),
            ...(parsedHealthLog.meals || {})
        }
    };
    
    if (Array.isArray(parsedHealthLog.medications)) {
        // 保存された服薬状況がある場合は、マージ
        mergedHealthLog.medications = defaultHealthLog.medications.map(defMed => {
            const savedMed = parsedHealthLog.medications.find(m => m && m.id === defMed.id);
            return savedMed ? { ...defMed, taken: Boolean(savedMed.taken) } : defMed;
        });
    } else {
        mergedHealthLog.medications = [...defaultHealthLog.medications];
    }

    const sanitizeBookmarkLink = (item) => {
        if (!item || typeof item !== 'object') return null;
        if (typeof item.title !== 'string' || typeof item.url !== 'string') return null;
        return { title: item.title, url: item.url };
    };

    const sanitizeBookmarkEntry = (entry, idx) => {
        if (!entry || typeof entry !== 'object' || typeof entry.title !== 'string') return null;
        if (entry.type === 'folder') {
            const children = Array.isArray(entry.children)
                ? entry.children.map(sanitizeBookmarkLink).filter(Boolean)
                : [];
            const id = typeof entry.id === 'string' && entry.id.trim()
                ? entry.id.trim()
                : `folder_${idx}_${Date.now()}`;
            return {
                id,
                type: 'folder',
                title: entry.title.trim() || 'フォルダ',
                children
            };
        }
        return sanitizeBookmarkLink(entry);
    };

    const safeBookmarks = Array.isArray(parsed.bookmarks)
        ? parsed.bookmarks.map(sanitizeBookmarkEntry).filter(Boolean)
        : userConfig.bookmarks;
    const safeTodos = Array.isArray(parsed.todoList)
        ? parsed.todoList
            .filter(todo => todo && typeof todo === 'object' && Number.isSafeInteger(todo.id) && typeof todo.text === 'string')
            .map(todo => ({
                id: todo.id,
                text: todo.text,
                completed: Boolean(todo.completed),
                description: typeof todo.description === 'string' ? todo.description : '',
                status: todo.completed ? 'done' : todo.status === 'doing' ? 'doing' : 'todo',
                due: typeof todo.due === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(todo.due) ? todo.due : '',
                projectId: typeof todo.projectId === 'string' ? todo.projectId : '',
                fileId: typeof todo.fileId === 'string' ? todo.fileId : '',
                createdAt: Number.isFinite(todo.createdAt) ? todo.createdAt : 0,
                updatedAt: Number.isFinite(todo.updatedAt) ? todo.updatedAt : 0,
                completedAt: todo.completed && Number.isFinite(todo.completedAt) ? todo.completedAt : null,
                ...(todo.priority ? { priority: true } : {})
            }))
        : userConfig.todoList;
    const safeBackgroundImage = typeof parsed.bgImage === 'string' && (
        /^https:\/\/.+/i.test(parsed.bgImage) ||
        /^data:image\/(?:png|jpe?g|webp|gif);base64,/i.test(parsed.bgImage)
    ) ? parsed.bgImage : '';

    const resolvedCombo = inferLegacyCombo(parsed);
    const resolvedReduceMotion = typeof parsed.reduceMotion === 'boolean'
        ? parsed.reduceMotion
        : parsed.motionMode === 'reduced';
    const resolvedMotionMode = resolvedReduceMotion
        ? 'reduced'
        : ['standard', 'reduced', 'expressive'].includes(parsed.motionMode)
            ? parsed.motionMode
            : 'standard';
    const resolvedDensity = ['comfortable', 'spacious', 'compact', 'focus'].includes(parsed.density)
        ? parsed.density
        : (parsed.compactLayout === true ? 'compact' : 'comfortable');
    const resolvedComfort = ['standard', 'calm'].includes(parsed.comfort) ? parsed.comfort : 'standard';
    const resolvedColorMode = ['system', 'light', 'dark'].includes(parsed.colorMode) ? parsed.colorMode : 'system';

    userConfig = {
        ...userConfig,
        ...parsed,
        memo: typeof parsed.memo === 'string' ? parsed.memo : userConfig.memo,
        memoHtml: typeof parsed.memoHtml === 'string' ? parsed.memoHtml : '',
        bookmarks: safeBookmarks,
        todoList: safeTodos,
        theme: themes.includes(parsed.theme) || colorCombos.some(combo => combo.theme === parsed.theme)
            ? parsed.theme
            : (colorCombos.find(c => c.id === resolvedCombo)?.theme || userConfig.theme),
        colorCombo: resolvedCombo,
        fontFamily: fontStyles.some(font => font.family === parsed.fontFamily)
            ? parsed.fontFamily
            : userConfig.fontFamily,
        bgType: Object.hasOwn(bgGradients, parsed.bgType) ? parsed.bgType : userConfig.bgType,
        bgImage: safeBackgroundImage,
        colorMode: resolvedColorMode,
        density: resolvedDensity,
        comfort: resolvedComfort,
        motionMode: resolvedMotionMode,
        clock12h: typeof parsed.clock12h === 'boolean' ? parsed.clock12h : userConfig.clock12h,
        clockShowSec: typeof parsed.clockShowSec === 'boolean' ? parsed.clockShowSec : userConfig.clockShowSec,
        profileIcon: typeof parsed.profileIcon === 'string' && (/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(parsed.profileIcon) || ['person','face','pets','eco','rocket_launch','favorite','star','sports_esports'].includes(parsed.profileIcon)) && parsed.profileIcon.length < 3000000 ? parsed.profileIcon : 'person',
        hideClockBackground: parsed.hideClockBackground === true,
        searchShape: ["pill", "rounded", "square"].includes(parsed.searchShape) ? parsed.searchShape : "pill",
        reduceMotion: resolvedMotionMode === 'reduced',
        textSize: ['standard', 'large', 'larger'].includes(parsed.textSize) ? parsed.textSize : 'standard',
        highContrast: parsed.highContrast === true,
        compactLayout: resolvedDensity === 'compact',
        showNews: parsed.showNews !== false,
        showYoutube: parsed.showYoutube !== false,
        searchEngine: ["google", "bing", "duckduckgo", "yahoo"].includes(parsed.searchEngine) ? parsed.searchEngine : "google",
        syncTiming: ['every3','everyVisit','live','manual'].includes(parsed.syncTiming) ? parsed.syncTiming : 'every3',
        calendarEvents: parsed.calendarEvents && typeof parsed.calendarEvents === 'object'
            ? parsed.calendarEvents
            : {},
        healthLog: mergedHealthLog
    };

    delete userConfig.mode;
    delete userConfig.clockTransparency;
    delete userConfig.cardTransparency;
}

export {
    UPDATE_CONFIG,
    STORAGE_KEY,
    PDS4_COMBO_IDS,
    themes,
    fontStyles,
    bgGradients,
    colorCombos,
    bgPresets,
    FIXED_BOOKMARKS,
    userConfig,
    DEFAULT_SETTINGS,
    mergeUserConfig
};
