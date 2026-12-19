export const FILES = 'abcdefgh'

const KNIGHT_JUMPS = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]
const KING_STEPS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]]
const ROOK_DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]]
const BISHOP_DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]]

export const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 }

const PST = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 25, 25, 10, 5, 5,
    0, 0, 0, 20, 20, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 10, 15, 15, 10, 0, -30,
    -30, 5, 15, 20, 20, 15, 5, -30,
    -30, 0, 15, 20, 20, 15, 0, -30,
    -30, 5, 10, 15, 15, 10, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50,
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 10, 10, 5, 0, -10,
    -10, 5, 5, 10, 10, 5, 5, -10,
    -10, 0, 10, 10, 10, 10, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 5, 0, 0, 0, 0, 5, -10,
    -20, -10, -10, -10, -10, -10, -10, -20,
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 5, 5, 0, 0, 0,
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20,
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20,
  ],
}

export function squareName(index) {
  return FILES[index % 8] + (8 - Math.floor(index / 8))
}

export function squareIndex(name) {
  return (8 - Number(name[1])) * 8 + FILES.indexOf(name[0])
}

export function pieceColor(piece) {
  if (!piece) return null
  return piece === piece.toUpperCase() ? 'w' : 'b'
}

export function initialState() {
  const backRank = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r']
  const board = new Array(64).fill(null)
  for (let file = 0; file < 8; file++) {
    board[file] = backRank[file]
    board[8 + file] = 'p'
    board[48 + file] = 'P'
    board[56 + file] = backRank[file].toUpperCase()
  }
  return {
    board,
    turn: 'w',
    castling: { K: true, Q: true, k: true, q: true },
    enPassant: null,
    halfmove: 0,
    fullmove: 1,
  }
}

export function stateFromFen(fen) {
  const [placement, turn, castlingText, enPassantText, halfmoveText, fullmoveText] = fen.trim().split(/\s+/)
  const board = new Array(64).fill(null)
  placement.split('/').forEach((rowText, row) => {
    let file = 0
    for (const ch of rowText) {
      if (/\d/.test(ch)) {
        file += Number(ch)
      } else {
        board[row * 8 + file] = ch
        file += 1
      }
    }
  })
  return {
    board,
    turn: turn || 'w',
    castling: {
      K: castlingText?.includes('K') || false,
      Q: castlingText?.includes('Q') || false,
      k: castlingText?.includes('k') || false,
      q: castlingText?.includes('q') || false,
    },
    enPassant: enPassantText && enPassantText !== '-' ? squareIndex(enPassantText) : null,
    halfmove: Number(halfmoveText || 0),
    fullmove: Number(fullmoveText || 1),
  }
}

function inside(row, file) {
  return row >= 0 && row < 8 && file >= 0 && file < 8
}

export function isSquareAttacked(board, target, byColor) {
  const row = Math.floor(target / 8)
  const file = target % 8
  const pawnRow = byColor === 'w' ? row + 1 : row - 1
  const pawnPiece = byColor === 'w' ? 'P' : 'p'
  for (const df of [-1, 1]) {
    if (inside(pawnRow, file + df) && board[pawnRow * 8 + file + df] === pawnPiece) return true
  }
  const knightPiece = byColor === 'w' ? 'N' : 'n'
  for (const [dr, df] of KNIGHT_JUMPS) {
    if (inside(row + dr, file + df) && board[(row + dr) * 8 + file + df] === knightPiece) return true
  }
  const kingPiece = byColor === 'w' ? 'K' : 'k'
  for (const [dr, df] of KING_STEPS) {
    if (inside(row + dr, file + df) && board[(row + dr) * 8 + file + df] === kingPiece) return true
  }
  const sliderGroups = [
    [ROOK_DIRS, byColor === 'w' ? ['R', 'Q'] : ['r', 'q']],
    [BISHOP_DIRS, byColor === 'w' ? ['B', 'Q'] : ['b', 'q']],
  ]
  for (const [dirs, attackers] of sliderGroups) {
    for (const [dr, df] of dirs) {
      let r = row + dr
      let f = file + df
      while (inside(r, f)) {
        const piece = board[r * 8 + f]
        if (piece) {
          if (attackers.includes(piece)) return true
          break
        }
        r += dr
        f += df
      }
    }
  }
  return false
}

