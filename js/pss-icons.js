/* ==========================================================================
   Pasidea SimpleSystem 1.0 (PSS1) — Soft Duotone Icons (PSS1-ICO-001)
   Strict SVG invariants:
   - viewBox="0 0 24 24" (20x20px drawing grid, 2px outer margin)
   - stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"
   - Zero hardcoded hex/rgb colors (100% currentColor)
   - Maximum 4 child SVG elements per icon (including exactly 1 .pss-ico-tone closed fill)
   ========================================================================== */

export const PSS_CORE_30_IDS = Object.freeze([
    // Navigation & Structure (8)
    'home', 'search', 'menu', 'settings', 'user', 'grid', 'list', 'external-link',
    // Basic Operations (10)
    'plus', 'edit', 'trash', 'save', 'copy', 'check', 'close', 'arrow-left', 'chevron-down', 'more-horizontal',
    // State & Notification (6)
    'info', 'check-circle', 'alert-triangle', 'alert-circle', 'bell', 'loader',
    // Content & AI (6)
    'sparkles', 'file', 'folder', 'calendar', 'sun', 'moon'
]);

// Every entry contains <= 4 SVG elements, with exactly 1 .pss-ico-tone element.
export const PSS_ICON_PATHS = Object.freeze({
    // 1. Navigation & Structure (8)
    home:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5Z"/>' +
        '<path d="M3.5 10.5L12 3.5l8.5 7"/>' +
        '<path d="M5 9.5V19a1.5 1.5 0 0 0 1.5 1.5h11A1.5 1.5 0 0 0 19 19V9.5"/>' +
        '<path d="M9.5 20.5v-6a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v6"/>',
    search:
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="11" cy="11" r="6.5"/>' +
        '<circle cx="11" cy="11" r="6.5"/>' +
        '<path d="M16 16l4.5 4.5"/>',
    menu:
        '<rect class="pss-ico-tone" fill="currentColor" stroke="none" x="3.5" y="5" width="17" height="14" rx="3"/>' +
        '<path d="M4.5 7.5h15M4.5 12h15M4.5 16.5h10"/>',
    settings:
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="3.5"/>' +
        '<circle cx="12" cy="12" r="3"/>' +
        '<path d="M12 3v2.5M12 18.5V21M4.2 7.5l2.2 1.25M17.6 15.25l2.2 1.25M4.2 16.5l2.2-1.25M17.6 8.75l2.2-1.25"/>',
    user:
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="8.5" r="3.75"/>' +
        '<circle cx="12" cy="8.5" r="3.75"/>' +
        '<path d="M5 19.5c1.4-3.1 4-4.75 7-4.75s5.6 1.65 7 4.75"/>',
    grid:
        '<rect class="pss-ico-tone" fill="currentColor" stroke="none" x="3.5" y="3.5" width="7.25" height="7.25" rx="2"/>' +
        '<rect x="3.5" y="3.5" width="7.25" height="7.25" rx="2"/>' +
        '<rect x="13.25" y="3.5" width="7.25" height="7.25" rx="2"/>' +
        '<path d="M5.5 13.25h3.25a2 2 0 0 1 2 2v3.25a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2v-3.25a2 2 0 0 1 2-2Zm9.75 0h3.25a2 2 0 0 1 2 2v3.25a2 2 0 0 1-2 2h-3.25a2 2 0 0 1-2-2v-3.25a2 2 0 0 1 2-2Z"/>',
    list:
        '<rect class="pss-ico-tone" fill="currentColor" stroke="none" x="3.5" y="5" width="17" height="4.5" rx="1.5"/>' +
        '<path d="M8.5 7.25h11.5M8.5 12h11.5M8.5 16.75h11.5"/>' +
        '<path d="M4.5 7.25h.01M4.5 12h.01M4.5 16.75h.01"/>',
    'external-link':
        '<rect class="pss-ico-tone" fill="currentColor" stroke="none" x="4" y="5.5" width="14.5" height="14.5" rx="2.5"/>' +
        '<path d="M11 5.5H6.5A2.5 2.5 0 0 0 4 8v9.5A2.5 2.5 0 0 0 6.5 20H16a2.5 2.5 0 0 0 2.5-2.5V13"/>' +
        '<path d="M14.5 4H20v5.5M20 4l-8.5 8.5"/>',

    // 2. Basic Operations (10)
    plus:
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="8.5"/>' +
        '<path d="M12 6.5v11M6.5 12h11"/>',
    edit:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M14.5 5.5l4 4L9 19H5v-4l9.5-9.5Z"/>' +
        '<path d="M15.8 4.2a1.8 1.8 0 0 1 2.55 2.55L8.5 16.6 4.5 17.5l.9-4L15.8 4.2Z"/>' +
        '<path d="M4.5 20h15"/>',
    trash:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M6.5 7h11l-.9 11.5a2 2 0 0 1-2 1.85H9.4a2 2 0 0 1-2-1.85L6.5 7Z"/>' +
        '<path d="M4.5 7h15M9.5 7V4.8a1.3 1.3 0 0 1 1.3-1.3h2.4a1.3 1.3 0 0 1 1.3 1.3V7"/>' +
        '<path d="M6.5 7l.9 11.5a2 2 0 0 0 2 1.85h5.2a2 2 0 0 0 2-1.85L17.5 7"/>' +
        '<path d="M10 11v5.5M14 11v5.5"/>',
    save:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M5 4.5h11.5L19.5 7.5V19a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V5A.5.5 0 0 1 5 4.5Z"/>' +
        '<path d="M5.5 4.5h11l3 3V19a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V5.5a1 1 0 0 1 1-1Z"/>' +
        '<path d="M8 4.5v4.5h7V4.5M8 20.5v-6h8v6"/>',
    copy:
        '<rect class="pss-ico-tone" fill="currentColor" stroke="none" x="8.5" y="8.5" width="11" height="11" rx="2"/>' +
        '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/>' +
        '<path d="M5.5 15.5H5a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v.5"/>',
    check:
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="8.5"/>' +
        '<path d="M5.5 12.5l4.2 4.2L18.5 7.8"/>',
    close:
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="8.5"/>' +
        '<path d="M7.5 7.5l9 9M16.5 7.5l-9 9"/>',
    'arrow-left':
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="8.5"/>' +
        '<path d="M19 12H5.5M11 6.5L5.5 12l5.5 5.5"/>',
    'chevron-down':
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="8"/>' +
        '<path d="M6.5 9.5L12 15l5.5-5.5"/>',
    'more-horizontal':
        '<rect class="pss-ico-tone" fill="currentColor" stroke="none" x="3.5" y="8" width="17" height="8" rx="4"/>' +
        '<circle cx="7" cy="12" r="1.25"/>' +
        '<circle cx="12" cy="12" r="1.25"/>' +
        '<circle cx="17" cy="12" r="1.25"/>',

    // 3. State & Notification (6)
    info:
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="8.5"/>' +
        '<circle cx="12" cy="12" r="8.5"/>' +
        '<path d="M12 11.5v5M12 8.25h.01"/>',
    'check-circle':
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="8.5"/>' +
        '<circle cx="12" cy="12" r="8.5"/>' +
        '<path d="M8.5 12.3l2.4 2.4 4.8-5"/>',
    'alert-triangle':
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M12 4L3.5 19h17L12 4Z"/>' +
        '<path d="M10.4 4.9a1.85 1.85 0 0 1 3.2 0l6.6 11.8A1.85 1.85 0 0 1 18.6 19.5H5.4a1.85 1.85 0 0 1-1.6-2.8l6.6-11.8Z"/>' +
        '<path d="M12 9.5v4.2M12 16.5h.01"/>',
    'alert-circle':
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="8.5"/>' +
        '<circle cx="12" cy="12" r="8.5"/>' +
        '<path d="M12 8v4.5M12 15.75h.01"/>',
    bell:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M6.5 10a5.5 5.5 0 0 1 11 0v4.2l1.5 2.3H5l1.5-2.3V10Z"/>' +
        '<path d="M6.5 10a5.5 5.5 0 0 1 11 0v4.2l1.5 2.3H5l1.5-2.3V10Z"/>' +
        '<path d="M10 19a2.2 2.2 0 0 0 4 0"/>',
    loader:
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="8"/>' +
        '<path d="M12 3.5a8.5 8.5 0 1 1-6 2.5"/>',

    // 4. Content & AI (6)
    sparkles:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z"/>' +
        '<path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3Z"/>' +
        '<path d="M18.5 4.5v2M17.5 5.5h2"/>',
    file:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M6 3.5h8l4.5 4.5V19a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V5A1.5 1.5 0 0 1 6 3.5Z"/>' +
        '<path d="M6 3.5h8l4.5 4.5V19a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V5A1.5 1.5 0 0 1 6 3.5Z"/>' +
        '<path d="M13.5 3.5V8.5h5M8.5 13h7M8.5 16.5h4.5"/>',
    folder:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M3.5 7A2 2 0 0 1 5.5 5h4l2 2.2h7A2 2 0 0 1 20.5 9.2v8.3a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7Z"/>' +
        '<path d="M3.5 7A2 2 0 0 1 5.5 5h4l2 2.2h7A2 2 0 0 1 20.5 9.2v8.3a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7Z"/>',
    calendar:
        '<rect class="pss-ico-tone" fill="currentColor" stroke="none" x="3.5" y="5" width="17" height="15.5" rx="2.5"/>' +
        '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/>' +
        '<path d="M8 3v3.5M16 3v3.5M3.5 9.5h17"/>' +
        '<path d="M8.5 14h2.5M13 14h2.5M8.5 17.2h2.5"/>',
    sun:
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="4.25"/>' +
        '<circle cx="12" cy="12" r="4.25"/>' +
        '<path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>',
    moon:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M19.5 14.5A7.8 7.8 0 0 1 9.5 4.5a7.8 7.8 0 1 0 10 10Z"/>' +
        '<path d="M19.5 14.5A7.8 7.8 0 0 1 9.5 4.5a7.8 7.8 0 1 0 10 10Z"/>',

    // 5. LifeTop Domain Extensions (All strictly PSS1-ICO-001 compliant: <= 4 elements, 1 .pss-ico-tone)
    clock:
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="13" r="7.5"/>' +
        '<circle cx="12" cy="13" r="7.5"/>' +
        '<path d="M12 9v4l2.6 2M9.5 2.75h5"/>',
    stopwatch:
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="13.5" r="7"/>' +
        '<circle cx="12" cy="13.5" r="7"/>' +
        '<path d="M12 10v3.5l2.2 1.8M9.5 3h5M17.5 6.5l1.5-1.5"/>',
    gamepad:
        '<rect class="pss-ico-tone" fill="currentColor" stroke="none" x="2.5" y="6.5" width="19" height="11" rx="5.5"/>' +
        '<rect x="2.5" y="6.5" width="19" height="11" rx="5.5"/>' +
        '<path d="M8 10v4M6 12h4"/>' +
        '<path d="M15.2 10.8h.01M17.6 13.2h.01"/>',
    lightbulb:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M12 3.5a5.8 5.8 0 0 0-3.6 10.3c.45.4.7.95.7 1.55v.65h5.8v-.65c0-.6.25-1.15.7-1.55A5.8 5.8 0 0 0 12 3.5Z"/>' +
        '<path d="M12 3.5a5.8 5.8 0 0 0-3.6 10.3c.45.4.7.95.7 1.55v.65h5.8v-.65c0-.6.25-1.15.7-1.55A5.8 5.8 0 0 0 12 3.5Z"/>' +
        '<path d="M9.5 18.5h5M10.5 21h3"/>',
    bookmark:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M6 4h12a1.5 1.5 0 0 1 1.5 1.5V20L12 15.8 4.5 20V5.5A1.5 1.5 0 0 1 6 4Z"/>' +
        '<path d="M6 4h12a1.5 1.5 0 0 1 1.5 1.5V20L12 15.8 4.5 20V5.5A1.5 1.5 0 0 1 6 4Z"/>',
    pin:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M8.5 4h7l-1.2 4.5 2.7 2.5v1.5H7V11l2.7-2.5L8.5 4Z"/>' +
        '<path d="M8.5 4h7l-1.2 4.5 2.7 2.5v1.5H7V11l2.7-2.5L8.5 4Z"/>' +
        '<path d="M12 12.5V20"/>',
    star:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M12 3.5l2.6 5.3 5.9.85-4.25 4.15 1 5.85L12 16.9l-5.25 2.75 1-5.85L3.5 9.65l5.9-.85L12 3.5Z"/>' +
        '<path d="M12 3.5l2.6 5.3 5.9.85-4.25 4.15 1 5.85L12 16.9l-5.25 2.75 1-5.85L3.5 9.65l5.9-.85L12 3.5Z"/>',
    play:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M7.5 5.2l11 6.8-11 6.8V5.2Z"/>' +
        '<path d="M7.5 5.2l11 6.8-11 6.8V5.2Z"/>',
    pause:
        '<rect class="pss-ico-tone" fill="currentColor" stroke="none" x="6.5" y="5" width="4" height="14" rx="1.2"/>' +
        '<rect x="6.5" y="5" width="4" height="14" rx="1.2"/>' +
        '<rect x="13.5" y="5" width="4" height="14" rx="1.2"/>',
    refresh:
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="7.5"/>' +
        '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L19.5 9"/>' +
        '<path d="M19.5 4.5V9H15"/>',
    undo:
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="7.5"/>' +
        '<path d="M5 9.5h8.5a5 5 0 0 1 0 10H9.5"/>' +
        '<path d="M8.5 6L5 9.5 8.5 13"/>',
    flag:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M6 4.5h12l-2.4 4.2L18 13H6V4.5Z"/>' +
        '<path d="M6 4v16.5M6 4.5h12l-2.4 4.2L18 13H6"/>',
    link:
        '<rect class="pss-ico-tone" fill="currentColor" stroke="none" x="4" y="8.5" width="16" height="7" rx="3.5"/>' +
        '<path d="M10 15.5H7.5a3.5 3.5 0 0 1 0-7H10M14 8.5h2.5a3.5 3.5 0 0 1 0 7H14"/>' +
        '<path d="M8.8 12h6.4"/>',
    'arrow-right':
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="8.5"/>' +
        '<path d="M5 12h13.5M13 6.5l5.5 5.5-5.5 5.5"/>',
    'chevron-left':
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="8"/>' +
        '<path d="M14.5 6.5L9 12l5.5 5.5"/>',
    'chevron-right':
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="8"/>' +
        '<path d="M9.5 6.5L15 12l-5.5 5.5"/>',
    'chevron-up':
        '<circle class="pss-ico-tone" fill="currentColor" stroke="none" cx="12" cy="12" r="8"/>' +
        '<path d="M6.5 14.5L12 9l5.5 5.5"/>',
    upload:
        '<rect class="pss-ico-tone" fill="currentColor" stroke="none" x="4.5" y="13.5" width="15" height="6.5" rx="2"/>' +
        '<path d="M12 15V4.5M7.5 8.8L12 4.5l4.5 4.3"/>' +
        '<path d="M4.5 15.5v2.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-2.5"/>',
    contrast:
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M12 3.5a8.5 8.5 0 0 1 0 17v-17Z"/>' +
        '<circle cx="12" cy="12" r="8.5"/>' +
        '<path d="M12 3.5v17"/>',
    'folder-plus':
        '<path class="pss-ico-tone" fill="currentColor" stroke="none" d="M3.5 7A2 2 0 0 1 5.5 5h4l2 2.2h7A2 2 0 0 1 20.5 9.2v8.3a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7Z"/>' +
        '<path d="M3.5 7A2 2 0 0 1 5.5 5h4l2 2.2h7A2 2 0 0 1 20.5 9.2v8.3a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V7Z"/>' +
        '<path d="M12 10.8v5M9.5 13.3h5"/>',
    checkbox:
        '<rect class="pss-ico-tone" fill="currentColor" stroke="none" x="4" y="4" width="16" height="16" rx="3.5"/>' +
        '<rect x="4" y="4" width="16" height="16" rx="3.5"/>' +
        '<path d="M8.2 12.2l2.5 2.5 5.1-5.2"/>',
    text:
        '<rect class="pss-ico-tone" fill="currentColor" stroke="none" x="4" y="4.5" width="16" height="4" rx="1.5"/>' +
        '<path d="M5 6h14M12 6v13.5M8.5 19.5h7"/>'
});

