import * as scene from './scene.js'
import { applySettings } from './preferences.js'
import { refreshThumbnails } from './thumbnail-queue.js'
import { reset } from './selection.js'
import { session, adopt, snapshot, save } from './edit-session.js'
import { update } from './edits.js'

// Only crossing a village boundary restores the camera and weather. Normal
// edits keep the player's current view when they undo a placement.
function showVillage(saved) {
  reset()
  const recolor = session.look.scheme !== saved.scene?.scheme
  adopt(saved)
  applySettings(true)
  if (recolor) refreshThumbnails()
  update(true)
  scene.restoreView(saved.view)
}
function historyStep(from, to) {
  if (!from.length) return
  const entry = from.pop()
  if (entry.scene) {
    to.push(snapshot())
    showVillage(entry)
    save()
  } else {
    reset()
    to.push({ state: session.state })
    session.state = entry.state
    update()
  }
}

export { showVillage, historyStep }