export function findKing(board, color) {
  return board.indexOf(color === 'w' ? 'K' : 'k')
}

export function isInCheck(state, color) {
  return isSquareAttacked(state.board, findKing(state.board, color), color === 'w' ? 'b' : 'w')
}

function pseudoMoves(state, color) {
  const { board } = state
  const moves = []
  const enemy = color === 'w' ? 'b' : 'w'

  const pushMove = (from, to, extra = {}) => {
    moves.push({ from, to, piece: board[from], captured: board[to] || null, promotion: null, castle: null, enPassant: false, doublePush: false, ...extra })
  }

  for (let from = 0; from < 64; from++) {
    const piece = board[from]
    if (!piece || pieceColor(piece) !== color) continue
    const type = piece.toLowerCase()
    const row = Math.floor(from / 8)
    const file = from % 8

    if (type === 'p') {
      const dir = color === 'w' ? -1 : 1
      const startRow = color === 'w' ? 6 : 1
      const promoRow = color === 'w' ? 0 : 7
      const oneRow = row + dir
      if (inside(oneRow, file) && !board[oneRow * 8 + file]) {
        const to = oneRow * 8 + file
        if (oneRow === promoRow) {
          for (const promo of ['q', 'r', 'b', 'n']) pushMove(from, to, { promotion: promo })
        } else {
          pushMove(from, to)
          const twoRow = row + dir * 2
          if (row === startRow && !board[twoRow * 8 + file]) {
            pushMove(from, twoRow * 8 + file, { doublePush: true })
          }
        }
      }
      for (const df of [-1, 1]) {
        const captureRow = row + dir
        const captureFile = file + df
        if (!inside(captureRow, captureFile)) continue
        const to = captureRow * 8 + captureFile
        const target = board[to]
        if (target && pieceColor(target) === enemy) {
          if (captureRow === promoRow) {
            for (const promo of ['q', 'r', 'b', 'n']) pushMove(from, to, { promotion: promo })
          } else {
            pushMove(from, to)
          }
        } else if (!target && state.enPassant === to) {
          const victimSquare = row * 8 + captureFile
          if (board[victimSquare] === (enemy === 'w' ? 'P' : 'p')) {
            pushMove(from, to, { enPassant: true, captured: board[victimSquare] })
          }
        }
      }
    } else if (type === 'n' || type === 'k') {
      const jumps = type === 'n' ? KNIGHT_JUMPS : KING_STEPS
      for (const [dr, df] of jumps) {
        const r = row + dr
        const f = file + df
        if (!inside(r, f)) continue
        const target = board[r * 8 + f]
        if (!target || pieceColor(target) === enemy) pushMove(from, r * 8 + f)
      }
      if (type === 'k') addCastlingMoves(state, color, from, pushMove)
    } else {
      const dirs = type === 'r' ? ROOK_DIRS : type === 'b' ? BISHOP_DIRS : [...ROOK_DIRS, ...BISHOP_DIRS]
      for (const [dr, df] of dirs) {
        let r = row + dr
        let f = file + df
        while (inside(r, f)) {
          const target = board[r * 8 + f]
          if (!target) {
            pushMove(from, r * 8 + f)
          } else {
            if (pieceColor(target) === enemy) pushMove(from, r * 8 + f)
            break
          }
          r += dr
          f += df
        }
      }
    }
  }
  return moves
}

