
/* ========================    
LifeTop10 LTS Access
   ======================== */
const UPDATE_CONFIG = {
    notice: "LifeTop10 LTS Access へ移行しました。",
    tag: "LifeTop10 LTS Access"
};
/* ========================================= */

const STORAGE_KEY = 'lifetop_v1_0_data';
const themes = [
    "#1D5CD6", "#246B52", "#9A4B2C", "#5E46B8", "#3D526B",
    "#8FB8FF", "#7AD9B3", "#F5AC8B", "#BEB0FF", "#A5BCD6",
    "#1E56C8", "#0F766E", "#B84A27", "#6941C6", "#8A5A19",
    "#A63A6C", "#0E6F8C", "#475063", "#2457B8", "#286A4B",
    "#845B32", "#634EA0", "#3D5673",
    "#2B5BB5", "#3B6E52", "#8A653E", "#6B589E", "#4A5D75",
    "#3e3f3f", "#7e7e7e", "#7279c5", "#E040FB", "#1cad67", "#FF2A6D",
    "#2F75A8", "#6C7A3D", "#A94F45", "#2E8B72", "#927C2F", "#A94D68",
    "#A76A3E", "#7054A0", "#936044", "#327D80", "#A13E5D", "#5C63A8",
    "#914D86", "#56804A", "#B66A2C", "#4E8A56", "#22B4BA", "#4962A8",
    "#C27339", "#B53957"
];

const fontStyles = [
    { name: 'Standard', label: 'モダンサンズ', tag: '標準・幾何学', family: "'Outfit', 'Inter', system-ui, sans-serif" },
    { name: 'Mono', label: '等幅デジタル', tag: '高精度コード', family: "'JetBrains Mono', 'Cascadia Mono', 'Consolas', ui-monospace, monospace" },
    { name: 'Elegant', label: 'クラシック明朝', tag: '品格セリフ', family: "'Georgia', 'Yu Mincho', 'Hiragino Mincho ProN', serif" },
    { name: 'Round', label: 'ソフトラウンド', tag: '優しい丸文字', family: "ui-rounded, 'Hiragino Maru Gothic ProN', 'Yu Gothic UI', 'Segoe UI', sans-serif" },
    { name: 'Modern', label: 'シャープコンデンス', tag: '都市的・引き締め', family: "'Bahnschrift', 'Arial Narrow', 'Helvetica Neue', sans-serif" },
    { name: 'Classic', label: 'タイプライター', tag: 'レトロ印字', family: "'Courier New', 'Courier', monospace" },
    { name: 'Bold', label: 'インパクトディスプレイ', tag: '力強い存在感', family: "'Trebuchet MS', 'Impact', 'Arial Black', sans-serif" },
    { name: 'Digital', label: 'ピクセル・システム', tag: '端正な固定幅', family: "'MS Gothic', 'Osaka-Mono', ui-monospace, monospace" }
];

const LEGACY_FONT_FAMILIES = Object.freeze([
    "'Outfit', sans-serif",
    "'DotGothic16', sans-serif",
    "'Oswald', sans-serif",
    "'Roboto Mono', monospace",
    "'Courier Prime', monospace",
    "'Righteous', sans-serif",
    "'Cinzel', serif",
    "'Bebas Neue', sans-serif",
    "'Space Mono', monospace",
    "'Comfortaa', sans-serif"
]);

const WALLPAPER_VARIATIONS = Object.freeze([
    { id: 'canvas-clean', name: '標準キャンバス', tag: 'フラット', token: 'var(--loom-wp-clean)' },
    { id: 'loom-aurora', name: 'オーロラ・ヴェール', tag: '翠と蒼の光', token: 'var(--loom-wp-aurora)' },
    { id: 'loom-dawn', name: '暁のホライズン', tag: '朝焼け', token: 'var(--loom-wp-dawn)' },
    { id: 'loom-twilight', name: 'トワイライト・ミスト', tag: '宵の静寂', token: 'var(--loom-wp-twilight)' },
    { id: 'loom-fjord', name: 'フィヨルド・ブリーズ', tag: '氷河の透明感', token: 'var(--loom-wp-fjord)' },
    { id: 'loom-komorebi', name: '木漏れ日フォレスト', tag: '新緑と陽光', token: 'var(--loom-wp-komorebi)' },
    { id: 'loom-sakura', name: '春霞クォーツ', tag: '桜色と白磁', token: 'var(--loom-wp-sakura)' },
    { id: 'loom-dune', name: 'アンバー・デューン', tag: '琥珀の砂丘', token: 'var(--loom-wp-dune)' },
    { id: 'loom-cosmos', name: 'ディープ・コスモス', tag: '星雲の紫紺', token: 'var(--loom-wp-cosmos)' },
    { id: 'loom-prism', name: 'プリズム・メッシュ', tag: '多色の織り', token: 'var(--loom-wp-prism)' },
    { id: 'loom-monolith', name: 'モノリス・スレート', tag: '建築的無彩色', token: 'var(--loom-wp-monolith)' },
    { id: 'loom-paper', name: '和紙ウォーム', tag: '生成りの陰影', token: 'var(--loom-wp-paper)' }
]);