export const MATERIAL_TO_PSS_ICON = Object.freeze({
    home: 'home',
    search: 'search',
    menu: 'menu',
    settings: 'settings',
    dashboard_customize: 'grid',
    account_tree: 'grid',
    apps: 'grid',
    grid_view: 'grid',
    grid_on: 'calendar',
    calendar_month: 'calendar',
    person: 'user',
    face: 'user',
    pets: 'sparkles',
    eco: 'sparkles',
    rocket_launch: 'sparkles',
    format_list_bulleted: 'list',
    format_list_numbered: 'list',
    open_in_new: 'external-link',
    add: 'plus',
    add_link: 'link',
    bookmark_add: 'bookmark',
    bookmarks: 'bookmark',
    create_new_folder: 'folder-plus',
    folder: 'folder',
    folder_open: 'folder',
    drive_file_move: 'folder',
    drive_file_move_rtl: 'folder',
    edit: 'edit',
    edit_note: 'file',
    edit_square: 'edit',
    description: 'file',
    insert_drive_file: 'file',
    newspaper: 'file',
    delete: 'trash',
    content_copy: 'copy',
    check: 'check',
    check_box: 'checkbox',
    check_circle: 'check-circle',
    task_alt: 'check-circle',
    close: 'close',
    arrow_back: 'arrow-left',
    arrow_forward: 'arrow-right',
    chevron_left: 'chevron-left',
    chevron_right: 'chevron-right',
    keyboard_arrow_left: 'chevron-left',
    keyboard_arrow_right: 'chevron-right',
    keyboard_arrow_up: 'chevron-up',
    keyboard_arrow_down: 'chevron-down',
    arrow_downward: 'chevron-down',
    arrow_upward: 'chevron-up',
    more_horiz: 'more-horizontal',
    info: 'info',
    notifications_active: 'bell',
    lightbulb: 'lightbulb',
    wb_sunny: 'sun',
    sunny: 'sun',
    partly_cloudy_day: 'sun',
    wb_twilight: 'moon',
    filter_drama: 'sparkles',
    cloud: 'info',
    cloud_off: 'alert-circle',
    cloud_sync: 'refresh',
    contrast: 'contrast',
    schedule: 'clock',
    timer: 'clock',
    pace: 'stopwatch',
    sports_esports: 'gamepad',
    account_balance: 'gamepad',
    conversion_path: 'sparkles',
    smart_display: 'play',
    play_arrow: 'play',
    pause: 'pause',
    refresh: 'refresh',
    replay: 'refresh',
    restore: 'refresh',
    restart_alt: 'refresh',
    shuffle: 'refresh',
    undo: 'undo',
    flag: 'flag',
    pin: 'pin',
    star: 'star',
    star_border: 'star',
    star_outline: 'star',
    favorite: 'star',
    upload: 'upload',
    title: 'text',
    glyphs: 'text',
    format_bold: 'text',
    format_italic: 'text',
    format_underlined: 'text',
    strikethrough_s: 'text',
    ink_highlighter: 'edit',
    format_quote: 'file',
    format_clear: 'close',
    format_color_text: 'text',
    trending_up: 'arrow-right'
});

export function resolvePssIconId(name) {
    const key = String(name || '').trim();
    if (PSS_ICON_PATHS[key]) return key;
    if (MATERIAL_TO_PSS_ICON[key]) return MATERIAL_TO_PSS_ICON[key];
    return 'info';
}

export function renderPssIconSvg(name, extraClass = '') {
    const id = resolvePssIconId(name);
    const inner = PSS_ICON_PATHS[id] || PSS_ICON_PATHS.info;
    const cls = extraClass ? `pss-icon ${extraClass}` : 'pss-icon';
    return `<svg class="${cls}" data-pss-icon="${id}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}