function addCastlingMoves(state, color, kingFrom, pushMove) {
  const homeRow = color === 'w' ? 7 : 0
  if (kingFrom !== homeRow * 8 + 4) return
  const enemy = color === 'w' ? 'b' : 'w'
  const rights = color === 'w' ? ['K', 'Q'] : ['k', 'q']
  const rookPiece = color === 'w' ? 'R' : 'r'
  const setups = [
    { right: rights[0], rookFile: 7, emptyFiles: [5, 6], kingPath: [4, 5, 6], kingTo: 6, label: 'K' },
    { right: rights[1], rookFile: 0, emptyFiles: [1, 2, 3], kingPath: [4, 3, 2], kingTo: 2, label: 'Q' },
  ]
  for (const setup of setups) {
    if (!state.castling[setup.right]) continue
    if (state.board[homeRow * 8 + setup.rookFile] !== rookPiece) continue
    if (setup.emptyFiles.some((f) => state.board[homeRow * 8 + f])) continue
    if (setup.kingPath.some((f) => isSquareAttacked(state.board, homeRow * 8 + f, enemy))) continue
    pushMove(kingFrom, homeRow * 8 + setup.kingTo, { castle: setup.label })
  }
}

export function applyMove(state, move) {
  const board = state.board.slice()
  const castling = { ...state.castling }
  const piece = board[move.from]
  const color = pieceColor(piece)
  const type = piece.toLowerCase()

  board[move.from] = null
  if (move.enPassant) {
    board[Math.floor(move.from / 8) * 8 + (move.to % 8)] = null
  }
  board[move.to] = move.promotion
    ? (color === 'w' ? move.promotion.toUpperCase() : move.promotion)
    : piece

  if (move.castle) {
    const row = Math.floor(move.from / 8)
    if (move.castle === 'K') {
      board[row * 8 + 5] = board[row * 8 + 7]
      board[row * 8 + 7] = null
    } else {
      board[row * 8 + 3] = board[row * 8 + 0]
      board[row * 8 + 0] = null
    }
  }

  if (type === 'k') {
    if (color === 'w') { castling.K = false; castling.Q = false }
    else { castling.k = false; castling.q = false }
  }
  const rookHomes = { 63: 'K', 56: 'Q', 7: 'k', 0: 'q' }
  if (rookHomes[move.from]) castling[rookHomes[move.from]] = false
  if (rookHomes[move.to]) castling[rookHomes[move.to]] = false

  return {
    board,
    turn: color === 'w' ? 'b' : 'w',
    castling,
    enPassant: move.doublePush ? (move.from + move.to) / 2 : null,
    halfmove: type === 'p' || move.captured ? 0 : state.halfmove + 1,
    fullmove: color === 'b' ? state.fullmove + 1 : state.fullmove,
  }
}

export function legalMoves(state, color = state.turn) {
  return pseudoMoves(state, color).filter((move) => {
    const next = applyMove({ ...state, turn: color }, move)
    return !isInCheck(next, color)
  })
}

function insufficientMaterial(board) {
  const rest = board
    .map((piece, index) => ({ piece, index }))
    .filter(({ piece }) => piece && piece.toLowerCase() !== 'k')
  if (rest.length === 0) return true
  if (rest.length === 1 && ['b', 'n'].includes(rest[0].piece.toLowerCase())) return true
  if (rest.length === 2 && rest.every(({ piece }) => piece.toLowerCase() === 'b')) {
    const squareColors = rest.map(({ index }) => (Math.floor(index / 8) + index % 8) % 2)
    if (squareColors[0] === squareColors[1]) return true
  }
  return false
}

export function positionKey(state) {
  const placement = state.board.map((piece) => piece || '.').join('')
  const rights = ['K', 'Q', 'k', 'q'].filter((right) => state.castling[right]).join('') || '-'
  const ep = state.enPassant === null ? '-' : squareName(state.enPassant)
  return `${placement} ${state.turn} ${rights} ${ep}`
}

export function hasMatingMaterial(board, color) {
  const own = board.filter((piece) => piece && pieceColor(piece) === color && piece.toLowerCase() !== 'k')
  if (own.some((piece) => ['p', 'r', 'q'].includes(piece.toLowerCase()))) return true
  const minors = own.filter((piece) => ['b', 'n'].includes(piece.toLowerCase()))
  if (minors.length >= 2) return true
  if (minors.length === 1) {
    const enemyHasPiece = board.some(
      (piece) => piece && pieceColor(piece) !== color && piece.toLowerCase() !== 'k',
    )
    return enemyHasPiece
  }
  return false
}

