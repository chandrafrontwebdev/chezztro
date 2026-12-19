import { useEffect, useMemo, useRef, useState } from 'react'
import {
  initialState, legalMoves, applyMove, gameStatus, moveToSan, findBestMove,
  pieceColor, findKing, isInCheck, evaluate, positionKey, timeoutResult, FILES,
} from './chess/engine.js'
import { playSound, setMuted } from './sound.js'
import { TEXT, startingLang } from './i18n.js'
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, googleProvider, db } from './firebase.js'

const GLYPHS = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
const POINT_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const START_COUNT = { p: 8, n: 2, b: 2, r: 2, q: 1 }
const LEVEL_RATING = { mudah: 600, sedang: 1100, sulit: 1600 }

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? { ...fallback, ...JSON.parse(raw) } : fallback
  } catch {
    return fallback
  }
}

function jakartaDate(offsetDays = 0) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date())
  const get = (type) => Number(parts.find((part) => part.type === type).value)
  const date = new Date(Date.UTC(get('year'), get('month') - 1, get('day') + offsetDays))
  return date.toISOString().slice(0, 10)
}

function shortName(name) {
  if (!name) return ''
  const trimmed = name.trim()
  return trimmed.length > 18 ? `${trimmed.slice(0, 17)}…` : trimmed
}

