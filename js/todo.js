/* LifeTop - todo list */
import { userConfig } from "./config.js?v=9.0";
import { save } from "./storage.js?v=9.0";
import { animateSlideSwitch, triggerLuminaSweep } from "./ui-system.js?v=10-access-plus";

let deletedTodo = null;
let currentUtilityIdx = 0;

export function clearTodoUndo() {
    deletedTodo = null;
    document.getElementById('todo-undo').hidden = true;
}

export function initUtilityTabs() {
    const tabs = [...document.querySelectorAll('.utility-tabs .tab-btn')];
    tabs.forEach((tab, index) => {
        tab.id = `utility-tab-${tab.dataset.tab}`;
        tab.setAttribute('aria-controls', `${tab.dataset.tab}-tab-content`);
        const panel = document.getElementById(`${tab.dataset.tab}-tab-content`);
        panel.setAttribute('role', 'tabpanel');
        panel.setAttribute('aria-labelledby', tab.id);
        tab.addEventListener('keydown', event => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const next = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
                : (index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
            switchUtilityTab(tabs[next].dataset.tab);
            tabs[next].focus();
        });
    });
    switchUtilityTab('todo');
}

export function switchUtilityTab(tabName) {
    const order = ['todo', 'memo', 'clock'];
    const nextIdx = order.indexOf(tabName);
    if (nextIdx < 0) return;
    const direction = nextIdx >= currentUtilityIdx ? 1 : -1;
    const changed = nextIdx !== currentUtilityIdx;
    currentUtilityIdx = nextIdx;

    document.querySelectorAll('.utility-tabs .tab-btn').forEach(btn => {
        btn.classList.remove('active');
        btn.setAttribute('aria-selected', String(btn.dataset.tab === tabName));
        btn.tabIndex = btn.dataset.tab === tabName ? 0 : -1;
    });

    document.querySelectorAll('.utility-card .tab-content').forEach(content => {
        content.classList.remove('active', 'pds4-slide-enter');
    });

    const targetBtn = document.querySelector(`.utility-tabs button[data-tab="${tabName}"]`) ||
        (tabName === 'todo' ? document.querySelector(".utility-tabs button:nth-child(1)") :
         tabName === 'memo' ? document.querySelector(".utility-tabs button:nth-child(2)") :
         document.querySelector(".utility-tabs button:nth-child(3)"));

    targetBtn?.classList.add('active');
    const content = document.getElementById(`${tabName}-tab-content`);
    content?.classList.add('active');
    if (changed && content) animateSlideSwitch(content, direction);
}

// ToDo操作
export function renderTodoList() {
    const list = document.getElementById('todo-list');
    const summaryBar = document.getElementById('todo-summary-bar');
    const summaryCount = document.getElementById('todo-summary-count');
    const clearBtn = document.getElementById('todo-clear-completed-btn');
    const todos = userConfig.todoList || [];
    const doneCount = todos.filter(t => t.completed).length;
    const activeCount = todos.length - doneCount;

    if (summaryBar) {
        summaryBar.hidden = todos.length === 0;
        if (summaryCount) {
            summaryCount.textContent = activeCount === 0
                ? `すべて完了（${doneCount}件）`
                : `未完了 ${activeCount}件${doneCount > 0 ? ` · 完了 ${doneCount}件` : ''}`;
        }
        if (clearBtn) clearBtn.hidden = doneCount === 0;
    }

    if (todos.length === 0) {
        list.innerHTML = '<li class="todo-empty"><span class="material-symbols-outlined" aria-hidden="true">task_alt</span><span>タスクはありません</span></li>';
        document.dispatchEvent?.(new Event('lifetop:tasks-rendered'));
        return;
    }

    list.innerHTML = todos.map(t => {
        const completedClass = t.completed ? 'completed' : '';
        return `
            <li class="todo-item ${completedClass}" id="todo-item-${t.id}">
                <label class="todo-item-left">
                    <input type="checkbox" class="todo-checkbox" ${t.completed ? 'checked' : ''} onchange="toggleTodo(${t.id})">
                    <span class="todo-text">${escapeHtml(t.text)}</span>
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
    const text = input.value.trim();
    if (!text) return;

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
        description: '', status: 'todo', due: '', projectId: '', fileId: '',
        createdAt: Date.now(), updatedAt: Date.now(), completedAt: null
    };

    if (!userConfig.todoList) userConfig.todoList = [];
    userConfig.todoList.push(newTodo);
    save();
    renderTodoList();
    input.value = "";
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