export function timeoutResult(state, flaggedColor) {
  const winnerColor = flaggedColor === 'w' ? 'b' : 'w'
  if (!hasMatingMaterial(state.board, winnerColor)) {
    return { over: true, result: 'draw', reason: 'timeout-vs-insufficient-material', check: false }
  }
  return {
    over: true,
    result: winnerColor === 'w' ? 'white' : 'black',
    reason: 'timeout',
    check: false,
  }
}

export function gameStatus(state, positionHistory = []) {
  const moves = legalMoves(state)
  const checked = isInCheck(state, state.turn)
  if (moves.length === 0) {
    if (checked) return { over: true, result: state.turn === 'w' ? 'black' : 'white', reason: 'checkmate', check: true }
    return { over: true, result: 'draw', reason: 'stalemate', check: false }
  }
  if (state.halfmove >= 100) return { over: true, result: 'draw', reason: 'fifty-move', check: checked }
  const key = positionKey(state)
  if (positionHistory.filter((past) => past === key).length >= 3) {
    return { over: true, result: 'draw', reason: 'threefold-repetition', check: checked }
  }
  if (insufficientMaterial(state.board)) return { over: true, result: 'draw', reason: 'insufficient-material', check: checked }
  return { over: false, result: null, reason: null, check: checked }
}

export function moveToSan(state, move) {
  if (move.castle === 'K') return finishSan(state, move, 'O-O')
  if (move.castle === 'Q') return finishSan(state, move, 'O-O-O')
  const type = move.piece.toLowerCase()
  let san = ''
  if (type === 'p') {
    if (move.captured) san += FILES[move.from % 8] + 'x'
    san += squareName(move.to)
    if (move.promotion) san += '=' + move.promotion.toUpperCase()
  } else {
    san += type.toUpperCase()
    const rivals = legalMoves(state).filter(
      (other) => other.piece === move.piece && other.to === move.to && other.from !== move.from,
    )
    if (rivals.length > 0) {
      const sameFile = rivals.some((other) => other.from % 8 === move.from % 8)
      const sameRank = rivals.some((other) => Math.floor(other.from / 8) === Math.floor(move.from / 8))
      if (!sameFile) san += FILES[move.from % 8]
      else if (!sameRank) san += 8 - Math.floor(move.from / 8)
      else san += squareName(move.from)
    }
    if (move.captured) san += 'x'
    san += squareName(move.to)
  }
  return finishSan(state, move, san)
}

function finishSan(state, move, san) {
  const next = applyMove(state, move)
  const status = gameStatus(next)
  if (status.reason === 'checkmate') return san + '#'
  if (status.check) return san + '+'
  return san
}

export function evaluate(state) {
  let score = 0
  for (let index = 0; index < 64; index++) {
    const piece = state.board[index]
    if (!piece) continue
    const type = piece.toLowerCase()
    const color = pieceColor(piece)
    const pstIndex = color === 'w' ? index : (7 - Math.floor(index / 8)) * 8 + (index % 8)
    const value = PIECE_VALUES[type] + PST[type][pstIndex]
    score += color === 'w' ? value : -value
  }
  return score
}

export const ELO_ANCHORS = [
  { elo: 400, maxDepth: 1, timeMs: 100, blunderChance: 0.5, blunderWindowCp: 420, blunderPool: 8 },
  { elo: 800, maxDepth: 2, timeMs: 220, blunderChance: 0.3, blunderWindowCp: 300, blunderPool: 6 },
  { elo: 1200, maxDepth: 3, timeMs: 480, blunderChance: 0.15, blunderWindowCp: 180, blunderPool: 4 },
  { elo: 1600, maxDepth: 4, timeMs: 850, blunderChance: 0.05, blunderWindowCp: 90, blunderPool: 3 },
  { elo: 2000, maxDepth: 5, timeMs: 1200, blunderChance: 0, blunderWindowCp: 0, blunderPool: 1 },
  { elo: 2400, maxDepth: 6, timeMs: 1300, blunderChance: 0, blunderWindowCp: 0, blunderPool: 1 },
  { elo: 2600, maxDepth: 6, timeMs: 1300, blunderChance: 0, blunderWindowCp: 0, blunderPool: 1 },
]

