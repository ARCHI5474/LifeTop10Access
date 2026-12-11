// Native <dialog> lifecycle and PDS4 standard modal helpers (replaces alert/confirm/prompt).
let dialogSeq = 0;

function escapeHtml(value) {
    return String(value ?? '').replace(/[&<>'"]/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#x27;', '"': '&quot;'
    })[ch]);
}

export function openUIDialog(dialog, { onRequestClose = () => true } = {}) {
    const trigger = document.activeElement;
    const origin = trigger?.dataset?.cc ? { action: trigger.dataset.cc, id: trigger.dataset.id || '' } : null;
    let closing = false;
    async function requestClose() {
        if (closing) return;
        if (!await onRequestClose()) return;
        closing = true;
        dialog.dataset.state = 'closing';
        const root = document.documentElement;
        const reduced =
            matchMedia('(prefers-reduced-motion: reduce)').matches ||
            root.dataset.motion === 'reduced' ||
            root.classList.contains('reduce-motion');
        const exitDuration = reduced
            ? 0
            : parseFloat(getComputedStyle(dialog).getPropertyValue('--pasidea-duration-hover')) || 0;
        await new Promise(resolve => setTimeout(resolve, exitDuration));
        dialog.close();
    }
    dialog.addEventListener('keydown', event => {
        if (event.key !== 'Tab') return;
        const controls = [...dialog.querySelectorAll('iframe,a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])')]
            .filter(n => n.getClientRects().length && n.tabIndex >= 0);
        if (!controls.length) { event.preventDefault(); dialog.focus(); return; }
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
    dialog.addEventListener('cancel', event => { event.preventDefault(); void requestClose(); });
    dialog.addEventListener('close', () => {
        if (!document.querySelector('dialog.ui-scope[open], dialog.pasidea-dialog[open]')) {
            document.body.classList.remove('ui-modal-open');
        }
        const scope = document.querySelector('dialog.ui-scope[open]') || document;
        const replacement = origin && [...scope.querySelectorAll('[data-cc]')].find(
            n => n.dataset.cc === origin.action && (n.dataset.id || '') === origin.id && n.getClientRects().length
        );
        if (trigger?.isConnected) trigger.focus({ preventScroll: true });
        else replacement?.focus({ preventScroll: true });
        dialog.remove();
    });
    dialog.querySelectorAll('[data-cancel]').forEach(button => button.addEventListener('click', () => void requestClose()));
    document.body.classList.add('ui-modal-open');
    dialog.dataset.state = 'open';
    dialog.showModal();
    dialog.querySelector('.cc-form-fields input:not([type=checkbox]), .cc-form-fields textarea, .cc-form-fields select')?.focus();
    return { close: requestClose };
}

export function confirmDialog({
    title = '確認',
    message = '',
    confirmLabel = '実行する',
    cancelLabel = 'キャンセル',
    danger = false
} = {}) {
    if (typeof document === 'undefined' || !document.body) return Promise.resolve(false);
    return new Promise(resolve => {
        const id = ++dialogSeq;
        const trigger = document.activeElement;
        const dialog = document.createElement('dialog');
        dialog.className = 'pasidea-dialog pds4-modal-dialog';
        dialog.setAttribute('aria-labelledby', `pds4-confirm-title-${id}`);
        if (message) dialog.setAttribute('aria-describedby', `pds4-confirm-desc-${id}`);

        const confirmClass = danger
            ? 'pasidea-button pasidea-button-danger'
            : 'pasidea-button pasidea-button-primary';

        dialog.innerHTML = `
            <div class="pasidea-stack">
                <h2 id="pds4-confirm-title-${id}" class="pasidea-title">${escapeHtml(title)}</h2>
                ${message ? `<p id="pds4-confirm-desc-${id}" class="pasidea-body">${escapeHtml(message)}</p>` : ''}
                <form method="dialog" class="pasidea-actions pds4-dialog-actions">
                    <button type="submit" value="cancel" class="pasidea-button pasidea-button-text">
                        <span class="pasidea-button-face">${escapeHtml(cancelLabel)}</span>
                    </button>
                    <button type="submit" value="confirm" class="${confirmClass}">
                        <span class="pasidea-button-face">${escapeHtml(confirmLabel)}</span>
                    </button>
                </form>
            </div>
        `;
        document.body.appendChild(dialog);
        let settled = false;
        const finish = accepted => {
            if (settled) return;
            settled = true;
            if (dialog.open) dialog.close();
            dialog.remove();
            trigger?.focus?.({ preventScroll: true });
            resolve(Boolean(accepted));
        };
        dialog.addEventListener('close', () => finish(dialog.returnValue === 'confirm'));
        dialog.addEventListener('cancel', event => {
            event.preventDefault();
            finish(false);
        });
        dialog.addEventListener('click', event => {
            if (event.target === dialog) finish(false);
        });
        dialog.showModal();
        dialog.querySelector('button[value="cancel"]')?.focus({ preventScroll: true });
    });
}

export function promptDialog({
    title = '入力',
    message = '',
    label = '内容',
    initialValue = '',
    placeholder = '',
    maxLength = 80,
    options = null,
    confirmLabel = '決定する',
    cancelLabel = 'キャンセル'
} = {}) {
    if (typeof document === 'undefined' || !document.body) return Promise.resolve(null);
    return new Promise(resolve => {
        const id = ++dialogSeq;
        const trigger = document.activeElement;
        const dialog = document.createElement('dialog');
        dialog.className = 'pasidea-dialog pds4-modal-dialog';
        dialog.setAttribute('aria-labelledby', `pds4-prompt-title-${id}`);
        if (message) dialog.setAttribute('aria-describedby', `pds4-prompt-desc-${id}`);

        const fieldHtml = Array.isArray(options)
            ? `<div class="pasidea-field">
                <label for="pds4-prompt-input-${id}">${escapeHtml(label)}</label>
                <select id="pds4-prompt-input-${id}" class="pasidea-select">
                    ${options.map(opt => `<option value="${escapeHtml(opt.value)}" ${String(opt.value) === String(initialValue) ? 'selected' : ''}>${escapeHtml(opt.label)}</option>`).join('')}
                </select>
               </div>`
            : `<div class="pasidea-field">
                <label for="pds4-prompt-input-${id}">${escapeHtml(label)}</label>
                <input id="pds4-prompt-input-${id}" class="pasidea-input" type="text" value="${escapeHtml(initialValue)}" placeholder="${escapeHtml(placeholder)}" maxlength="${Number(maxLength) || 80}" required>
               </div>`;

        dialog.innerHTML = `
            <form class="pasidea-stack" id="pds4-prompt-form-${id}">
                <h2 id="pds4-prompt-title-${id}" class="pasidea-title">${escapeHtml(title)}</h2>
                ${message ? `<p id="pds4-prompt-desc-${id}" class="pasidea-body">${escapeHtml(message)}</p>` : ''}
                ${fieldHtml}
                <div class="pasidea-actions pds4-dialog-actions">
                    <button type="button" data-prompt-cancel class="pasidea-button pasidea-button-text">
                        <span class="pasidea-button-face">${escapeHtml(cancelLabel)}</span>
                    </button>
                    <button type="submit" class="pasidea-button pasidea-button-primary">
                        <span class="pasidea-button-face">${escapeHtml(confirmLabel)}</span>
                    </button>
                </div>
            </form>
        `;
        document.body.appendChild(dialog);
        const input = dialog.querySelector(`#pds4-prompt-input-${id}`);
        let settled = false;
        const finish = value => {
            if (settled) return;
            settled = true;
            if (dialog.open) dialog.close();
            dialog.remove();
            trigger?.focus?.({ preventScroll: true });
            resolve(value);
        };
        dialog.querySelector('form').addEventListener('submit', event => {
            event.preventDefault();
            finish(input ? input.value : '');
        });
        dialog.querySelector('[data-prompt-cancel]').addEventListener('click', () => finish(null));
        dialog.addEventListener('cancel', event => {
            event.preventDefault();
            finish(null);
        });
        dialog.addEventListener('close', () => finish(null));
        dialog.showModal();
        input?.focus({ preventScroll: true });
        if (input?.select) input.select();
    });
}
