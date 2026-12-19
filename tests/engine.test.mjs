import assert from 'node:assert/strict'
import {
  initialState, stateFromFen, legalMoves, applyMove, gameStatus,
  moveToSan, squareIndex, findBestMove, positionKey, timeoutResult,
} from '../src/chess/engine.js'

let passed = 0
function check(name, fn) {
  fn()
  passed += 1
  console.log(`ok - ${name}`)
}

function playUci(state, uci) {
  const from = squareIndex(uci.slice(0, 2))
  const to = squareIndex(uci.slice(2, 4))
  const promotion = uci[4] || null
  const move = legalMoves(state).find(
    (m) => m.from === from && m.to === to && (m.promotion || null) === promotion,
  )
  assert.ok(move, `langkah ${uci} harus legal`)
  const san = moveToSan(state, move)
  return { state: applyMove(state, move), move, san }
}

check('posisi awal punya 20 langkah legal', () => {
  assert.equal(legalMoves(initialState()).length, 20)
})

check("fool's mate terdeteksi skakmat untuk hitam", () => {
  let s = initialState()
  const sans = []
  for (const uci of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) {
    const played = playUci(s, uci)
    s = played.state
    sans.push(played.san)
  }
  assert.deepEqual(sans, ['f3', 'e5', 'g4', 'Qh4#'])
  const status = gameStatus(s)
  assert.equal(status.over, true)
  assert.equal(status.reason, 'checkmate')
  assert.equal(status.result, 'black')
})

check('rokade kingside dan queenside legal saat jalan kosong', () => {
  const s = stateFromFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
  const castles = legalMoves(s).filter((m) => m.castle).map((m) => m.castle).sort()
  assert.deepEqual(castles, ['K', 'Q'])
  const after = playUci(s, 'e1g1')
  assert.equal(after.san, 'O-O')
  assert.equal(after.state.board[squareIndex('f1')], 'R')
  assert.equal(after.state.board[squareIndex('g1')], 'K')
})

check('rokade tidak boleh melewati petak yang diserang', () => {
  const s = stateFromFen('5r2/8/8/8/8/8/8/4K2R w K - 0 1')
  assert.equal(legalMoves(s).some((m) => m.castle === 'K'), false)
})

check('rokade tidak boleh saat raja sedang skak', () => {
  const s = stateFromFen('4r3/8/8/8/8/8/8/4K2R w K - 0 1')
  assert.equal(legalMoves(s).some((m) => m.castle === 'K'), false)
})

check('en passant legal dan pion lawan ikut hilang', () => {
  let s = initialState()
  for (const uci of ['e2e4', 'a7a6', 'e4e5', 'd7d5']) s = playUci(s, uci).state
  const played = playUci(s, 'e5d6')
  assert.equal(played.move.enPassant, true)
  assert.equal(played.san, 'exd6')
  assert.equal(played.state.board[squareIndex('d5')], null)
  assert.equal(played.state.board[squareIndex('d6')], 'P')
})

check('en passant yang membuka skak ke raja sendiri itu ilegal', () => {
  const s = stateFromFen('8/8/8/KPp4r/8/8/8/7k w - c6 0 1')
  const from = squareIndex('b5')
  const to = squareIndex('c6')
  assert.equal(legalMoves(s).some((m) => m.from === from && m.to === to), false)
})

check('promosi pion menawarkan 4 pilihan dan SAN benar', () => {
  const s = stateFromFen('8/P7/8/8/8/8/k6K/8 w - - 0 1')
  const promos = legalMoves(s).filter((m) => m.promotion).map((m) => m.promotion).sort()
  assert.deepEqual(promos, ['b', 'n', 'q', 'r'])
  const played = playUci(s, 'a7a8q')
  assert.equal(played.san, 'a8=Q+')
  assert.equal(played.state.board[squareIndex('a8')], 'Q')
})

check('stalemate terdeteksi remis', () => {
  const s = stateFromFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')
  const status = gameStatus(s)
  assert.equal(status.over, true)
  assert.equal(status.reason, 'stalemate')
  assert.equal(status.result, 'draw')
})

check('tidak boleh meninggalkan raja dalam skak (pin)', () => {
  const s = stateFromFen('4r3/8/8/8/8/8/4N3/4K2k w - - 0 1')
  const knightFrom = squareIndex('e2')
  assert.equal(legalMoves(s).some((m) => m.from === knightFrom), false)
})

check('SAN langkah kuda dan tangkapan pion', () => {
  let s = initialState()
  assert.equal(playUci(s, 'g1f3').san, 'Nf3')
  for (const uci of ['e2e4', 'd7d5']) s = playUci(s, uci).state
  assert.equal(playUci(s, 'e4d5').san, 'exd5')
})

check('AI menemukan skakmat dalam satu langkah', () => {
  const s = stateFromFen('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1')
  const move = findBestMove(s, 'sulit')
  const after = applyMove(s, move)
  assert.equal(gameStatus(after).reason, 'checkmate')
})

check('AI mengambil menteri gratis', () => {
  const s = stateFromFen('4k3/8/8/3q4/4P3/8/8/4K3 w - - 0 1')
  const move = findBestMove(s, 'sulit')
  assert.equal(move.to, squareIndex('d5'))
  assert.equal(move.captured, 'q')
})

check('pion langkah pertama boleh 2 petak, setelah itu tidak', () => {
  let s = initialState()
  s = playUci(s, 'e2e4').state
  s = playUci(s, 'a7a6').state
  const from = squareIndex('e4')
  const targets = legalMoves(s).filter((m) => m.from === from).map((m) => m.to)
  assert.deepEqual(targets, [squareIndex('e5')])
})

