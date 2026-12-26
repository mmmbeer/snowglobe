import * as T from './vendor/three.module.min.js'
import { PI, scalable, hypot, pond, items, building, variantOf, brush, model } from './models.js'
import { animation, liveScene, cam, refresh, selection, renderer, attachLight } from './render-stage.js'
import { disposeFigure, deckHeight } from './figures.js'
import { fenceWidth } from './fences.js'
import { instances, bridges } from './scene-pieces.js'
import { lightType } from './interiors.js'
import { onPond, dist, sampleLine, pt } from './village.js'
import { previewSnow } from './terrain.js'
import { project, ray, W, H, ringSize } from './camera.js'
import { scheme } from './colors.js'
import { smoothLine } from './streets.js'

const ring = new T.Mesh(
  new T.RingGeometry(0.97, 1.02, 72),
  new T.MeshBasicMaterial({ color: 0xffbf60, side: T.DoubleSide, transparent: true, opacity: 0.97 }),
)
ring.rotation.x = -PI / 2
ring.visible = false
animation.add(ring)
const front = new T.Mesh(new T.ConeGeometry(0.23, 0.38, 3), ring.material)
front.geometry.rotateX(PI / 2)
animation.add(front)
export function pick(x, y, touch = false) {
  let p = project(x, y)
  let hit = ray.intersectObjects(liveScene.pickable, false)[0]
  if (hit) return hit.object.userData.piece
  // Give small ornaments a little forgiveness on touch without overriding
  // a direct hit on a neighboring piece.
  if (touch) {
    let nearest, best = 15
    const v = new T.Vector3()
    for (const o of liveScene.data.pieces) {
      if (!scalable(o.id)) continue
      v.set(o.x, 0.1, o.z).project(cam)
      const distance = hypot(x - (1 + v.x) * W / 2, y - (1 - v.y) * H / 2)
      if (distance < best) {
        best = distance
        nearest = o
      }
    }
    if (nearest) return nearest
  }
  const ice = liveScene.data.pieces.find(o => pond(o.id) && onPond(p, o))
  if (ice) return ice
  const square = liveScene.data.squares.find(q => dist(q, p) < q.r)
  if (square) {
    const lane = liveScene.data.lines.find(l => l.key === square.line)
    if (lane) return lane
  }
  for (let i = liveScene.data.lines.length - 1; i >= 0; i--) {
    const l = liveScene.data.lines[i]
    let points = pickSamples.get(l)
    if (!points) pickSamples.set(l, points = sampleLine(l))
    const reach = (l.width / 2 || items[l.id].r) + .11
    if (points.some(q => dist(q, p) < reach)) return l
  }
}
const pickSamples = new WeakMap()
export function personPosition(o) {
  const p = liveScene.life?.people.get(o.key)
  return p ? { x:p.x, z:p.z, a:p.a } : { x:o.x, z:o.z, a:o.a }
}
export function mark(o, valid = true, preview = false, placing = false) {
  refresh.overlayChanged = true
  const person = items[o?.id]?.group === 'People'
  selection.selectedPerson = person && !preview ? o.key : null
  const movingModel = preview && o && (person || scalable(o.id) || building(o.id) || o.id === 'bridge')
  const original = movingModel ? instances.get(o.key)?.m : undefined
  if (original !== selection.hiddenPiece) {
    if (selection.hiddenPiece) selection.hiddenPiece.visible = true
    selection.hiddenPiece = original
    if (original) original.visible = false
    renderer.shadowMap.needsUpdate = true
    refresh.dirty = true
  }
  const type = o && building(o.id) ? lightType(o, items[o.id]) : null
  const reuse = (movingModel || (preview && o && pond(o.id))) && selection.ghost?.userData.id === o.id && selection.ghost.userData.off === o.off
    && selection.ghost.userData.type === type && selection.ghost.userData.paint === o.paint && selection.ghost.userData.variant === variantOf(o)
  if (selection.ghost && !reuse) {
    selection.ghostLight?.dispose()
    selection.ghostLight = null
    disposeFigure(selection.ghost)
    animation.remove(selection.ghost)
    selection.ghost = null
  }
  front.visible = false
  ring.visible = false
  if (!o || o.points) return
  const here = selection.selectedPerson ? personPosition(o) : o
  const height = person ? deckHeight(here,bridges) : 0
  ring.position.set(here.x, height+.061, here.z)
  ring.scale.setScalar(ringSize(o))
  ring.material.color.set(valid ? 0xffad29 : 0xda1834)
  // Avoid drawing a second footprint beneath the draggable ring.
  ring.visible = !(building(o.id) || scalable(o.id) || o.id === 'bridge') || o.key === 'new' || placing
  if (ring.visible && building(o.id)) {
    front.visible = true
    const p = pt(o, 0, ringSize(o))
    front.position.set(p.x, 0.07, p.z)
    front.rotation.y = o.a
  }
  if (preview && !brush(o.id)) {
    if (!reuse) {
      selection.ghost = model(o.id, o.off, o.paint, variantOf(o))
      selection.ghostLight = attachLight(selection.ghost, o, type)
      if (selection.ghostLight) selection.ghost.add(selection.ghostLight.group)
      Object.assign(selection.ghost.userData, { type, id: o.id, paint: o.paint, off: o.off, variant: variantOf(o) })
      animation.add(selection.ghost)
    }
    selection.ghost.position.set(o.x, height + (movingModel ? 0.006 : 0.122), o.z)
    selection.ghost.scale.set(o.s * fenceWidth(o), o.s, o.s)
    selection.ghost.rotation.y = o.a
  }
}
const snapRing = new T.Mesh(
  new T.RingGeometry(0.29, 0.39, 40),
  new T.MeshBasicMaterial({ color: 0xffd681, side: T.DoubleSide, depthTest: false }),
)
snapRing.rotation.x = -PI/2
snapRing.visible = false
animation.add(snapRing)
// Reuse the real panels during a stroke without regenerating the village.
const fenceDraft = new T.Group()
animation.add(fenceDraft)
export function fencePreview(panels, blocked) {
  refresh.overlayChanged = true
  previewSnow('fence', panels)
  while (fenceDraft.children.length < panels.length) fenceDraft.add(model('fence'))
  for (const [i, part] of fenceDraft.children.entries()) {
    const o = panels[i]
    part.visible = !!o
    if (!o) continue
    part.position.set(o.x, .006, o.z)
    part.rotation.y = o.a
    part.scale.set(o.s * fenceWidth(o), o.s, o.s)
  }
  snapRing.visible = !!blocked
  if (blocked) snapRing.position.set(blocked.x, .09, blocked.z)
}
export function linePreview(points, id, snap, prepared = false) {
  refresh.overlayChanged = true
  previewSnow(id, points)
  if (fenceDraft.children.length) fenceDraft.clear()
  snapRing.visible = !!snap
  if (snap) snapRing.position.set(snap.x, 0.09, snap.z)
  // Pointer samples can arrive much faster than rendered frames. Keep
  // every point in the stroke, but only build the last visible tube.
  pendingStroke = points?.length > 1 ? { points, id, prepared } : null
  if (!pendingStroke && selection.dragLine) {
    animation.remove(selection.dragLine)
    selection.dragLine.geometry.dispose()
    selection.dragLine = null
  }
}
const strokeMaterial = new T.MeshBasicMaterial({ transparent: true, opacity: .73 })
let pendingStroke
function drawStroke() {
  let { points, id, prepared } = pendingStroke
  pendingStroke = null
  if (!prepared && points.length > 2) points = smoothLine({ points, id }).points
  if (points.length < 2) return
  const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(p.x, .012, p.z)))
  const geometry = new T.TubeGeometry(curve, points.length * 2, items[id].r, 8, false)
  strokeMaterial.color.set(id === 'river' ? scheme.ice : scheme.gold)
  if (selection.dragLine) {
    selection.dragLine.geometry.dispose()
    selection.dragLine.geometry = geometry
  } else {
    selection.dragLine = new T.Mesh(geometry, strokeMaterial)
    selection.dragLine.scale.y = .25
    animation.add(selection.dragLine)
  }
}

export { ring, front, snapRing, fenceDraft, pendingStroke, drawStroke }