function formatClock(ms) {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  if (ms < 20000 && ms > 0) {
    const tenths = Math.floor((ms % 1000) / 100)
    return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths}`
  }
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

function capturedInfo(board) {
  const missing = { w: [], b: [] }
  for (const color of ['w', 'b']) {
    for (const type of ['q', 'r', 'b', 'n', 'p']) {
      const onBoard = board.filter(
        (piece) => piece && pieceColor(piece) === color && piece.toLowerCase() === type,
      ).length
      const gone = Math.max(0, START_COUNT[type] - onBoard)
      for (let i = 0; i < gone; i++) missing[color].push(type)
    }
  }
  const points = (list) => list.reduce((sum, type) => sum + POINT_VALUE[type], 0)
  return {
    byWhite: missing.b,
    byBlack: missing.w,
    diff: points(missing.b) - points(missing.w),
  }
}

export default function App() {
  const [lang, setLang] = useState(startingLang)
  const t = TEXT[lang]
  const [setup, setSetup] = useState({ mode: 'ai', difficulty: 'sedang', humanColor: 'w', minutes: 0, increment: 0 })
  const [config, setConfig] = useState(setup)
  const [positions, setPositions] = useState([initialState()])
  const [sans, setSans] = useState([])
  const [movesPlayed, setMovesPlayed] = useState([])
  const [orientation, setOrientation] = useState('w')
  const [selected, setSelected] = useState(null)
  const [drag, setDrag] = useState(null)
  const [promotionPick, setPromotionPick] = useState(null)
  const [result, setResult] = useState(null)
  const [viewIndex, setViewIndex] = useState(null)
  const [clocks, setClocks] = useState({ w: 0, b: 0 })
  const [confirmResign, setConfirmResign] = useState(false)
  const [drawOfferFrom, setDrawOfferFrom] = useState(null)
  const [notice, setNotice] = useState('')
  const [pgnCopied, setPgnCopied] = useState(false)
  const [slide, setSlide] = useState(null)
  const [startedAt, setStartedAt] = useState(Date.now())
  const [endedAt, setEndedAt] = useState(null)
  const [settings, setSettings] = useState(() => loadJson('chezztro-settings', {
    coords: true, hints: true, sound: true, boardTheme: 'krem-pink',
  }))
  const [stats, setStats] = useState(() => loadJson('chezztro-stats', {
    mudah: { w: 0, l: 0, d: 0 }, sedang: { w: 0, l: 0, d: 0 }, sulit: { w: 0, l: 0, d: 0 },
  }))
  const [screen, setScreen] = useState(() => (
    new URLSearchParams(window.location.search).get('play') === 'guest' ? 'game' : 'landing'
  ))
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [authNotice, setAuthNotice] = useState('')

  const boardRef = useRef(null)
  const historyRef = useRef(null)
  const statsCountedRef = useRef(false)
  const dragMovedRef = useRef(false)

  const liveState = positions[positions.length - 1]
  const shownIndex = viewIndex === null ? positions.length - 1 : viewIndex
  const shownState = positions[shownIndex]
  const reviewing = viewIndex !== null && viewIndex !== positions.length - 1
  const status = useMemo(
    () => gameStatus(liveState, positions.map(positionKey)),
    [liveState, positions],
  )
  const gameOver = Boolean(result)
  const aiTurn = config.mode === 'ai' && liveState.turn !== config.humanColor && !gameOver
  const humanTurn = !gameOver && !reviewing && (config.mode === '2p' || liveState.turn === config.humanColor)
  const legalNow = useMemo(() => (gameOver ? [] : legalMoves(liveState)), [liveState, gameOver])
  const targetsFromSelected = selected === null ? [] : legalNow.filter((move) => move.from === selected)
  const lastMove = shownIndex > 0 ? movesPlayed[shownIndex - 1] : null
  const captured = useMemo(() => capturedInfo(shownState.board), [shownState])
  const evalCp = useMemo(() => evaluate(shownState), [shownState])
  const whiteShare = 50 + 50 * (2 / (1 + Math.exp(-0.004 * Math.max(-1500, Math.min(1500, evalCp)))) - 1)
  const checkedKing = isInCheck(shownState, shownState.turn) ? findKing(shownState.board, shownState.turn) : null

  useEffect(() => {
    try { localStorage.setItem('chezztro-lang', lang) } catch {}
    document.documentElement.lang = lang === 'en' ? 'en' : 'id'
  }, [lang])

  useEffect(() => {
    localStorage.setItem('chezztro-settings', JSON.stringify(settings))
    setMuted(!settings.sound)
  }, [settings])

  const googleName = user?.displayName || ''
  const googleAvatar = user?.photoURL || ''

  useEffect(() => onAuthStateChanged(auth, (nextUser) => {
    setUser(nextUser)
  }), [])

  useEffect(() => {
    if (!user) {
      setProfile(null)
      return undefined
    }
    let alive = true
    getDoc(doc(db, 'profiles', user.uid))
      .then(async (snapshot) => {
        if (!alive) return
        if (snapshot.exists()) {
          setProfile(snapshot.data())
          return
        }
        const fresh = {
          displayName: googleName || null,
          photoURL: googleAvatar || null,
          currentStreak: 0,
          longestStreak: 0,
          lastPlayedDate: null,
          wins: 0,
          draws: 0,
          losses: 0,
          updatedAt: serverTimestamp(),
        }
        await setDoc(doc(db, 'profiles', user.uid), fresh)
        if (alive) setProfile({ ...fresh, updatedAt: null })
      })
      .catch(() => {
        if (alive) setAuthNotice('streak-failed')
      })
    return () => { alive = false }
  }, [user?.uid])

  async function signInWithGoogle() {
    setAuthNotice('')
    try {
      await signInWithPopup(auth, googleProvider)
    } catch (error) {
      if (error?.code === 'auth/popup-closed-by-user' || error?.code === 'auth/cancelled-popup-request') {
        setAuthNotice('login-cancelled')
      } else {
        setAuthNotice('login-failed')
      }
    }
  }

  async function signOut() {
    try {
      await firebaseSignOut(auth)
    } catch {
      setAuthNotice('login-failed')
    }
    setUser(null)
    setProfile(null)
  }

  async function recordOnlineResult(outcome) {
    if (!user) return
    try {
      const profileRef = doc(db, 'profiles', user.uid)
      const snapshot = await getDoc(profileRef)
      const existing = snapshot.exists() ? snapshot.data() : null
      const today = jakartaDate()
      const yesterday = jakartaDate(-1)
      const lastPlayed = existing?.lastPlayedDate ?? null
      const currentStreak = lastPlayed === today
        ? (existing?.currentStreak ?? 1)
        : lastPlayed === yesterday
          ? (existing?.currentStreak ?? 0) + 1
          : 1
      const next = {
        displayName: googleName || existing?.displayName || null,
        photoURL: googleAvatar || existing?.photoURL || null,
        currentStreak,
        longestStreak: Math.max(existing?.longestStreak ?? 0, currentStreak),
        lastPlayedDate: today,
        wins: (existing?.wins ?? 0) + (outcome === 'win' ? 1 : 0),
        draws: (existing?.draws ?? 0) + (outcome === 'draw' ? 1 : 0),
        losses: (existing?.losses ?? 0) + (outcome === 'loss' ? 1 : 0),
        updatedAt: serverTimestamp(),
      }
      await setDoc(profileRef, next, { merge: true })
      setProfile({ ...next, updatedAt: null })
      setAuthNotice(`streak-saved:${currentStreak}`)
    } catch {
      setAuthNotice('streak-failed')
    }
  }

  useEffect(() => {
    if (historyRef.current) historyRef.current.scrollTop = historyRef.current.scrollHeight
  }, [sans.length])

  function finishGame(finalResult, reason) {
    if (result) return
    setResult({ winner: finalResult, reason })
    setEndedAt(Date.now())
    setSelected(null)
    setDrag(null)
    setDrawOfferFrom(null)
    if (config.mode === 'ai' && !statsCountedRef.current) {
      statsCountedRef.current = true
      const humanWon = (finalResult === 'white') === (config.humanColor === 'w') && finalResult !== 'draw'
      const key = finalResult === 'draw' ? 'd' : humanWon ? 'w' : 'l'
      setStats((prev) => {
        const next = { ...prev, [config.difficulty]: { ...prev[config.difficulty], [key]: prev[config.difficulty][key] + 1 } }
        localStorage.setItem('chezztro-stats', JSON.stringify(next))
        return next
      })
      recordOnlineResult(finalResult === 'draw' ? 'draw' : humanWon ? 'win' : 'loss')
      if (finalResult === 'draw') playSound.check()
      else if (humanWon) playSound.win()
      else playSound.lose()
    } else if (finalResult !== 'draw') {
      playSound.win()
    }
  }

  function commitMove(move, fromDrag = false) {
    const san = moveToSan(liveState, move)
    const next = applyMove(liveState, move)
    const nextPositions = [...positions, next]
    const nextStatus = gameStatus(next, nextPositions.map(positionKey))
    setPositions(nextPositions)
    setSans([...sans, san])
    setMovesPlayed([...movesPlayed, move])
    setSelected(null)
    setDrag(null)
    setPromotionPick(null)
    setDrawOfferFrom(null)
    setNotice('')
    if (config.minutes > 0) {
      setClocks((prev) => ({ ...prev, [liveState.turn]: prev[liveState.turn] + config.increment * 1000 }))
    }
    if (!fromDrag) {
      setSlide({ piece: next.board[move.to], from: move.from, to: move.to, key: Date.now() })
      setTimeout(() => setSlide(null), 300)
    }
    if (nextStatus.over) {
      finishGame(nextStatus.result, nextStatus.reason)
    } else if (nextStatus.check) {
      playSound.check()
    } else if (move.castle) {
      playSound.castle()
    } else if (move.captured) {
      playSound.capture()
    } else {
      playSound.move()
    }
  }

  useEffect(() => {
    if (!aiTurn || reviewing) return undefined
    const timer = setTimeout(() => {
      const move = findBestMove(liveState, config.difficulty)
      if (move) commitMove(move)
    }, 450)
    return () => clearTimeout(timer)
  })

  useEffect(() => {
    if (config.minutes === 0 || gameOver || sans.length === 0) return undefined
    const ticker = setInterval(() => {
      setClocks((prev) => {
        const turn = liveState.turn
        const remaining = prev[turn] - 100
        if (remaining <= 0) {
          clearInterval(ticker)
          const flagged = timeoutResult(liveState, turn)
          setTimeout(() => finishGame(flagged.result, flagged.reason), 0)
          return { ...prev, [turn]: 0 }
        }
        return { ...prev, [turn]: remaining }
      })
    }, 100)
    return () => clearInterval(ticker)
  })

  function newGame(nextSetup = setup) {
    setConfig(nextSetup)
    setPositions([initialState()])
    setSans([])
    setMovesPlayed([])
    setOrientation(nextSetup.mode === 'ai' ? nextSetup.humanColor : 'w')
    setSelected(null)
    setDrag(null)
    setPromotionPick(null)
    setResult(null)
    setViewIndex(null)
    setConfirmResign(false)
    setDrawOfferFrom(null)
    setNotice('')
    setPgnCopied(false)
    setSlide(null)
    setStartedAt(Date.now())
    setEndedAt(null)
    statsCountedRef.current = false
    setClocks({ w: nextSetup.minutes * 60000, b: nextSetup.minutes * 60000 })
  }

  function undo() {
    if (sans.length === 0) return
    let steps = config.mode === 'ai' ? 2 : 1
    if (config.mode === 'ai' && liveState.turn !== config.humanColor) steps = 1
    steps = Math.min(steps, sans.length)
    setPositions(positions.slice(0, positions.length - steps))
    setSans(sans.slice(0, sans.length - steps))
    setMovesPlayed(movesPlayed.slice(0, movesPlayed.length - steps))
    setResult(null)
    setEndedAt(null)
    setViewIndex(null)
    setSelected(null)
    setDrawOfferFrom(null)
    if (statsCountedRef.current && config.mode === 'ai') statsCountedRef.current = false
    playSound.select()
  }

  function tryMove(from, to, fromDrag = false) {
    const candidates = legalNow.filter((move) => move.from === from && move.to === to)
    if (candidates.length === 0) return false
    if (candidates[0].promotion) {
      setPromotionPick({ from, to })
      return true
    }
    commitMove(candidates[0], fromDrag)
    return true
  }

  function squareFromPointer(event) {
    const rect = boardRef.current.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null
    const displayFile = Math.floor((x / rect.width) * 8)
    const displayRow = Math.floor((y / rect.height) * 8)
    const file = orientation === 'w' ? displayFile : 7 - displayFile
    const row = orientation === 'w' ? displayRow : 7 - displayRow
    return row * 8 + file
  }

  function onPointerDown(event) {
    if (!humanTurn || promotionPick) return
    const square = squareFromPointer(event)
    if (square === null) return
    if (selected !== null && targetsFromSelected.some((move) => move.to === square)) {
      tryMove(selected, square)
      return
    }
    const piece = liveState.board[square]
    if (piece && pieceColor(piece) === liveState.turn) {
      setSelected(square)
      dragMovedRef.current = false
      setDrag({ from: square, piece, x: event.clientX, y: event.clientY })
      playSound.select()
    } else {
      setSelected(null)
    }
  }

  function onPointerMove(event) {
    if (!drag) return
    if (Math.abs(event.clientX - drag.x) + Math.abs(event.clientY - drag.y) > 6) {
      dragMovedRef.current = true
    }
    setDrag({ ...drag, x: event.clientX, y: event.clientY })
  }

  function onPointerUp(event) {
    if (!drag) return
    const square = squareFromPointer(event)
    const wasDrag = dragMovedRef.current
    const from = drag.from
    setDrag(null)
    if (wasDrag && square !== null && square !== from) {
      if (!tryMove(from, square, true)) setSelected(from)
    }
  }

  function resign() {
    const loser = config.mode === 'ai' ? config.humanColor : liveState.turn
    setConfirmResign(false)
    finishGame(loser === 'w' ? 'black' : 'white', 'resign')
  }

  function offerDraw() {
    if (gameOver) return
    if (config.mode === 'ai') {
      const aiScore = config.humanColor === 'w' ? -evalCp : evalCp
      if (aiScore <= 60) {
        finishGame('draw', 'agreement')
      } else {
        setNotice('declined')
        playSound.check()
      }
    } else {
      setDrawOfferFrom(liveState.turn)
      setNotice('')
    }
  }

  function playerName(color) {
    if (config.mode === '2p') return color === 'w' ? t.player1 : t.player2
    if (color === config.humanColor) return shortName(googleName) || t.you
    return `CHEZZY · ${t.level[config.difficulty]}`
  }

  function pgnName(color) {
    if (config.mode === '2p') return color === 'w' ? 'Player 1' : 'Player 2'
    if (color === config.humanColor) return 'Muhammad'
    return `CHEZZY (${TEXT.en.level[config.difficulty]})`
  }

  function playerRating(color) {
    if (config.mode === 'ai' && color !== config.humanColor) return LEVEL_RATING[config.difficulty]
    return null
  }

  function buildPgn() {
    const resultText = !result ? '*' : result.winner === 'draw' ? '1/2-1/2' : result.winner === 'white' ? '1-0' : '0-1'
    const today = new Date()
    const dateText = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`
    const lines = [
      '[Event "Chezztro"]',
      '[Site "chezztro"]',
      `[Date "${dateText}"]`,
      `[White "${pgnName('w')}"]`,
      `[Black "${pgnName('b')}"]`,
      `[Result "${resultText}"]`,
      '',
    ]
    const chunks = []
    for (let i = 0; i < sans.length; i += 2) {
      chunks.push(`${i / 2 + 1}. ${sans[i]}${sans[i + 1] ? ' ' + sans[i + 1] : ''}`)
    }
    lines.push(chunks.join(' ') + (chunks.length ? ' ' : '') + resultText)
    return lines.join('\n')
  }

  async function copyPgn() {
    const pgn = buildPgn()
    try {
      await navigator.clipboard.writeText(pgn)
    } catch {
      const area = document.createElement('textarea')
      area.value = pgn
      document.body.appendChild(area)
      area.select()
      document.execCommand('copy')
      area.remove()
    }
    setPgnCopied(true)
    setTimeout(() => setPgnCopied(false), 2000)
  }

  const displaySquares = []
  for (let displayRow = 0; displayRow < 8; displayRow++) {
    for (let displayFile = 0; displayFile < 8; displayFile++) {
      const row = orientation === 'w' ? displayRow : 7 - displayRow
      const file = orientation === 'w' ? displayFile : 7 - displayFile
      displaySquares.push({ index: row * 8 + file, row, file, displayRow, displayFile })
    }
  }

  const dragTarget = drag ? (() => {
    const rect = boardRef.current?.getBoundingClientRect()
    if (!rect) return null
    const x = drag.x - rect.left
    const y = drag.y - rect.top
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null
    const displayFile = Math.floor((x / rect.width) * 8)
    const displayRow = Math.floor((y / rect.height) * 8)
    const file = orientation === 'w' ? displayFile : 7 - displayFile
    const row = orientation === 'w' ? displayRow : 7 - displayRow
    return row * 8 + file
  })() : null

  const topColor = orientation === 'w' ? 'b' : 'w'
  const bottomColor = orientation
  const durationSeconds = Math.max(0, Math.round(((endedAt || Date.now()) - startedAt) / 1000))
  const turnColorName = liveState.turn === 'w' ? t.white : t.black
  const turnText = gameOver
    ? result.winner === 'draw' ? t.draw : result.winner === 'white' ? t.whiteWins : t.blackWins
    : aiTurn
      ? t.chezzyThinking
      : status.check
        ? t.inCheck(turnColorName)
        : t.turnOf(turnColorName)

  function renderPlayerPanel(color) {
    const capturedList = color === 'w' ? captured.byWhite : captured.byBlack
    const advantage = color === 'w' ? captured.diff : -captured.diff
    const active = !gameOver && liveState.turn === color
    return (
      <div className={`player-panel ${active ? 'active-turn' : ''}`}>
        {config.mode === 'ai' && color !== config.humanColor
          ? <img className="avatar avatar-chezzy" src="/chezzy.svg" alt="CHEZZY" />
          : config.mode === 'ai' && color === config.humanColor && googleAvatar
            ? <img className="avatar avatar-google" src={googleAvatar} alt={shortName(googleName)} referrerPolicy="no-referrer" />
            : <div className={`avatar avatar-${color}`}>{playerName(color).charAt(0)}</div>}
        <div className="player-meta">
          <div className="player-name">
            {playerName(color)}
            {playerRating(color) && <span className="rating">({playerRating(color)})</span>}
            {active && <span className="turn-dot" />}
          </div>
          <div className="captured-row">
            {capturedList.map((type, i) => (
              <span key={i} className={`captured-piece captured-${color === 'w' ? 'b' : 'w'}`}>{GLYPHS[type]}</span>
            ))}
            {advantage > 0 && <span className="material-plus">+{advantage}</span>}
          </div>
        </div>
        {config.minutes > 0 && (
          <div className={`clock ${active ? 'clock-running' : ''} ${clocks[color] < 20000 ? 'clock-low' : ''}`}>
            {formatClock(clocks[color])}
          </div>
        )}
      </div>
    )
  }

  const langToggle = (
    <div className="lang-toggle" role="group" aria-label="Language / Bahasa">
      <button type="button" className={lang === 'id' ? 'lang-active' : ''} onClick={() => setLang('id')}>ID</button>
      <button type="button" className={lang === 'en' ? 'lang-active' : ''} onClick={() => setLang('en')}>EN</button>
    </div>
  )

  const accountChip = user ? (
    <div className="account-chip">
      {googleAvatar && (
        <img className="account-avatar" src={googleAvatar} alt={shortName(googleName)} referrerPolicy="no-referrer" />
      )}
      <span className="account-name">{shortName(googleName)}</span>
      <span className="streak-pill" title={t.streakLabel(profile?.currentStreak ?? 0)}>
        🔥 {profile?.currentStreak ?? 0}
      </span>
      <button type="button" className="account-signout" onClick={signOut}>{t.signOut}</button>
    </div>
  ) : null

  const authNoticeBar = authNotice ? (
    <div className="auth-notice" role="status">
      {authNotice === 'login-cancelled'
        ? t.loginCancelled
        : authNotice === 'login-failed'
          ? t.loginFailed
          : authNotice === 'streak-failed'
            ? t.streakSaveFailed
            : authNotice.startsWith('streak-saved:')
              ? t.streakSaved(Number(authNotice.split(':')[1]))
              : authNotice}
    </div>
  ) : null

  if (screen === 'landing') {
    return (
      <div className="page landing">
        <div className="landing-tools">{langToggle}</div>
        <div className="landing-hero">
          <div className="landing-copy">
            <h1>CHEZ<span>ZTRO</span></h1>
            <p className="landing-tagline">{t.landingTagline}</p>
            <div className="landing-cta">
              {user ? (
                <>
                  {accountChip}
                  <button type="button" className="btn landing-play" onClick={() => setScreen('game')}>
                    ▶ {t.play}
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className="btn landing-signin" onClick={signInWithGoogle}>
                    {t.signInGoogle}
                  </button>
                  <button type="button" className="btn landing-guest" onClick={() => setScreen('game')}>
                    {t.playAsGuest}
                  </button>
                  <p className="landing-guest-note">{t.landingGuestNote}</p>
                </>
              )}
            </div>
            {authNoticeBar}
          </div>
          <div className="landing-visual">
            <div className="landing-board" aria-hidden="true">
              {Array.from({ length: 64 }, (_, i) => {
                const row = Math.floor(i / 8)
                const file = i % 8
                const glyphs = ['♜', '♞', '♝', '♛', '♚', '♝', '♞', '♜']
                const glyph = row === 0 ? glyphs[file] : row === 1 ? '♟' : row === 6 ? '♙' : row === 7 ? ['♖', '♘', '♗', '♕', '♔', '♗', '♘', '♖'][file] : ''
                return (
                  <span key={i} className={(row + file) % 2 === 0 ? 'landing-sq light' : 'landing-sq dark'}>{glyph}</span>
                )
              })}
            </div>
            <img className="landing-chezzy" src="/chezzy.svg" alt="CHEZZY" />
          </div>
        </div>
        <div className="landing-features">
          <div className="landing-card card-pink">
            <span className="landing-card-icon">♞</span>
            <h2>{t.featureLevels}</h2>
            <p>{t.featureLevelsText}</p>
          </div>
          <div className="landing-card card-cyan">
            <span className="landing-card-icon">♜</span>
            <h2>{t.featureRules}</h2>
            <p>{t.featureRulesText}</p>
          </div>
          <div className="landing-card card-yellow">
            <span className="landing-card-icon">🔥</span>
            <h2>{t.featureStreak}</h2>
            <p>{t.featureStreakText}</p>
          </div>
        </div>
        <footer className="footer">{t.footer}</footer>
      </div>
    )
  }

  return (
    <div className="page">
      <header className="masthead">
        <div className="header-tools">
          <button type="button" className="btn btn-small home-btn" onClick={() => setScreen('landing')}>
            ⌂ {t.home}
          </button>
          {user ? accountChip : (
            <button type="button" className="btn btn-small signin-btn" onClick={signInWithGoogle}>
              {t.signInGoogle}
            </button>
          )}
          {langToggle}
        </div>
        <h1 className="title-home" onClick={() => setScreen('landing')}>CHEZ<span>ZTRO</span></h1>
        {authNoticeBar}
      </header>

      <main className="layout">
        <section className="board-column">
          {renderPlayerPanel(topColor)}
          <div className="board-row">
            <div className="eval-bar" title={t.evalLabel((evalCp / 100).toFixed(1))}>
              <div className="eval-white" style={{ height: `${orientation === 'w' ? whiteShare : 100 - whiteShare}%` }} />
              <span className="eval-score">{evalCp >= 0 ? '+' : ''}{(evalCp / 100).toFixed(1)}</span>
            </div>
            <div className={`board-wrap theme-${settings.boardTheme}`}>
              <div
                ref={boardRef}
                className="board"
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerLeave={() => setDrag(null)}
              >
                {displaySquares.map(({ index, row, file, displayRow, displayFile }) => {
                  const piece = shownState.board[index]
                  const isLight = (row + file) % 2 === 0
                  const isTarget = settings.hints && targetsFromSelected.some((move) => move.to === index)
                  const targetMove = targetsFromSelected.find((move) => move.to === index)
                  const classes = [
                    'square',
                    isLight ? 'square-light' : 'square-dark',
                    selected === index && !reviewing ? 'square-selected' : '',
                    lastMove && (lastMove.from === index || lastMove.to === index) ? 'square-last' : '',
                    checkedKing === index ? 'square-check' : '',
                    dragTarget === index && drag ? 'square-drag-over' : '',
                  ].join(' ')
                  const hidePiece = (drag && drag.from === index && dragMovedRef.current && !reviewing)
                    || (slide && slide.to === index)
                  return (
                    <div key={index} className={classes}>
                      {settings.coords && displayFile === 0 && <span className="coord coord-rank">{8 - row}</span>}
                      {settings.coords && displayRow === 7 && <span className="coord coord-file">{FILES[file]}</span>}
                      {isTarget && !targetMove.captured && <span className="hint-dot" />}
                      {isTarget && targetMove.captured && <span className="hint-ring" />}
                      {piece && !hidePiece && (
                        <span className={`piece piece-${pieceColor(piece)}`}>{GLYPHS[piece.toLowerCase()]}</span>
                      )}
                    </div>
                  )
                })}
                {slide && (
                  <span
                    key={slide.key}
                    className={`piece piece-${pieceColor(slide.piece)} sliding-piece`}
                    style={{
                      left: `${(orientation === 'w' ? slide.from % 8 : 7 - (slide.from % 8)) * 12.5}%`,
                      top: `${(orientation === 'w' ? Math.floor(slide.from / 8) : 7 - Math.floor(slide.from / 8)) * 12.5}%`,
                      '--slide-x': `${((orientation === 'w' ? 1 : -1) * ((slide.to % 8) - (slide.from % 8))) * 100}%`,
                      '--slide-y': `${((orientation === 'w' ? 1 : -1) * (Math.floor(slide.to / 8) - Math.floor(slide.from / 8))) * 100}%`,
                    }}
                  >
                    {GLYPHS[slide.piece.toLowerCase()]}
                  </span>
                )}
                {promotionPick && (
                  <div className="promotion-overlay">
                    <div className="promotion-box">
                      <p>{t.promotionPrompt}</p>
                      <div className="promotion-choices">
                        {['q', 'r', 'b', 'n'].map((type) => (
                          <button
                            key={type}
                            type="button"
                            className={`promotion-btn piece-${liveState.turn}`}
                            onClick={() => {
                              const move = legalNow.find(
                                (m) => m.from === promotionPick.from && m.to === promotionPick.to && m.promotion === type,
                              )
                              if (move) commitMove(move)
                            }}
                          >
                            {GLYPHS[type]}
                          </button>
                        ))}
                      </div>
                      <button type="button" className="btn btn-small" onClick={() => setPromotionPick(null)}>{t.cancel}</button>
                    </div>
                  </div>
                )}
                {gameOver && !reviewing && (
                  <div className="gameover-overlay">
                    <div className="gameover-box">
                      <div className="gameover-sticker">{result.winner === 'draw' ? t.stickerDraw : t.stickerWin}</div>
                      <h2>{result.winner === 'draw' ? t.draw : result.winner === 'white' ? t.whiteWinsTitle : t.blackWinsTitle}</h2>
                      <p>{t.reason[result.reason]}</p>
                      <p className="gameover-meta">
                        {t.movesCount(sans.length, Math.floor(durationSeconds / 60), durationSeconds % 60)}
                      </p>
                      <div className="gameover-actions">
                        <button type="button" className="btn btn-primary" onClick={() => newGame(config)}>{t.playAgain}</button>
                        <button type="button" className="btn" onClick={copyPgn}>{pgnCopied ? t.pgnCopied : t.copyPgn}</button>
                        <button type="button" className="btn" onClick={() => setViewIndex(0)}>{t.review}</button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          {renderPlayerPanel(bottomColor)}
          {reviewing && (
            <div className="review-banner">
              {t.reviewing(shownIndex, sans.length)}
              <button type="button" className="btn btn-small btn-primary" onClick={() => setViewIndex(null)}>
                {t.backToLive}
              </button>
            </div>
          )}
          {drag && dragMovedRef.current && (
            <span
              className={`piece piece-${pieceColor(drag.piece)} dragging-piece`}
              style={{ left: drag.x, top: drag.y }}
            >
              {GLYPHS[drag.piece.toLowerCase()]}
            </span>
          )}
        </section>

        <aside className="side-panel">
          <div className="card status-card">
            <div className="status-text">{turnText}</div>
            {notice && <div className="notice">{notice === 'declined' ? t.chezzyDeclinesDraw : notice}</div>}
            {drawOfferFrom && config.mode === '2p' && !gameOver && (
              <div className="draw-offer">
                <span>{t.offersDraw(drawOfferFrom === 'w' ? t.white : t.black)}</span>
                <button type="button" className="btn btn-small btn-primary" onClick={() => finishGame('draw', 'agreement')}>{t.accept}</button>
                <button type="button" className="btn btn-small" onClick={() => setDrawOfferFrom(null)}>{t.decline}</button>
              </div>
            )}
            <div className="action-row">
              <button type="button" className="btn btn-primary" onClick={() => newGame()}>{t.newGame}</button>
              <button type="button" className="btn" onClick={undo} disabled={sans.length === 0}>{t.undo}</button>
              <button type="button" className="btn" onClick={() => setOrientation(orientation === 'w' ? 'b' : 'w')}>{t.flipBoard}</button>
            </div>
            <div className="action-row">
              <button type="button" className="btn" onClick={offerDraw} disabled={gameOver}>{t.offerDraw}</button>
              {!confirmResign ? (
                <button type="button" className="btn btn-danger" onClick={() => setConfirmResign(true)} disabled={gameOver}>{t.resign}</button>
              ) : (
                <>
                  <button type="button" className="btn btn-danger" onClick={resign}>{t.resignConfirm}</button>
                  <button type="button" className="btn" onClick={() => setConfirmResign(false)}>{t.cancel}</button>
                </>
              )}
            </div>
          </div>

          <div className="card">
            <h3>{t.setupTitle}</h3>
            <label className="field">
              {t.mode}
              <select value={setup.mode} onChange={(e) => setSetup({ ...setup, mode: e.target.value })}>
                <option value="ai">{t.vsChezzy}</option>
                <option value="2p">{t.twoPlayers}</option>
              </select>
            </label>
            {setup.mode === 'ai' && (
              <>
                <label className="field">
                  {t.chezzyLevel}
                  <select value={setup.difficulty} onChange={(e) => setSetup({ ...setup, difficulty: e.target.value })}>
                    <option value="mudah">{t.level.mudah} (600)</option>
                    <option value="sedang">{t.level.sedang} (1100)</option>
                    <option value="sulit">{t.level.sulit} (1600)</option>
                  </select>
                </label>
                <label className="field">
                  {t.playAs}
                  <select value={setup.humanColor} onChange={(e) => setSetup({ ...setup, humanColor: e.target.value })}>
                    <option value="w">{t.playWhite}</option>
                    <option value="b">{t.playBlack}</option>
                  </select>
                </label>
              </>
            )}
            <label className="field">
              {t.clock}
              <select
                value={`${setup.minutes}+${setup.increment}`}
                onChange={(e) => {
                  const [minutes, increment] = e.target.value.split('+').map(Number)
                  setSetup({ ...setup, minutes, increment })
                }}
              >
                <option value="0+0">{t.noClock}</option>
                <option value="1+0">{t.minutes(1)}</option>
                <option value="3+0">{t.minutes(3)}</option>
                <option value="3+2">{t.minutesPlus(3)}</option>
                <option value="5+0">{t.minutes(5)}</option>
                <option value="5+2">{t.minutesPlus(5)}</option>
                <option value="10+0">{t.minutes(10)}</option>
                <option value="10+2">{t.minutesPlus(10)}</option>
              </select>
            </label>
            <button type="button" className="btn btn-primary btn-wide" onClick={() => newGame()}>{t.startWithSetup}</button>
          </div>

          <div className="card">
            <h3>{t.historyTitle}</h3>
            <div className="history" ref={historyRef}>
              {sans.length === 0 && <p className="history-empty">{t.historyEmpty}</p>}
              {Array.from({ length: Math.ceil(sans.length / 2) }, (_, i) => (
                <div key={i} className="history-row">
                  <span className="history-number">{i + 1}.</span>
                  {[0, 1].map((half) => {
                    const moveIndex = i * 2 + half
                    if (!sans[moveIndex]) return <span key={half} className="history-move empty" />
                    return (
                      <button
                        key={half}
                        type="button"
                        className={`history-move ${shownIndex === moveIndex + 1 ? 'history-current' : ''}`}
                        onClick={() => setViewIndex(moveIndex + 1)}
                      >
                        {sans[moveIndex]}
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
            <div className="action-row nav-row">
              <button type="button" className="btn btn-small" onClick={() => setViewIndex(0)} disabled={sans.length === 0}>|◀</button>
              <button type="button" className="btn btn-small" onClick={() => setViewIndex(Math.max(0, shownIndex - 1))} disabled={shownIndex === 0}>◀</button>
              <button
                type="button"
                className="btn btn-small"
                onClick={() => setViewIndex(Math.min(sans.length, shownIndex + 1))}
                disabled={shownIndex >= sans.length}
              >
                ▶
              </button>
              <button type="button" className="btn btn-small" onClick={() => setViewIndex(null)} disabled={!reviewing}>▶| Live</button>
            </div>
            <button type="button" className="btn btn-wide" onClick={copyPgn} disabled={sans.length === 0}>
              {pgnCopied ? t.pgnCopied : t.copyPgn}
            </button>
          </div>

          <div className="card">
            <h3>{t.settingsTitle}</h3>
            <label className="toggle">
              <input type="checkbox" checked={settings.coords} onChange={(e) => setSettings({ ...settings, coords: e.target.checked })} />
              {t.boardCoords}
            </label>
            <label className="toggle">
              <input type="checkbox" checked={settings.hints} onChange={(e) => setSettings({ ...settings, hints: e.target.checked })} />
              {t.legalHints}
            </label>
            <label className="toggle">
              <input type="checkbox" checked={settings.sound} onChange={(e) => setSettings({ ...settings, sound: e.target.checked })} />
              {t.blipSound}
            </label>
            <label className="field">
              {t.boardColor}
              <select value={settings.boardTheme} onChange={(e) => setSettings({ ...settings, boardTheme: e.target.value })}>
                <option value="krem-pink">{t.themeCreamPink}</option>
                <option value="mint-cyan">{t.themeMintCyan}</option>
                <option value="kuning-ungu">{t.themeYellowPurple}</option>
              </select>
            </label>
          </div>

          <div className="card">
            <h3>{t.statsTitle}</h3>
            {user && profile ? (
              <>
                <div className="stat-row streak-row">
                  <span>🔥 {t.streakLabel(profile.currentStreak ?? 0)}</span>
                  <span>{t.longestStreak(profile.longestStreak ?? 0)}</span>
                </div>
                <div className="stat-row">
                  <span>{shortName(googleName)}</span>
                  <span>{t.onlineRecord(profile.wins ?? 0, profile.draws ?? 0, profile.losses ?? 0)}</span>
                </div>
              </>
            ) : (
              <p className="guest-streak">{t.guestStreakInvite}</p>
            )}
            {Object.keys(t.level).map((level) => (
              <div key={level} className="stat-row">
                <span>{t.level[level]}</span>
                <span>{t.statLine(stats[level])}</span>
              </div>
            ))}
          </div>
        </aside>
      </main>

      <footer className="footer">
        {t.footer}
      </footer>
    </div>
  )
}
