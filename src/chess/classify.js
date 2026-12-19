import {
  analyzePosition, applyMove, isSquareAttacked, legalMoves, pieceColor, PIECE_VALUES, scoreMove, squareName,
} from './engine.js'

export const MOVE_CLASSES = [
  'brilliant', 'great', 'best', 'excellent', 'good', 'book', 'inaccuracy', 'mistake', 'blunder',
]

export const CLASS_BADGES = {
  brilliant: '!!',
  great: '!',
  best: '★',
  excellent: '✓',
  good: '✓',
  book: '📖',
  inaccuracy: '?!',
  mistake: '?',
  blunder: '??',
}

const BOOK_UCI = new Set([
  'e2e4', 'd2d4', 'c2c4', 'g2g3', 'b2b3', 'f2f4', 'g1f3', 'b1c3', 'e2e3', 'd2d3', 'c2c3',
  'e7e5', 'd7d5', 'c7c5', 'e7e6', 'c7c6', 'd7d6', 'g7g6', 'b7b6', 'f7f5', 'g8f6', 'b8c6',
  'f1b5', 'f1c4', 'f1d3', 'f1e2', 'f1g2', 'c1g5', 'c1f4', 'c1e3', 'd1d2', 'd1e2',
  'f8b4', 'f8c5', 'f8d6', 'f8e7', 'f8g7', 'c8g4', 'c8f5', 'c8e6', 'd8d7', 'd8e7',
  'e1g1', 'e1c1', 'e8g8', 'e8c8', 'a2a3', 'h2h3', 'a7a6', 'h7h6', 'a2a4', 'h2h4', 'a7a5', 'h7h5',
  'f2f3', 'g2g4', 'b2b4', 'f7f6', 'g7g5', 'b7b5', 'd1h5', 'd8h4', 'b1a3', 'b8a6', 'g1h3', 'g8h6',
])

function moveKey(move) {
  return `${move.from}-${move.to}-${move.promotion || ''}`
}

function materialFor(board, color) {
  return board.reduce((sum, piece) => {
    if (!piece || piece.toLowerCase() === 'k') return sum
    const value = PIECE_VALUES[piece.toLowerCase()]
    return sum + (pieceColor(piece) === color ? value : -value)
  }, 0)
}

export function classifyFromScores(state, move, scored, ply = 0) {
  const mover = state.turn
  const played = scored.find((entry) => moveKey(entry.move) === moveKey(move))
  const best = scored[0]
  const playedScore = played ? played.score : best.score
  const loss = Math.max(0, Math.min(1500, best.score - playedScore))
  const after = applyMove(state, move)
  const materialDelta = materialFor(after.board, mover) - materialFor(state.board, mover)
  const uci = squareName(move.from) + squareName(move.to)
  const second = scored[1]
  const onlySavingMove = loss <= 25
    && playedScore > -150
    && (scored.length === 1 || (second && best.score - second.score >= 250 && second.score < 50))
  const movedValue = PIECE_VALUES[move.promotion || move.piece.toLowerCase()]
  const capturedValue = move.captured ? PIECE_VALUES[move.captured.toLowerCase()] : 0
  const enemy = mover === 'w' ? 'b' : 'w'
  const leftEnPrise = isSquareAttacked(after.board, move.to, enemy)
    && !isSquareAttacked(after.board, move.to, mover)
    && movedValue - capturedValue >= 200
  const sacrifice = materialDelta <= -200 || leftEnPrise
  let kind
  if (ply < 20 && BOOK_UCI.has(uci) && loss <= 80) {
    kind = 'book'
  } else if (sacrifice && loss <= 300 && playedScore >= 0) {
    kind = 'brilliant'
  } else if (onlySavingMove && (scored.length === 1 || second.score < -50 || best.score >= 250)) {
    kind = 'great'
  } else if (loss <= 10) {
    kind = 'best'
  } else if (loss <= 25) {
    kind = 'excellent'
  } else if (loss <= 50) {
    kind = 'good'
  } else if (loss <= 120) {
    kind = 'inaccuracy'
  } else if (loss <= 300) {
    kind = 'mistake'
  } else {
    kind = 'blunder'
  }
  const accuracy = kind === 'book' || kind === 'best' || kind === 'brilliant' || kind === 'great'
    ? 100
    : Math.max(0, Math.min(100, 100 * Math.exp(-loss / 260)))
  return {
    kind,
    badge: CLASS_BADGES[kind],
    loss: Math.round(loss),
    score: Math.round(Math.max(-1500, Math.min(1500, playedScore))),
    bestScore: Math.round(Math.max(-1500, Math.min(1500, best.score))),
    materialDelta,
    accuracy: Math.round(accuracy * 10) / 10,
    color: mover,
  }
}

export function classifyMove(state, move, ply = 0) {
  const legal = legalMoves(state)
  const realMove = legal.find((entry) => moveKey(entry) === moveKey(move)) || move
  const { scored, depthReached } = analyzePosition(state, 3, 340)
  const exact = new Map()
  for (const entry of [scored[0], scored[1], scored.find((item) => moveKey(item.move) === moveKey(realMove))]) {
    if (entry && !exact.has(moveKey(entry.move))) {
      exact.set(moveKey(entry.move), scoreMove(state, entry.move, 2, 250))
    }
  }
  for (const entry of scored) {
    if (exact.has(moveKey(entry.move))) entry.score = exact.get(moveKey(entry.move))
  }
  scored.sort((a, b) => b.score - a.score)
  return { ...classifyFromScores(state, realMove, scored, ply), depthReached }
}

export function summarizeClassifications(classifications) {
  const summary = {
    w: { counts: {}, accuracy: null, total: 0 },
    b: { counts: {}, accuracy: null, total: 0 },
  }
  for (const kind of MOVE_CLASSES) {
    summary.w.counts[kind] = 0
    summary.b.counts[kind] = 0
  }
  const accuracyTotals = { w: 0, b: 0 }
  for (const entry of classifications) {
    if (!entry) continue
    summary[entry.color].counts[entry.kind] += 1
    summary[entry.color].total += 1
    accuracyTotals[entry.color] += entry.accuracy
  }
  for (const color of ['w', 'b']) {
    if (summary[color].total > 0) {
      summary[color].accuracy = Math.round((accuracyTotals[color] / summary[color].total) * 10) / 10
    }
  }
  return summary
}
