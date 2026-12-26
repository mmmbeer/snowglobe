import * as scene from './scene.js'
import { clearPreview, preview } from './edits.js'
import { passage } from './passages.js'
import { spot, rimPlacement, valid, onBoard, needsGrowth } from './village.js'
import { streamSnap } from './streams.js'
import { toolbox, session } from './edit-session.js'
import { variations, variantOf, building, pond, brush, scalable } from './models.js'

function candidate(p) {
  let o = spot(toolbox.moving?.key || 'new', toolbox.chosen, p.x, p.z, toolbox.angle, toolbox.size)
  if (variations(toolbox.chosen) > 1) o.variant = toolbox.moving ? variantOf(toolbox.moving) : toolbox.style
  if (toolbox.moving) {
    if (toolbox.moving.auto) o.auto = true
    if (toolbox.moving.fenceSpan) o.fenceSpan = toolbox.moving.fenceSpan
    o.paint = toolbox.moving.paint
    o.off = toolbox.moving.off
    if (toolbox.moving.lighting) o.lighting = toolbox.moving.lighting
  }
  return rimPlacement(o, canPlace)
}
function canPlace(o) {
  return valid(o, session.state.pieces, building(o.id) ? session.board.manualWater : session.board.water)
}
function snapStream(p) {
  return streamSnap(p, session.board.lines, session.board.pieces.filter(o => pond(o.id)))
}
function hover(coords) {
  let p = scene.project(coords.x, coords.y)
  toolbox.cursor = coords
  if (!toolbox.chosen || !onBoard(p, toolbox.chosen)) {
    clearPreview()
    scene.mark(toolbox.selected)
    scene.linePreview()
    return
  }
  if (toolbox.circleMode) {
    scene.mark(null)
    scene.linePreview(null, toolbox.chosen, p)
    return
  }
  if (toolbox.chosen === 'river') {
    const hit = snapStream(p)
    scene.mark(null)
    scene.linePreview(null, toolbox.chosen, hit?.point)
    return
  }
  let o = candidate(p)
  const ok = brush(toolbox.chosen) || canPlace(o)
  if (ok && (needsGrowth(o) || (toolbox.moving ? editable(o) || pond(o.id) : passage(o)))) preview(o)
  else clearPreview()
  scene.mark(o, ok, !toolbox.moving || editable(o), true)
}
function dragToPlace(id) {
  return id === 'bridge' || pond(id) || (id === 'fence' && !!toolbox.moving)
}
const editable = o => o && (building(o.id) || scalable(o.id) || o.id === 'bridge')

export { canPlace, hover, dragToPlace, editable, candidate, snapStream }
