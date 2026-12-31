/* Pasidea SimpleSystem 1.0 (PSS1) Soft Duotone Icon Bridge + Material Symbol compatibility */
import { renderPssIconSvg, resolvePssIconId } from './pss-icons.js';

const glyphs = {
  "ac_unit": "eb3b",
  "account_balance": "e84f",
  "add": "e145",
  "add_link": "e178",
  "air": "efd8",
  "arrow_back": "e5c4",
  "arrow_forward": "e5c8",
  "bookmark_add": "e598",
  "bookmarks": "e98b",
  "check": "e668",
  "check_box": "e9de",
  "check_circle": "f0be",
  "chevron_left": "e5cb",
  "chevron_right": "e5cc",
  "close": "e5cd",
  "cloud": "f15c",
  "cloud_off": "e2c1",
  "cloud_sync": "eb5a",
  "cloudy_snowing": "e810",
  "content_copy": "e14d",
  "contrast": "eb37",
  "conversion_path": "f0c1",
  "create_new_folder": "e2cc",
  "dashboard_customize": "e99b",
  "delete": "e92e",
  "drive_file_move": "e9a1",
  "drive_file_move_rtl": "e9a1",
  "eco": "ea35",
  "edit": "f097",
  "edit_note": "e745",
  "edit_square": "f88d",
  "face": "f008",
  "favorite": "e87e",
  "filter_drama": "e3dd",
  "flag": "f0c6",
  "foggy": "e818",
  "folder": "e2c7",
  "folder_open": "e2c8",
  "format_bold": "e238",
  "format_clear": "e239",
  "format_color_text": "e23c",
  "format_italic": "e23f",
  "format_list_bulleted": "e241",
  "format_list_numbered": "e242",
  "format_quote": "e244",
  "format_underlined": "e249",
  "glyphs": "f8a3",
  "grid_on": "e3ec",
  "grid_view": "e9b0",
  "info": "e88e",
  "ink_highlighter": "e6d1",
  "keyboard_arrow_down": "e313",
  "keyboard_arrow_left": "e314",
  "keyboard_arrow_right": "e315",
  "keyboard_arrow_up": "e316",
  "lightbulb": "e90f",
  "newspaper": "eb81",
  "notifications_active": "e7f7",
  "open_in_new": "e89e",
  "pace": "f6b8",
  "partly_cloudy_day": "f172",
  "pause": "e034",
  "person": "f0d3",
  "pets": "e91d",
  "pin": "f045",
  "play_arrow": "e037",
  "rainy": "f176",
  "rainy_light": "f61e",
  "refresh": "e5d5",
  "replay": "e042",
  "restart_alt": "f053",
  "rocket_launch": "eb9b",
  "schedule": "efd6",
  "search": "ef7a",
  "settings": "e8b8",
  "shuffle": "e043",
  "smart_display": "f06a",
  "snowing": "e80f",
  "sports_esports": "ea28",
  "star": "f09a",
  "star_border": "f09a",
  "star_outline": "f09a",
  "strikethrough_s": "e257",
  "sunny": "e81a",
  "task_alt": "e2e6",
  "thunderstorm": "ebdb",
  "timer": "e425",
  "title": "e264",
  "trending_up": "e8e5",
  "umbrella": "f1ad",
  "undo": "e166",
  "upload": "f09b",
  "water_drop": "e798",
  "wb_sunny": "e430",
  "wb_twilight": "e1c6",
  "weather_snowy": "e2cd"
};
const CODEPOINT_TO_NAME = Object.fromEntries(
    Object.entries(glyphs).map(([name, hex]) => [String.fromCodePoint(parseInt(hex, 16)), name])
);

const FORMAT_BADGE_LABELS = Object.freeze({
    format_bold: 'B',
    format_italic: 'I',
    format_underlined: 'U',
    strikethrough_s: 'S',
    title: 'H'
});

export function createMaterialIcon(name) {
    const icon = document.createElement('span');
    icon.className = 'material-symbols-outlined pss-icon-host';
    icon.setAttribute('aria-hidden', 'true');
    icon.dataset.icon = name;
    icon.dataset.symbol = name;
    icon.dataset.pssRendered = name;
    icon.innerHTML = renderPssIconSvg(name);
    return icon;
}

function renderIcon(icon) {
    if (!icon || icon.nodeType !== 1) return;
    if (icon.querySelector?.('svg.pss-icon') && icon.dataset?.pssRendered) return;
    const rawText = (icon.textContent || '').trim();
    const symbolName = glyphs[rawText]
        ? rawText
        : (CODEPOINT_TO_NAME[rawText] || icon.dataset?.symbol || icon.dataset?.icon || '');
    if (!symbolName) return;
    icon.dataset.symbol = symbolName;
    icon.dataset.pssRendered = symbolName;
    icon.classList?.add?.('pss-icon-host');
    icon.setAttribute?.('aria-hidden', 'true');
    if (FORMAT_BADGE_LABELS[symbolName]) {
        icon.innerHTML = `<span class="pss-fmt-glyph" aria-hidden="true">${FORMAT_BADGE_LABELS[symbolName]}</span>`;
        return;
    }
    icon.innerHTML = renderPssIconSvg(resolvePssIconId(symbolName));
}

export function initIcons() {
    document.querySelectorAll('.material-symbols-outlined').forEach(renderIcon);
    new MutationObserver(records => {
        const icons = new Set();
        for (const record of records) {
            const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
            if (target?.matches?.('.material-symbols-outlined')) icons.add(target);
            for (const node of record.addedNodes || []) if (node.nodeType === 1) {
                if (node.matches?.('.material-symbols-outlined')) icons.add(node);
                node.querySelectorAll?.('.material-symbols-outlined')?.forEach(ic => icons.add(ic));
            }
        }
        icons.forEach(renderIcon);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
}