export function eloConfig(elo) {
  const target = Math.max(300, Math.min(2600, Number(elo) || 1200))
  const upper = ELO_ANCHORS.find((anchor) => anchor.elo >= target) || ELO_ANCHORS[ELO_ANCHORS.length - 1]
  const lower = [...ELO_ANCHORS].reverse().find((anchor) => anchor.elo <= target) || ELO_ANCHORS[0]
  if (upper.elo === lower.elo) return { ...upper }
  const ratio = (target - lower.elo) / (upper.elo - lower.elo)
  const mix = (key) => lower[key] + (upper[key] - lower[key]) * ratio
  return {
    elo: target,
    maxDepth: Math.max(1, Math.round(mix('maxDepth'))),
    timeMs: Math.round(mix('timeMs')),
    blunderChance: mix('blunderChance'),
    blunderWindowCp: Math.round(mix('blunderWindowCp')),
    blunderPool: Math.max(1, Math.round(mix('blunderPool'))),
  }
}

const MATE_SCORE = 100000

function moveOrderScore(move, context, ply) {
  let score = 0
  if (move.captured) {
    score += 100000 + PIECE_VALUES[move.captured.toLowerCase()] * 10 - PIECE_VALUES[move.piece.toLowerCase()] / 10
  }
  if (move.promotion) score += 90000 + PIECE_VALUES[move.promotion]
  if (context) {
    const killers = context.killers[ply] || []
    if (killers[0] === move.from * 64 + move.to) score += 80000
    else if (killers[1] === move.from * 64 + move.to) score += 70000
    score += Math.min(60000, context.history[move.from * 64 + move.to] || 0)
  }
  return score
}

function orderedMoves(state, context = null, ply = 0, capturesOnly = false) {
  let moves = legalMoves(state)
  if (capturesOnly) moves = moves.filter((move) => move.captured || move.promotion)
  return moves
    .map((move) => ({ move, order: moveOrderScore(move, context, ply) }))
    .sort((a, b) => b.order - a.order)
    .map(({ move }) => move)
}

function checkDeadline(context) {
  context.nodes += 1
  if ((context.nodes & 1023) === 0 && Date.now() >= context.deadline) {
    throw context.timeoutError
  }
}

function relativeEvaluate(state) {
  const score = evaluate(state)
  return state.turn === 'w' ? score : -score
}

function quiescence(state, alpha, beta, ply, context) {
  checkDeadline(context)
  const inCheck = isInCheck(state, state.turn)
  if (!inCheck) {
    const standPat = relativeEvaluate(state)
    if (standPat >= beta) return beta
    if (standPat > alpha) alpha = standPat
    if (ply >= 8) return alpha
  }
  const moves = orderedMoves(state, context, ply, !inCheck)
  if (moves.length === 0) {
    return inCheck ? -MATE_SCORE + ply : alpha
  }
  for (const move of moves) {
    const score = -quiescence(applyMove(state, move), -beta, -alpha, ply + 1, context)
    if (score >= beta) return beta
    if (score > alpha) alpha = score
  }
  return alpha
}

