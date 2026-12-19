import { findMoveForElo } from './engine.js'

self.onmessage = (event) => {
  const { id, state, elo } = event.data
  try {
    const result = findMoveForElo(state, elo)
    self.postMessage({ id, ok: true, result })
  } catch (error) {
    self.postMessage({ id, ok: false, error: String(error?.message || error) })
  }
}