const bgGradients = {
    'canvas-clean': 'var(--loom-wp-clean)',
    'loom-aurora': 'var(--loom-wp-aurora)',
    'loom-dawn': 'var(--loom-wp-dawn)',
    'loom-twilight': 'var(--loom-wp-twilight)',
    'loom-fjord': 'var(--loom-wp-fjord)',
    'loom-komorebi': 'var(--loom-wp-komorebi)',
    'loom-sakura': 'var(--loom-wp-sakura)',
    'loom-dune': 'var(--loom-wp-dune)',
    'loom-cosmos': 'var(--loom-wp-cosmos)',
    'loom-prism': 'var(--loom-wp-prism)',
    'loom-monolith': 'var(--loom-wp-monolith)',
    'loom-paper': 'var(--loom-wp-paper)',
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

const PDS5_COMBO_IDS = [
    'aether-blue',
    'verbena-sage',
    'terracotta-warm',
    'iris-prism',
    'obsidian-slate'
];
const PDS4_COMBO_IDS = PDS5_COMBO_IDS;
const LEGACY_COMBO_IDS = Object.freeze([
    'cobalt-silk',
    'emerald-dew',
    'coral-bloom',
    'iris-velvet',
    'amber-honey',
    'sakura-quartz',
    'glacier-cyan',
    'graphite-ink',
    'blue-breeze',
    'forest-calm',
    'sand-milk',
    'lavender-mist',
    'slate-modern'
]);
const LOOM_SEED_IDS = ['aether', 'verbena', 'terracotta', 'iris', 'obsidian'];
const PDS5_COMFORT_MODES = ['standard', 'calm'];
const LOOM_COMFORT_MODES = PDS5_COMFORT_MODES;
const PDS5_SURFACE_MODES = ['liquid', 'solid'];

const LOOM_COMBO_TO_SEED = Object.freeze({
    'aether-blue': 'aether',
    'verbena-sage': 'verbena',
    'terracotta-warm': 'terracotta',
    'iris-prism': 'iris',
    'obsidian-slate': 'obsidian',
    aether: 'aether',
    verbena: 'verbena',
    terracotta: 'terracotta',
    iris: 'iris',
    obsidian: 'obsidian',
    'cobalt-silk': 'aether',
    'emerald-dew': 'verbena',
    'coral-bloom': 'terracotta',
    'iris-velvet': 'iris',
    'amber-honey': 'terracotta',
    'sakura-quartz': 'iris',
    'glacier-cyan': 'aether',
    'graphite-ink': 'obsidian',
    cobalt: 'aether',
    emerald: 'verbena',
    coral: 'terracotta',
    amber: 'terracotta',
    sakura: 'iris',
    glacier: 'aether',
    graphite: 'obsidian',
    'blue-breeze': 'aether',
    'forest-calm': 'verbena',
    'sand-milk': 'terracotta',
    'lavender-mist': 'iris',
    'slate-modern': 'obsidian',
    blue: 'aether',
    forest: 'verbena',
    sand: 'terracotta',
    lavender: 'iris',
    slate: 'obsidian'
});

const LOOM_SEED_TO_COMBO = Object.freeze({
    aether: 'aether-blue',
    verbena: 'verbena-sage',
    terracotta: 'terracotta-warm',
    iris: 'iris-prism',
    obsidian: 'obsidian-slate',
    cobalt: 'aether-blue',
    emerald: 'verbena-sage',
    coral: 'terracotta-warm',
    amber: 'terracotta-warm',
    sakura: 'iris-prism',
    glacier: 'aether-blue',
    graphite: 'obsidian-slate',
    blue: 'aether-blue',
    forest: 'verbena-sage',
    sand: 'terracotta-warm',
    lavender: 'iris-prism',
    slate: 'obsidian-slate'
});

function resolveLoomSeed(value) {
    return LOOM_COMBO_TO_SEED[value] || 'aether';
}

function resolveComfortMode(value) {
    if (value === 'calm' || value === 'quiet') return 'calm';
    return 'standard';
}

const colorCombos = [
    {
        id: 'aether-blue',
        seed: 'aether',
        name: 'Aether Blue',
        desc: '透明感・誠実・迷わない標準配色',
        bgType: 'canvas-clean',
        theme: '#1D5CD6',
        lightPrimary: '#1D5CD6',
        darkPrimary: '#8FB8FF'
    },
    {
        id: 'verbena-sage',
        seed: 'verbena',
        name: 'Verbena Sage',
        desc: '静謐・自然・長時間の閲覧や記録',
        bgType: 'canvas-clean',
        theme: '#246B52',
        lightPrimary: '#246B52',
        darkPrimary: '#7AD9B3'
    },
    {
        id: 'terracotta-warm',
        seed: 'terracotta',
        name: 'Terracotta Warm',
        desc: '温もり・知性・ライフスタイルや日記',
        bgType: 'canvas-clean',
        theme: '#9A4B2C',
        lightPrimary: '#9A4B2C',
        darkPrimary: '#F5AC8B'
    },
    {
        id: 'iris-prism',
        seed: 'iris',
        name: 'Iris Prism',
        desc: '創造性・洗練・AI対話や創作ツール',
        bgType: 'canvas-clean',
        theme: '#5E46B8',
        lightPrimary: '#5E46B8',
        darkPrimary: '#BEB0FF'
    },
    {
        id: 'obsidian-slate',
        seed: 'obsidian',
        name: 'Obsidian Slate',
        desc: '高集中・無彩色寄り・管理や業務画面',
        bgType: 'canvas-clean',
        theme: '#3D526B',
        lightPrimary: '#3D526B',
        darkPrimary: '#A5BCD6'
    }
];

const bgPresets = [];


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
    colorCombo: "aether-blue",
    surfaceMode: "liquid",
    fontFamily: fontStyles[0].family,
    bgType: "canvas-clean",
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
    keepNotes: [],
    keepLabels: ['仕事', '個人', 'アイデア', '買い物'],
    keepViewMode: 'grid',
    healthLog: {
        meals: {},
        medications: []
    }
};