function negamax(state, depth, alpha, beta, ply, context) {
  checkDeadline(context)
  if (state.halfmove >= 100 || insufficientMaterial(state.board)) return 0
  if (depth === 0) return quiescence(state, alpha, beta, ply, context)
  const moves = orderedMoves(state, context, ply)
  if (moves.length === 0) {
    return isInCheck(state, state.turn) ? -MATE_SCORE + ply : 0
  }
  let best = -Infinity
  for (const move of moves) {
    const score = -negamax(applyMove(state, move), depth - 1, -beta, -alpha, ply + 1, context)
    if (score > best) best = score
    if (score > alpha) alpha = score
    if (alpha >= beta) {
      if (!move.captured) {
        const key = move.from * 64 + move.to
        const killers = context.killers[ply] || (context.killers[ply] = [])
        if (killers[0] !== key) {
          killers[1] = killers[0]
          killers[0] = key
        }
        context.history[key] = (context.history[key] || 0) + depth * depth
      }
      break
    }
  }
  return best
}

function searchRoot(state, depth, context, previousOrder = []) {
  const moves = orderedMoves(state, context, 0)
  const rank = new Map(previousOrder.map((key, index) => [key, index]))
  moves.sort((a, b) => {
    const aRank = rank.has(a.from * 64 + a.to) ? rank.get(a.from * 64 + a.to) : 999
    const bRank = rank.has(b.from * 64 + b.to) ? rank.get(b.from * 64 + b.to) : 999
    return aRank - bRank
  })
  const scored = []
  let alpha = -Infinity
  for (const move of moves) {
    let score
    if (depth === 1) {
      score = -quiescence(applyMove(state, move), -Infinity, Infinity, 1, context)
    } else if (alpha === -Infinity) {
      score = -negamax(applyMove(state, move), depth - 1, -Infinity, Infinity, 1, context)
    } else {
      score = -negamax(applyMove(state, move), depth - 1, -alpha - 1, -alpha, 1, context)
      if (score > alpha) {
        score = -negamax(applyMove(state, move), depth - 1, -Infinity, -alpha, 1, context)
      }
    }
    scored.push({ move, score })
    if (score > alpha) alpha = score
  }
  scored.sort((a, b) => b.score - a.score)
  return scored
}

export function findMoveForElo(state, elo = 1200, random = Math.random) {
  const startedAt = Date.now()
  const config = eloConfig(elo)
  const legal = legalMoves(state)
  if (legal.length === 0) return null
  if (legal.length === 1) {
    return { move: legal[0], score: 0, depthReached: 0, elapsedMs: Date.now() - startedAt, nodes: 1, elo: config.elo }
  }
  const context = {
    deadline: startedAt + config.timeMs,
    nodes: 0,
    killers: [],
    history: {},
    timeoutError: new Error('search-timeout'),
  }
  let scored = null
  let depthReached = 0
  for (let depth = 1; depth <= config.maxDepth; depth++) {
    if (depth > 1 && Date.now() - startedAt > config.timeMs * 0.45) break
    try {
      const order = scored ? scored.map(({ move }) => move.from * 64 + move.to) : []
      const nextScored = searchRoot(state, depth, context, order)
      scored = nextScored
      depthReached = depth
      if (scored[0].score > MATE_SCORE - 1000) break
    } catch (error) {
      if (error !== context.timeoutError) throw error
      break
    }
  }
  if (!scored) {
    scored = orderedMoves(state).map((move) => ({ move, score: 0 }))
    depthReached = 0
  }
  if (depthReached > 1 && scored.length > 1) {
    context.deadline = Math.max(context.deadline, startedAt + config.timeMs + 150)
    const candidates = scored.filter(({ score }) => scored[0].score - score <= 320).slice(0, 8)
    for (const candidate of candidates) {
      try {
        candidate.score = -negamax(
          applyMove(state, candidate.move), depthReached - 1, -Infinity, Infinity, 1, context,
        )
      } catch (error) {
        if (error !== context.timeoutError) throw error
        break
      }
    }
    scored.sort((a, b) => b.score - a.score)
  }
  let chosen = scored[0]
  if (state.fullmove <= 6 && scored[0].score < MATE_SCORE - 1000) {
    const nearBest = scored.filter(({ move, score }) => {
      if (scored[0].score - score > 15) return false
      const type = move.piece.toLowerCase()
      const toFile = move.to % 8
      if (type === 'n' || type === 'b') return true
      return type === 'p' && toFile >= 2 && toFile <= 5
    }).slice(0, 5)
    if (nearBest.length > 1) chosen = nearBest[Math.floor(random() * nearBest.length)]
  }
  const bestIsMate = scored[0].score > MATE_SCORE - 1000
  if (!bestIsMate && config.blunderChance > 0 && random() < config.blunderChance) {
    const pool = scored
      .filter(({ score }) => scored[0].score - score <= config.blunderWindowCp && score > -MATE_SCORE + 1000)
      .slice(0, config.blunderPool)
    const alternatives = pool.length > 1 ? pool.slice(1) : pool
    if (alternatives.length > 0) {
      const weights = alternatives.map((_, index) => alternatives.length - index)
      const total = weights.reduce((sum, weight) => sum + weight, 0)
      let ticket = random() * total
      for (let i = 0; i < alternatives.length; i++) {
        ticket -= weights[i]
        if (ticket <= 0) {
          chosen = alternatives[i]
          break
        }
      }
    }
  }
  return {
    move: chosen.move,
    score: chosen.score,
    bestScore: scored[0].score,
    depthReached,
    elapsedMs: Date.now() - startedAt,
    nodes: context.nodes,
    elo: config.elo,
  }
}

