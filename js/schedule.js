/* ==========================================================================
   LifeTop — PDS5 Schedule Workspace (Interactive Calendar & Event Manager)
   Integrates with Connected Canvas IndexedDB events + localStorage fallback
   and displays task due dates from userConfig.todoList on one unified calendar.
   ========================================================================== */
import { userConfig } from './config.js?v=9.0';
import { save } from './storage.js?v=9.0';
import { readCanvas, commitCanvas, emptyCanvas, eventOccurrences } from './canvas-model.js';
import { confirmDialog } from './ui-dialog.js';
import { showToast, triggerLuminaSweep } from './ui-system.js?v=10-access-plus';
import { renderTodoList, toggleTodo } from './todo.js?v=9.1';

const FALLBACK_EVENTS_KEY = 'lifetop_pds5_events_v1';
const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

let canvasState = null;
let useFallbackStore = false;
let calendarView = 'month'; // 'month' | 'week' | 'day' | 'list'
let anchorDate = new Date();
let selectedDay = toDayKey(new Date());
let editingEventId = null;

function esc(str) {
    return String(str ?? '').replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[ch]);
}

export function toDayKey(d) {
    const dt = d instanceof Date ? d : new Date(d);
    if (!Number.isFinite(+dt)) return '';
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function toInputDateTime(d) {
    const dt = d instanceof Date ? d : new Date(d);
    return `${toDayKey(dt)}T${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
}

function formatEventTime(ev) {
    if (ev.allDay) return '終日';
    const s = new Date(ev.start);
    const e = new Date(ev.end);
    const fmt = d => d.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
    if (!Number.isFinite(+s)) return '';
    if (Number.isFinite(+e) && +e > +s && toDayKey(s) === toDayKey(e)) {
        return `${fmt(s)} – ${fmt(e)}`;
    }
    return fmt(s);
}

function eventOccursOnDay(ev, key) {
    const start = new Date(ev.start);
    const end = new Date(ev.end || ev.start);
    const dayStart = new Date(`${key}T00:00:00`);
    if (!Number.isFinite(+start) || !Number.isFinite(+dayStart)) return false;
    const sKey = toDayKey(start);
    return sKey <= key && (+end > +dayStart || (+start === +end && sKey === key));
}

function loadFallbackEvents() {
    try {
        const raw = JSON.parse(localStorage.getItem(FALLBACK_EVENTS_KEY) || '[]');
        return Array.isArray(raw) ? raw : [];
    } catch {
        return [];
    }
}

function saveFallbackEvents(events) {
    try {
        localStorage.setItem(FALLBACK_EVENTS_KEY, JSON.stringify(events));
    } catch {}
}

async function ensureEventsLoaded() {
    try {
        if (typeof indexedDB === 'undefined') throw new Error('no-idb');
        canvasState = await readCanvas();
        useFallbackStore = false;
    } catch {
        useFallbackStore = true;
        canvasState = { ...emptyCanvas(), events: loadFallbackEvents() };
    }
}

async function mutateEvents(mutator) {
    if (!canvasState) await ensureEventsLoaded();
    if (useFallbackStore) {
        const nextEvents = structuredClone(canvasState.events || []);
        mutator(nextEvents);
        canvasState.events = nextEvents;
        saveFallbackEvents(nextEvents);
    } else {
        const fresh = await readCanvas();
        const next = structuredClone(fresh);
        mutator(next.events);
        canvasState = await commitCanvas(next, fresh.revision);
    }
    renderScheduleCalendar();
    document.dispatchEvent(new CustomEvent('lifetop:schedule-updated'));
}

export function getScheduleEvents() {
    return canvasState?.events || [];
}

export function setScheduleView(mode) {
    if (!['month', 'week', 'day', 'list'].includes(mode)) return;
    calendarView = mode;
    anchorDate = new Date(`${selectedDay}T00:00:00`);
    renderScheduleCalendar();
}

export function stepSchedulePeriod(step) {
    if (step === 0) {
        anchorDate = new Date();
        selectedDay = toDayKey(anchorDate);
    } else if (calendarView === 'month' || calendarView === 'list') {
        anchorDate = new Date(anchorDate.getFullYear(), anchorDate.getMonth() + step, 1);
        selectedDay = toDayKey(anchorDate);
    } else if (calendarView === 'week') {
        const next = new Date(anchorDate);
        next.setDate(next.getDate() + step * 7);
        anchorDate = next;
        selectedDay = toDayKey(next);
    } else {
        const next = new Date(`${selectedDay}T00:00:00`);
        next.setDate(next.getDate() + step);
        anchorDate = next;
        selectedDay = toDayKey(next);
    }
    renderScheduleCalendar();
}

export function selectScheduleDate(dayKeyStr) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dayKeyStr)) return;
    selectedDay = dayKeyStr;
    const parsed = new Date(`${dayKeyStr}T00:00:00`);
    if (Number.isFinite(+parsed)) anchorDate = parsed;
    renderScheduleCalendar();
}

export function prefillTaskDueForSelectedDay() {
    const dueInput = document.getElementById('todo-due-input');
    const textInput = document.getElementById('todo-input');
    if (dueInput) dueInput.value = selectedDay;
    textInput?.focus();
}

export function openScheduleEventDialog(eventId = '', prefillDay = '') {
    const dialog = document.getElementById('schedule-event-dialog');
    if (!dialog) return;
    const events = getScheduleEvents();
    const existing = eventId ? events.find(e => e.id === eventId) : null;
    editingEventId = existing ? existing.id : null;

    const targetDay = prefillDay || selectedDay || toDayKey(new Date());
    const defaultStart = existing?.start
        ? new Date(existing.start)
        : new Date(`${targetDay}T09:00:00`);
    const defaultEnd = existing?.end
        ? new Date(existing.end)
        : new Date(+defaultStart + 3600000);

    const titleEl = document.getElementById('schedule-dialog-heading');
    if (titleEl) titleEl.textContent = existing ? '予定を編集' : '新しい予定を追加';

    const form = document.getElementById('schedule-event-form');
    if (form) {
        form.elements.title.value = existing?.title || '';
        form.elements.allDay.checked = Boolean(existing?.allDay);
        form.elements.start.value = toInputDateTime(defaultStart);
        form.elements.end.value = toInputDateTime(defaultEnd);
        form.elements.repeat.value = existing?.repeat || 'none';
        form.elements.category.value = existing?.category || '予定';
        form.elements.location.value = existing?.location || '';
        form.elements.description.value = existing?.description || '';
    }

    const delBtn = document.getElementById('schedule-event-delete-btn');
    if (delBtn) delBtn.hidden = !existing;

    const errEl = document.getElementById('schedule-event-error');
    if (errEl) {
        errEl.textContent = '';
        errEl.hidden = true;
    }

    if (!dialog.open) dialog.showModal();
    form?.elements?.title?.focus();
}

export function closeScheduleEventDialog() {
    const dialog = document.getElementById('schedule-event-dialog');
    if (dialog?.open) dialog.close();
}

async function handleEventFormSubmit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    const errEl = document.getElementById('schedule-event-error');
    const showError = (msg) => {
        if (errEl) {
            errEl.textContent = msg;
            errEl.hidden = false;
        }
    };

    const title = form.elements.title.value.trim();
    if (!title) {
        showError('予定のタイトルを入力してください。');
        form.elements.title.focus();
        return;
    }

    const allDay = form.elements.allDay.checked;
    const startRaw = form.elements.start.value;
    const endRaw = form.elements.end.value;
    let startDt = new Date(startRaw);
    let endDt = new Date(endRaw);

    if (!Number.isFinite(+startDt)) {
        showError('開始日時を正しく入力してください。');
        return;
    }
    if (allDay) {
        const dKey = toDayKey(startDt);
        startDt = new Date(`${dKey}T00:00:00`);
        endDt = new Date(`${dKey}T23:59:00`);
    } else if (!Number.isFinite(+endDt) || +endDt < +startDt) {
        showError('終了日時は開始日時以降に設定してください。');
        return;
    }

    const repeat = ['none', 'daily', 'weekly', 'monthly'].includes(form.elements.repeat.value)
        ? form.elements.repeat.value
        : 'none';

    const payload = {
        id: editingEventId || (globalThis.crypto?.randomUUID?.() || `ev_${Date.now()}`),
        title: title.slice(0, 200),
        start: startDt.toISOString(),
        end: endDt.toISOString(),
        allDay,
        repeat,
        repeatUntil: '',
        category: form.elements.category.value.trim().slice(0, 40),
        location: form.elements.location.value.trim().slice(0, 120),
        description: form.elements.description.value.trim().slice(0, 1000),
        projectId: '',
        updatedAt: Date.now()
    };

    try {
        await mutateEvents(events => {
            const idx = events.findIndex(ev => ev.id === payload.id);
            if (idx >= 0) events[idx] = { ...events[idx], ...payload };
            else events.push(payload);
        });
        selectedDay = toDayKey(startDt);
        anchorDate = startDt;
        renderScheduleCalendar();
        closeScheduleEventDialog();
        showToast(editingEventId ? '予定を更新しました' : '予定を追加しました');
        triggerLuminaSweep(document.getElementById('schedule-calendar-card'));
    } catch (err) {
        showError(err?.message || '予定を保存できませんでした。');
    }
}

export async function deleteScheduleEvent(eventId) {
    const id = eventId || editingEventId;
    if (!id) return;
    const target = getScheduleEvents().find(e => e.id === id);
    closeScheduleEventDialog();
    const ok = await confirmDialog({
        title: '予定を削除しますか？',
        message: target ? `「${target.title}」を削除します。この操作は取り消せません。` : 'この予定を削除します。',
        confirmLabel: '削除する',
        cancelLabel: 'キャンセル',
        danger: true
    });
    if (!ok) return;
    await mutateEvents(events => {
        const idx = events.findIndex(ev => ev.id === id);
        if (idx >= 0) events.splice(idx, 1);
    });
    showToast('予定を削除しました');
}

export function renderScheduleCalendar() {
    if (typeof document === 'undefined') return;
    const boardHost = document.getElementById('schedule-calendar-stage');
    const agendaHost = document.getElementById('schedule-day-agenda');
    const headingEl = document.getElementById('schedule-period-heading');
    const metaEl = document.getElementById('schedule-period-meta');
    if (!boardHost || !agendaHost) return;

    const year = anchorDate.getFullYear();
    const month = anchorDate.getMonth();
    const todayKey = toDayKey(new Date());
    const tasks = userConfig.todoList || [];
    const rawEvents = getScheduleEvents();

    // Update view mode segment states
    document.querySelectorAll('[data-schedule-view]').forEach(btn => {
        const active = btn.dataset.scheduleView === calendarView;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
    });

    let from = new Date(year, month, 1);
    let until = new Date(year, month + 1, 0, 23, 59, 59);
    let gridStart = new Date(from);

    if (calendarView === 'month') {
        gridStart.setDate(1 - gridStart.getDay());
        from = new Date(gridStart);
        until = new Date(gridStart);
        until.setDate(until.getDate() + 42);
        until.setMilliseconds(-1);
    } else if (calendarView === 'week') {
        from = new Date(`${toDayKey(anchorDate)}T00:00:00`);
        from.setDate(from.getDate() - from.getDay());
        gridStart = new Date(from);
        until = new Date(from);
        until.setDate(until.getDate() + 7);
        until.setMilliseconds(-1);
    } else if (calendarView === 'day') {
        from = new Date(`${selectedDay}T00:00:00`);
        until = new Date(from);
        until.setDate(until.getDate() + 1);
        until.setMilliseconds(-1);
    }

    const occurrences = rawEvents
        .flatMap(ev => eventOccurrences(ev, from, until))
        .sort((a, b) => a.start.localeCompare(b.start));

    const eventsFor = key => occurrences.filter(ev => eventOccursOnDay(ev, key));
    const tasksFor = key => tasks.filter(t => t.due === key);

    const selDate = new Date(`${selectedDay}T00:00:00`);
    if (headingEl) {
        headingEl.textContent = calendarView === 'day'
            ? selDate.toLocaleDateString('ja-JP', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' })
            : `${year}年 ${month + 1}月`;
    }

    // Count items in active month
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
    const monthTasksCount = tasks.filter(t => (t.due || '').startsWith(monthPrefix) && !t.completed).length;
    if (metaEl) {
        metaEl.textContent = `表示期間の予定 ${occurrences.length}件 · 今月の未完了期限タスク ${monthTasksCount}件`;
    }

    if (calendarView === 'month' || calendarView === 'week') {
        const totalCells = calendarView === 'month' ? 42 : 7;
        const cellsHtml = Array.from({ length: totalCells }, (_, i) => {
            const d = new Date(gridStart);
            d.setDate(gridStart.getDate() + i);
            const key = toDayKey(d);
            const dayEvents = eventsFor(key);
            const dayTasks = tasksFor(key);
            const totalItems = dayEvents.length + dayTasks.length;
            const isOtherMonth = calendarView === 'month' && d.getMonth() !== month;
            const isToday = key === todayKey;
            const isSelected = key === selectedDay;
            const dow = d.getDay();

            const maxChips = calendarView === 'week' ? 4 : 2;
            const chips = [];
            for (const ev of dayEvents.slice(0, maxChips)) {
                chips.push(`<span class="pds5-cal-chip is-event" title="${esc(ev.title)}">${esc(ev.title)}</span>`);
            }
            if (chips.length < maxChips) {
                for (const t of dayTasks.slice(0, maxChips - chips.length)) {
                    chips.push(`<span class="pds5-cal-chip is-task ${t.completed ? 'is-done' : ''}" title="${esc(t.text)}">${t.completed ? '✓ ' : ''}${esc(t.text)}</span>`);
                }
            }
            const overflowCount = totalItems - chips.length;
            if (overflowCount > 0) {
                chips.push(`<span class="pds5-cal-more">+${overflowCount}件</span>`);
            }

            return `<button type="button" class="pds5-cal-cell ${isOtherMonth ? 'is-outside' : ''} ${isToday ? 'is-today' : ''} ${isSelected ? 'is-selected' : ''} ${dow === 0 ? 'is-sun' : dow === 6 ? 'is-sat' : ''}" data-cal-day="${key}" aria-pressed="${isSelected}" ${isToday ? 'aria-current="date"' : ''} aria-label="${d.getMonth() + 1}月${d.getDate()}日（${WEEKDAYS[dow]}）予定${dayEvents.length}件、タスク期限${dayTasks.length}件">
                <span class="pds5-cal-day-top">
                    <span class="pds5-cal-day-num">${d.getDate()}</span>
                    ${totalItems > 0 ? `<span class="pds5-cal-count-dot" aria-hidden="true">${totalItems}</span>` : ''}
                </span>
                <span class="pds5-cal-chips">${chips.join('')}</span>
            </button>`;
        }).join('');

        boardHost.innerHTML = `
            <div class="pds5-cal-weekdays" aria-hidden="true">
                ${WEEKDAYS.map((w, idx) => `<span class="${idx === 0 ? 'is-sun' : idx === 6 ? 'is-sat' : ''}">${w}</span>`).join('')}
            </div>
            <div class="pds5-cal-grid ${calendarView === 'week' ? 'is-week' : ''}" role="grid" aria-label="カレンダー">
                ${cellsHtml}
            </div>
        `;
    } else {
        // Day or List agenda view
        const groups = [];
        for (let d = new Date(from); d <= until; d.setDate(d.getDate() + 1)) {
            const key = toDayKey(d);
            const dayEvents = eventsFor(key);
            const dayTasks = tasksFor(key);
            if (calendarView === 'day' || dayEvents.length > 0 || dayTasks.length > 0) {
                groups.push({ key, date: new Date(d), dayEvents, dayTasks });
            }
        }
        if (groups.length === 0) {
            boardHost.innerHTML = `
                <div class="pasidea-empty pds5-cal-empty-view">
                    <span class="material-symbols-outlined pds5-empty-glyph" aria-hidden="true">grid_on</span>
                    <h4 class="pasidea-heading">この期間の予定や期限はありません</h4>
                    <p class="pasidea-caption">「予定を追加」またはタスクに期限を設定すると一覧表示されます。</p>
                </div>
            `;
        } else {
            boardHost.innerHTML = `<div class="pds5-cal-list-view">${groups.map(g => `
                <section class="pds5-cal-list-group ${g.key === todayKey ? 'is-today' : ''}">
                    <header class="pds5-cal-list-head">
                        <strong>${g.date.getMonth() + 1}月${g.date.getDate()}日（${WEEKDAYS[g.date.getDay()]}）</strong>
                        ${g.key === todayKey ? '<span class="pasidea-badge pasidea-badge-primary">今日</span>' : ''}
                    </header>
                    <div class="pds5-cal-list-items">
                        ${g.dayEvents.map(ev => renderAgendaEventItem(ev)).join('')}
                        ${g.dayTasks.map(t => renderAgendaTaskItem(t)).join('')}
                        ${g.dayEvents.length === 0 && g.dayTasks.length === 0 ? '<p class="pasidea-caption">予定はありません</p>' : ''}
                    </div>
                </section>
            `).join('')}</div>`;
        }
    }

    // Render Selected Day Agenda sidebar/card
    const selectedEvents = eventsFor(selectedDay);
    const selectedTasks = tasksFor(selectedDay);
    const isSelToday = selectedDay === todayKey;

    agendaHost.innerHTML = `
        <div class="pds5-agenda-header">
            <div>
                <div class="pasidea-actions">
                    <span class="pasidea-caption">${selDate.getFullYear()}年</span>
                    ${isSelToday ? '<span class="pasidea-badge pasidea-badge-primary">今日</span>' : ''}
                </div>
                <h4 class="pasidea-title pds5-agenda-date-title">${selDate.getMonth() + 1}月${selDate.getDate()}日（${WEEKDAYS[selDate.getDay()]}）</h4>
                <p class="pasidea-caption">予定 ${selectedEvents.length}件 · タスク期限 ${selectedTasks.length}件</p>
            </div>
            <div class="pasidea-actions">
                <button type="button" class="pasidea-button pasidea-button-secondary pasidea-ripple-host" data-agenda-add-event="${selectedDay}">
                    <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">add</span><span>予定</span></span>
                </button>
                <button type="button" class="pasidea-button pasidea-button-outline pasidea-ripple-host" data-agenda-add-task="${selectedDay}">
                    <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">check_circle</span><span>期限タスク</span></span>
                </button>
            </div>
        </div>
        <div class="pds5-agenda-items">
            ${selectedEvents.map(ev => renderAgendaEventItem(ev)).join('')}
            ${selectedTasks.map(t => renderAgendaTaskItem(t)).join('')}
            ${selectedEvents.length === 0 && selectedTasks.length === 0 ? `
                <div class="pds5-agenda-empty">
                    <span class="material-symbols-outlined" aria-hidden="true">schedule</span>
                    <p class="pasidea-caption">選択した日の予定・期限タスクはまだありません。</p>
                </div>
            ` : ''}
        </div>
    `;
}

function renderAgendaEventItem(ev) {
    const meta = [ev.category, ev.location].filter(Boolean).join(' · ');
    return `
        <article class="pds5-agenda-card is-event">
            <div class="pds5-agenda-time-pill">${esc(formatEventTime(ev))}</div>
            <div class="pds5-agenda-body">
                <strong>${esc(ev.title)}</strong>
                ${meta ? `<span class="pasidea-caption">${esc(meta)}</span>` : ''}
                ${ev.description ? `<p class="pasidea-caption pds5-agenda-desc">${esc(ev.description)}</p>` : ''}
            </div>
            <div class="pds5-agenda-actions">
                <button type="button" class="pasidea-icon-button pasidea-ripple-host" data-edit-event="${esc(ev.id)}" aria-label="${esc(ev.title)}を編集" title="編集">
                    <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">edit</span></span>
                </button>
                <button type="button" class="pasidea-icon-button pasidea-ripple-host" data-delete-event="${esc(ev.id)}" aria-label="${esc(ev.title)}を削除" title="削除">
                    <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">delete</span></span>
                </button>
            </div>
        </article>
    `;
}

function renderAgendaTaskItem(t) {
    return `
        <article class="pds5-agenda-card is-task ${t.completed ? 'is-completed' : ''}">
            <label class="pds5-agenda-task-check">
                <input type="checkbox" class="todo-checkbox" ${t.completed ? 'checked' : ''} data-toggle-agenda-task="${t.id}" aria-label="${esc(t.text)}の完了切替">
                <span class="pasidea-badge ${t.completed ? 'pasidea-badge-success' : t.priority ? 'pasidea-badge-warning' : 'pasidea-badge-primary'}">${t.completed ? '完了' : t.priority ? '重要期限' : '期限'}</span>
            </label>
            <div class="pds5-agenda-body">
                <strong class="${t.completed ? 'is-strike' : ''}">${esc(t.text)}</strong>
            </div>
        </article>
    `;
}

export async function initScheduleWorkspace() {
    if (typeof document === 'undefined') return;
    await ensureEventsLoaded();
    renderScheduleCalendar();

    const card = document.getElementById('schedule-calendar-card');
    card?.addEventListener('click', (e) => {
        const dayBtn = e.target.closest('[data-cal-day]');
        if (dayBtn) {
            selectScheduleDate(dayBtn.dataset.calDay);
            return;
        }
        const viewBtn = e.target.closest('[data-schedule-view]');
        if (viewBtn) {
            setScheduleView(viewBtn.dataset.scheduleView);
            return;
        }
        const addEvBtn = e.target.closest('[data-agenda-add-event]');
        if (addEvBtn) {
            openScheduleEventDialog('', addEvBtn.dataset.agendaAddEvent);
            return;
        }
        const addTaskBtn = e.target.closest('[data-agenda-add-task]');
        if (addTaskBtn) {
            selectedDay = addTaskBtn.dataset.agendaAddTask || selectedDay;
            prefillTaskDueForSelectedDay();
            return;
        }
        const editBtn = e.target.closest('[data-edit-event]');
        if (editBtn) {
            openScheduleEventDialog(editBtn.dataset.editEvent);
            return;
        }
        const delBtn = e.target.closest('[data-delete-event]');
        if (delBtn) {
            void deleteScheduleEvent(delBtn.dataset.deleteEvent);
        }
    });

    card?.addEventListener('dblclick', (e) => {
        const dayBtn = e.target.closest('[data-cal-day]');
        if (dayBtn) {
            selectScheduleDate(dayBtn.dataset.calDay);
            openScheduleEventDialog('', dayBtn.dataset.calDay);
        }
    });

    card?.addEventListener('change', (e) => {
        const taskCheck = e.target.closest('[data-toggle-agenda-task]');
        if (taskCheck) {
            toggleTodo(Number(taskCheck.dataset.toggleAgendaTask));
        }
    });

    document.getElementById('schedule-add-event-btn')?.addEventListener('click', () => openScheduleEventDialog('', selectedDay));
    document.getElementById('schedule-prev-btn')?.addEventListener('click', () => stepSchedulePeriod(-1));
    document.getElementById('schedule-today-btn')?.addEventListener('click', () => stepSchedulePeriod(0));
    document.getElementById('schedule-next-btn')?.addEventListener('click', () => stepSchedulePeriod(1));

    const form = document.getElementById('schedule-event-form');
    form?.addEventListener('submit', handleEventFormSubmit);
    document.getElementById('schedule-event-cancel-btn')?.addEventListener('click', closeScheduleEventDialog);
    document.getElementById('schedule-event-close-btn')?.addEventListener('click', closeScheduleEventDialog);
    document.getElementById('schedule-event-delete-btn')?.addEventListener('click', () => void deleteScheduleEvent());

    document.addEventListener('lifetop:tasks-rendered', () => renderScheduleCalendar());
    document.addEventListener('lifetop:view-changed', (e) => {
        if (e.detail?.view === 'schedule') {
            void ensureEventsLoaded().then(() => renderScheduleCalendar());
            renderTodoList();
        }
    });
}
