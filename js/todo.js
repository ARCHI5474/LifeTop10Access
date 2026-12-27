/* LifeTop - todo list */
import { userConfig } from "./config.js?v=9.0";
import { save } from "./storage.js?v=9.0";
import { animateSlideSwitch, triggerLuminaSweep } from "./ui-system.js?v=10-access-plus";

let deletedTodo = null;
let currentTodoFilter = 'all'; // 'all' | 'active' | 'due' | 'completed'

export function clearTodoUndo() {
    deletedTodo = null;
    const undoEl = document.getElementById('todo-undo');
    if (undoEl) undoEl.hidden = true;
}

export function setTodoFilter(filter) {
    if (!['all', 'active', 'due', 'completed'].includes(filter)) return;
    currentTodoFilter = filter;
    globalThis.document?.querySelectorAll?.('[data-todo-filter]')?.forEach?.(btn => {
        const active = btn.dataset.todoFilter === filter;
        btn.classList?.toggle?.('active', active);
        btn.setAttribute?.('aria-selected', String(active));
    });
    renderTodoList();
}

export function initUtilityTabs() {
    globalThis.document?.querySelectorAll?.('#todo-tab-content, #memo-tab-content, #clock-tab-content')?.forEach?.(panel => {
        panel.classList?.add?.('active');
        panel.hidden = false;
    });
}

export function switchUtilityTab(tabName) {
    const viewMap = {
        todo: ['schedule', 'todo-input'],
        memo: ['memo', 'keep-quick-take'],
        clock: ['clock', 'tool-tab-timer'],
        games: ['games', 'gamebox-category-tabs']
    };
    const pair = viewMap[tabName];
    if (!pair) return;
    const [viewId, focusId] = pair;
    if (typeof globalThis.window?.switchAppView === 'function') {
        globalThis.window.switchAppView(viewId, { focusId });
        return;
    }
    const focusEl = globalThis.document?.getElementById?.(focusId);
    focusEl?.focus?.({ preventScroll: true });
}

// ToDo操作
export function renderTodoList() {
    const list = document.getElementById('todo-list');
    const summaryBar = document.getElementById('todo-summary-bar');
    const summaryCount = document.getElementById('todo-summary-count');
    const clearBtn = document.getElementById('todo-clear-completed-btn');
    const cardBadge = globalThis.document?.getElementById?.('todo-card-badge');
    const todos = userConfig.todoList || [];
    const doneCount = todos.filter(t => t.completed).length;
    const activeCount = todos.length - doneCount;

    if (cardBadge) {
        cardBadge.textContent = todos.length === 0
            ? '0件'
            : (activeCount === 0 ? `完了 ${doneCount}件` : `残り ${activeCount}件`);
    }

    if (summaryBar) {
        summaryBar.hidden = todos.length === 0;
        if (summaryCount) {
            summaryCount.textContent = activeCount === 0
                ? `すべて完了（${doneCount}件）`
                : `未完了 ${activeCount}件${doneCount > 0 ? ` · 完了 ${doneCount}件` : ''}`;
        }
        if (clearBtn) clearBtn.hidden = doneCount === 0;
    }

    const filteredTodos = todos.filter(t => {
        if (currentTodoFilter === 'active') return !t.completed;
        if (currentTodoFilter === 'completed') return Boolean(t.completed);
        if (currentTodoFilter === 'due') return Boolean(t.due);
        return true;
    });

    if (todos.length === 0) {
        list.innerHTML = '<li class="todo-empty"><span class="material-symbols-outlined" aria-hidden="true">task_alt</span><span>タスクはありません</span></li>';
        document.dispatchEvent?.(new Event('lifetop:tasks-rendered'));
        return;
    }

    if (filteredTodos.length === 0) {
        list.innerHTML = '<li class="todo-empty"><span class="material-symbols-outlined" aria-hidden="true">task_alt</span><span>該当するタスクはありません</span></li>';
        document.dispatchEvent?.(new Event('lifetop:tasks-rendered'));
        return;
    }

    list.innerHTML = filteredTodos.map(t => {
        const completedClass = t.completed ? 'completed' : '';
        const dueMeta = t.due ? `<span class="pasidea-badge pasidea-badge-primary todo-due-badge">${escapeHtml(t.due)}</span>` : '';
        const prioMeta = t.priority ? '<span class="pasidea-badge pasidea-badge-warning todo-prio-badge">重要</span>' : '';
        return `
            <li class="todo-item ${completedClass}" id="todo-item-${t.id}">
                <label class="todo-item-left">
                    <input type="checkbox" class="todo-checkbox" ${t.completed ? 'checked' : ''} onchange="toggleTodo(${t.id})">
                    <span class="todo-text-wrap">
                        <span class="todo-text">${escapeHtml(t.text)}</span>
                        ${(dueMeta || prioMeta) ? `<span class="todo-meta-badges">${prioMeta}${dueMeta}</span>` : ''}
                    </span>
                </label>
                <div class="todo-item-actions">
                    <button type="button" class="pasidea-icon-button todo-delete" aria-label="${escapeHtml(t.text)}を削除" onclick="deleteTodo(${t.id})">
                        <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">delete</span></span>
                    </button>
                </div>
            </li>
        `;
    }).join('');
    document.dispatchEvent?.(new Event('lifetop:tasks-rendered'));
}

