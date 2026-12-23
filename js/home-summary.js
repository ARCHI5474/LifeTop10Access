import { icon } from './canvas-ui.js?v=10.0-ui8';
import { userConfig } from './config.js?v=9.0';

function updateHeroTaskChip() {
    const labelEl = document.getElementById('home-task-chip-value');
    if (!labelEl) return;
    const todos = userConfig.todoList || [];
    const active = todos.filter(t => !t.completed).length;
    const done = todos.length - active;
    labelEl.textContent = todos.length === 0
        ? 'タスクなし'
        : (active === 0 ? `全${done}件 完了` : `未完了 ${active}件`);
}

export function initHomeSummary() {
    const row = document.querySelector('.weather-summary-row');
    if (!row) return;
    row.setAttribute('aria-label', '今日の情報とクイック起動');
    row.innerHTML = `
        <button type="button" id="home-calendar-card" class="weather-summary-card glass-card home-summary-card home-quick-pill">
            <span class="home-summary-icon" aria-hidden="true">${icon('calendar_month')}</span>
            <span class="weather-summary-copy">
                <span class="weather-summary-label">カレンダー</span>
                <span class="weather-summary-values"><strong id="home-calendar-date" class="loom-tabular"></strong></span>
            </span>
        </button>
        <button type="button" id="home-smart-search-chip" class="weather-summary-card glass-card home-summary-card home-quick-pill" data-cc="panel" data-id="search">
            <span class="home-summary-icon" aria-hidden="true">${icon('search')}</span>
            <span class="weather-summary-copy">
                <span class="weather-summary-label">統合検索</span>
                <span class="weather-summary-values"><strong>Ctrl + K</strong></span>
            </span>
        </button>
        <button type="button" id="home-task-summary-chip" class="weather-summary-card glass-card home-summary-card home-quick-pill">
            <span class="home-summary-icon" aria-hidden="true">${icon('check_circle')}</span>
            <span class="weather-summary-copy">
                <span class="weather-summary-label">Quickタスク</span>
                <span class="weather-summary-values"><strong id="home-task-chip-value" class="loom-tabular">未完了 0件</strong></span>
            </span>
        </button>
    `;
    document.getElementById('home-calendar-date').textContent = new Intl.DateTimeFormat('ja-JP', { month: 'long', day: 'numeric' }).format(new Date());
    document.getElementById('home-calendar-card').addEventListener('click', () => document.dispatchEvent(new CustomEvent('lifetop:calendar-open')));
    document.getElementById('home-task-summary-chip').addEventListener('click', () => window.switchUtilityTab?.('todo'));
    document.addEventListener('lifetop:tasks-rendered', updateHeroTaskChip);
    updateHeroTaskChip();
}
