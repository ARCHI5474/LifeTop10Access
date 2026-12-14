import assert from 'node:assert/strict';
import { test } from 'node:test';
import { initModalScroll } from '../js/modal-scroll.js';

test('modal scroll lock releases body overflow cleanly after opening and closing modals', async () => {
    let activeOpen = false;
    let loadingExists = false;
    let scrolledTo = 0;
    let observerCallback = null;
    const classes = new Set(['ui-system']);

    globalThis.MutationObserver = class {
        constructor(cb) { observerCallback = cb; }
        observe() {}
        disconnect() { observerCallback = null; }
    };
    globalThis.window = {
        scrollY: 240,
        scrollTo({ top }) { scrolledTo = top; }
    };
    globalThis.document = {
        getElementById: id => (id === 'loading-screen' && loadingExists ? {} : null),
        querySelector: () => (activeOpen ? {} : null),
        body: {
            style: { position: '', top: '', width: '', overflow: '' },
            classList: {
                add: c => classes.add(c),
                remove: c => classes.delete(c),
                contains: c => classes.has(c)
            }
        }
    };

    try {
        const controller = initModalScroll();
        assert.equal(document.body.style.overflow, '');

        // Even if overflow was momentarily set to 'hidden' before MutationObserver fired,
        // closing the modal must never leave body.style.overflow stuck at 'hidden'.
        document.body.style.overflow = 'hidden';
        classes.add('ui-modal-open');
        activeOpen = true;
        observerCallback();
        assert.equal(document.body.style.position, 'fixed');
        assert.equal(document.body.style.top, '-240px');
        assert.equal(document.body.style.overflow, 'hidden');

        activeOpen = false;
        observerCallback();
        assert.equal(document.body.style.position, '');
        assert.equal(document.body.style.top, '');
        assert.equal(document.body.style.width, '');
        assert.equal(document.body.style.overflow, '');
        assert.equal(classes.has('ui-modal-open'), false);
        assert.equal(scrolledTo, 240);

        controller.disconnect();
    } finally {
        delete globalThis.MutationObserver;
        delete globalThis.window;
        delete globalThis.document;
    }
});
