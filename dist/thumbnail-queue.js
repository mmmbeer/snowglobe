import * as scene from './scene.js'
import { cards } from './controls.js'
import { tiles } from './edit-session.js'

function refreshThumbnails() {
  observer.disconnect()
  for (const b of tiles.values()) observer.observe(b)
}
// Budget thumbnail generation for the shelf and the collection.
function thumbnailQueue(root, rootMargin = '0px') {
  const pending = new Set()
  let scheduled
  function paint() {
    scheduled = null
    const start = performance.now()
    for (const img of pending) {
      pending.delete(img)
      if (!img.isConnected || img.parentElement.hidden) continue
      observer.unobserve(img)
      img.src = scene.thumbnail(img.dataset.id)
      if (performance.now() - start > 8) break
    }
    if (pending.size) scheduled = requestAnimationFrame(paint)
  }
  const observer = new IntersectionObserver(entries => {
    for (const e of entries) {
      const img = e.target
      if (e.isIntersecting && img.isConnected) {
        pending.add(img)
      } else pending.delete(img)
    }
    if (pending.size && scheduled == null) scheduled = requestAnimationFrame(paint)
  }, { root, rootMargin })
  return {
    observe: b => observer.observe(b.firstChild),
    disconnect() {
      observer.disconnect()
      if (scheduled != null) cancelAnimationFrame(scheduled)
      pending.clear()
      scheduled = null
    },
  }
}
const observer = thumbnailQueue(cards, '0px 40px')

export { refreshThumbnails, thumbnailQueue, observer }