check('en passant hanya tepat setelah pion lawan maju 2 petak', () => {
  let s = initialState()
  for (const uci of ['e2e4', 'a7a6', 'e4e5', 'd7d5', 'g1f3', 'a6a5']) s = playUci(s, uci).state
  const from = squareIndex('e5')
  const to = squareIndex('d6')
  assert.equal(legalMoves(s).some((m) => m.from === from && m.to === to), false)
})

check('rokade hilang setelah raja atau benteng pernah gerak', () => {
  let s = stateFromFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
  s = playUci(s, 'h1h2').state
  s = playUci(s, 'a8a7').state
  assert.equal(s.castling.K, false)
  assert.equal(s.castling.q, false)
  assert.equal(legalMoves(s).some((m) => m.castle === 'K'), false)
  assert.equal(legalMoves(s).some((m) => m.castle === 'Q'), true)
  let t = stateFromFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
  t = playUci(t, 'e1e2').state
  t = playUci(t, 'e8e7').state
  assert.equal(legalMoves(t).some((m) => m.castle), false)
})

check('rokade petak akhir diserang itu ilegal, queenside SAN O-O-O', () => {
  const attacked = stateFromFen('6r1/8/8/8/8/8/8/4K2R w K - 0 1')
  assert.equal(legalMoves(attacked).some((m) => m.castle === 'K'), false)
  const blocked = stateFromFen('8/8/8/8/8/8/8/RN2K3 w Q - 0 1')
  assert.equal(legalMoves(blocked).some((m) => m.castle === 'Q'), false)
  const open = stateFromFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')
  assert.equal(playUci(open, 'e1c1').san, 'O-O-O')
})

check('promosi sambil menangkap, SAN lengkap', () => {
  const s = stateFromFen('1r6/P7/8/8/8/8/k6K/8 w - - 0 1')
  const played = playUci(s, 'a7b8n')
  assert.equal(played.san, 'axb8=N')
  assert.equal(played.state.board[squareIndex('b8')], 'N')
})

check('skak wajib dibalas, langkah lain ilegal', () => {
  const s = stateFromFen('4r3/8/8/8/8/8/8/4K2R w - - 0 1')
  const moves = legalMoves(s)
  assert.ok(moves.length > 0)
  assert.equal(moves.some((m) => m.from === squareIndex('h1')), false)
})

check('remis aturan 50 langkah', () => {
  const s = stateFromFen('8/8/8/8/8/8/4k3/4K2R w - - 100 60')
  const status = gameStatus(s)
  assert.equal(status.over, true)
  assert.equal(status.reason, 'fifty-move')
  assert.equal(status.result, 'draw')
})

check('remis pengulangan posisi 3x', () => {
  let s = initialState()
  const history = [positionKey(s)]
  for (const uci of ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8']) {
    s = playUci(s, uci).state
    history.push(positionKey(s))
  }
  const status = gameStatus(s, history)
  assert.equal(status.over, true)
  assert.equal(status.reason, 'threefold-repetition')
  assert.equal(status.result, 'draw')
})

check('remis material tidak cukup K vs K dan K+minor vs K', () => {
  for (const fen of ['8/8/8/8/8/8/4k3/4K3 w - - 0 1', '8/8/8/8/8/8/4k3/3BK3 w - - 0 1', '8/8/8/8/8/8/4k3/3NK3 b - - 0 1']) {
    const status = gameStatus(stateFromFen(fen))
    assert.equal(status.reason, 'insufficient-material', fen)
    assert.equal(status.result, 'draw')
  }
})

check('waktu habis vs material tidak cukup = remis, selain itu kalah', () => {
  const bareKing = stateFromFen('8/8/8/8/8/8/4k3/4K3 w - - 0 1')
  assert.equal(timeoutResult(bareKing, 'w').result, 'draw')
  const minorOnly = stateFromFen('8/8/8/8/8/8/4k3/3BK3 b - - 0 1')
  assert.equal(timeoutResult(minorOnly, 'b').result, 'draw')
  const hasRook = stateFromFen('8/8/8/8/8/8/4k3/4K2R b - - 0 1')
  const flagged = timeoutResult(hasRook, 'b')
  assert.equal(flagged.result, 'white')
  assert.equal(flagged.reason, 'timeout')
})

check('SAN disambiguasi kuda Nbd7 dan benteng R1e2', () => {
  const knights = stateFromFen('1n2k3/8/5n2/8/8/8/8/4K3 b - - 0 1')
  assert.equal(playUci(knights, 'b8d7').san, 'Nbd7')
  const rooks = stateFromFen('4k3/8/8/8/8/4R3/8/4R1K1 w - - 0 1')
  assert.equal(playUci(rooks, 'e1e2').san, 'R1e2+')
})

check('semua bidak gerak dan tangkap sesuai aturan', () => {
  const s = stateFromFen('4k3/8/8/3p4/4P3/8/8/4K3 w - - 0 1')
  assert.equal(playUci(s, 'e4d5').san, 'exd5')
  const queen = stateFromFen('4k3/8/8/8/8/8/8/3QK3 w - - 0 1')
  const queenTargets = legalMoves(queen).filter((m) => m.from === squareIndex('d1')).length
  assert.equal(queenTargets, 17)
  const bishop = stateFromFen('4k3/8/8/8/8/8/8/2B1K3 w - - 0 1')
  assert.equal(legalMoves(bishop).filter((m) => m.from === squareIndex('c1')).length, 7)
})

console.log(`\n${passed} tes lolos semua.`)