export function analyzePosition(state, maxDepth = 3, timeMs = 320) {
  const startedAt = Date.now()
  const legal = legalMoves(state)
  if (legal.length === 0) return { scored: [], depthReached: 0, elapsedMs: 0 }
  const context = {
    deadline: startedAt + timeMs,
    nodes: 0,
    killers: [],
    history: {},
    timeoutError: new Error('search-timeout'),
  }
  let scored = null
  let depthReached = 0
  for (let depth = 1; depth <= maxDepth; depth++) {
    if (depth > 1 && Date.now() - startedAt > timeMs * 0.5) break
    try {
      const order = scored ? scored.map(({ move }) => move.from * 64 + move.to) : []
      scored = searchRoot(state, depth, context, order)
      depthReached = depth
      if (scored[0].score > MATE_SCORE - 1000) break
    } catch (error) {
      if (error !== context.timeoutError) throw error
      break
    }
  }
  if (!scored) {
    scored = orderedMoves(state).map((move) => ({ move, score: relativeEvaluate(applyMove(state, move)) * -1 }))
    scored.sort((a, b) => b.score - a.score)
  }
  if (depthReached > 1 && scored.length > 1) {
    context.deadline = Math.max(context.deadline, startedAt + timeMs + 120)
    const candidates = scored.filter(({ score }) => scored[0].score - score <= 600).slice(0, 10)
    for (const candidate of candidates) {
      try {
        candidate.score = -negamax(
          applyMove(state, candidate.move), depthReached - 1, -Infinity, Infinity, 1, context,
        )
      } catch (error) {
        if (error !== context.timeoutError) throw error
        break
      }
    }
    scored.sort((a, b) => b.score - a.score)
  }
  return { scored, depthReached, elapsedMs: Date.now() - startedAt, nodes: context.nodes }
}

export function scoreMove(state, move, depth = 2, timeMs = 250) {
  const context = {
    deadline: Date.now() + timeMs,
    nodes: 0,
    killers: [],
    history: {},
    timeoutError: new Error('search-timeout'),
  }
  try {
    return -negamax(applyMove(state, move), depth, -Infinity, Infinity, 1, context)
  } catch (error) {
    if (error !== context.timeoutError) throw error
    return -relativeEvaluate(applyMove(state, move))
  }
}

export function findBestMove(state, difficulty = 'sedang') {
  const eloByDifficulty = { mudah: 400, sedang: 1200, sulit: 2000 }
  const elo = typeof difficulty === 'number' ? difficulty : eloByDifficulty[difficulty] || 1200
  const result = findMoveForElo(state, elo, () => 0.99)
  return result ? result.move : null
}
