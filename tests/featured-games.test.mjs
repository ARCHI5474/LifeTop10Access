import assert from 'node:assert/strict';
import {
    initialChessState,
    chessLegalMoves,
    applyChessMove,
    chooseChessAiMove,
    isChessInCheck,
    coordToSq,
    generateSudoku,
    solveSudoku,
    sudokuConflicts
} from '../js/featured-games.js?v=1.0';
import { GAMEBOX_TITLES } from '../js/gamebox-plus.js?v=1';

// 1. Verify GameBox+ Catalog contains 2 Featured Full-Scale Games + all 10 Existing Mini-Games (12 total)
assert.equal(GAMEBOX_TITLES.length, 12, 'GameBox+ must include 12 titles (2 featured + 10 mini-games)');
const ids = GAMEBOX_TITLES.map(g => g[0]);
assert.deepEqual(
    ids,
    ['chess', 'sudoku', 'orbit', 'snake', 'puzzle', 'othello', 'go', 'shogi', 'hitblow', 'lights', 'memory', 'tictactoe'],
    'All 2 featured games and 10 existing mini-games must be preserved in order'
);
assert.deepEqual(
    GAMEBOX_TITLES.filter(g => g[2] === '本格').map(g => g[0]),
    ['chess', 'sudoku'],
    'Chess and Sudoku must be categorized under 本格'
);

// 2. Grand Chess: Initial setup & opening legal move count
let chess = initialChessState();
assert.equal(chess.board.filter(Boolean).length, 32, 'Initial chess board has 32 pieces');
assert.equal(chessLegalMoves(chess).length, 20, 'White has 20 legal opening moves');
assert.equal(isChessInCheck(chess.board, 'w'), false);

// 3. Grand Chess: Fool's Mate checkmate & SAN notation
for (const [from, to] of [['f2', 'f3'], ['e7', 'e5'], ['g2', 'g4'], ['d8', 'h4']]) {
    chess = applyChessMove(chess, { from: coordToSq(from), to: coordToSq(to) });
    assert.ok(chess, `Move ${from}->${to} must be legal`);
}
assert.equal(chess.status, 'checkmate', 'Fool’s Mate must be detected as checkmate');
assert.equal(chess.winner, 'b', 'Black wins Fool’s Mate');
assert.equal(chess.moves.at(-1), 'Qh4#', 'Checkmate SAN notation ends with #');
assert.equal(chessLegalMoves(chess).length, 0, 'No legal moves after checkmate');

// 4. Grand Chess: En Passant capture
let ep = initialChessState();
for (const [from, to] of [['e2', 'e4'], ['a7', 'a6'], ['e4', 'e5'], ['d7', 'd5']]) {
    ep = applyChessMove(ep, { from: coordToSq(from), to: coordToSq(to) });
}
assert.equal(ep.enPassant, coordToSq('d6'), 'Double pawn push sets enPassant target d6');
ep = applyChessMove(ep, { from: coordToSq('e5'), to: coordToSq('d6') });
assert.ok(ep, 'En Passant capture e5xd6 must be legal');
assert.equal(ep.board[coordToSq('d5')], null, 'Captured pawn on d5 must be removed');
assert.deepEqual(ep.board[coordToSq('d6')], { type: 'P', color: 'w' });
assert.deepEqual(ep.captured.w, ['P']);

// 5. Grand Chess: Kingside Castling & Attack Transit Block
const castleState = {
    ...initialChessState(),
    board: Array(64).fill(null)
};
castleState.board[coordToSq('e1')] = { type: 'K', color: 'w' };
castleState.board[coordToSq('h1')] = { type: 'R', color: 'w' };
castleState.board[coordToSq('a1')] = { type: 'R', color: 'w' };
castleState.board[coordToSq('e8')] = { type: 'K', color: 'b' };

const kingMoves = chessLegalMoves(castleState, coordToSq('e1'));
assert.ok(kingMoves.some(m => m.castle === 'K' && m.to === coordToSq('g1')), 'Kingside castling available');
assert.ok(kingMoves.some(m => m.castle === 'Q' && m.to === coordToSq('c1')), 'Queenside castling available');

const castled = applyChessMove(castleState, { from: coordToSq('e1'), to: coordToSq('g1') });
assert.deepEqual(castled.board[coordToSq('g1')], { type: 'K', color: 'w' });
assert.deepEqual(castled.board[coordToSq('f1')], { type: 'R', color: 'w' });
assert.equal(castled.moves.at(-1), 'O-O');