export function addTodo() {
    const input = document.getElementById('todo-input');
    const dueInput = globalThis.document?.getElementById?.('todo-due-input');
    const prioInput = globalThis.document?.getElementById?.('todo-priority-toggle');
    const text = input.value.trim();
    if (!text) return;

    const dueVal = dueInput?.value && /^\d{4}-\d{2}-\d{2}$/.test(dueInput.value) ? dueInput.value : '';
    const isPriority = prioInput?.getAttribute?.('aria-pressed') === 'true';

    // Reset filter so newly added task is always immediately visible
    if (currentTodoFilter !== 'all') {
        currentTodoFilter = 'all';
        globalThis.document?.querySelectorAll?.('[data-todo-filter]')?.forEach?.(btn => {
            const active = btn.dataset.todoFilter === 'all';
            btn.classList?.toggle?.('active', active);
            btn.setAttribute?.('aria-selected', String(active));
        });
    }

    // Undo retains deleted tasks, so reserve their IDs until they can no longer
    // be restored. Reduce also avoids argument limits for large task lists.
    const pendingTodos = deletedTodo?.batch?.map(entry => entry.todo)
        || (deletedTodo?.todo ? [deletedTodo.todo] : []);
    const nextId = [...(userConfig.todoList || []), ...pendingTodos]
        .reduce((next, todo) => Math.max(next, todo.id + 1), Date.now());
    const newTodo = {
        id: nextId,
        text: text,
        completed: false,
        description: '', status: 'todo', due: dueVal, projectId: '', fileId: '',
        ...(isPriority ? { priority: true } : {}),
        createdAt: Date.now(), updatedAt: Date.now(), completedAt: null
    };

    if (!userConfig.todoList) userConfig.todoList = [];
    userConfig.todoList.push(newTodo);
    save();
    renderTodoList();
    input.value = "";
    if (dueInput) dueInput.value = "";
    if (prioInput) prioInput.setAttribute?.('aria-pressed', 'false');
    input.focus();
}

export function toggleTodo(id) {
    const todo = userConfig.todoList.find(t => t.id === id);
    if (todo) {
        todo.completed = !todo.completed;
        todo.status = todo.completed ? 'done' : 'todo';
        todo.updatedAt = Date.now();
        todo.completedAt = todo.completed ? Date.now() : null;
        save();
        renderTodoList();
        const rowEl = globalThis.document?.getElementById?.(`todo-item-${id}`);
        if (todo.completed && rowEl) triggerLuminaSweep(rowEl);
        (globalThis.document?.querySelector?.(`#todo-item-${id} input`) || globalThis.document?.getElementById?.('todo-input'))?.focus?.();
    }
}

export function deleteTodo(id) {
    const index = userConfig.todoList.findIndex(todo => todo.id === id);
    if (index < 0) return;
    deletedTodo = { todo: userConfig.todoList[index], index };
    userConfig.todoList = userConfig.todoList.filter(t => t.id !== id);
    save();
    renderTodoList();
    document.getElementById('todo-undo').hidden = false;
    document.querySelector('#todo-undo button')?.focus();
}

export function clearCompletedTodos() {
    const todos = userConfig.todoList || [];
    const batch = [];
    todos.forEach((todo, index) => {
        if (todo.completed) batch.push({ todo, index });
    });
    if (batch.length === 0) return;
    deletedTodo = { batch };
    userConfig.todoList = todos.filter(t => !t.completed);
    save();
    renderTodoList();
    document.getElementById('todo-undo').hidden = false;
    document.querySelector('#todo-undo button')?.focus();
}

export function undoDeleteTodo() {
    if (!deletedTodo) return;
    let focusId = null;
    if (Array.isArray(deletedTodo.batch)) {
        for (const entry of deletedTodo.batch) {
            const insertAt = Math.min(entry.index, userConfig.todoList.length);
            userConfig.todoList.splice(insertAt, 0, entry.todo);
            focusId = entry.todo.id;
        }
    } else if (deletedTodo.todo) {
        userConfig.todoList.splice(deletedTodo.index, 0, deletedTodo.todo);
        focusId = deletedTodo.todo.id;
    }
    deletedTodo = null;
    document.getElementById('todo-undo').hidden = true;
    save();
    renderTodoList();
    (document.querySelector(`#todo-item-${focusId} input`) || document.getElementById('todo-input')).focus();
}

export function escapeHtml(string) {
    if (typeof string !== 'string') {
        return string;
    }
    return string.replace(/[&'`"<>]/g, function(match) {
        return {
            '&': '&amp;',
            "'": '&#x27;',
            '`': '&#x60;',
            '"': '&quot;',
            '<': '&lt;',
            '>': '&gt;'
        }[match];
    });
}
