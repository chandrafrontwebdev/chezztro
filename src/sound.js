let audioContext = null
let muted = false

export function setMuted(value) {
  muted = value
}

function ensureContext() {
  if (!audioContext) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext
    if (!AudioCtor) return null
    audioContext = new AudioCtor()
  }
  if (audioContext.state === 'suspended') audioContext.resume()
  return audioContext
}

function blip(frequency, startOffset, duration, type = 'square', volume = 0.05) {
  const ctx = ensureContext()
  if (!ctx || muted) return
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  const startAt = ctx.currentTime + startOffset
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, startAt)
  gain.gain.setValueAtTime(volume, startAt)
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(startAt)
  oscillator.stop(startAt + duration)
}

export const playSound = {
  move() {
    blip(440, 0, 0.09)
    blip(660, 0.05, 0.08)
  },
  capture() {
    blip(220, 0, 0.1, 'sawtooth', 0.06)
    blip(880, 0.06, 0.1)
  },
  check() {
    blip(988, 0, 0.1)
    blip(988, 0.13, 0.14)
  },
  castle() {
    blip(523, 0, 0.09)
    blip(659, 0.08, 0.09)
    blip(784, 0.16, 0.12)
  },
  win() {
    ;[523, 659, 784, 1047].forEach((freq, i) => blip(freq, i * 0.12, 0.16))
  },
  lose() {
    ;[392, 330, 262, 196].forEach((freq, i) => blip(freq, i * 0.14, 0.18, 'triangle', 0.07))
  },
  select() {
    blip(740, 0, 0.05, 'square', 0.03)
  },
}