// Block transit square f1 with enemy rook on f8
castleState.board[coordToSq('f8')] = { type: 'R', color: 'b' };
const blockedKingMoves = chessLegalMoves(castleState, coordToSq('e1'));
assert.equal(blockedKingMoves.some(m => m.castle === 'K'), false, 'Cannot castle through attacked square f1');

// 6. Grand Chess: Pawn Promotion & Underpromotion + Stalemate
const promoState = {
    ...initialChessState(),
    board: Array(64).fill(null),
    castling: { wK: false, wQ: false, bK: false, bQ: false }
};
promoState.board[coordToSq('e1')] = { type: 'K', color: 'w' };
promoState.board[coordToSq('a8')] = { type: 'K', color: 'b' };
promoState.board[coordToSq('g7')] = { type: 'P', color: 'w' };
const promoChoices = chessLegalMoves(promoState, coordToSq('g7')).filter(m => m.to === coordToSq('g8'));
assert.equal(promoChoices.length, 4, 'Pawn reaching 8th rank offers 4 promotion piece choices');
const underPromoted = applyChessMove(promoState, { from: coordToSq('g7'), to: coordToSq('g8'), promotion: 'N' });
assert.deepEqual(underPromoted.board[coordToSq('g8')], { type: 'N', color: 'w' });
assert.match(underPromoted.moves.at(-1), /^g8=N/);

const staleState = {
    ...initialChessState(),
    board: Array(64).fill(null),
    castling: { wK: false, wQ: false, bK: false, bQ: false }
};
staleState.board[coordToSq('a8')] = { type: 'K', color: 'b' };
staleState.board[coordToSq('c6')] = { type: 'K', color: 'w' };
staleState.board[coordToSq('d7')] = { type: 'Q', color: 'w' };
const stalemated = applyChessMove(staleState, { from: coordToSq('d7'), to: coordToSq('c7') });
assert.equal(stalemated.status, 'stalemate', 'Qc7 trapping Black king without check must be stalemate');
assert.equal(stalemated.winner, null);

// 7. Grand Chess: Alpha-Beta AI finds Mate-in-1
const mateInOne = {
    ...initialChessState(),
    board: Array(64).fill(null),
    castling: { wK: false, wQ: false, bK: false, bQ: false }
};
mateInOne.board[coordToSq('h8')] = { type: 'K', color: 'b' };
mateInOne.board[coordToSq('g6')] = { type: 'K', color: 'w' };
mateInOne.board[coordToSq('a7')] = { type: 'Q', color: 'w' };
const bestAi = chooseChessAiMove(mateInOne, 'normal', () => 0.5);
assert.ok(bestAi, 'AI must return a legal move');
const afterAi = applyChessMove(mateInOne, bestAi);
assert.equal(afterAi.status, 'checkmate', 'Normal/Hard AI immediately plays Mate-in-1');

// 8. Sudoku Master: Deterministic RNG Unique-Solution Generation & Conflict Detection
let seed = 123456789;
const deterministicRng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
};

for (const [diff, minClues, maxClues] of [['easy', 40, 46], ['medium', 31, 38], ['hard', 22, 32]]) {
    const { puzzle, solution, clues } = generateSudoku(diff, deterministicRng);
    assert.equal(puzzle.length, 81);
    assert.equal(solution.length, 81);
    assert.equal(puzzle.filter(v => v !== 0).length, clues);
    assert.ok(clues >= minClues && clues <= maxClues, `${diff} clues (${clues}) within expected difficulty range`);
    assert.equal(sudokuConflicts(puzzle).size, 0, `${diff} puzzle has zero initial conflicts`);
    assert.equal(sudokuConflicts(solution).size, 0, `${diff} solution has zero conflicts`);
    assert.ok(solution.every(v => v >= 1 && v <= 9), `${diff} solution completely filled 1..9`);
    const check = solveSudoku(puzzle, 2);
    assert.equal(check.count, 1, `${diff} Sudoku puzzle must have a strictly unique solution`);
    assert.deepEqual(check.solution, solution);
}

// Conflict detector checks row, column, and 3x3 box duplicates
const badGrid = Array(81).fill(0);
badGrid[0] = 7;
badGrid[8] = 7; // same row
badGrid[72] = 7; // same column
badGrid[10] = 7; // same top-left 3x3 box
const conflicts = sudokuConflicts(badGrid);
for (const idx of [0, 8, 72, 10]) {
    assert.ok(conflicts.has(idx), `Cell ${idx} must be flagged as conflicting`);
}

console.log('PASS: GameBox+ 12-title registry, Grand Chess FIDE rules & Alpha-Beta AI, and Sudoku Master unique-solution generator & solver');
