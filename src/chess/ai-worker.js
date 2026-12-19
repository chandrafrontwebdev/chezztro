import { findMoveForElo } from './engine.js'
import { classifyMove } from './classify.js'

self.onmessage = (event) => {
  const { id, type, state, elo, move, ply } = event.data
  try {
    if (type === 'classify') {
      const result = classifyMove(state, move, ply)
      self.postMessage({ id, type, ok: true, result })
      return
    }
    const result = findMoveForElo(state, elo)
    self.postMessage({ id, type: 'move', ok: true, result })
  } catch (error) {
    self.postMessage({ id, type: type || 'move', ok: false, error: String(error?.message || error) })
  }
}
