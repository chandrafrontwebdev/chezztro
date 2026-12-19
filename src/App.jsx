import { useEffect, useMemo, useRef, useState } from 'react'
import {
  initialState, legalMoves, applyMove, gameStatus, moveToSan, findMoveForElo,
  pieceColor, findKing, isInCheck, evaluate, positionKey, timeoutResult, FILES,
} from './chess/engine.js'
import {
  STORY_CHAPTERS, STORY_OPPONENTS, emptyStory, normalizeStory, mergeStory,
  applyStoryWin, totalStoryStars, playerTitle, storyTimeControl,
} from './story.js'
import { STORY_DIALOGUE } from './story-dialogue.js'
import { COUNTRIES, flagEmoji, validUsername, AVATAR_TEMPLATES, validAvatarId } from './profile.js'
import PlayerAvatar from './avatar.jsx'
import { classifyMove, summarizeClassifications, MOVE_CLASSES } from './chess/classify.js'
import { stateFromFen, squareIndex } from './chess/engine.js'
import { playSound, setMuted } from './sound.js'
import { TEXT, startingLang } from './i18n.js'
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth'
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore'
import { auth, googleProvider, db } from './firebase.js'

const GLYPHS = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
const POINT_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }
const START_COUNT = { p: 8, n: 2, b: 2, r: 2, q: 1 }
const ELO_CHOICES = [400, 800, 1200, 1600, 2000]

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
  const [setup, setSetup] = useState({ mode: 'ai', elo: 1200, humanColor: 'w', minutes: 0, increment: 0, stageId: null })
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
  const [confirmAction, setConfirmAction] = useState(null)
  const [classifications, setClassifications] = useState([])
  const [drawOfferFrom, setDrawOfferFrom] = useState(null)
  const [notice, setNotice] = useState('')
  const [pgnCopied, setPgnCopied] = useState(false)
  const [slide, setSlide] = useState(null)
  const [startedAt, setStartedAt] = useState(Date.now())
  const [endedAt, setEndedAt] = useState(null)
  const [settings, setSettings] = useState(() => loadJson('chezztro-settings', {
    coords: true, hints: true, sound: true, boardTheme: 'krem-pink', typewriter: true,
  }))
  const [stats, setStats] = useState(() => {
    const saved = loadJson('chezztro-stats', {})
    const migrated = {}
    for (const elo of ELO_CHOICES) migrated[elo] = saved[elo] || { w: 0, l: 0, d: 0 }
    if (saved.mudah) migrated[400] = saved.mudah
    if (saved.sedang) migrated[1200] = saved.sedang
    if (saved.sulit) migrated[2000] = saved.sulit
    return migrated
  })
  const [adventure, setAdventure] = useState(() => normalizeStory(
    loadJson('chezztro-story', loadJson('chezztro-adventure', emptyStory())),
  ))
  const [storyDialog, setStoryDialog] = useState(null)
  const [dialogChars, setDialogChars] = useState(0)
  const [profileEditorOpen, setProfileEditorOpen] = useState(false)
  const [guestAvatar, setGuestAvatar] = useState(() => {
    try {
      const saved = localStorage.getItem('chezztro-avatar')
      return validAvatarId(saved) ? saved : AVATAR_TEMPLATES[0].id
    } catch { return AVATAR_TEMPLATES[0].id }
  })
  const [profileForm, setProfileForm] = useState({ username: '', flag: 'ID', avatar: AVATAR_TEMPLATES[0].id })
  const [profileError, setProfileError] = useState('')
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [screenNotice, setScreenNotice] = useState('')
  const [screen, setScreen] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('demo') === 'adventure' || params.get('demo') === 'story' || params.get('demo') === 'story-dialog') return 'adventure'
    if (params.get('play') === 'guest' || ['brilliant', 'blunder', 'confirm', 'captured'].includes(params.get('demo'))) return 'game'
    return 'landing'
  })
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [authNotice, setAuthNotice] = useState('')

  const boardRef = useRef(null)
  const historyRef = useRef(null)
  const statsCountedRef = useRef(false)
  const dragMovedRef = useRef(false)
  const rootRef = useRef(null)
  const aiWorkerRef = useRef(null)
  const aiRequestRef = useRef(0)
  const gameGenerationRef = useRef(0)
  const profilePromptedRef = useRef(null)
  const classifyWorkerRef = useRef(null)
  const classifyQueueRef = useRef(Promise.resolve())
  const confirmCallbackRef = useRef(null)

  const liveState = positions[positions.length - 1]
  const shownIndex = viewIndex === null ? positions.length - 1 : viewIndex
  const shownState = positions[shownIndex]
  const reviewing = viewIndex !== null && viewIndex !== positions.length - 1
  const status = useMemo(
    () => gameStatus(liveState, positions.map(positionKey)),
    [liveState, positions],
  )
  const gameOver = Boolean(result)
  const aiTurn = (config.mode === 'ai' || config.mode === 'story') && liveState.turn !== config.humanColor && !gameOver
  const humanTurn = !gameOver && !reviewing && (config.mode === '2p' || liveState.turn === config.humanColor)
  const legalNow = useMemo(() => (gameOver ? [] : legalMoves(liveState)), [liveState, gameOver])
  const targetsFromSelected = selected === null ? [] : legalNow.filter((move) => move.from === selected)
  const lastMove = shownIndex > 0 ? movesPlayed[shownIndex - 1] : null
  const lastClass = shownIndex > 0 ? classifications[shownIndex - 1] : null
  const classSummary = useMemo(() => summarizeClassifications(classifications), [classifications])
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
  const selectedAvatar = validAvatarId(profile?.avatar) ? profile.avatar : guestAvatar

  useEffect(() => {
    const demoParam = new URLSearchParams(window.location.search).get('demo')
    if (demoParam === 'story-dialog' || demoParam === 'story-dialog-player') {
      const lineIndex = demoParam === 'story-dialog-player'
        ? STORY_DIALOGUE[STORY_OPPONENTS[0].id].intro.findIndex((line) => line[0] === 'player')
        : 0
      setProfile((prev) => prev || { username: 'Chano', flag: 'ID', avatar: 'kopi-pagi' })
      setStoryDialog({ opponent: STORY_OPPONENTS[0], phase: 'intro', lineIndex: Math.max(0, lineIndex) })
    }
    if (demoParam === 'captured') {
      const demoState = stateFromFen('7k/p1pbr3/2p5/8/8/2B4P/P1P3P1/b1B4K w - - 0 1')
      setSetup((prev) => ({ ...prev, mode: 'story', stageId: 2, elo: 450, minutes: 10, increment: 2 }))
      setConfig((prev) => ({ ...prev, mode: 'story', stageId: 2, elo: 450, minutes: 10, increment: 2 }))
      setProfile((prev) => prev || { username: 'Chano', flag: 'ID', avatar: 'kopi-pagi' })
      setPositions([demoState])
      setClocks({ w: 10 * 60000, b: 10 * 60000 })
    }
    const demo = new URLSearchParams(window.location.search).get('demo')
    if (demo === 'brilliant' || demo === 'blunder') {
      const before = demo === 'brilliant'
        ? stateFromFen('r1bq1rk1/ppp2ppp/2n1pn2/3p4/3P4/2NBPN2/PP3PPP/R1BQ1RK1 w - - 0 1')
        : stateFromFen('4k3/8/2p5/8/8/8/8/3QK3 w - - 0 1')
      const uci = demo === 'brilliant' ? ['d3', 'h7'] : ['d1', 'd5']
      const move = legalMoves(before).find(
        (m) => m.from === squareIndex(uci[0]) && m.to === squareIndex(uci[1]),
      )
      if (move) {
        setSetup((prev) => ({ ...prev, mode: '2p' }))
        setConfig((prev) => ({ ...prev, mode: '2p' }))
        const san = moveToSan(before, move)
        setPositions([before, applyMove(before, move)])
        setSans([san])
        setMovesPlayed([move])
        setClassifications([classifyMove(before, move, 12)])
      }
    }
    if (demo === 'confirm') {
      setConfirmAction('draw')
    }
    if (new URLSearchParams(window.location.search).get('demo') === 'profile') {
      setProfileForm({ username: 'PemainRetro', flag: 'ID', avatar: 'kepang-dua' })
      setProfileEditorOpen(true)
    }
  }, [])

  useEffect(() => {
    const onFullscreenChange = () => setIsFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange)
  }, [])

  async function toggleFullscreen() {
    setScreenNotice('')
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen()
      } else if (rootRef.current?.requestFullscreen) {
        await rootRef.current.requestFullscreen()
      } else {
        setScreenNotice('fullscreen-failed')
      }
    } catch {
      setScreenNotice('fullscreen-failed')
    }
  }

  function askConfirm(kind, action) {
    confirmCallbackRef.current = action
    setConfirmAction(kind)
  }

  function closeConfirm() {
    confirmCallbackRef.current = null
    setConfirmAction(null)
  }

  function runConfirmed() {
    const action = confirmCallbackRef.current
    closeConfirm()
    if (action) action()
  }

  useEffect(() => {
    if (!confirmAction) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') closeConfirm()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [confirmAction])

  useEffect(() => onAuthStateChanged(auth, (nextUser) => {
    setUser(nextUser)
  }), [])

  useEffect(() => {
    if (!user) {
      const demo = new URLSearchParams(window.location.search).get('demo')
      if (!demo) setProfile(null)
      return undefined
    }
    let alive = true
    getDoc(doc(db, 'profiles', user.uid))
      .then(async (snapshot) => {
        if (!alive) return
        if (snapshot.exists()) {
          const data = snapshot.data()
          setProfile(data)
          if (validAvatarId(data.avatar)) {
            setGuestAvatar(data.avatar)
            try { localStorage.setItem('chezztro-avatar', data.avatar) } catch {}
          }
          const merged = mergeStory(loadJson('chezztro-story', loadJson('chezztro-adventure', emptyStory())), data.story || data.adventure)
          setAdventure(merged)
          localStorage.setItem('chezztro-story', JSON.stringify(merged))
          if (JSON.stringify(merged) !== JSON.stringify(normalizeStory(data.story || data.adventure))) {
            setDoc(doc(db, 'profiles', user.uid), { story: merged, adventure: merged, updatedAt: serverTimestamp() }, { merge: true }).catch(() => {})
          }
          if (!data.username && profilePromptedRef.current !== user.uid) {
            profilePromptedRef.current = user.uid
            setProfileForm({ username: '', flag: data.flag || 'ID', avatar: validAvatarId(data.avatar) ? data.avatar : guestAvatar })
            setProfileError('')
            setProfileEditorOpen(true)
          }
          return
        }
        const fresh = {
          username: null,
          flag: null,
          avatar: guestAvatar,
          story: normalizeStory(loadJson('chezztro-story', loadJson('chezztro-adventure', emptyStory()))),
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
        if (alive) {
          setProfile({ ...fresh, updatedAt: null })
          setAdventure(fresh.story)
          if (profilePromptedRef.current !== user.uid) {
            profilePromptedRef.current = user.uid
            setProfileForm({ username: '', flag: 'ID', avatar: guestAvatar })
            setProfileError('')
            setProfileEditorOpen(true)
          }
        }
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
    profilePromptedRef.current = null
    setProfileEditorOpen(false)
  }

  function openProfileEditor() {
    setProfileForm({ username: profile?.username || '', flag: profile?.flag || 'ID', avatar: selectedAvatar })
    setProfileError('')
    setProfileEditorOpen(true)
  }

  async function saveProfileIdentity() {
    const username = profileForm.username.trim()
    if (!validUsername(username)) {
      setProfileError(t.usernameInvalid)
      return
    }
    const identity = { username, flag: profileForm.flag, avatar: validAvatarId(profileForm.avatar) ? profileForm.avatar : AVATAR_TEMPLATES[0].id }
    setGuestAvatar(identity.avatar)
    try { localStorage.setItem('chezztro-avatar', identity.avatar) } catch {}
    if (!user) {
      setProfile((prev) => ({ ...(prev || {}), ...identity }))
      setProfileEditorOpen(false)
      setAuthNotice('profile-saved')
      return
    }
    try {
      await setDoc(doc(db, 'profiles', user.uid), { ...identity, updatedAt: serverTimestamp() }, { merge: true })
      setProfile((prev) => ({ ...(prev || {}), ...identity }))
      setProfileEditorOpen(false)
      setAuthNotice('profile-saved')
    } catch {
      setProfileError(t.profileSaveFailed)
    }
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
        username: existing?.username || profile?.username || null,
        flag: existing?.flag || profile?.flag || null,
        avatar: validAvatarId(existing?.avatar) ? existing.avatar : selectedAvatar,
        story: existing?.story || existing?.adventure || adventure,
        adventure: existing?.story || existing?.adventure || adventure,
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
    if ((config.mode === 'ai' || config.mode === 'story') && !statsCountedRef.current) {
      statsCountedRef.current = true
      const humanWon = (finalResult === 'white') === (config.humanColor === 'w') && finalResult !== 'draw'
      const key = finalResult === 'draw' ? 'd' : humanWon ? 'w' : 'l'
      const statsKey = ELO_CHOICES.reduce(
        (closest, elo) => (Math.abs(elo - config.elo) < Math.abs(closest - config.elo) ? elo : closest),
        ELO_CHOICES[0],
      )
      setStats((prev) => {
        const current = prev[statsKey] || { w: 0, l: 0, d: 0 }
        const next = { ...prev, [statsKey]: { ...current, [key]: current[key] + 1 } }
        localStorage.setItem('chezztro-stats', JSON.stringify(next))
        return next
      })
      if (config.mode === 'story' && config.stageId && humanWon) {
        const queenAlive = liveState.board.some(
          (piece) => piece && pieceColor(piece) === config.humanColor && piece.toLowerCase() === 'q',
        )
        const starsEarned = reason === 'checkmate' ? 3 : queenAlive ? 2 : 1
        setAdventure((prev) => {
          const next = applyStoryWin(prev, config.stageId, starsEarned)
          localStorage.setItem('chezztro-story', JSON.stringify(next))
          if (user) {
            setDoc(
              doc(db, 'profiles', user.uid),
              { story: next, adventure: next, updatedAt: serverTimestamp() },
              { merge: true },
            ).catch(() => setAuthNotice('streak-failed'))
            setProfile((old) => (old ? { ...old, story: next, adventure: next } : old))
          }
          return next
        })
      }
      recordOnlineResult(finalResult === 'draw' ? 'draw' : humanWon ? 'win' : 'loss')
      if (finalResult === 'draw') playSound.check()
      else if (humanWon) playSound.win()
      else playSound.lose()
    } else if (finalResult !== 'draw') {
      playSound.win()
    }
  }

  function queueClassification(before, move, ply, generation) {
    classifyQueueRef.current = classifyQueueRef.current.then(() => new Promise((resolve) => {
      const store = (entry) => {
        if (entry && gameGenerationRef.current === generation) {
          setClassifications((prev) => {
            const next = prev.slice()
            next[ply] = entry
            return next
          })
        }
        resolve()
      }
      try {
        if (!classifyWorkerRef.current) {
          classifyWorkerRef.current = new Worker(new URL('./chess/ai-worker.js', import.meta.url), { type: 'module' })
        }
        const worker = classifyWorkerRef.current
        const id = `classify-${generation}-${ply}`
        const onMessage = (event) => {
          if (event.data.id !== id) return
          worker.removeEventListener('message', onMessage)
          if (event.data.ok) store(event.data.result)
          else store(null)
        }
        worker.addEventListener('message', onMessage)
        worker.postMessage({ id, type: 'classify', state: before, move, ply })
        setTimeout(() => {
          worker.removeEventListener('message', onMessage)
          resolve()
        }, 4000)
      } catch {
        try {
          store(classifyMove(before, move, ply))
        } catch {
          resolve()
        }
      }
    }))
  }

  function commitMove(move, fromDrag = false) {
    const san = moveToSan(liveState, move)
    const next = applyMove(liveState, move)
    const nextPositions = [...positions, next]
    const nextStatus = gameStatus(next, nextPositions.map(positionKey))
    queueClassification(liveState, move, sans.length, gameGenerationRef.current)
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
    if (!aiTurn || reviewing || screen !== 'game') return undefined
    const requestId = aiRequestRef.current + 1
    aiRequestRef.current = requestId
    const generation = gameGenerationRef.current
    const stateSnapshot = liveState
    const elo = config.elo
    let cancelled = false
    const startedAt = Date.now()
    const deliver = (move) => {
      if (cancelled || !move) return
      if (aiRequestRef.current !== requestId || gameGenerationRef.current !== generation) return
      const wait = Math.max(0, 70 - (Date.now() - startedAt))
      setTimeout(() => {
        if (!cancelled && aiRequestRef.current === requestId && gameGenerationRef.current === generation) {
          commitMove(move)
        }
      }, wait)
    }
    const fallback = () => {
      try {
        const result = findMoveForElo(stateSnapshot, Math.min(elo, 800))
        deliver(result?.move)
      } catch {}
    }
    try {
      if (!aiWorkerRef.current) {
        aiWorkerRef.current = new Worker(new URL('./chess/ai-worker.js', import.meta.url), { type: 'module' })
      }
      const worker = aiWorkerRef.current
      const onMessage = (event) => {
        if (event.data.id !== requestId) return
        worker.removeEventListener('message', onMessage)
        if (event.data.ok) deliver(event.data.result?.move)
        else fallback()
      }
      const onError = () => {
        worker.removeEventListener('message', onMessage)
        aiWorkerRef.current = null
        fallback()
      }
      worker.addEventListener('message', onMessage)
      worker.addEventListener('error', onError, { once: true })
      worker.postMessage({ id: requestId, state: stateSnapshot, elo })
      return () => {
        cancelled = true
        worker.removeEventListener('message', onMessage)
        worker.removeEventListener('error', onError)
      }
    } catch {
      fallback()
      return () => { cancelled = true }
    }
  })

  useEffect(() => {
    if (!result || config.mode !== 'story' || !config.stageId || screen !== 'game') return
    const opponent = STORY_OPPONENTS[config.stageId - 1]
    const humanWon = result.winner !== 'draw' && (result.winner === 'white') === (config.humanColor === 'w')
    const phase = result.winner === 'draw' ? 'draw' : humanWon ? 'win' : 'lose'
    const timer = setTimeout(() => {
      setStoryDialog({ opponent, phase, lineIndex: 0 })
      setDialogChars(0)
    }, 650)
    return () => clearTimeout(timer)
  }, [result, config.mode, config.stageId, screen])

  useEffect(() => {
    if (!storyDialog) return undefined
    const lines = STORY_DIALOGUE[storyDialog.opponent.id][storyDialog.phase]
    const line = lines[Math.min(storyDialog.lineIndex, lines.length - 1)]
    const fullText = (lang === 'en' ? line[2] : line[1]).replaceAll('{player}', profile?.username || t.you)
    let seen = []
    try { seen = JSON.parse(localStorage.getItem('chezztro-seen-dialogs') || '[]') } catch {}
    const seenKey = `${storyDialog.opponent.id}-${storyDialog.phase}`
    if (!settings.typewriter || seen.includes(seenKey)) {
      setDialogChars(fullText.length)
      return undefined
    }
    setDialogChars(0)
    const ticker = setInterval(() => {
      setDialogChars((prev) => {
        if (prev >= fullText.length) {
          clearInterval(ticker)
          return prev
        }
        return prev + 1
      })
    }, 18)
    return () => clearInterval(ticker)
  }, [storyDialog?.opponent?.id, storyDialog?.phase, storyDialog?.lineIndex, lang, settings.typewriter])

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
    gameGenerationRef.current += 1
    aiRequestRef.current += 1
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
    setConfirmAction(null)
    setClassifications([])
    setDrawOfferFrom(null)
    setNotice('')
    setPgnCopied(false)
    setSlide(null)
    setStartedAt(Date.now())
    setEndedAt(null)
    statsCountedRef.current = false
    setClocks({ w: nextSetup.minutes * 60000, b: nextSetup.minutes * 60000 })
  }

  function startStage(stage) {
    setStoryDialog({ opponent: stage, phase: 'intro', lineIndex: 0 })
    setDialogChars(0)
  }

  function beginStoryMatch(stage) {
    const clock = storyTimeControl(stage)
    const stageSetup = { mode: 'story', elo: stage.elo, humanColor: 'w', minutes: clock.minutes, increment: clock.increment, stageId: stage.id }
    setSetup(stageSetup)
    setStoryDialog(null)
    newGame(stageSetup)
    setScreen('game')
  }

  function undo() {
    if (sans.length === 0) return
    gameGenerationRef.current += 1
    aiRequestRef.current += 1
    let steps = config.mode === '2p' ? 1 : 2
    if (config.mode !== '2p' && liveState.turn !== config.humanColor) steps = 1
    steps = Math.min(steps, sans.length)
    setPositions(positions.slice(0, positions.length - steps))
    setSans(sans.slice(0, sans.length - steps))
    setMovesPlayed(movesPlayed.slice(0, movesPlayed.length - steps))
    setClassifications(classifications.slice(0, classifications.length - steps))
    setResult(null)
    setEndedAt(null)
    setViewIndex(null)
    setSelected(null)
    setDrawOfferFrom(null)
    if (statsCountedRef.current && config.mode !== '2p') statsCountedRef.current = false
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

  const gameRunning = sans.length > 0 && !gameOver

  function guardedNewGame(nextSetup) {
    if (gameRunning) askConfirm('newGame', () => newGame(nextSetup))
    else newGame(nextSetup)
  }

  function guardedSetup() {
    if (gameRunning) askConfirm('setup', () => newGame())
    else newGame()
  }

  function guardedUndo() {
    if (sans.length > 0) askConfirm('undo', undo)
  }

  function guardedFlip() {
    const flip = () => setOrientation(orientation === 'w' ? 'b' : 'w')
    if (gameRunning) askConfirm('flip', flip)
    else flip()
  }

  function guardedHome(target = 'landing') {
    if (gameRunning && screen === 'game') {
      askConfirm(config.mode === 'story' ? 'storyHome' : 'home', () => setScreen(target))
    } else {
      setScreen(target)
    }
  }

  function resign() {
    const loser = config.mode === '2p' ? liveState.turn : config.humanColor
    finishGame(loser === 'w' ? 'black' : 'white', 'resign')
  }

  function offerDraw() {
    if (gameOver) return
    if (config.mode !== '2p') {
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

  const displayUsername = profile?.username || ''
  const displayFlag = profile?.flag ? flagEmoji(profile.flag) : ''

  function playerName(color) {
    if (config.mode === '2p') return color === 'w' ? t.player1 : t.player2
    if (color === config.humanColor) {
      if (displayUsername) return `${displayFlag} ${displayUsername}`.trim()
      return shortName(googleName) || t.you
    }
    if (config.mode === 'story' && config.stageId) {
      const opponent = STORY_OPPONENTS[config.stageId - 1]
      return `${opponent.name} · ${config.elo}`
    }
    return `CHEZZY · ${config.elo}`
  }

  function pgnName(color) {
    if (config.mode === '2p') return color === 'w' ? 'Player 1' : 'Player 2'
    if (color === config.humanColor) return displayUsername ? `${displayFlag} ${displayUsername}`.trim() : 'Muhammad'
    return config.mode === 'story' && config.stageId
      ? `${STORY_OPPONENTS[config.stageId - 1].name} (${config.elo} Elo)`
      : `CHEZZY (${config.elo} Elo)`
  }

  function playerRating() {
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
    const capturedGroups = ['q', 'r', 'b', 'n', 'p']
      .map((type) => ({ type, count: capturedList.filter((piece) => piece === type).length }))
      .filter((group) => group.count > 0)
    const advantage = color === 'w' ? captured.diff : -captured.diff
    const active = !gameOver && liveState.turn === color
    return (
      <div className={`player-panel ${active ? 'active-turn' : ''}`}>
        {config.mode === 'story' && color !== config.humanColor && config.stageId
          ? opponentAvatar(STORY_OPPONENTS[config.stageId - 1], 'avatar opponent-panel-avatar')
          : config.mode !== '2p' && color !== config.humanColor
          ? <img className="avatar avatar-chezzy" src="/chezzy.svg" alt="CHEZZY" />
          : config.mode !== '2p' && color === config.humanColor
            ? <PlayerAvatar avatarId={selectedAvatar} className="avatar avatar-template" label={playerName(color)} />
            : <div className={`avatar avatar-${color}`}>{playerName(color).charAt(0)}</div>}
        <div className="player-meta">
          <div className="player-name">
            {playerName(color)}
            {playerRating(color) && <span className="rating">({playerRating(color)})</span>}
            {active && <span className="turn-dot" />}
          </div>
          <div className="captured-row">
            {capturedGroups.map(({ type, count }) => (
              <span key={type} className={`captured-group captured-group-${color === 'w' ? 'b' : 'w'}`}>
                <span className={`captured-piece captured-${color === 'w' ? 'b' : 'w'}`}>{GLYPHS[type]}</span>
                {count > 1 && <span className="captured-count">×{count}</span>}
              </span>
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


  function opponentAvatar(opponent, className = 'opponent-avatar') {
    if (opponent.id === STORY_OPPONENTS.length) {
      return (
        <span className={`chezzy-boss-wrap ${className}`}>
          <img src="/chezzy.svg" alt="CHEZZY" />
          <span className="chezzy-crown" aria-hidden="true">👑</span>
        </span>
      )
    }
    const look = opponent.look
    return (
      <svg className={className} viewBox="0 0 96 96" role="img" aria-label={opponent.name}>
        <rect width="96" height="96" fill={look.shirt} />
        <circle cx="48" cy="42" r="24" fill={look.skin} stroke="#1c1c28" strokeWidth="3" />
        {look.hairStyle !== 'bald' && look.hairStyle !== 'cap' && (
          <path
            d={look.hairStyle === 'long'
              ? 'M24 42 Q22 12 48 14 Q74 12 72 42 L76 78 L64 78 L66 40 Q48 28 30 40 L32 78 L20 78 Z'
              : look.hairStyle === 'bun'
                ? 'M25 38 Q28 14 48 14 Q68 14 71 38 Q58 26 48 27 Q38 26 25 38 Z'
                : look.hairStyle === 'spiky'
                  ? 'M26 36 L32 16 L40 28 L48 12 L56 28 L64 16 L70 36 Q48 24 26 36 Z'
                  : 'M24 38 Q26 15 48 15 Q70 15 72 38 Q58 27 48 28 Q38 27 24 38 Z'}
            fill={look.hair}
            stroke="#1c1c28"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}
        {look.hairStyle === 'bun' && <circle cx="48" cy="13" r="8" fill={look.hair} stroke="#1c1c28" strokeWidth="2.5" />}
        {look.accessory === 'cap' && (
          <>
            <path d="M24 34 Q28 14 48 14 Q68 14 72 34 Z" fill="#ff5d8f" stroke="#1c1c28" strokeWidth="3" />
            <rect x="18" y="32" width="60" height="7" rx="3" fill="#1c1c28" />
          </>
        )}
        {look.accessory === 'crown' && (
          <path d="M32 20 L38 6 L46 17 L54 4 L60 17 L66 8 L64 22 Z" fill="#ffd93d" stroke="#1c1c28" strokeWidth="2.5" strokeLinejoin="round" />
        )}
        {(look.accessory === 'headphones' || look.accessory === 'headset') && (
          <>
            <path d="M24 44 Q24 16 48 16 Q72 16 72 44" fill="none" stroke="#1c1c28" strokeWidth="5" />
            <rect x="19" y="40" width="10" height="18" rx="4" fill="#ffd93d" stroke="#1c1c28" strokeWidth="2.5" />
            <rect x="67" y="40" width="10" height="18" rx="4" fill="#ffd93d" stroke="#1c1c28" strokeWidth="2.5" />
            {look.accessory === 'headset' && <path d="M72 58 Q66 68 54 68" fill="none" stroke="#1c1c28" strokeWidth="3" />}
          </>
        )}
        <circle cx="39" cy="43" r="3" fill="#1c1c28" />
        <circle cx="57" cy="43" r="3" fill="#1c1c28" />
        {look.glasses && (
          <>
            <circle cx="39" cy="43" r="8" fill="none" stroke="#1c1c28" strokeWidth="2.5" />
            <circle cx="57" cy="43" r="8" fill="none" stroke="#1c1c28" strokeWidth="2.5" />
            <line x1="47" y1="43" x2="49" y2="43" stroke="#1c1c28" strokeWidth="2.5" />
          </>
        )}
        {look.beard ? (
          <path d="M31 50 Q34 72 48 73 Q62 72 65 50 Q56 60 48 60 Q40 60 31 50 Z" fill={look.hair} stroke="#1c1c28" strokeWidth="2.5" />
        ) : (
          <path d="M41 56 Q48 61 55 56" fill="none" stroke="#1c1c28" strokeWidth="3" strokeLinecap="round" />
        )}
        {look.accessory === 'earring' && <circle cx="71" cy="52" r="3.5" fill="#ffd93d" stroke="#1c1c28" strokeWidth="1.5" />}
        <path d="M18 96 Q24 74 48 74 Q72 74 78 96 Z" fill={look.shirt} stroke="#1c1c28" strokeWidth="3" />
        {look.accessory === 'bowtie' && (
          <path d="M48 80 L36 74 L36 88 Z M48 80 L60 74 L60 88 Z" fill="#ff5d8f" stroke="#1c1c28" strokeWidth="2" />
        )}
        {look.accessory === 'scarf' && <rect x="34" y="70" width="28" height="9" rx="4" fill="#ffd93d" stroke="#1c1c28" strokeWidth="2.5" />}
        {look.accessory === 'whistle' && <circle cx="48" cy="84" r="5" fill="#fffdf5" stroke="#1c1c28" strokeWidth="2.5" />}
      </svg>
    )
  }

  function sceneBackdrop(chapter) {
    const skies = { 1: '#ffe3a3', 2: '#b8f1e8', 3: '#c3d9ff', 4: '#e3c8ff', 5: '#2b2b3a' }
    return (
      <svg className="scene-backdrop" viewBox="0 0 800 450" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="800" height="450" fill={skies[chapter] || skies[1]} />
        <circle cx="680" cy="78" r="42" fill={chapter === 5 ? '#fff3b0' : '#ffd93d'} stroke="#1c1c28" strokeWidth="4" />
        {chapter === 1 && (
          <>
            <rect x="60" y="210" width="300" height="170" fill="#fff1d6" stroke="#1c1c28" strokeWidth="5" />
            <path d="M40 215 L210 145 L380 215 Z" fill="#ff5d8f" stroke="#1c1c28" strokeWidth="5" />
            <rect x="95" y="285" width="230" height="18" fill="#8a5a33" stroke="#1c1c28" strokeWidth="4" />
            <rect x="470" y="250" width="240" height="130" fill="#ffe3ee" stroke="#1c1c28" strokeWidth="5" />
            <path d="M455 252 L590 195 L725 252 Z" fill="#4ecdc4" stroke="#1c1c28" strokeWidth="5" />
          </>
        )}
        {chapter === 2 && (
          <>
            <rect x="180" y="110" width="440" height="270" fill="#fffdf5" stroke="#1c1c28" strokeWidth="5" />
            <path d="M160 115 L400 40 L640 115 Z" fill="#2b2b3a" stroke="#1c1c28" strokeWidth="5" />
            {[230, 330, 430, 530].map((x) => <rect key={x} x={x} y="165" width="52" height="70" fill="#7fe7dc" stroke="#1c1c28" strokeWidth="4" />)}
            <rect x="365" y="285" width="70" height="95" fill="#ff8fab" stroke="#1c1c28" strokeWidth="4" />
          </>
        )}
        {chapter === 3 && (
          <>
            <path d="M0 450 L180 190 L330 450 Z" fill="#54a0ff" stroke="#1c1c28" strokeWidth="5" />
            <path d="M250 450 L470 130 L700 450 Z" fill="#5f27cd" stroke="#1c1c28" strokeWidth="5" />
            <path d="M520 450 L680 230 L800 450 Z" fill="#ff9f43" stroke="#1c1c28" strokeWidth="5" />
            {[120, 300, 480, 660].map((x) => <path key={x} d={`M${x} 30 L${x + 45} 210 L${x + 90} 30 Z`} fill="#fff3b0" opacity="0.55" />)}
          </>
        )}
        {chapter === 4 && (
          <>
            <path d="M0 450 L260 120 L430 450 Z" fill="#9b7ede" stroke="#1c1c28" strokeWidth="5" />
            <path d="M330 450 L560 70 L800 450 Z" fill="#6c5ce7" stroke="#1c1c28" strokeWidth="5" />
            <path d="M515 145 L560 70 L605 145 L575 128 L560 150 L545 128 Z" fill="#fffdf5" stroke="#1c1c28" strokeWidth="4" />
          </>
        )}
        {chapter === 5 && (
          <>
            <path d="M0 450 L300 150 L520 450 Z" fill="#3d3d55" stroke="#ffd93d" strokeWidth="4" />
            <path d="M330 450 L580 90 L800 450 Z" fill="#23232f" stroke="#ffd93d" strokeWidth="4" />
            <path d="M520 170 L545 120 L575 155 L600 105 L625 155 L655 120 L645 185 L530 185 Z" fill="#ffd93d" stroke="#1c1c28" strokeWidth="4" />
            {[90, 190, 300, 700].map((x, i) => <circle key={x} cx={x} cy={60 + i * 28} r="4" fill="#fff3b0" />)}
          </>
        )}
        <rect y="380" width="800" height="70" fill={chapter === 5 ? '#171722' : '#8a5a33'} />
      </svg>
    )
  }

  function markDialogSeen(opponent, phase) {
    try {
      const seen = JSON.parse(localStorage.getItem('chezztro-seen-dialogs') || '[]')
      const key = `${opponent.id}-${phase}`
      if (!seen.includes(key)) localStorage.setItem('chezztro-seen-dialogs', JSON.stringify([...seen, key]))
    } catch {}
  }

  const storyDialogOverlay = storyDialog ? (() => {
    const { opponent, phase, lineIndex } = storyDialog
    const lines = STORY_DIALOGUE[opponent.id][phase]
    const line = lines[Math.min(lineIndex, lines.length - 1)]
    const speaker = line[0]
    const fullText = (lang === 'en' ? line[2] : line[1]).replaceAll('{player}', profile?.username || t.you)
    const shownText = fullText.slice(0, dialogChars)
    const isLast = lineIndex >= lines.length - 1
    const speakerName = speaker === 'chezzy'
      ? 'CHEZZY'
      : speaker === 'player'
        ? (profile?.username ? `${displayFlag} ${profile.username}`.trim() : t.you)
        : opponent.name
    const finishDialog = () => {
      markDialogSeen(opponent, phase)
      if (phase === 'intro') beginStoryMatch(opponent)
      else setStoryDialog(null)
    }
    const advance = () => {
      if (dialogChars < fullText.length) {
        setDialogChars(fullText.length)
      } else if (isLast) {
        finishDialog()
      } else {
        setStoryDialog({ opponent, phase, lineIndex: lineIndex + 1 })
        setDialogChars(0)
      }
    }
    return (
      <div className={`vn-overlay scene-chapter-${opponent.chapter}`} role="dialog" aria-modal="true" aria-label={opponent.name}>
        {sceneBackdrop(opponent.chapter)}
        <div className="vn-chapter-label">
          {STORY_CHAPTERS[opponent.chapter - 1].name[lang]} · {t.stageLabel(opponent.id)} · {t.stageElo(opponent.elo)} · ⏱ {storyTimeControl(opponent).minutes}+{storyTimeControl(opponent).increment}
        </div>
        <div className="vn-characters">
          <div className={`vn-character vn-opponent ${speaker === 'opponent' || (speaker === 'chezzy' && opponent.id === STORY_OPPONENTS.length) ? 'vn-speaking' : 'vn-dim'}`}>
            {opponentAvatar(opponent, 'vn-avatar')}
            <div className="vn-nameplate">{opponent.name}<span>{opponent.title[lang]}</span></div>
          </div>
          {opponent.id !== STORY_OPPONENTS.length && (
            <div className={`vn-character vn-guide ${speaker === 'chezzy' ? 'vn-speaking' : 'vn-dim'}`}>
              <img className="vn-avatar vn-avatar-guide" src="/chezzy.svg" alt="CHEZZY" />
              <div className="vn-nameplate">CHEZZY<span>{t.adventure}</span></div>
            </div>
          )}
          <div className={`vn-character vn-player ${speaker === 'player' ? 'vn-speaking' : 'vn-dim'}`}>
            <PlayerAvatar avatarId={selectedAvatar} className="vn-avatar" label={speakerName} />
            <div className="vn-nameplate">
              {profile?.username ? `${displayFlag} ${profile.username}`.trim() : t.you}
              <span>{playerTitle(adventure, lang)}</span>
            </div>
          </div>
        </div>
        <div className="vn-dialog" onClick={advance}>
          <div className="vn-speaker">{speakerName}</div>
          <p className="vn-text">{shownText}<span className="vn-caret">{dialogChars < fullText.length ? '▌' : ' ▼'}</span></p>
          <div className="vn-actions">
            <button
              type="button"
              className="btn btn-small"
              onClick={(event) => { event.stopPropagation(); finishDialog() }}
            >
              {t.dialogSkip} ⏭
            </button>
            <button
              type="button"
              className="btn btn-small btn-primary"
              onClick={(event) => { event.stopPropagation(); advance() }}
            >
              {isLast && dialogChars >= fullText.length
                ? (phase === 'intro' ? `▶ ${t.startMatch}` : t.dialogNext)
                : `${t.dialogNext} ▶`}
            </button>
          </div>
        </div>
      </div>
    )
  })() : null

  const langToggle = (
    <div className="lang-toggle" role="group" aria-label="Language / Bahasa">
      <button type="button" className={lang === 'id' ? 'lang-active' : ''} onClick={() => setLang('id')}>ID</button>
      <button type="button" className={lang === 'en' ? 'lang-active' : ''} onClick={() => setLang('en')}>EN</button>
    </div>
  )

  const accountChip = user ? (
    <div className="account-chip">
      <PlayerAvatar avatarId={selectedAvatar} className="account-avatar" label={displayUsername || shortName(googleName)} />
      <button type="button" className="account-name account-edit" title={t.editProfile} onClick={openProfileEditor}>
        {displayUsername ? `${displayFlag} ${displayUsername}`.trim() : shortName(googleName)} ✎
      </button>
      <span className="streak-pill" title={t.streakLabel(profile?.currentStreak ?? 0)}>
        🔥 {profile?.currentStreak ?? 0}
      </span>
      <button type="button" className="account-signout" onClick={() => askConfirm('signOut', signOut)}>{t.signOut}</button>
    </div>
  ) : null

  const guestAvatarButton = (
    <button type="button" className="btn btn-small guest-avatar-btn" title={t.editProfile} onClick={openProfileEditor}>
      <PlayerAvatar avatarId={selectedAvatar} className="guest-avatar-img" label={t.avatarLabel} />
      {t.avatarLabel}
    </button>
  )

  const fullscreenButton = (
    <button
      type="button"
      className="btn btn-small fullscreen-btn"
      title={isFullscreen ? t.exitFullscreen : t.fullscreen}
      aria-label={isFullscreen ? t.exitFullscreen : t.fullscreen}
      onClick={toggleFullscreen}
    >
      ⛶
    </button>
  )

  const screenNoticeBar = screenNotice ? (
    <div className="auth-notice" role="status">{t.fullscreenFailed}</div>
  ) : null

  const confirmModal = confirmAction ? (
    <div className="confirm-overlay" role="dialog" aria-modal="true" aria-label={t.confirmTitle[confirmAction]} onClick={closeConfirm}>
      <div className="confirm-box" onClick={(event) => event.stopPropagation()}>
        <img className="confirm-chezzy" src="/chezzy.svg" alt="CHEZZY" />
        <h2>{t.confirmTitle[confirmAction]}</h2>
        <p>{t.confirmText[confirmAction]}</p>
        <div className="gameover-actions">
          <button type="button" className="btn btn-danger" onClick={runConfirmed}>{t.confirmYes}</button>
          <button type="button" className="btn btn-primary" autoFocus onClick={closeConfirm}>{t.cancel}</button>
        </div>
      </div>
    </div>
  ) : null

  const profileModal = profileEditorOpen ? (
    <div className="profile-overlay" role="dialog" aria-modal="true" aria-label={t.chooseUsernameTitle}>
      <div className="profile-box">
        <img className="profile-chezzy" src="/chezzy.svg" alt="CHEZZY" />
        <h2>{t.chooseUsernameTitle}</h2>
        <p>{t.chooseUsernameText}</p>
        <label className="field">
          {t.usernameLabel}
          <input
            className="username-input"
            value={profileForm.username}
            maxLength={16}
            autoFocus
            placeholder="PemainRetro"
            onChange={(e) => {
              setProfileForm({ ...profileForm, username: e.target.value })
              setProfileError('')
            }}
          />
          <span className="field-hint">{t.usernameHint}</span>
        </label>
        <div className="field">
          {t.avatarLabel}
          <div className="avatar-grid">
            {AVATAR_TEMPLATES.map((template) => (
              <button
                key={template.id}
                type="button"
                title={template.name[lang]}
                aria-label={template.name[lang]}
                className={`avatar-btn ${profileForm.avatar === template.id ? 'avatar-active' : ''}`}
                onClick={() => setProfileForm({ ...profileForm, avatar: template.id })}
              >
                <PlayerAvatar avatarId={template.id} className="avatar-btn-img" label={template.name[lang]} />
                <span className="avatar-btn-name">{template.name[lang]}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="field">
          {t.flagLabel}
          <div className="flag-grid">
            {COUNTRIES.map((country) => (
              <button
                key={country.code}
                type="button"
                title={country.name[lang]}
                aria-label={country.name[lang]}
                className={`flag-btn ${profileForm.flag === country.code ? 'flag-active' : ''}`}
                onClick={() => setProfileForm({ ...profileForm, flag: country.code })}
              >
                <span className="flag-emoji">{flagEmoji(country.code)}</span>
                <span className="flag-code">{country.code}</span>
              </button>
            ))}
          </div>
        </div>
        {profileError && <div className="notice profile-error">{profileError}</div>}
        <div className="gameover-actions">
          <button type="button" className="btn btn-primary" onClick={saveProfileIdentity}>{t.saveProfile}</button>
          <button type="button" className="btn" onClick={() => setProfileEditorOpen(false)}>{t.cancel}</button>
        </div>
      </div>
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
      <div className="page landing" ref={rootRef}>
        <div className="landing-tools">{!user && guestAvatarButton}{fullscreenButton}{langToggle}</div>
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
                  <button type="button" className="btn landing-adventure" onClick={() => setScreen('adventure')}>
                    🗺 {t.adventure}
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
                  <button type="button" className="btn landing-adventure" onClick={() => setScreen('adventure')}>
                    🗺 {t.adventure}
                  </button>
                  <p className="landing-guest-note">{t.landingGuestNote}</p>
                </>
              )}
            </div>
            {authNoticeBar}
            {screenNoticeBar}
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
          <div className="landing-card card-pink">
            <span className="landing-card-icon">🗺</span>
            <h2>{t.featureAdventure}</h2>
            <p>{t.featureAdventureText}</p>
          </div>
        </div>
        <footer className="footer">{t.footer}</footer>
        {profileModal}
        {confirmModal}
        {storyDialogOverlay}
      </div>
    )
  }

  if (screen === 'adventure') {
    return (
      <div className="page adventure-page" ref={rootRef}>
        <header className="masthead adventure-masthead">
          <div className="header-tools">
            <button type="button" className="btn btn-small home-btn" onClick={() => setScreen('landing')}>
              ⌂ {t.home}
            </button>
            {user ? accountChip : (
              <>
                {guestAvatarButton}
                <button type="button" className="btn btn-small signin-btn" onClick={signInWithGoogle}>
                  {t.signInGoogle}
                </button>
              </>
            )}
            {fullscreenButton}
            {langToggle}
          </div>
          <h1>{t.adventureTitle}</h1>
          <p className="adventure-intro">{t.adventureIntro}</p>
          <div className="adventure-total">{t.starsTotal(totalStoryStars(adventure), STORY_OPPONENTS.length * 3)} · {t.starRule}</div>
          {authNoticeBar}
          {screenNoticeBar}
        </header>
        <div className="story-guide">
          <PlayerAvatar avatarId={selectedAvatar} className="story-guide-player" label={profile?.username || t.you} />
          <div>
            <strong>{profile?.username ? `${displayFlag} ${profile.username}`.trim() : t.you} · {t.yourTitle}: {playerTitle(adventure, lang)}</strong>
            <span>{t.chezzyGuide}</span>
          </div>
          <img src="/chezzy.svg" alt="CHEZZY" />
        </div>
        <div className="adventure-map">
          {STORY_CHAPTERS.map((chapter) => (
            <div key={chapter.id} className={`story-chapter scene-chapter-${chapter.id}`}>
              {sceneBackdrop(chapter.id)}
              <h2 className="chapter-title">{chapter.name[lang]}</h2>
              <div className="chapter-stages">
                {STORY_OPPONENTS.filter((stage) => stage.chapter === chapter.id).map((stage) => {
                  const locked = stage.id > adventure.unlocked
                  const stars = adventure.stars[stage.id] || 0
                  const boss = stage.id === STORY_OPPONENTS.length
                  const current = stage.id === adventure.unlocked && stars === 0
                  return (
                    <div key={stage.id} className={`stage-row ${stage.id % 2 === 0 ? 'stage-right' : 'stage-left'}`}>
                      <div className={`stage-node ${locked ? 'stage-locked' : ''} ${boss ? 'stage-boss' : ''} ${stars > 0 ? 'stage-cleared' : ''} ${current ? 'stage-current' : ''}`}>
                        <div className="stage-avatar-wrap">
                          {opponentAvatar(stage, `stage-avatar ${locked ? 'avatar-silhouette' : ''}`)}
                          {locked && <span className="stage-lock">🔒</span>}
                        </div>
                        <div className="stage-copy">
                          <div className="stage-kicker">
                            {t.stageLabel(stage.id)}{boss ? ` · 👑 ${t.bossStage}` : ''} · {locked ? '??? Elo' : t.stageElo(stage.elo)} · ⏱ {storyTimeControl(stage).minutes}+{storyTimeControl(stage).increment}
                          </div>
                          <h2>{locked ? t.lockedOpponent : stage.name}</h2>
                          <div className="stage-title">{locked ? t.lockedHint : stage.title[lang]}</div>
                          <p>{locked ? t.lockedHint : stage.story[lang]}</p>
                          {current && (
                            <div className="you-are-here">
                              <PlayerAvatar avatarId={selectedAvatar} className="you-are-here-avatar" label={profile?.username || t.you} />
                              📍 {t.youAreHere} · {playerTitle(adventure, lang)}
                            </div>
                          )}
                          <div className="stage-stars" aria-label={`${stars}/3`}>
                            {[1, 2, 3].map((n) => (
                              <span key={n} className={n <= stars ? 'star-on' : 'star-off'}>★</span>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-primary stage-play"
                          disabled={locked}
                          onClick={() => startStage(stage)}
                        >
                          {locked ? t.stageLocked : `▶ ${t.playStage}`}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
        <footer className="footer">{t.footer}</footer>
        {profileModal}
        {confirmModal}
        {storyDialogOverlay}
      </div>
    )
  }

  return (
    <div className="page game-page" ref={rootRef}>
      <header className="masthead game-masthead">
        <div className="header-tools">
          <button type="button" className="btn btn-small home-btn" onClick={() => guardedHome('landing')}>
            ⌂ {t.home}
          </button>
          {user ? accountChip : (
            <>
              {guestAvatarButton}
              <button type="button" className="btn btn-small signin-btn" onClick={signInWithGoogle}>
                {t.signInGoogle}
              </button>
            </>
          )}
          {fullscreenButton}
          {langToggle}
        </div>
        <h1 className="title-home" onClick={() => guardedHome('landing')}>CHEZ<span>ZTRO</span></h1>
        {config.mode === 'story' && config.stageId && (
          <div className="stage-banner">
            {t.stageLabel(config.stageId)} · {STORY_OPPONENTS[config.stageId - 1].name} · {t.stageElo(config.elo)}
          </div>
        )}
        {authNoticeBar}
        {screenNoticeBar}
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
                      {lastMove && lastMove.to === index && lastClass && (
                        <span
                          className={`move-badge badge-${lastClass.kind}`}
                          title={t.moveClass[lastClass.kind]}
                          aria-label={t.moveClass[lastClass.kind]}
                        >
                          {lastClass.badge}
                        </span>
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
                      <div className="class-summary">
                        {['w', 'b'].map((color) => (
                          <div key={color} className="class-summary-col">
                            <strong>{playerName(color)}</strong>
                            <span className="accuracy-line">
                              {t.accuracy}: {classSummary[color].accuracy === null ? '…' : `${classSummary[color].accuracy}%`}
                            </span>
                            {MOVE_CLASSES.filter((kind) => classSummary[color].counts[kind] > 0).map((kind) => (
                              <span key={kind} className={`class-count class-${kind}`}>
                                {classSummary[color].counts[kind]} {t.moveClass[kind]}
                              </span>
                            ))}
                          </div>
                        ))}
                      </div>
                      {classifications.filter(Boolean).length < sans.length && (
                        <p className="gameover-meta">{t.analyzingMoves}</p>
                      )}
                      {config.mode === 'story' && (
                        <p className="adventure-dialog">
                          {result.winner === 'draw'
                            ? t.adventureDraw
                            : (result.winner === 'white') === (config.humanColor === 'w')
                              ? t.adventureWin
                              : t.adventureLose}
                        </p>
                      )}
                      <div className="gameover-actions">
                        {config.mode === 'story' && config.stageId < STORY_OPPONENTS.length
                          && result.winner !== 'draw'
                          && (result.winner === 'white') === (config.humanColor === 'w') && (
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => startStage(STORY_OPPONENTS[config.stageId])}
                          >
                            {t.nextStage} ▶
                          </button>
                        )}
                        <button type="button" className="btn btn-primary" onClick={() => newGame(config)}>
                          {config.mode === 'story' ? t.retryStage : t.playAgain}
                        </button>
                        {config.mode === 'story' && (
                          <button type="button" className="btn" onClick={() => guardedHome('adventure')}>{t.backToMap}</button>
                        )}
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
              <button type="button" className="btn btn-primary" onClick={() => guardedNewGame()}>{t.newGame}</button>
              <button type="button" className="btn" onClick={guardedUndo} disabled={sans.length === 0}>{t.undo}</button>
              <button type="button" className="btn" onClick={guardedFlip}>{t.flipBoard}</button>
            </div>
            <div className="action-row">
              <button type="button" className="btn" onClick={() => askConfirm('draw', offerDraw)} disabled={gameOver}>{t.offerDraw}</button>
<button type="button" className="btn btn-danger" onClick={() => askConfirm('resign', resign)} disabled={gameOver}>{t.resign}</button>
            </div>
          </div>

          <div className="card">
            <h3>{t.setupTitle}</h3>
            {config.mode === 'story' && config.stageId && (
              <div className="story-clock-locked">
                🔒 {t.storyClockLocked} · ⏱ {t.timeControl(config.minutes, config.increment)}
                <span>{t.storyClockNote(config.minutes, config.increment)}</span>
              </div>
            )}
            <label className="field">
              {t.mode}
              <select value={setup.mode} disabled={config.mode === 'story' && Boolean(config.stageId)} onChange={(e) => setSetup({ ...setup, mode: e.target.value, stageId: null })}>
                <option value="ai">{t.vsChezzy}</option>
                <option value="story">🗺 {t.adventure}</option>
                <option value="2p">{t.twoPlayers}</option>
              </select>
            </label>
            {setup.mode === 'story' && (
              <button type="button" className="btn btn-primary btn-wide" onClick={() => guardedHome('adventure')}>
                🗺 {t.backToMap} · {t.starsTotal(totalStoryStars(adventure), STORY_OPPONENTS.length * 3)}
              </button>
            )}
            {setup.mode === 'ai' && (
              <>
                <label className="field">
                  {t.chezzyLevel}
                  <select value={setup.elo} disabled={config.mode === 'story' && Boolean(config.stageId)} onChange={(e) => setSetup({ ...setup, elo: Number(e.target.value) })}>
                    {ELO_CHOICES.map((elo) => (
                      <option key={elo} value={elo}>{elo} Elo · {t.eloName[elo]}</option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  {t.playAs}
                  <select value={setup.humanColor} disabled={config.mode === 'story' && Boolean(config.stageId)} onChange={(e) => setSetup({ ...setup, humanColor: e.target.value })}>
                    <option value="w">{t.playWhite}</option>
                    <option value="b">{t.playBlack}</option>
                  </select>
                </label>
              </>
            )}
            <label className="field">
              {t.clock}
              <select
                disabled={config.mode === 'story' && Boolean(config.stageId)}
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
                <option value="15+10">{t.timeControl(15, 10)}</option>
                <option value="20+10">{t.timeControl(20, 10)}</option>
              </select>
            </label>
            <button type="button" className="btn btn-primary btn-wide" disabled={config.mode === 'story' && Boolean(config.stageId)} onClick={guardedSetup}>{t.startWithSetup}</button>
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
                        {classifications[moveIndex] && (
                          <span className={`history-class class-${classifications[moveIndex].kind}`}>
                            {classifications[moveIndex].badge} {t.moveClass[classifications[moveIndex].kind]}
                          </span>
                        )}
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
            <label className="toggle">
              <input type="checkbox" checked={settings.typewriter !== false} onChange={(e) => setSettings({ ...settings, typewriter: e.target.checked })} />
              {t.typewriterSetting}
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
                  <span>{displayUsername ? `${displayFlag} ${displayUsername}`.trim() : shortName(googleName)}</span>
                  <span>{t.onlineRecord(profile.wins ?? 0, profile.draws ?? 0, profile.losses ?? 0)}</span>
                </div>
              </>
            ) : (
              <p className="guest-streak">{t.guestStreakInvite}</p>
            )}
            {ELO_CHOICES.map((elo) => (
              <div key={elo} className="stat-row">
                <span>CHEZZY · {elo}</span>
                <span>{t.statLine(stats[elo] || { w: 0, l: 0, d: 0 })}</span>
              </div>
            ))}
          </div>
        </aside>
      </main>

      <footer className="footer">
        {t.footer}
      </footer>
      {profileModal}
      {confirmModal}
      {storyDialogOverlay}
    </div>
  )
}