// Personal content is kept when resetting preferences.
export const DEFAULT_CONTENT = JSON.parse(JSON.stringify({memo:userConfig.memo, memoHtml:userConfig.memoHtml, keepNotes:userConfig.keepNotes, keepLabels:userConfig.keepLabels, bookmarks:userConfig.bookmarks, todoList:userConfig.todoList}));
const DEFAULT_SETTINGS = Object.freeze(Object.fromEntries(
    Object.entries(userConfig).filter(([key, value]) =>
        !['memo', 'memoHtml', 'keepViewMode'].includes(key) && typeof value !== 'object')
));

function inferLegacyCombo(parsed) {
    if (PDS5_COMBO_IDS.includes(parsed.colorCombo)) return parsed.colorCombo;
    if (LOOM_COMBO_TO_SEED[parsed.colorCombo]) return LOOM_SEED_TO_COMBO[LOOM_COMBO_TO_SEED[parsed.colorCombo]];
    if (LOOM_SEED_TO_COMBO[parsed.seed]) return LOOM_SEED_TO_COMBO[parsed.seed];
    const bg = parsed.bgType || '';
    if (['loom-komorebi', 'loom-aurora', 'gradient-matcha', 'gradient-aurora', 'gradient-leaf', 'gradient-teal', 'gradient-cyber'].includes(bg)) return 'verbena-sage';
    if (['loom-dawn', 'loom-dune', 'loom-paper', 'gradient-sunset', 'gradient-sunrise', 'gradient-cherry', 'gradient-cocoa', 'gradient-citrus'].includes(bg)) return 'terracotta-warm';
    if (['loom-twilight', 'loom-cosmos', 'loom-sakura', 'gradient-lavender', 'gradient-plum', 'gradient-indigo', 'gradient-rose', 'gradient-berry'].includes(bg)) return 'iris-prism';
    if (['loom-monolith', 'gradient-dark', 'gradient-midnight'].includes(bg)) return 'obsidian-slate';
    return 'aether-blue';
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
    const safeBackgroundImage = typeof parsed.bgImage === 'string' &&
        /^data:image\/(?:png|jpe?g|webp|gif);base64,/i.test(parsed.bgImage)
        ? parsed.bgImage : '';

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
    const resolvedComfort = ['standard', 'calm', 'flow', 'focus', 'quiet'].includes(parsed.comfort)
        ? resolveComfortMode(parsed.comfort)
        : 'standard';
    const resolvedSurface = ['liquid', 'solid'].includes(parsed.surfaceMode) ? parsed.surfaceMode : 'liquid';
    const resolvedColorMode = ['system', 'light', 'dark'].includes(parsed.colorMode) ? parsed.colorMode : 'system';

    const VALID_NOTE_COLORS = ['default', 'aether', 'verbena', 'terracotta', 'amber', 'iris', 'rose', 'slate'];
    const safeKeepNotes = Array.isArray(parsed.keepNotes)
        ? parsed.keepNotes
            .filter(n => n && typeof n === 'object' && typeof n.id === 'string' && n.id.trim())
            .slice(0, 1000)
            .map(n => ({
                id: n.id.trim().slice(0, 80),
                title: typeof n.title === 'string' ? n.title.slice(0, 200) : '',
                type: n.type === 'checklist' ? 'checklist' : 'text',
                content: typeof n.content === 'string' ? n.content.slice(0, 20000) : '',
                html: typeof n.html === 'string' ? n.html.slice(0, 40000) : '',
                items: Array.isArray(n.items)
                    ? n.items
                        .filter(it => it && typeof it === 'object' && typeof it.text === 'string')
                        .slice(0, 200)
                        .map((it, idx) => ({
                            id: typeof it.id === 'string' && it.id ? it.id : `item_${idx}`,
                            text: it.text.slice(0, 500),
                            checked: Boolean(it.checked)
                        }))
                    : [],
                color: VALID_NOTE_COLORS.includes(n.color) ? n.color : 'default',
                pinned: Boolean(n.pinned),
                archived: Boolean(n.archived),
                trashed: Boolean(n.trashed),
                labels: Array.isArray(n.labels)
                    ? [...new Set(n.labels.filter(l => typeof l === 'string' && l.trim()).map(l => l.trim().slice(0, 30)))].slice(0, 12)
                    : [],
                createdAt: Number.isFinite(n.createdAt) ? n.createdAt : Date.now(),
                updatedAt: Number.isFinite(n.updatedAt) ? n.updatedAt : Date.now()
            }))
        : [];
    const safeKeepLabels = Array.isArray(parsed.keepLabels)
        ? [...new Set(parsed.keepLabels.filter(l => typeof l === 'string' && l.trim()).map(l => l.trim().slice(0, 30)))].slice(0, 40)
        : userConfig.keepLabels;

    userConfig = {
        ...userConfig,
        ...parsed,
        memo: typeof parsed.memo === 'string' ? parsed.memo : userConfig.memo,
        memoHtml: typeof parsed.memoHtml === 'string' ? parsed.memoHtml : '',
        keepNotes: safeKeepNotes,
        keepLabels: safeKeepLabels,
        keepViewMode: parsed.keepViewMode === 'list' ? 'list' : 'grid',
        bookmarks: safeBookmarks,
        todoList: safeTodos,
        theme: themes.includes(parsed.theme) || colorCombos.some(combo => combo.theme === parsed.theme)
            ? parsed.theme
            : (colorCombos.find(c => c.id === resolvedCombo)?.theme || userConfig.theme),
        colorCombo: resolvedCombo,
        surfaceMode: resolvedSurface,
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
        searchShape: "pill",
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
    delete userConfig.seed;
    delete userConfig.clockTransparency;
    delete userConfig.cardTransparency;
}

export {
    UPDATE_CONFIG,
    STORAGE_KEY,
    PDS5_COMBO_IDS,
    PDS5_COMFORT_MODES,
    PDS5_SURFACE_MODES,
    PDS4_COMBO_IDS,
    LEGACY_COMBO_IDS,
    LEGACY_FONT_FAMILIES,
    WALLPAPER_VARIATIONS,
    LOOM_SEED_IDS,
    LOOM_COMFORT_MODES,
    LOOM_COMBO_TO_SEED,
    LOOM_SEED_TO_COMBO,
    resolveLoomSeed,
    resolveComfortMode,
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
