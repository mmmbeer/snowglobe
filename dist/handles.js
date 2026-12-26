import * as scene from './scene.js'
import { $, button, settings, ctx, edits, camera, view } from './controls.js'
import { PI, scalable, items } from './models.js'
import { busy } from './ui/loading.js'
import { editable, canPlace } from './drop.js'
import { handlePositions, turnOnRing, turnFromDrag, moveFromDrag } from './ui/gizmo.js'
import { preview, clearPreview } from './edits.js'
import { rimPlacement, canTurnHouse, valid } from './village.js'
import { toolbox, pointers, session } from './edit-session.js'

const circle = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
circle.id = 'turn-ring'
circle.setAttribute('aria-hidden', 'true')
circle.innerHTML = `
  <g class="trail">
    <path d="M-1 0A1 1 0 0 1 1 0" stroke="#41251a" stroke-width="4" opacity=".48" stroke-dasharray="5 5"/>
    <path d="M-1 0A1 1 0 0 1 1 0" stroke="currentColor" stroke-width="2" stroke-dasharray="5 5"/>
    <path d="M-1 0A1 1 0 0 0 1 0" stroke="#53291c" stroke-width="5"/>
    <path d="M-1 0A1 1 0 0 0 1 0" stroke="currentColor" stroke-width="3"/>
    <circle class="rim" r="1" stroke="transparent" stroke-width="24"/>
  </g>
  <g fill="currentColor" stroke="#53291c" stroke-width="1.5" stroke-linejoin="round">
    <path class="left" d="M-7 0L6 -6 4 0 6 6Z"/>
    <path class="right" d="M7 0L-6 -6 -4 0 -6 6Z"/>
    <circle class="heading" r="4.5"/>
  </g>
`
$('#handles').append(circle)
const trail = circle.querySelector('.trail')
const bearing = circle.querySelector('.heading')
const arrows = [circle.querySelector('.left'), circle.querySelector('.right')]
let ringWidth, ringHeight
function drawRing({ x, y, r, h }, heading, ok) {
  if (circle.style.display !== 'block') circle.style.display = 'block'
  circle.style.transform = 'translate(' + x + 'px,' + y + 'px)'
  circle.classList.toggle('blocked', !ok)
  if (r !== ringWidth || h !== ringHeight) {
    ringWidth = r
    ringHeight = h
    trail.setAttribute('transform', 'scale(' + r + ' ' + h + ')')
    // Place the arrowheads on the front arc, along its two tangents.
    for (const [i, arrow] of arrows.entries()) {
      const side = i ? 1 : -1
      const slope = -side * Math.atan2(0.5 * h, 0.866 * r) * 180 / PI
      arrow.setAttribute('transform', 'translate(' + side * r / 2 + ' ' + h * 0.866 + ') rotate(' + slope + ')')
    }
  }
  bearing.setAttribute('cx', r * Math.sin(heading))
  bearing.setAttribute('cy', h * Math.cos(heading))
}
const moveHandle = button($('#handles'), 'Move', 'Drag to move piece')
const turnHandle = button($('#handles'), 'TurnBoth', 'Drag left or right to rotate piece')
function bindHandleKeys(moveByTap, turn) {
  moveHandle.onclick = e => {
    if (!e.detail) moveByTap()
  }
  turnHandle.onclick = e => {
    if (!e.detail && toolbox.selected) turn(1)
  }
}
const handles = [moveHandle, turnHandle]
const controls = [...handles, circle]
let handleBounds, center
function measureHandleBounds() {
  const side = getComputedStyle($('#toolset')).display === 'contents'
  const pad = 30
  const top = settings.getBoundingClientRect().bottom + pad
  const bottom = ctx.getBoundingClientRect().top - pad
  return {
    left: pad + (side ? edits.getBoundingClientRect().right : 0),
    right: (side ? camera.getBoundingClientRect().left : innerWidth) - pad,
    top: Math.min(top, Math.max(pad, bottom)),
    bottom,
  }
}
function layoutHandles(o, ok = true) {
  if (!editable(o)) {
    if (circle.style.display === 'none') return
    circle.style.display = 'none'
    for (const b of handles) b.hidden = true
    handleBounds = null
    return
  }
  handleBounds ??= measureHandleBounds()
  const anchor = scene.handleAnchor(o)
  const positions = handlePositions(anchor, handleBounds)
  const { move, rotate } = positions
  center = anchor
  drawRing(positions, anchor.heading, ok)
  for (const [button, point] of [[moveHandle, move], [turnHandle, rotate]]) {
    if (button.hidden) button.hidden = false
    button.style.transform = 'translate(' + point.x + 'px,' + point.y + 'px)'
  }
}
scene.onCamera(() => layoutHandles(toolbox.drag?.proposal || toolbox.selected))
function startEdit(e, mode) {
  const { clientX: x, clientY: y, pointerId } = e
  e.currentTarget.setPointerCapture(pointerId)
  pointers.set(pointerId, { x, y })
  toolbox.drag = { mode, x, y, moved: false, original: toolbox.selected, start: scene.project(x, y), center, last: { x, y } }
}
controls.forEach((b, i) => {
  b.onpointerdown = e => {
    if (!toolbox.selected || e.button !== 0 || pointers.size || busy()) return
    e.preventDefault()
    startEdit(e, ['move', 'turn', 'ring'][i])
  }
  b.oncontextmenu = e => e.preventDefault()
  // Capture on the actual button, including on touch browsers with implicit
  // capture. The handle can move under the finger without losing the drag.
  b.onpointermove = e => { if (pointers.has(e.pointerId)) view.onpointermove(e) }
  b.onpointerup = e => { if (pointers.has(e.pointerId)) view.onpointerup(e) }
  b.onpointercancel = e => view.onpointercancel(e)
})
function proposed(d, x, y) {
  if (d.mode === 'ring') {
    const point = { x, y }
    const piece = d.proposal || d.original
    const next = turnOnRing(piece, d.center, d.last, point)
    if (next !== piece) d.last = point
    return rimPlacement(next)
  }
  if (d.mode === 'turn') return rimPlacement(turnFromDrag(d.original, x - d.x))
  return rimPlacement(moveFromDrag(d.original, d.start, scene.project(x, y)), canPlace)
}
function acceptable(n, old) {
  if (scalable(n.id) || n.id === 'bridge') return canPlace(n)
  if (n.x === old.x && n.z === old.z) return canTurnHouse(n, session.state.pieces)
  return valid(n, session.state.pieces, session.board.manualWater)
}
function editPreview(d, x, y) {
  const o = (d.proposal = proposed(d, x, y))
  const ok = acceptable(o, d.original)
  if (ok) preview(o)
  else clearPreview()
  scene.mark(o, ok, true)
  layoutHandles(o, ok)
  const degrees = ((Math.round(o.a * 180 / PI) % 360) + 360) % 360
  const label = d.mode === 'turn' || d.mode === 'ring'
    ? degrees + '°' + (ok ? '' : ' · No room')
    : ok ? items[o.id].name : 'No room'
  if (ctx.firstChild.textContent !== label) ctx.firstChild.textContent = label
}
function editMoved(d, x, y) {
  return d.mode === 'turn' ? Math.abs(x - d.x) >= 1 : Math.hypot(x - d.x, y - d.y) >= 5
}
function invalidateBounds() { handleBounds = null }

export { acceptable, layoutHandles, editMoved, proposed, startEdit, editPreview, controls, bindHandleKeys, invalidateBounds }
