import { createMaterialIcon } from './icons.js?v=9.0';
import { switchGameTab, suspendGames } from './games.js?v=10-access-plus';

const games = [
    ['orbit', '軌道リレー', 'パズル', 'conversion_path', '中継点を順につないで、出口への経路を作る。'],
    ['snake', 'ヘビゲーム', 'アクション', 'conversion_path', 'エサを集めて記録を伸ばす。'],
    ['puzzle', 'スライドパズル', 'パズル', 'grid_view', '空きマスを使って数字を順番に並べる。'],
    ['lights', 'ライツアウト', 'パズル', 'sunny', '隣接するライトを反転させ、すべて消す。'],
    ['memory', '神経衰弱', 'パズル', 'star', 'カードをめくって同じ記号を探す。'],
    ['hitblow', 'ヒットアンドブロー', 'パズル', 'pin', 'ヒントから隠れた4桁の数字を当てる。'],
    ['othello', 'オセロ', 'ボード', 'contrast', '石を挟んで裏返す。AI・2人対戦。'],
    ['go', '囲碁', 'ボード', 'grid_on', '9路盤で陣地を競う。2人対戦。'],
    ['shogi', '将棋', 'ボード', 'account_balance', '駒を動かして相手の王を追い詰める。2人対戦。'],
    ['tictactoe', '三目並べ', 'ボード', 'grid_on', '○か×を先に3つ並べる。2人対戦。']
];

export function initGameBox() {
    const dialog = document.getElementById('game-modal');
    const launch = document.getElementById('gamebox-launch');
    const catalog = document.getElementById('gamebox-catalog');
    const grid = document.getElementById('gamebox-grid');
    const filter = document.getElementById('gamebox-category');
    const play = document.getElementById('gamebox-play');
    const name = document.getElementById('gamebox-game-name');
    const back = document.getElementById('gamebox-back');
    const rules = document.getElementById('game-rules');
    const close = document.getElementById('gamebox-close');
    let lastCard;
    let previousOverflow;

    function showCatalog({ restoreFocus = true } = {}) {
        suspendGames();
        if (rules.matches(':popover-open')) rules.hidePopover();
        dialog.classList.remove('is-playing');
        play.hidden = true;
        back.hidden = true;
        catalog.hidden = false;
        if (restoreFocus) (lastCard?.isConnected ? lastCard : filter).focus({ preventScroll: true });
    }

    function renderCatalog() {
        grid.replaceChildren();
        for (const [id, title, category, glyph, description] of games) {
            if (filter.value && category !== filter.value) continue;
            const card = document.createElement('button');
            card.type = 'button';
            card.className = id === 'orbit' ? 'gamebox-card gamebox-feature' : 'gamebox-card';
            const copy = document.createElement('span');
            const heading = document.createElement('strong');
            const detail = document.createElement('span');
            heading.textContent = title;
            detail.textContent = description;
            copy.append(heading, detail);
            card.append(createMaterialIcon(glyph), copy);
            card.addEventListener('click', () => {
                lastCard = card;
                name.textContent = title;
                catalog.hidden = true;
                play.hidden = false;
                back.hidden = false;
                dialog.classList.add('is-playing');
                switchGameTab(id);
                name.focus({ preventScroll: true });
            });
            grid.append(card);
        }
    }

    launch.addEventListener('click', () => {
        if (dialog.open) return;
        previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        dialog.classList.add('active');
        dialog.showModal();
        filter.focus({ preventScroll: true });
    });
    close.addEventListener('click', () => dialog.close());
    back.addEventListener('click', () => showCatalog());
    filter.addEventListener('change', renderCatalog);
    dialog.addEventListener('close', () => {
        showCatalog({ restoreFocus: false });
        dialog.classList.remove('active');
        document.body.style.overflow = previousOverflow;
        launch.focus({ preventScroll: true });
    });

    initOrbitRelay();
    renderCatalog();
}

function initOrbitRelay() {
    const board = document.getElementById('orbit-board');
    const status = document.getElementById('orbit-status');
    const undo = document.getElementById('orbit-undo');
    const reset = document.getElementById('orbit-reset');
    const stations = [0, 12, 22, 24];
    const labels = ['出発', '中継1', '中継2', '出口'];
    const blocked = new Set([4, 7, 11, 16, 18, 19]);
    const path = [stations[0]];
    let focusIndex = 0;
    const cells = Array.from({ length: 25 }, (_, index) => {
        const cell = document.createElement('button');
        cell.type = 'button';
        cell.addEventListener('click', () => move(index));
        cell.addEventListener('focus', () => setFocus(index));
        board.append(cell);
        return cell;
    });

    function setFocus(index) {
        cells[focusIndex].tabIndex = -1;
        focusIndex = index;
        cells[index].tabIndex = 0;
    }

    function nextStation() {
        return stations.findIndex(station => !path.includes(station));
    }

    function render(message) {
        const next = nextStation();
        cells.forEach((cell, index) => {
            const station = stations.indexOf(index);
            const current = index === path.at(-1);
            const visited = path.includes(index);
            cell.dataset.current = String(current);
            cell.dataset.visited = String(visited);
            cell.dataset.station = String(station >= 0);
            cell.dataset.blocked = String(blocked.has(index));
            cell.textContent = labels[station] || (blocked.has(index) ? '×' : visited ? '•' : '');
            const position = `${Math.floor(index / 5) + 1}行 ${index % 5 + 1}列`;
            const state = blocked.has(index) ? '障害物' : current ? '現在地' : visited ? '通過済み' : '未通過';
            cell.setAttribute('aria-label', [position, labels[station], state].filter(Boolean).join('、'));
            cell.tabIndex = index === focusIndex ? 0 : -1;
        });
        undo.disabled = path.length === 1;
        status.textContent = message || (next < 0 ? `${path.length - 1}手でクリア！` : `次は${labels[next]}。`);
    }

    function move(index) {
        const next = nextStation();
        if (next < 0) return;
        const current = path.at(-1);
        const distance = Math.abs(current % 5 - index % 5) + Math.abs(Math.floor(current / 5) - Math.floor(index / 5));
        if (distance !== 1 || blocked.has(index) || path.includes(index) || stations.indexOf(index) > next) {
            render('上下左右の未通過マスに進み、中継点を順に通ってください。');
            return;
        }
        path.push(index);
        render();
    }

    board.addEventListener('keydown', event => {
        const deltas = { ArrowUp: -5, ArrowDown: 5, ArrowLeft: -1, ArrowRight: 1 };
        if (!Object.hasOwn(deltas, event.key)) return;
        event.preventDefault();
        const next = focusIndex + deltas[event.key];
        if (!cells[next] || (Math.abs(deltas[event.key]) === 1 && Math.floor(next / 5) !== Math.floor(focusIndex / 5))) return;
        cells[next].focus();
    });
    undo.addEventListener('click', () => {
        path.pop();
        setFocus(path.at(-1));
        render();
        if (undo.disabled) cells[focusIndex].focus();
    });
    reset.addEventListener('click', () => {
        path.length = 1;
        setFocus(path[0]);
        render();
    });
    render();
}
