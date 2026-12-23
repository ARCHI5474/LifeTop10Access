/* Authentic Full-Scale Games for GameBox +:
 * 1. Grand Chess (本格チェス — Full FIDE rules + 3-level Alpha-Beta AI / 2P)
 * 2. Sudoku Master (本格数独 9×9 — Unique-solution generator + Pencil Notes + Hint)
 */
import { triggerLuminaSweep } from './ui-system.js?v=10-access-plus';

export const FEATURED_RECORDS_KEY = 'lifetop_featured_games_v1';

function readFeaturedRecords() {
    try {
        if (typeof localStorage === 'undefined') return {};
        const parsed = JSON.parse(localStorage.getItem(FEATURED_RECORDS_KEY) || 'null');
        return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
        return {};
    }
}

function writeFeaturedRecords(updater) {
    try {
        if (typeof localStorage === 'undefined') return;
        const current = readFeaturedRecords();
        const next = updater({ ...current }) || current;
        localStorage.setItem(FEATURED_RECORDS_KEY, JSON.stringify(next));
        if (typeof document !== 'undefined') {
            document.dispatchEvent?.(new Event('lifetop:gamestats'));
        }
    } catch {}
}

export function formatFeaturedTime(sec) {
    const s = Math.max(0, Math.floor(Number(sec) || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

// ============================================================================
// 1. GRAND CHESS ENGINE (Pure & Deterministic)
// ============================================================================

const FILES = 'abcdefgh';
const PIECE_VALUES = { P: 100, N: 320, B: 335, R: 500, Q: 900, K: 20000 };
const PIECE_GLYPHS = {
    w: { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' },
    b: { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' }
};
const PIECE_NAMES_JA = { K: 'キング', Q: 'クイーン', R: 'ルーク', B: 'ビショップ', N: 'ナイト', P: 'ポーン' };

// Positional tables (from White's perspective: index 0 = a8, index 63 = h1)
const PST = {
    P: [
         0,  0,  0,  0,  0,  0,  0,  0,
        50, 50, 50, 50, 50, 50, 50, 50,
        12, 12, 22, 32, 32, 22, 12, 12,
         6,  6, 12, 26, 26, 12,  6,  6,
         0,  0,  4, 22, 22,  4,  0,  0,
         4, -4, -8,  0,  0, -8, -4,  4,
         6, 10, 10,-18,-18, 10, 10,  6,
         0,  0,  0,  0,  0,  0,  0,  0
    ],
    N: [
       -45,-35,-25,-25,-25,-25,-35,-45,
       -35,-15,  0,  4,  4,  0,-15,-35,
       -25,  4, 14, 18, 18, 14,  4,-25,
       -25,  6, 18, 24, 24, 18,  6,-25,
       -25,  4, 18, 24, 24, 18,  4,-25,
       -25,  6, 14, 18, 18, 14,  6,-25,
       -35,-15,  0,  6,  6,  0,-15,-35,
       -45,-35,-25,-25,-25,-25,-35,-45
    ],
    B: [
       -20,-10,-10,-10,-10,-10,-10,-20,
       -10,  4,  0,  0,  0,  0,  4,-10,
       -10,  8, 10, 12, 12, 10,  8,-10,
       -10,  4, 12, 14, 14, 12,  4,-10,
       -10,  6, 10, 14, 14, 10,  6,-10,
       -10, 10, 10, 12, 12, 10, 10,-10,
       -10,  6,  0,  0,  0,  0,  6,-10,
       -20,-10,-10,-10,-10,-10,-10,-20
    ],
    R: [
         0,  0,  4,  8,  8,  4,  0,  0,
         6, 12, 12, 12, 12, 12, 12,  6,
        -4,  0,  0,  0,  0,  0,  0, -4,
        -4,  0,  0,  0,  0,  0,  0, -4,
        -4,  0,  0,  0,  0,  0,  0, -4,
        -4,  0,  0,  0,  0,  0,  0, -4,
        -4,  0,  0,  0,  0,  0,  0, -4,
         0,  0,  4, 10, 10,  4,  0,  0
    ],
    Q: [
       -20,-10,-10, -5, -5,-10,-10,-20,
       -10,  0,  4,  0,  0,  0,  0,-10,
       -10,  4,  6,  6,  6,  6,  0,-10,
        -5,  0,  6,  8,  8,  6,  0, -5,
         0,  0,  6,  8,  8,  6,  0, -5,
       -10,  4,  6,  6,  6,  6,  0,-10,
       -10,  0,  4,  0,  0,  0,  0,-10,
       -20,-10,-10, -5, -5,-10,-10,-20
    ],
    K: [
       -30,-40,-40,-50,-50,-40,-40,-30,
       -30,-40,-40,-50,-50,-40,-40,-30,
       -30,-40,-40,-50,-50,-40,-40,-30,
       -30,-40,-40,-50,-50,-40,-40,-30,
       -20,-30,-30,-40,-40,-30,-30,-20,
       -10,-20,-20,-20,-20,-20,-20,-10,
        18, 20,  0,  0,  0,  0, 20, 18,
        20, 30, 10,  0,  0, 10, 30, 20
    ]
};

export function sqToCoord(sq) {
    return `${FILES[sq % 8]}${8 - Math.floor(sq / 8)}`;
}

export function coordToSq(coord) {
    if (typeof coord !== 'string' || coord.length !== 2) return -1;
    const c = FILES.indexOf(coord[0]);
    const r = 8 - Number(coord[1]);
    return c >= 0 && r >= 0 && r < 8 ? r * 8 + c : -1;
}

export function initialChessState() {
    const backRank = ['R', 'N', 'B', 'Q', 'K', 'B', 'N', 'R'];
    const board = Array(64).fill(null);
    for (let c = 0; c < 8; c++) {
        board[c] = { type: backRank[c], color: 'b' };
        board[8 + c] = { type: 'P', color: 'b' };
        board[48 + c] = { type: 'P', color: 'w' };
        board[56 + c] = { type: backRank[c], color: 'w' };
    }
    return {
        board,
        turn: 'w',
        castling: { wK: true, wQ: true, bK: true, bQ: true },
        enPassant: null,
        halfmoveClock: 0,
        fullmoveNumber: 1,
        captured: { w: [], b: [] },
        moves: [],
        lastMove: null,
        status: 'playing',
        winner: null,
        reason: ''
    };
}

function inBounds(r, c) {
    return r >= 0 && r < 8 && c >= 0 && c < 8;
}

export function isSquareAttacked(board, sq, byColor) {
    const r = Math.floor(sq / 8);
    const c = sq % 8;

    // Pawn attacks
    const pawnRow = byColor === 'w' ? r + 1 : r - 1;
    for (const dc of [-1, 1]) {
        if (inBounds(pawnRow, c + dc)) {
            const p = board[pawnRow * 8 + (c + dc)];
            if (p && p.color === byColor && p.type === 'P') return true;
        }
    }

    // Knight attacks
    const knightSteps = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
    for (const [dr, dc] of knightSteps) {
        if (inBounds(r + dr, c + dc)) {
            const p = board[(r + dr) * 8 + (c + dc)];
            if (p && p.color === byColor && p.type === 'N') return true;
        }
    }

    // King adjacency
    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            if (!dr && !dc) continue;
            if (inBounds(r + dr, c + dc)) {
                const p = board[(r + dr) * 8 + (c + dc)];
                if (p && p.color === byColor && p.type === 'K') return true;
            }
        }
    }

    // Orthogonal rays (Rook / Queen)
    for (const [dr, dc] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
        let nr = r + dr, nc = c + dc;
        while (inBounds(nr, nc)) {
            const p = board[nr * 8 + nc];
            if (p) {
                if (p.color === byColor && (p.type === 'R' || p.type === 'Q')) return true;
                break;
            }
            nr += dr;
            nc += dc;
        }
    }

    // Diagonal rays (Bishop / Queen)
    for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
        let nr = r + dr, nc = c + dc;
        while (inBounds(nr, nc)) {
            const p = board[nr * 8 + nc];
            if (p) {
                if (p.color === byColor && (p.type === 'B' || p.type === 'Q')) return true;
                break;
            }
            nr += dr;
            nc += dc;
        }
    }

    return false;
}

export function findKingSquare(board, color) {
    for (let i = 0; i < 64; i++) {
        const p = board[i];
        if (p && p.color === color && p.type === 'K') return i;
    }
    return -1;
}

export function isChessInCheck(board, color) {
    const kSq = findKingSquare(board, color);
    if (kSq < 0) return false;
    return isSquareAttacked(board, kSq, color === 'w' ? 'b' : 'w');
}

function simulateBoardMove(board, move) {
    const next = board.slice();
    const piece = next[move.from];
    next[move.from] = null;
    if (move.enPassantCapture != null) {
        next[move.enPassantCapture] = null;
    }
    if (move.castleRookFrom != null && move.castleRookTo != null) {
        next[move.castleRookTo] = next[move.castleRookFrom];
        next[move.castleRookFrom] = null;
    }
    next[move.to] = move.promotion
        ? { type: move.promotion, color: piece.color }
        : piece;
    return next;
}

function generatePseudoMovesForSquare(state, sq) {
    const { board, turn, castling, enPassant } = state;
    const p = board[sq];
    if (!p || p.color !== turn) return [];
    const enemy = turn === 'w' ? 'b' : 'w';
    const r = Math.floor(sq / 8);
    const c = sq % 8;
    const moves = [];

    if (p.type === 'P') {
        const dir = turn === 'w' ? -1 : 1;
        const startRow = turn === 'w' ? 6 : 1;
        const promoRow = turn === 'w' ? 0 : 7;
        const nr = r + dir;

        const pushPawnMove = (to, extra = {}) => {
            if (Math.floor(to / 8) === promoRow) {
                for (const promo of ['Q', 'R', 'B', 'N']) {
                    moves.push({ from: sq, to, promotion: promo, ...extra });
                }
            } else {
                moves.push({ from: sq, to, ...extra });
            }
        };

        if (inBounds(nr, c) && !board[nr * 8 + c]) {
            pushPawnMove(nr * 8 + c);
            const nnr = r + dir * 2;
            if (r === startRow && !board[nnr * 8 + c]) {
                moves.push({ from: sq, to: nnr * 8 + c, doublePawn: true });
            }
        }
        for (const dc of [-1, 1]) {
            const nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const targetSq = nr * 8 + nc;
            const target = board[targetSq];
            if (target && target.color === enemy) {
                pushPawnMove(targetSq, { capture: target.type });
            } else if (enPassant === targetSq) {
                const epCapSq = r * 8 + nc;
                const epPiece = board[epCapSq];
                if (epPiece && epPiece.color === enemy && epPiece.type === 'P') {
                    moves.push({ from: sq, to: targetSq, capture: 'P', enPassantCapture: epCapSq });
                }
            }
        }
        return moves;
    }

    if (p.type === 'N') {
        for (const [dr, dc] of [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]) {
            const nr = r + dr, nc = c + dc;
            if (!inBounds(nr, nc)) continue;
            const to = nr * 8 + nc;
            const target = board[to];
            if (!target || target.color === enemy) {
                moves.push({ from: sq, to, capture: target?.type || null });
            }
        }
        return moves;
    }

    if (p.type === 'K') {
        for (let dr = -1; dr <= 1; dr++) {
            for (let dc = -1; dc <= 1; dc++) {
                if (!dr && !dc) continue;
                const nr = r + dr, nc = c + dc;
                if (!inBounds(nr, nc)) continue;
                const to = nr * 8 + nc;
                const target = board[to];
                if (!target || target.color === enemy) {
                    moves.push({ from: sq, to, capture: target?.type || null });
                }
            }
        }
        // Castling
        if (!isSquareAttacked(board, sq, enemy)) {
            if (turn === 'w' && sq === 60) {
                if (castling.wK && !board[61] && !board[62] &&
                    board[63]?.color === 'w' && board[63]?.type === 'R' &&
                    !isSquareAttacked(board, 61, 'b') && !isSquareAttacked(board, 62, 'b')) {
                    moves.push({ from: 60, to: 62, castle: 'K', castleRookFrom: 63, castleRookTo: 61 });
                }
                if (castling.wQ && !board[59] && !board[58] && !board[57] &&
                    board[56]?.color === 'w' && board[56]?.type === 'R' &&
                    !isSquareAttacked(board, 59, 'b') && !isSquareAttacked(board, 58, 'b')) {
                    moves.push({ from: 60, to: 58, castle: 'Q', castleRookFrom: 56, castleRookTo: 59 });
                }
            } else if (turn === 'b' && sq === 4) {
                if (castling.bK && !board[5] && !board[6] &&
                    board[7]?.color === 'b' && board[7]?.type === 'R' &&
                    !isSquareAttacked(board, 5, 'w') && !isSquareAttacked(board, 6, 'w')) {
                    moves.push({ from: 4, to: 6, castle: 'K', castleRookFrom: 7, castleRookTo: 5 });
                }
                if (castling.bQ && !board[3] && !board[2] && !board[1] &&
                    board[0]?.color === 'b' && board[0]?.type === 'R' &&
                    !isSquareAttacked(board, 3, 'w') && !isSquareAttacked(board, 2, 'w')) {
                    moves.push({ from: 4, to: 2, castle: 'Q', castleRookFrom: 0, castleRookTo: 3 });
                }
            }
        }
        return moves;
    }

    const dirs = [];
    if (p.type === 'R' || p.type === 'Q') dirs.push([-1, 0], [1, 0], [0, -1], [0, 1]);
    if (p.type === 'B' || p.type === 'Q') dirs.push([-1, -1], [-1, 1], [1, -1], [1, 1]);

    for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (inBounds(nr, nc)) {
            const to = nr * 8 + nc;
            const target = board[to];
            if (!target) {
                moves.push({ from: sq, to, capture: null });
            } else {
                if (target.color === enemy) moves.push({ from: sq, to, capture: target.type });
                break;
            }
            nr += dr;
            nc += dc;
        }
    }
    return moves;
}

export function chessLegalMoves(state, fromSq = null) {
    if (fromSq != null) {
        const pseudo = generatePseudoMovesForSquare(state, fromSq);
        return pseudo.filter(m => !isChessInCheck(simulateBoardMove(state.board, m), state.turn));
    }
    const all = [];
    for (let sq = 0; sq < 64; sq++) {
        if (state.board[sq]?.color === state.turn) {
            const pseudo = generatePseudoMovesForSquare(state, sq);
            for (const m of pseudo) {
                if (!isChessInCheck(simulateBoardMove(state.board, m), state.turn)) {
                    all.push(m);
                }
            }
        }
    }
    return all;
}

function isInsufficientMaterial(board) {
    const minors = [];
    for (let i = 0; i < 64; i++) {
        const p = board[i];
        if (!p || p.type === 'K') continue;
        if (p.type === 'P' || p.type === 'R' || p.type === 'Q') return false;
        minors.push({ ...p, sqColor: (Math.floor(i / 8) + (i % 8)) % 2 });
    }
    if (minors.length <= 1) return true;
    if (minors.length === 2 && minors[0].type === 'B' && minors[1].type === 'B' && minors[0].sqColor === minors[1].sqColor) {
        return true;
    }
    return false;
}

function formatAlgebraic(state, move, nextBoard, nextLegalCount, nextInCheck, siblings) {
    if (move.castle === 'K') return nextInCheck ? (nextLegalCount === 0 ? 'O-O#' : 'O-O+') : 'O-O';
    if (move.castle === 'Q') return nextInCheck ? (nextLegalCount === 0 ? 'O-O-O#' : 'O-O-O+') : 'O-O-O';
    const piece = state.board[move.from];
    const isCapture = Boolean(move.capture || move.enPassantCapture != null);
    let san = '';
    if (piece.type === 'P') {
        if (isCapture) san += FILES[move.from % 8];
    } else {
        san += piece.type;
        const ambiguous = siblings.filter(m =>
            m.from !== move.from &&
            m.to === move.to &&
            state.board[m.from]?.type === piece.type
        );
        if (ambiguous.length > 0) {
            const sameFile = ambiguous.some(m => (m.from % 8) === (move.from % 8));
            const sameRank = ambiguous.some(m => Math.floor(m.from / 8) === Math.floor(move.from / 8));
            if (!sameFile) san += FILES[move.from % 8];
            else if (!sameRank) san += String(8 - Math.floor(move.from / 8));
            else san += sqToCoord(move.from);
        }
    }
    if (isCapture) san += 'x';
    san += sqToCoord(move.to);
    if (move.promotion) san += `=${move.promotion}`;
    if (nextInCheck) san += nextLegalCount === 0 ? '#' : '+';
    return san;
}

export function applyChessMove(state, rawMove, { recordNotation = true } = {}) {
    const legal = recordNotation ? chessLegalMoves(state) : chessLegalMoves(state, rawMove.from);
    const wantedPromo = rawMove.promotion || null;
    const match = legal.find(m =>
        m.from === rawMove.from &&
        m.to === rawMove.to &&
        (m.promotion ? m.promotion === (wantedPromo || 'Q') : true)
    );
    if (!match) return null;

    const moving = state.board[match.from];
    const target = match.enPassantCapture != null
        ? state.board[match.enPassantCapture]
        : state.board[match.to];
    const nextBoard = simulateBoardMove(state.board, match);

    const castling = { ...state.castling };
    if (moving.type === 'K') {
        if (moving.color === 'w') { castling.wK = false; castling.wQ = false; }
        else { castling.bK = false; castling.bQ = false; }
    }
    if (match.from === 63 || match.to === 63) castling.wK = false;
    if (match.from === 56 || match.to === 56) castling.wQ = false;
    if (match.from === 7 || match.to === 7) castling.bK = false;
    if (match.from === 0 || match.to === 0) castling.bQ = false;

    const nextTurn = state.turn === 'w' ? 'b' : 'w';
    const nextEnPassant = match.doublePawn ? (match.from + match.to) / 2 : null;
    const nextHalfmove = (moving.type === 'P' || target) ? 0 : state.halfmoveClock + 1;
    const nextFullmove = state.turn === 'b' ? state.fullmoveNumber + 1 : state.fullmoveNumber;

    const captured = {
        w: state.captured.w.slice(),
        b: state.captured.b.slice()
    };
    if (target) {
        captured[state.turn].push(target.type);
    }

    const nextState = {
        board: nextBoard,
        turn: nextTurn,
        castling,
        enPassant: nextEnPassant,
        halfmoveClock: nextHalfmove,
        fullmoveNumber: nextFullmove,
        captured,
        moves: state.moves,
        lastMove: { from: match.from, to: match.to },
        status: 'playing',
        winner: null,
        reason: ''
    };

    const nextInCheck = isChessInCheck(nextBoard, nextTurn);
    const nextMoves = chessLegalMoves(nextState);

    if (recordNotation) {
        const san = formatAlgebraic(state, match, nextBoard, nextMoves.length, nextInCheck, legal);
        nextState.moves = [...state.moves, san];
    }

    if (nextMoves.length === 0) {
        if (nextInCheck) {
            nextState.status = 'checkmate';
            nextState.winner = state.turn;
            nextState.reason = 'checkmate';
        } else {
            nextState.status = 'stalemate';
            nextState.reason = 'stalemate';
        }
    } else if (nextHalfmove >= 100) {
        nextState.status = 'draw';
        nextState.reason = 'fifty-move';
    } else if (isInsufficientMaterial(nextBoard)) {
        nextState.status = 'draw';
        nextState.reason = 'insufficient';
    } else if (nextInCheck) {
        nextState.status = 'check';
    }

    return nextState;
}

function evaluateChessBoard(state) {
    if (state.status === 'checkmate') {
        return state.winner === 'w' ? 99999 : -99999;
    }
    if (state.status === 'stalemate' || state.status === 'draw') return 0;

    let score = 0;
    for (let sq = 0; sq < 64; sq++) {
        const p = state.board[sq];
        if (!p) continue;
        const tableIdx = p.color === 'w' ? sq : (7 - Math.floor(sq / 8)) * 8 + (sq % 8);
        const val = PIECE_VALUES[p.type] + (PST[p.type]?.[tableIdx] || 0);
        score += p.color === 'w' ? val : -val;
    }
    return score;
}

function orderMoves(state, moves) {
    return moves.slice().sort((a, b) => {
        const scoreMove = m => {
            let s = 0;
            if (m.capture) s += 10 * PIECE_VALUES[m.capture] - PIECE_VALUES[state.board[m.from].type];
            if (m.promotion) s += PIECE_VALUES[m.promotion];
            if (m.castle) s += 60;
            const r = Math.floor(m.to / 8), c = m.to % 8;
            if (r >= 2 && r <= 5 && c >= 2 && c <= 5) s += 12;
            return s;
        };
        return scoreMove(b) - scoreMove(a);
    });
}

function alphaBeta(state, depth, alpha, beta, maximizing) {
    if (depth === 0 || state.status === 'checkmate' || state.status === 'stalemate' || state.status === 'draw') {
        const base = evaluateChessBoard(state);
        if (state.status === 'checkmate') {
            return base > 0 ? base + depth * 100 : base - depth * 100;
        }
        return base;
    }
    const moves = orderMoves(state, chessLegalMoves(state));
    if (maximizing) {
        let best = -Infinity;
        for (const m of moves) {
            const next = applyChessMove(state, m, { recordNotation: false });
            if (!next) continue;
            const val = alphaBeta(next, depth - 1, alpha, beta, false);
            if (val > best) best = val;
            if (best > alpha) alpha = best;
            if (beta <= alpha) break;
        }
        return best;
    } else {
        let best = Infinity;
        for (const m of moves) {
            const next = applyChessMove(state, m, { recordNotation: false });
            if (!next) continue;
            const val = alphaBeta(next, depth - 1, alpha, beta, true);
            if (val < best) best = val;
            if (best < beta) beta = best;
            if (beta <= alpha) break;
        }
        return best;
    }
}

export function chooseChessAiMove(state, difficulty = 'normal', rng = Math.random) {
    const legal = chessLegalMoves(state);
    if (!legal.length) return null;
    const maximizing = state.turn === 'w';
    const depth = difficulty === 'hard' ? 3 : difficulty === 'normal' ? 2 : 1;
    const noiseAmp = difficulty === 'easy' ? 75 : difficulty === 'normal' ? 12 : 0;

    const ordered = orderMoves(state, legal);
    let bestMove = ordered[0];
    let bestScore = maximizing ? -Infinity : Infinity;

    for (const m of ordered) {
        const next = applyChessMove(state, m, { recordNotation: false });
        if (!next) continue;
        let score = alphaBeta(next, depth - 1, -Infinity, Infinity, !maximizing);
        if (noiseAmp > 0) score += (rng() - 0.5) * noiseAmp;
        if (maximizing ? score > bestScore : score < bestScore) {
            bestScore = score;
            bestMove = m;
        }
    }
    return bestMove;
}

// ============================================================================
// 2. SUDOKU MASTER ENGINE (9×9 Unique-Solution Generator & Solver)
// ============================================================================

const ALL_BITS = 0x1ff; // 9 bits for digits 1..9

function popcount9(mask) {
    let n = mask, c = 0;
    while (n) { n &= n - 1; c++; }
    return c;
}

function boxIndex(r, c) {
    return Math.floor(r / 3) * 3 + Math.floor(c / 3);
}

export function sudokuConflicts(grid) {
    const bad = new Set();
    if (!Array.isArray(grid) || grid.length !== 81) return bad;

    // Rows
    for (let r = 0; r < 9; r++) {
        const seen = new Map();
        for (let c = 0; c < 9; c++) {
            const idx = r * 9 + c;
            const v = grid[idx];
            if (!v) continue;
            if (seen.has(v)) { bad.add(idx); bad.add(seen.get(v)); }
            else seen.set(v, idx);
        }
    }
    // Cols
    for (let c = 0; c < 9; c++) {
        const seen = new Map();
        for (let r = 0; r < 9; r++) {
            const idx = r * 9 + c;
            const v = grid[idx];
            if (!v) continue;
            if (seen.has(v)) { bad.add(idx); bad.add(seen.get(v)); }
            else seen.set(v, idx);
        }
    }
    // 3x3 Boxes
    for (let br = 0; br < 3; br++) {
        for (let bc = 0; bc < 3; bc++) {
            const seen = new Map();
            for (let dr = 0; dr < 3; dr++) {
                for (let dc = 0; dc < 3; dc++) {
                    const idx = (br * 3 + dr) * 9 + (bc * 3 + dc);
                    const v = grid[idx];
                    if (!v) continue;
                    if (seen.has(v)) { bad.add(idx); bad.add(seen.get(v)); }
                    else seen.set(v, idx);
                }
            }
        }
    }
    return bad;
}

export function solveSudoku(inputGrid, limit = 2, rng = null) {
    if (!Array.isArray(inputGrid) || inputGrid.length !== 81) {
        return { count: 0, solution: null };
    }
    if (sudokuConflicts(inputGrid).size > 0) {
        return { count: 0, solution: null };
    }

    const grid = inputGrid.slice();
    const rowMask = Array(9).fill(0);
    const colMask = Array(9).fill(0);
    const boxMask = Array(9).fill(0);

    for (let i = 0; i < 81; i++) {
        const v = grid[i];
        if (!v) continue;
        const r = Math.floor(i / 9), c = i % 9, b = boxIndex(r, c);
        const bit = 1 << (v - 1);
        rowMask[r] |= bit;
        colMask[c] |= bit;
        boxMask[b] |= bit;
    }

    let count = 0;
    let firstSolution = null;

    function search() {
        if (count >= limit) return;

        let bestIdx = -1;
        let bestAvail = 0;
        let bestCount = 10;

        for (let i = 0; i < 81; i++) {
            if (grid[i] !== 0) continue;
            const r = Math.floor(i / 9), c = i % 9, b = boxIndex(r, c);
            const avail = ALL_BITS & ~(rowMask[r] | colMask[c] | boxMask[b]);
            if (avail === 0) return;
            const cnt = popcount9(avail);
            if (cnt < bestCount) {
                bestCount = cnt;
                bestIdx = i;
                bestAvail = avail;
                if (cnt === 1) break;
            }
        }

        if (bestIdx === -1) {
            count++;
            if (!firstSolution) firstSolution = grid.slice();
            return;
        }

        const r = Math.floor(bestIdx / 9), c = bestIdx % 9, b = boxIndex(r, c);
        const digits = [];
        for (let d = 1; d <= 9; d++) {
            if (bestAvail & (1 << (d - 1))) digits.push(d);
        }
        if (rng && digits.length > 1) {
            for (let i = digits.length - 1; i > 0; i--) {
                const j = Math.floor(rng() * (i + 1));
                [digits[i], digits[j]] = [digits[j], digits[i]];
            }
        }

        for (const d of digits) {
            const bit = 1 << (d - 1);
            grid[bestIdx] = d;
            rowMask[r] |= bit;
            colMask[c] |= bit;
            boxMask[b] |= bit;
            search();
            grid[bestIdx] = 0;
            rowMask[r] &= ~bit;
            colMask[c] &= ~bit;
            boxMask[b] &= ~bit;
            if (count >= limit) return;
        }
    }

    search();
    return { count, solution: firstSolution };
}

function shuffleWithRng(arr, rng = Math.random) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

export function generateSudoku(difficulty = 'medium', rng = Math.random) {
    const targetClues = difficulty === 'easy' ? 42 : difficulty === 'hard' ? 26 : 33;
    const empty = Array(81).fill(0);

    // Seed diagonal 3x3 boxes randomly so solver produces a uniform full board instantaneously
    for (let box = 0; box < 3; box++) {
        const digits = shuffleWithRng([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
        let k = 0;
        for (let dr = 0; dr < 3; dr++) {
            for (let dc = 0; dc < 3; dc++) {
                empty[(box * 3 + dr) * 9 + (box * 3 + dc)] = digits[k++];
            }
        }
    }

    const solved = solveSudoku(empty, 1, rng).solution;
    const puzzle = solved.slice();
    let clues = 81;

    // Symmetric pair digging first for aesthetic balance, then single-cell pass if needed
    const pairs = shuffleWithRng(Array.from({ length: 41 }, (_, i) => i), rng);
    for (const i of pairs) {
        if (clues <= targetClues) break;
        const j = 80 - i;
        const removeCount = i === j ? 1 : 2;
        if (clues - removeCount < targetClues) continue;
        const vi = puzzle[i], vj = puzzle[j];
        if (!vi && !vj) continue;
        puzzle[i] = 0;
        puzzle[j] = 0;
        if (solveSudoku(puzzle, 2).count === 1) {
            clues -= (vi ? 1 : 0) + (i !== j && vj ? 1 : 0);
        } else {
            puzzle[i] = vi;
            puzzle[j] = vj;
        }
    }

    if (clues > targetClues) {
        const singles = shuffleWithRng(Array.from({ length: 81 }, (_, i) => i), rng);
        for (const i of singles) {
            if (clues <= targetClues) break;
            if (!puzzle[i]) continue;
            const prev = puzzle[i];
            puzzle[i] = 0;
            if (solveSudoku(puzzle, 2).count === 1) {
                clues--;
            } else {
                puzzle[i] = prev;
            }
        }
    }

    return {
        puzzle,
        solution: solved,
        difficulty,
        clues
    };
}

// ============================================================================
// 3. DOM INTEGRATION FOR GAMEBOX + (Grand Chess & Sudoku Master)
// ============================================================================

let sudokuRuntime = null;
let chessRuntime = null;

export function suspendFeaturedGames() {
    if (sudokuRuntime?.pauseTimer) {
        sudokuRuntime.pauseTimer();
    }
    if (chessRuntime?.cancelAi) {
        chessRuntime.cancelAi();
    }
}

export function activateFeaturedGame(gameId) {
    if (gameId === 'sudoku' && sudokuRuntime?.resumeTimer) {
        sudokuRuntime.resumeTimer();
    }
    if (gameId === 'chess' && chessRuntime?.onActivate) {
        chessRuntime.onActivate();
    }
}

function loomBtn(id, label, variant = 'secondary', glyph = '') {
    const cls = variant === 'primary'
        ? 'pasidea-button pasidea-button-primary'
        : variant === 'outline'
            ? 'pasidea-button pasidea-button-outline tonal-btn'
            : 'pasidea-button pasidea-button-secondary tonal-btn';
    const iconHtml = glyph ? `<span class="material-symbols-outlined" aria-hidden="true">${glyph}</span>` : '';
    return `<button type="button" class="${cls}" id="${id}"><span class="pasidea-button-face">${iconHtml}<span>${label}</span></span></button>`;
}

export function initFeaturedGames() {
    const host = document.querySelector('[data-extra-games]');
    if (!host || host.querySelector('[data-game-pane="chess"]')) return;

    const wrapper = document.createElement('div');
    wrapper.innerHTML = `
    <!-- 本格ゲーム1: Grand Chess (本格チェス) -->
    <section class="game-pane" data-game-pane="chess" role="tabpanel" aria-label="本格チェス" hidden>
        <div class="game-layout chess-game-layout">
            <div class="game-stage-wrap chess-stage-wrap">
                <div class="chess-player-strip" id="chess-top-strip">
                    <span class="chess-player-badge" id="chess-top-label">● 黒（AI）</span>
                    <span class="chess-captured-tray" id="chess-top-captured" aria-label="取った駒"></span>
                    <span class="chess-material-diff pasidea-number" id="chess-top-diff"></span>
                </div>
                <div class="chess-board-frame">
                    <div id="chess-board" class="chess-board" tabindex="0" role="grid" aria-label="チェス盤（8×8）"></div>
                    <div id="chess-promo-picker" class="chess-promo-picker" role="group" aria-label="昇格する駒を選択" hidden></div>
                </div>
                <div class="chess-player-strip" id="chess-bottom-strip">
                    <span class="chess-player-badge" id="chess-bottom-label">○ 白（あなた）</span>
                    <span class="chess-captured-tray" id="chess-bottom-captured" aria-label="取った駒"></span>
                    <span class="chess-material-diff pasidea-number" id="chess-bottom-diff"></span>
                </div>
            </div>
            <div class="game-sidebar chess-sidebar">
                <div class="game-stats-grid">
                    <div class="game-stat-box">
                        <span class="game-stat-label pasidea-caption">TURN</span>
                        <strong class="game-stat-val" id="chess-turn-val">白の手番</strong>
                    </div>
                    <div class="game-stat-box">
                        <span class="game-stat-label pasidea-caption">MOVES</span>
                        <strong class="game-stat-val pasidea-number" id="chess-move-count">1手目</strong>
                    </div>
                    <div class="game-stat-box">
                        <span class="game-stat-label pasidea-caption">AI戦績</span>
                        <strong class="game-stat-val pasidea-number" id="chess-record-val">0勝</strong>
                    </div>
                </div>
                <div class="game-option-group">
                    <span class="game-option-label pasidea-label">対局モード</span>
                    <div class="game-segmented pasidea-segmented-track" id="chess-mode-tabs" role="group" aria-label="チェス対局モード">
                        <button type="button" class="game-seg-btn pasidea-segment" data-chess-mode="easy" aria-pressed="false">AI 初級</button>
                        <button type="button" class="game-seg-btn pasidea-segment active" data-chess-mode="normal" aria-pressed="true">AI 中級</button>
                        <button type="button" class="game-seg-btn pasidea-segment" data-chess-mode="hard" aria-pressed="false">AI 上級</button>
                        <button type="button" class="game-seg-btn pasidea-segment" data-chess-mode="2p" aria-pressed="false">2人対局</button>
                    </div>
                </div>
                <div class="game-option-group" id="chess-color-group">
                    <span class="game-option-label pasidea-label">あなたの手番</span>
                    <div class="game-segmented pasidea-segmented-track" id="chess-color-tabs" role="group" aria-label="プレイヤーの色">
                        <button type="button" class="game-seg-btn pasidea-segment active" data-chess-color="w" aria-pressed="true">○ 白（先手）</button>
                        <button type="button" class="game-seg-btn pasidea-segment" data-chess-color="b" aria-pressed="false">● 黒（後手）</button>
                    </div>
                </div>
                <p id="chess-status" class="game-status-banner pasidea-caption" role="status"></p>
                <div class="chess-history-box">
                    <div class="chess-history-head">
                        <span class="pasidea-caption">棋譜（代数表記）</span>
                        <span class="pasidea-caption pasidea-number" id="chess-ply-badge">0 ply</span>
                    </div>
                    <ol class="chess-move-list" id="chess-move-list" aria-label="チェスの棋譜"></ol>
                </div>
                <div class="game-action-row pasidea-actions">
                    ${loomBtn('chess-undo', '待った', 'secondary', 'undo')}
                    ${loomBtn('chess-flip', '盤面反転', 'outline', 'refresh')}
                    ${loomBtn('chess-reset', '新規対局', 'primary', 'restart_alt')}
                </div>
            </div>
        </div>
    </section>

    <!-- 本格ゲーム2: Sudoku Master (本格数独 9×9) -->
    <section class="game-pane" data-game-pane="sudoku" role="tabpanel" aria-label="本格数独 9×9" hidden>
        <div class="game-layout sudoku-game-layout">
            <div class="game-stage-wrap sudoku-stage-wrap">
                <div id="sudoku-board" class="sudoku-board" tabindex="0" role="grid" aria-label="数独 9×9 盤面"></div>
            </div>
            <div class="game-sidebar sudoku-sidebar">
                <div class="game-stats-grid">
                    <div class="game-stat-box">
                        <span class="game-stat-label pasidea-caption">TIME</span>
                        <strong class="game-stat-val pasidea-number" id="sudoku-timer">00:00</strong>
                    </div>
                    <div class="game-stat-box">
                        <span class="game-stat-label pasidea-caption">PROGRESS</span>
                        <strong class="game-stat-val pasidea-number" id="sudoku-progress">0 / 81</strong>
                    </div>
                    <div class="game-stat-box">
                        <span class="game-stat-label pasidea-caption">BEST</span>
                        <strong class="game-stat-val pasidea-number" id="sudoku-best">--:--</strong>
                    </div>
                </div>
                <div class="game-option-group">
                    <span class="game-option-label pasidea-label">難易度（すべて一意解保証）</span>
                    <div class="game-segmented pasidea-segmented-track" id="sudoku-diff-tabs" role="group" aria-label="数独の難易度">
                        <button type="button" class="game-seg-btn pasidea-segment" data-sudoku-diff="easy" aria-pressed="false">初級</button>
                        <button type="button" class="game-seg-btn pasidea-segment active" data-sudoku-diff="medium" aria-pressed="true">中級</button>
                        <button type="button" class="game-seg-btn pasidea-segment" data-sudoku-diff="hard" aria-pressed="false">上級</button>
                    </div>
                </div>
                <p id="sudoku-status" class="game-status-banner pasidea-caption" role="status"></p>
                <div class="sudoku-pad-wrap">
                    <div class="sudoku-mode-bar">
                        <button type="button" class="pasidea-button pasidea-button-secondary sudoku-note-toggle" id="sudoku-note-btn" aria-pressed="false">
                            <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">edit_note</span><span id="sudoku-note-label">候補メモ: OFF</span></span>
                        </button>
                        <button type="button" class="pasidea-button pasidea-button-outline tonal-btn" id="sudoku-erase-btn">
                            <span class="pasidea-button-face"><span class="material-symbols-outlined" aria-hidden="true">delete</span><span>消去</span></span>
                        </button>
                    </div>
                    <div class="sudoku-numpad" id="sudoku-numpad" role="group" aria-label="1から9の数字パッド"></div>
                </div>
                <div class="game-action-row pasidea-actions">
                    ${loomBtn('sudoku-undo', '1手戻す', 'secondary', 'undo')}
                    ${loomBtn('sudoku-hint', 'ヒント', 'outline', 'lightbulb')}
                    ${loomBtn('sudoku-new', '新規問題', 'primary', 'restart_alt')}
                </div>
            </div>
        </div>
    </section>`;

    host.prepend(...wrapper.children);
    mountGrandChess();
    mountSudokuMaster();
}

// ----------------------------------------------------------------------------
// Grand Chess UI Controller
// ----------------------------------------------------------------------------
function mountGrandChess() {
    const boardEl = document.getElementById('chess-board');
    const promoEl = document.getElementById('chess-promo-picker');
    const statusEl = document.getElementById('chess-status');
    const turnValEl = document.getElementById('chess-turn-val');
    const moveCountEl = document.getElementById('chess-move-count');
    const recordValEl = document.getElementById('chess-record-val');
    const plyBadgeEl = document.getElementById('chess-ply-badge');
    const moveListEl = document.getElementById('chess-move-list');
    const topLabelEl = document.getElementById('chess-top-label');
    const bottomLabelEl = document.getElementById('chess-bottom-label');
    const topCapEl = document.getElementById('chess-top-captured');
    const bottomCapEl = document.getElementById('chess-bottom-captured');
    const topDiffEl = document.getElementById('chess-top-diff');
    const bottomDiffEl = document.getElementById('chess-bottom-diff');
    const colorGroupEl = document.getElementById('chess-color-group');
    const undoBtn = document.getElementById('chess-undo');
    const flipBtn = document.getElementById('chess-flip');
    const resetBtn = document.getElementById('chess-reset');
    if (!boardEl) return;

    let state = initialChessState();
    let history = [];
    let mode = 'normal'; // 'easy' | 'normal' | 'hard' | '2p'
    let playerColor = 'w';
    let flipped = false;
    let selectedSq = null;
    let focusSq = 52; // e2
    let pendingPromotion = null; // { from, to, moves }
    let aiTimer = null;
    let gameRecorded = false;

    function cancelAi() {
        if (aiTimer) {
            clearTimeout(aiTimer);
            aiTimer = null;
        }
    }

    function isAiTurn() {
        return mode !== '2p' && state.turn !== playerColor && !isTerminal();
    }

    function isTerminal() {
        return state.status === 'checkmate' || state.status === 'stalemate' || state.status === 'draw';
    }

    function materialTotal(color) {
        let sum = 0;
        for (const p of state.board) {
            if (p && p.color === color && p.type !== 'K') {
                sum += Math.round(PIECE_VALUES[p.type] / 100);
            }
        }
        return sum;
    }

    function recordOutcomeIfNeeded() {
        if (gameRecorded || !isTerminal() || mode === '2p') return;
        gameRecorded = true;
        if (state.status === 'checkmate') {
            const won = state.winner === playerColor;
            writeFeaturedRecords(rec => {
                const chess = rec.chess || { wins: 0, losses: 0, draws: 0 };
                if (won) chess.wins = (chess.wins || 0) + 1;
                else chess.losses = (chess.losses || 0) + 1;
                rec.chess = chess;
                return rec;
            });
            if (won) triggerLuminaSweep(boardEl);
        } else {
            writeFeaturedRecords(rec => {
                const chess = rec.chess || { wins: 0, losses: 0, draws: 0 };
                chess.draws = (chess.draws || 0) + 1;
                rec.chess = chess;
                return rec;
            });
        }
    }

    function scheduleAiIfNeeded() {
        cancelAi();
        if (!isAiTurn()) return;
        render('AIが思考中…');
        aiTimer = setTimeout(() => {
            aiTimer = null;
            if (!isAiTurn()) return;
            const aiMove = chooseChessAiMove(state, mode);
            if (!aiMove) return;
            history.push(state);
            const next = applyChessMove(state, aiMove);
            if (next) {
                state = next;
                selectedSq = null;
                recordOutcomeIfNeeded();
                render();
            }
        }, 260);
    }

    function openPromotionPicker(from, to, promoMoves) {
        pendingPromotion = { from, to, moves: promoMoves };
        promoEl.hidden = false;
        const color = state.turn;
        promoEl.innerHTML = ['Q', 'R', 'B', 'N'].map(type => `
            <button type="button" class="chess-promo-btn" data-promo="${type}">
                <span class="chess-piece chess-piece-${color}" aria-hidden="true">${PIECE_GLYPHS[color][type]}</span>
                <span>${PIECE_NAMES_JA[type]}</span>
            </button>
        `).join('') + `<button type="button" class="chess-promo-cancel" data-promo-cancel="1">戻る</button>`;
    }

    function closePromotionPicker() {
        pendingPromotion = null;
        if (promoEl) {
            promoEl.hidden = true;
            promoEl.replaceChildren();
        }
    }

    function commitPlayerMove(move) {
        closePromotionPicker();
        history.push(state);
        const next = applyChessMove(state, move);
        if (!next) {
            history.pop();
            return;
        }
        state = next;
        selectedSq = null;
        focusSq = move.to;
        recordOutcomeIfNeeded();
        render();
        scheduleAiIfNeeded();
    }

    function handleSquareAction(sq) {
        if (isTerminal() || isAiTurn() || pendingPromotion) return;
        const clickedPiece = state.board[sq];

        if (selectedSq != null) {
            if (sq === selectedSq) {
                selectedSq = null;
                render();
                return;
            }
            const legalFromSelected = chessLegalMoves(state, selectedSq).filter(m => m.to === sq);
            if (legalFromSelected.length > 0) {
                if (legalFromSelected.some(m => m.promotion)) {
                    openPromotionPicker(selectedSq, sq, legalFromSelected);
                    render('昇格する駒を選択してください');
                    promoEl.querySelector('[data-promo]')?.focus();
                    return;
                }
                commitPlayerMove(legalFromSelected[0]);
                return;
            }
        }

        if (clickedPiece && clickedPiece.color === state.turn) {
            selectedSq = sq;
            focusSq = sq;
            render();
        } else {
            selectedSq = null;
            render();
        }
    }

    function renderStrips() {
        const bottomColor = flipped ? 'b' : 'w';
        const topColor = bottomColor === 'w' ? 'b' : 'w';
        const roleLabel = c => {
            const side = c === 'w' ? '○ 白' : '● 黒';
            if (mode === '2p') return `${side}（${c === 'w' ? '先手' : '後手'}）`;
            return c === playerColor ? `${side}（あなた）` : `${side}（AI · ${mode === 'easy' ? '初級' : mode === 'hard' ? '上級' : '中級'}）`;
        };
        if (topLabelEl) topLabelEl.textContent = roleLabel(topColor);
        if (bottomLabelEl) bottomLabelEl.textContent = roleLabel(bottomColor);

        const sortOrder = { Q: 1, R: 2, B: 3, N: 4, P: 5 };
        const formatCaptured = color => {
            const enemy = color === 'w' ? 'b' : 'w';
            return state.captured[color]
                .slice()
                .sort((a, b) => (sortOrder[a] || 9) - (sortOrder[b] || 9))
                .map(t => PIECE_GLYPHS[enemy][t])
                .join('');
        };
        if (topCapEl) topCapEl.textContent = formatCaptured(topColor) || '—';
        if (bottomCapEl) bottomCapEl.textContent = formatCaptured(bottomColor) || '—';

        const diff = materialTotal(bottomColor) - materialTotal(topColor);
        if (bottomDiffEl) bottomDiffEl.textContent = diff > 0 ? `+${diff}` : '';
        if (topDiffEl) topDiffEl.textContent = diff < 0 ? `+${-diff}` : '';

        document.getElementById('chess-top-strip')?.classList.toggle('is-active-turn', state.turn === topColor && !isTerminal());
        document.getElementById('chess-bottom-strip')?.classList.toggle('is-active-turn', state.turn === bottomColor && !isTerminal());
    }

    function renderMoveHistory() {
        if (!moveListEl) return;
        if (plyBadgeEl) plyBadgeEl.textContent = `${state.moves.length}手`;
        moveListEl.replaceChildren();
        if (state.moves.length === 0) {
            const empty = document.createElement('li');
            empty.className = 'chess-move-empty';
            empty.textContent = '駒を選択して対局開始';
            moveListEl.append(empty);
            return;
        }
        for (let i = 0; i < state.moves.length; i += 2) {
            const li = document.createElement('li');
            li.className = 'chess-move-pair';
            const num = document.createElement('span');
            num.className = 'chess-move-num';
            num.textContent = `${Math.floor(i / 2) + 1}.`;
            const wMove = document.createElement('span');
            wMove.className = 'chess-move-san';
            wMove.textContent = state.moves[i];
            const bMove = document.createElement('span');
            bMove.className = 'chess-move-san';
            bMove.textContent = state.moves[i + 1] || '';
            li.append(num, wMove, bMove);
            moveListEl.append(li);
        }
        moveListEl.scrollTop = moveListEl.scrollHeight;
    }

    function render(customMessage = '') {
        const rec = readFeaturedRecords().chess || { wins: 0 };
        if (recordValEl) recordValEl.textContent = `${rec.wins || 0}勝`;
        if (turnValEl) turnValEl.textContent = state.turn === 'w' ? '○ 白番' : '● 黒番';
        if (moveCountEl) moveCountEl.textContent = `${state.fullmoveNumber}手目`;
        if (colorGroupEl) colorGroupEl.hidden = mode === '2p';
        if (undoBtn) undoBtn.disabled = history.length === 0 || Boolean(aiTimer);

        renderStrips();
        renderMoveHistory();

        const legalTargets = new Map();
        if (selectedSq != null) {
            for (const m of chessLegalMoves(state, selectedSq)) {
                legalTargets.set(m.to, m);
            }
        }
        const checkKingSq = (state.status === 'check' || state.status === 'checkmate')
            ? findKingSquare(state.board, state.turn)
            : -1;

        boardEl.replaceChildren();
        for (let displayIdx = 0; displayIdx < 64; displayIdx++) {
            const sq = flipped ? 63 - displayIdx : displayIdx;
            const r = Math.floor(sq / 8);
            const c = sq % 8;
            const dispR = Math.floor(displayIdx / 8);
            const dispC = displayIdx % 8;
            const isLight = (r + c) % 2 === 0;
            const piece = state.board[sq];
            const legalMove = legalTargets.get(sq);

            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = `chess-cell ${isLight ? 'is-light' : 'is-dark'}`;
            btn.dataset.sq = String(sq);
            if (selectedSq === sq) btn.classList.add('is-selected');
            if (state.lastMove && (state.lastMove.from === sq || state.lastMove.to === sq)) {
                btn.classList.add('is-last-move');
            }
            if (checkKingSq === sq) btn.classList.add('is-in-check');
            if (legalMove) {
                btn.classList.add(piece || legalMove.enPassantCapture != null ? 'is-legal-capture' : 'is-legal-move');
            }

            if (dispC === 0) {
                const rankTag = document.createElement('span');
                rankTag.className = 'chess-coord chess-coord-rank';
                rankTag.setAttribute('aria-hidden', 'true');
                rankTag.textContent = String(8 - r);
                btn.append(rankTag);
            }
            if (dispR === 7) {
                const fileTag = document.createElement('span');
                fileTag.className = 'chess-coord chess-coord-file';
                fileTag.setAttribute('aria-hidden', 'true');
                fileTag.textContent = FILES[c];
                btn.append(fileTag);
            }

            if (piece) {
                const glyph = document.createElement('span');
                glyph.className = `chess-piece chess-piece-${piece.color}`;
                glyph.setAttribute('aria-hidden', 'true');
                glyph.textContent = PIECE_GLYPHS[piece.color][piece.type];
                btn.append(glyph);
            }

            const coord = sqToCoord(sq);
            const pieceLabel = piece
                ? `${piece.color === 'w' ? '白' : '黒'}の${PIECE_NAMES_JA[piece.type]}`
                : '空マス';
            const legalLabel = legalMove ? '（移動可能）' : '';
            btn.setAttribute('aria-label', `${coord} ${pieceLabel}${legalLabel}`);
            btn.tabIndex = sq === focusSq ? 0 : -1;
            boardEl.append(btn);
        }

        if (customMessage) {
            statusEl.textContent = customMessage;
        } else if (state.status === 'checkmate') {
            const winSide = state.winner === 'w' ? '白（先手）' : '黒（後手）';
            statusEl.textContent = `チェックメイト！ ${winSide}の勝利`;
        } else if (state.status === 'stalemate') {
            statusEl.textContent = 'ステイルメイト（合法手なし・引き分け）';
        } else if (state.status === 'draw') {
            statusEl.textContent = state.reason === 'insufficient'
                ? '戦力不足（引き分け）'
                : '50手ルール成立（引き分け）';
        } else if (state.status === 'check') {
            statusEl.textContent = `チェック！ ${state.turn === 'w' ? '白' : '黒'}のキングが王手されています`;
        } else if (selectedSq != null) {
            const p = state.board[selectedSq];
            statusEl.textContent = `${sqToCoord(selectedSq)} ${PIECE_NAMES_JA[p.type]}を選択中 · 移動先をクリック`;
        } else {
            statusEl.textContent = `${state.turn === 'w' ? '白（先手）' : '黒（後手）'}の手番です`;
        }
    }

    function startNewChessGame() {
        cancelAi();
        closePromotionPicker();
        state = initialChessState();
        history = [];
        selectedSq = null;
        gameRecorded = false;
        flipped = mode !== '2p' && playerColor === 'b';
        focusSq = flipped ? 12 : 52;
        render();
        scheduleAiIfNeeded();
    }

    boardEl.addEventListener('click', e => {
        const cell = e.target.closest('[data-sq]');
        if (!cell) return;
        handleSquareAction(Number(cell.dataset.sq));
    });

    boardEl.addEventListener('keydown', e => {
        const step = flipped ? -1 : 1;
        const deltas = {
            ArrowUp: -8 * step,
            ArrowDown: 8 * step,
            ArrowLeft: -1 * step,
            ArrowRight: 1 * step
        };
        if (Object.hasOwn(deltas, e.key)) {
            e.preventDefault();
            const delta = deltas[e.key];
            const next = focusSq + delta;
            if (next < 0 || next >= 64) return;
            if (Math.abs(delta) === 1 && Math.floor(next / 8) !== Math.floor(focusSq / 8)) return;
            focusSq = next;
            render();
            boardEl.querySelector(`[data-sq="${focusSq}"]`)?.focus();
        } else if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleSquareAction(focusSq);
        } else if (e.key === 'Escape' && (selectedSq != null || pendingPromotion)) {
            e.preventDefault();
            closePromotionPicker();
            selectedSq = null;
            render();
        }
    });

    promoEl?.addEventListener('click', e => {
        if (!pendingPromotion) return;
        if (e.target.closest('[data-promo-cancel]')) {
            closePromotionPicker();
            render();
            return;
        }
        const btn = e.target.closest('[data-promo]');
        if (!btn) return;
        const chosen = pendingPromotion.moves.find(m => m.promotion === btn.dataset.promo) || pendingPromotion.moves[0];
        commitPlayerMove(chosen);
    });

    document.querySelectorAll('#chess-mode-tabs [data-chess-mode]').forEach(btn => {
        btn.addEventListener('click', () => {
            mode = btn.dataset.chessMode;
            document.querySelectorAll('#chess-mode-tabs [data-chess-mode]').forEach(b => {
                const on = b.dataset.chessMode === mode;
                b.classList.toggle('active', on);
                b.setAttribute('aria-pressed', String(on));
            });
            startNewChessGame();
        });
    });

    document.querySelectorAll('#chess-color-tabs [data-chess-color]').forEach(btn => {
        btn.addEventListener('click', () => {
            playerColor = btn.dataset.chessColor;
            document.querySelectorAll('#chess-color-tabs [data-chess-color]').forEach(b => {
                const on = b.dataset.chessColor === playerColor;
                b.classList.toggle('active', on);
                b.setAttribute('aria-pressed', String(on));
            });
            startNewChessGame();
        });
    });

    undoBtn?.addEventListener('click', () => {
        if (!history.length || aiTimer) return;
        closePromotionPicker();
        if (mode !== '2p' && history.length >= 2 && state.turn === playerColor) {
            history.pop();
            state = history.pop();
        } else {
            state = history.pop();
        }
        selectedSq = null;
        gameRecorded = false;
        render();
    });

    flipBtn?.addEventListener('click', () => {
        flipped = !flipped;
        render();
    });

    resetBtn?.addEventListener('click', startNewChessGame);

    chessRuntime = {
        cancelAi,
        onActivate() {
            render();
            scheduleAiIfNeeded();
        }
    };

    startNewChessGame();
}

// ----------------------------------------------------------------------------
// Sudoku Master UI Controller
// ----------------------------------------------------------------------------
function mountSudokuMaster() {
    const boardEl = document.getElementById('sudoku-board');
    const numpadEl = document.getElementById('sudoku-numpad');
    const statusEl = document.getElementById('sudoku-status');
    const timerEl = document.getElementById('sudoku-timer');
    const progressEl = document.getElementById('sudoku-progress');
    const bestEl = document.getElementById('sudoku-best');
    const noteBtn = document.getElementById('sudoku-note-btn');
    const noteLabel = document.getElementById('sudoku-note-label');
    const eraseBtn = document.getElementById('sudoku-erase-btn');
    const undoBtn = document.getElementById('sudoku-undo');
    const hintBtn = document.getElementById('sudoku-hint');
    const newBtn = document.getElementById('sudoku-new');
    if (!boardEl) return;

    let difficulty = 'medium'; // 'easy' | 'medium' | 'hard'
    let given = Array(81).fill(0);
    let grid = Array(81).fill(0);
    let solution = Array(81).fill(0);
    let notes = Array.from({ length: 81 }, () => 0); // 9-bit mask per cell
    let history = [];
    let selected = 40;
    let noteMode = false;
    let elapsedSec = 0;
    let timerId = null;
    let solved = false;

    function pauseTimer() {
        if (timerId) {
            clearInterval(timerId);
            timerId = null;
        }
    }

    function resumeTimer() {
        if (solved || timerId) return;
        const pane = document.querySelector('[data-game-pane="sudoku"]');
        const dialog = document.getElementById('game-modal');
        if (!pane || pane.hidden || !dialog?.open) return;
        timerId = setInterval(() => {
            if (solved) { pauseTimer(); return; }
            elapsedSec++;
            if (timerEl) timerEl.textContent = formatFeaturedTime(elapsedSec);
        }, 1000);
    }

    function pushSnapshot() {
        history.push({
            grid: grid.slice(),
            notes: notes.slice()
        });
        if (history.length > 120) history.shift();
    }

    function clearPeerNotes(idx, digit) {
        const r = Math.floor(idx / 9), c = idx % 9;
        const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
        const bit = 1 << (digit - 1);
        for (let i = 0; i < 9; i++) {
            notes[r * 9 + i] &= ~bit;
            notes[i * 9 + c] &= ~bit;
        }
        for (let dr = 0; dr < 3; dr++) {
            for (let dc = 0; dc < 3; dc++) {
                notes[(br + dr) * 9 + (bc + dc)] &= ~bit;
            }
        }
    }

    function checkCompletion() {
        if (solved) return;
        if (grid.some(v => v === 0)) return;
        if (sudokuConflicts(grid).size > 0) return;
        solved = true;
        pauseTimer();
        writeFeaturedRecords(rec => {
            const bests = rec.sudokuBest || {};
            if (!bests[difficulty] || elapsedSec < bests[difficulty]) {
                bests[difficulty] = elapsedSec;
            }
            rec.sudokuBest = bests;
            rec.sudokuCleared = (rec.sudokuCleared || 0) + 1;
            return rec;
        });
        triggerLuminaSweep(boardEl);
    }

    function inputDigit(d) {
        if (solved || selected < 0 || given[selected]) return;
        if (noteMode) {
            if (grid[selected] !== 0) return;
            pushSnapshot();
            notes[selected] ^= (1 << (d - 1));
            render();
            return;
        }
        pushSnapshot();
        if (grid[selected] === d) {
            grid[selected] = 0;
        } else {
            grid[selected] = d;
            notes[selected] = 0;
            clearPeerNotes(selected, d);
        }
        checkCompletion();
        render();
    }

    function eraseCell() {
        if (solved || selected < 0 || given[selected]) return;
        if (grid[selected] === 0 && notes[selected] === 0) return;
        pushSnapshot();
        grid[selected] = 0;
        notes[selected] = 0;
        render();
    }

    function applyHint() {
        if (solved) return;
        // Prefer selected cell if empty or wrong; otherwise pick cell with fewest legal candidates
        let target = (!given[selected] && grid[selected] !== solution[selected]) ? selected : -1;
        if (target < 0) {
            let bestCand = 10;
            for (let i = 0; i < 81; i++) {
                if (given[i] || grid[i] === solution[i]) continue;
                const r = Math.floor(i / 9), c = i % 9;
                const used = new Set();
                for (let k = 0; k < 9; k++) {
                    if (grid[r * 9 + k]) used.add(grid[r * 9 + k]);
                    if (grid[k * 9 + c]) used.add(grid[k * 9 + c]);
                }
                const br = Math.floor(r / 3) * 3, bc = Math.floor(c / 3) * 3;
                for (let dr = 0; dr < 3; dr++) for (let dc = 0; dc < 3; dc++) {
                    const v = grid[(br + dr) * 9 + (bc + dc)];
                    if (v) used.add(v);
                }
                const candCount = 9 - used.size;
                if (candCount < bestCand) {
                    bestCand = candCount;
                    target = i;
                }
            }
        }
        if (target < 0) return;
        pushSnapshot();
        const ans = solution[target];
        grid[target] = ans;
        notes[target] = 0;
        clearPeerNotes(target, ans);
        selected = target;
        checkCompletion();
        const r = Math.floor(target / 9) + 1, c = (target % 9) + 1;
        render(solved ? '' : `ヒント：${r}行${c}列に「${ans}」を確定しました`);
    }

    function renderNumpad(conflicts) {
        if (!numpadEl) return;
        const counts = Array(10).fill(0);
        for (let i = 0; i < 81; i++) {
            const v = grid[i];
            if (v && !conflicts.has(i)) counts[v]++;
        }
        const activeDigit = selected >= 0 ? grid[selected] : 0;
        const activeNotes = selected >= 0 ? notes[selected] : 0;

        numpadEl.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(d => {
            const rem = Math.max(0, 9 - counts[d]);
            const isComplete = rem === 0;
            const isHighlighted = noteMode ? Boolean(activeNotes & (1 << (d - 1))) : activeDigit === d;
            return `<button type="button" class="sudoku-num-btn ${isHighlighted ? 'is-active' : ''} ${isComplete ? 'is-done' : ''}" data-sudoku-num="${d}" aria-label="数字 ${d}（残り${rem}個）">
                <strong class="sudoku-num-digit">${d}</strong>
                <small class="sudoku-num-rem pasidea-number">${isComplete ? '✓' : `残${rem}`}</small>
            </button>`;
        }).join('');
    }

    function render(customMessage = '') {
        const conflicts = sudokuConflicts(grid);
        const filled = grid.filter(v => v !== 0).length;
        const bestSec = readFeaturedRecords().sudokuBest?.[difficulty];

        if (timerEl) timerEl.textContent = formatFeaturedTime(elapsedSec);
        if (progressEl) progressEl.textContent = `${filled} / 81`;
        if (bestEl) bestEl.textContent = bestSec ? formatFeaturedTime(bestSec) : '--:--';
        if (undoBtn) undoBtn.disabled = history.length === 0 || solved;
        if (hintBtn) hintBtn.disabled = solved;
        if (noteBtn) {
            noteBtn.classList.toggle('is-note-on', noteMode);
            noteBtn.setAttribute('aria-pressed', String(noteMode));
        }
        if (noteLabel) noteLabel.textContent = `候補メモ: ${noteMode ? 'ON' : 'OFF'}`;

        const selR = selected >= 0 ? Math.floor(selected / 9) : -1;
        const selC = selected >= 0 ? selected % 9 : -1;
        const selBox = selected >= 0 ? boxIndex(selR, selC) : -1;
        const selVal = selected >= 0 ? grid[selected] : 0;

        boardEl.replaceChildren();
        for (let i = 0; i < 81; i++) {
            const r = Math.floor(i / 9), c = i % 9, b = boxIndex(r, c);
            const v = grid[i];
            const isGiven = given[i] !== 0;
            const isSelected = i === selected;
            const isPeer = !isSelected && (r === selR || c === selC || b === selBox);
            const isSame = Boolean(v && selVal && v === selVal && !isSelected);
            const isConflict = conflicts.has(i);

            const cell = document.createElement('button');
            cell.type = 'button';
            cell.className = 'sudoku-cell';
            cell.dataset.idx = String(i);
            cell.dataset.boxRight = String(c === 2 || c === 5);
            cell.dataset.boxBottom = String(r === 2 || r === 5);
            if (isGiven) cell.dataset.given = 'true';
            if (isSelected) cell.dataset.selected = 'true';
            else if (isConflict) cell.dataset.conflict = 'true';
            else if (isSame) cell.dataset.same = 'true';
            else if (isPeer) cell.dataset.peer = 'true';
            if (isConflict) cell.classList.add('is-conflict');

            if (v) {
                cell.textContent = String(v);
            } else if (notes[i]) {
                const noteGrid = document.createElement('span');
                noteGrid.className = 'sudoku-notes';
                noteGrid.setAttribute('aria-hidden', 'true');
                for (let d = 1; d <= 9; d++) {
                    const s = document.createElement('span');
                    s.textContent = (notes[i] & (1 << (d - 1))) ? String(d) : '';
                    noteGrid.append(s);
                }
                cell.append(noteGrid);
            }

            const noteList = [];
            if (!v && notes[i]) {
                for (let d = 1; d <= 9; d++) if (notes[i] & (1 << (d - 1))) noteList.push(d);
            }
            const stateDesc = v
                ? `${v}${isGiven ? '（初期配置）' : ''}${isConflict ? '（重複あり）' : ''}`
                : noteList.length ? `メモ ${noteList.join(',')}` : '空欄';
            cell.setAttribute('aria-label', `${r + 1}行${c + 1}列 ${stateDesc}`);
            cell.tabIndex = i === selected ? 0 : -1;
            boardEl.append(cell);
        }

        renderNumpad(conflicts);

        const diffName = difficulty === 'easy' ? '初級' : difficulty === 'hard' ? '上級' : '中級';
        if (customMessage) {
            statusEl.textContent = customMessage;
        } else if (solved) {
            statusEl.textContent = `COMPLETE！ ${diffName}を ${formatFeaturedTime(elapsedSec)} で完全制覇！`;
        } else if (conflicts.size > 0) {
            statusEl.textContent = `同じ行・列・3×3ブロックに重複があります（${conflicts.size}マス）`;
        } else if (noteMode) {
            statusEl.textContent = '候補メモモード中 · 数字を押すと候補を切り替え（Nキーでも切替）';
        } else {
            statusEl.textContent = `${diffName} · 空きマスを選んで1〜9を入力`;
        }
    }

    function startNewSudoku(nextDiff = difficulty) {
        pauseTimer();
        difficulty = nextDiff;
        const generated = generateSudoku(difficulty);
        given = generated.puzzle.slice();
        grid = generated.puzzle.slice();
        solution = generated.solution.slice();
        notes = Array.from({ length: 81 }, () => 0);
        history = [];
        solved = false;
        elapsedSec = 0;
        const firstEmpty = grid.findIndex(v => v === 0);
        selected = firstEmpty >= 0 ? firstEmpty : 40;
        render();
        resumeTimer();
    }

    boardEl.addEventListener('click', e => {
        const cell = e.target.closest('[data-idx]');
        if (!cell) return;
        selected = Number(cell.dataset.idx);
        render();
    });

    boardEl.addEventListener('keydown', e => {
        const deltas = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 };
        if (Object.hasOwn(deltas, e.key)) {
            e.preventDefault();
            const d = deltas[e.key];
            const next = selected + d;
            if (next < 0 || next >= 81) return;
            if (Math.abs(d) === 1 && Math.floor(next / 9) !== Math.floor(selected / 9)) return;
            selected = next;
            render();
            boardEl.querySelector(`[data-idx="${selected}"]`)?.focus();
            return;
        }
        if (/^[1-9]$/.test(e.key)) {
            e.preventDefault();
            inputDigit(Number(e.key));
            boardEl.querySelector(`[data-idx="${selected}"]`)?.focus();
            return;
        }
        if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
            e.preventDefault();
            eraseCell();
            boardEl.querySelector(`[data-idx="${selected}"]`)?.focus();
            return;
        }
        if (e.key.toLowerCase() === 'n') {
            e.preventDefault();
            noteMode = !noteMode;
            render();
            boardEl.querySelector(`[data-idx="${selected}"]`)?.focus();
        }
    });

    numpadEl?.addEventListener('click', e => {
        const btn = e.target.closest('[data-sudoku-num]');
        if (!btn) return;
        inputDigit(Number(btn.dataset.sudokuNum));
    });

    noteBtn?.addEventListener('click', () => {
        noteMode = !noteMode;
        render();
    });

    eraseBtn?.addEventListener('click', eraseCell);

    undoBtn?.addEventListener('click', () => {
        if (!history.length || solved) return;
        const prev = history.pop();
        grid = prev.grid;
        notes = prev.notes;
        render();
    });

    hintBtn?.addEventListener('click', applyHint);

    newBtn?.addEventListener('click', () => startNewSudoku(difficulty));

    document.querySelectorAll('#sudoku-diff-tabs [data-sudoku-diff]').forEach(btn => {
        btn.addEventListener('click', () => {
            const nextDiff = btn.dataset.sudokuDiff;
            document.querySelectorAll('#sudoku-diff-tabs [data-sudoku-diff]').forEach(b => {
                const on = b.dataset.sudokuDiff === nextDiff;
                b.classList.toggle('active', on);
                b.setAttribute('aria-pressed', String(on));
            });
            startNewSudoku(nextDiff);
        });
    });

    sudokuRuntime = { pauseTimer, resumeTimer };
    startNewSudoku('medium');
}
