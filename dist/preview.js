import { previewLayout } from './village.js'

// Allow one active calculation and retain only the newest pending position.
// A completed gesture invalidates both, even when the next drag uses the same key.
export function layoutPreview(paint, restore) {
  let worker, unavailable = typeof Worker === 'undefined'
  let session = 0, sent = -1, active, pending, drawn = false
  let timer, last = -Infinity
  function schedule() {
    if (active || timer != null || !pending) return
    timer = setTimeout(run, Math.max(0, 74 - (performance.now() - last)))
  }
  function finish(layout) {
    const job = active
    active = null
    if (job?.session === session) {
      drawn = true
      paint(layout, job.piece)
    }
    schedule()
  }
  function fallback() {
    worker?.terminate()
    worker = null
    unavailable = true
    if (active?.session === session) pending ??= active
    active = null
    schedule()
  }
  function run() {
    timer = null
    active = pending
    pending = null
    last = performance.now()
    const { state, piece } = active
    if (unavailable) return finish(previewLayout(state, piece, true))
    try {
      if (!worker) {
        worker = new Worker(new URL('./layout-worker.js', import.meta.url), { type: 'module' })
        worker.onmessage = e => finish(e.data)
        worker.onerror = worker.onmessageerror = fallback
      }
      worker.postMessage({ state: sent === session ? undefined : state, piece })
      sent = session
    } catch {
      fallback()
    }
  }
  return {
    request(state, piece) {
      pending = { state, piece, session }
      schedule()
    },
    clear(revert = true) {
      if (timer != null) clearTimeout(timer)
      timer = pending = null
      session++
      if (drawn && revert) restore()
      drawn = false
    },
  }
}
