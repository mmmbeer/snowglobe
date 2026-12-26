import * as scene from './scene.js'
import { busy } from './ui/loading.js'
import { candidate, canPlace, editable, dragToPlace, hover, snapStream } from './drop.js'
import { clashes } from './footprints.js'
import { clearPreview, commit } from './edits.js'
import { context, reset, moveByTap, turn } from './selection.js'
import { editMoved, proposed, acceptable, startEdit, editPreview, controls } from './handles.js'
import { fenceRun } from './fences.js'
import { onBoard, strokePoint, dist, valid, maxExtent, circleStroke, inside, pinStreamPonds } from './village.js'
import { redo, undo } from './toolbar.js'
import { say, view, $ } from './controls.js'
import { sound } from './audio/panel.js'
import { streamStroke } from './streams.js'
import { toolbox, change, nextStyle, unique, session, remove, pointers, endDrag } from './edit-session.js'
import { variations, building, plans, items, decoration, brush } from './models.js'

function tap(x, y, touch) {
  let p = scene.project(x, y)
  if (toolbox.chosen) {
    let o = candidate(p)
    if (!canPlace(o)) {
      clearPreview()
      scene.mark(null)
      say(onBoard(p, toolbox.chosen) ? 'Choose a clear patch of snow' : 'Place the piece on the snow')
      return
    }
    commit(() => {
      if (toolbox.moving) o = change(toolbox.moving, o)
      else {
        if (variations(o.id) > 1) nextStyle.set(o.id, (toolbox.style + 1) % variations(o.id))
        o.key = unique()
        session.state.pieces.push(o)
      }
    })
    if (!toolbox.moving && editable(o)) sound.play(o.id, building(o.id) ? plans[Number(o.id.slice(1))] : null)
    scene.mark(null)
    // Keep planting ordinary trees in a single session. Cycle the shape,
    // retaining the chosen size. Select a planted tree to edit it.
    if (!toolbox.moving && items[o.id].group === 'Trees' && !decoration(o.id)) {
      toolbox.style = nextStyle.get(o.id)
      context()
      return
    }
    if (toolbox.moving || editable(o)) {
      reset('select', o)
    }
    return
  }
  let hit = scene.pick(x, y, touch)
  if (toolbox.tool === 'erase') {
    if (hit) commit(() => remove(hit))
    return
  }
  if (toolbox.tool === 'pan') return
  toolbox.selected = hit
  context()
}
function endEdit(d, e) {
  if (!d.moved && !editMoved(d, e.clientX, e.clientY)) {
    if (d.mode === 'turn' || d.mode === 'ring') say('Drag around the circle or slide the red handle')
    else if (d.mode === 'move') moveByTap()
    return
  }
  const n = proposed(d, e.clientX, e.clientY)
  if (n.x === d.original.x && n.z === d.original.z && n.a === d.original.a) {
    clearPreview()
  } else if (acceptable(n, d.original)) {
    clearPreview(false)
    commit(() => {
      toolbox.selected = change(d.original, n)
    })
  } else {
    clearPreview()
    say('Choose a clear patch of snow')
  }
  context()
}

function appendPoint(d, p, spacing) {
  const last = d.path.at(-1)
  const point = strokePoint(p, toolbox.chosen, toolbox.size, !!last)
  if (!point || (last && dist(last, point) <= spacing)) return false
  d.path.push(point)
  return true
}
function traceFence(d, p, preview = false) {
  if (!appendPoint(d, p, .055 * toolbox.size) && preview) return
  return fenceRun(d.path, toolbox.size, session.state.pieces, (panel, previous) =>
    valid(panel, session.state.pieces, session.board.water, maxExtent) && !previous.some(other => clashes(panel,other)))
}
function bindGestures() {
  view.oncontextmenu = (e) => e.preventDefault()
  view.onpointerdown = (e) => {
    view.setPointerCapture(e.pointerId)
    let { clientX: x, clientY: y } = e
    pointers.set(e.pointerId, { x, y })
    if (pointers.size > 1) {
      clearPreview()
      endDrag()
      context()
      scene.linePreview()
      scene.mark(null)
      return
    }
    // Lock the gesture at pointer-down. Only an intentional second pointer
    // can switch an active stroke to camera control.
    const mousePan = e.pointerType !== 'touch' && (e.button === 2 || e.shiftKey)
    const mode = mousePan || toolbox.tool === 'pan' ? 'pan'
      : toolbox.chosen === 'fence' && !toolbox.moving ? 'fence'
      : toolbox.circleMode ? 'circle'
      : brush(toolbox.chosen) ? 'draw'
      : dragToPlace(toolbox.chosen) ? 'place' : 'orbit'
    if (mode === 'orbit' && editable(toolbox.selected) && scene.pick(x, y, e.pointerType === 'touch')?.key === toolbox.selected.key) {
      startEdit(e, 'body')
      return
    }
    toolbox.drag = { mode, x, y, lastX: x, lastY: y, moved: false, path: [] }
    if (mode === 'orbit' || mode === 'pan') return
    scene.holdFraming(true)
    if (mode === 'place') return hover({ x, y })
    scene.mark(null)
    const p = scene.project(x, y)
    if (mode === 'circle') {
      toolbox.drag.center = strokePoint(p, toolbox.chosen, toolbox.size, false)
      scene.linePreview(null, toolbox.chosen, toolbox.drag.center)
      return
    }
    if (appendPoint(toolbox.drag, p, 0) && toolbox.chosen === 'river') {
      toolbox.drag.startSnap = snapStream(p)
      scene.linePreview(null, toolbox.chosen, toolbox.drag.startSnap?.point)
    }
  }
  view.onpointermove = (e) => {
    let { clientX: x, clientY: y } = e
    if (!pointers.has(e.pointerId)) {
      if (toolbox.chosen && !pointers.size) hover({ x, y })
      return
    }
    let prev = pointers.get(e.pointerId)
    pointers.set(e.pointerId, { x, y })
    if (pointers.size === 2) {
      let other = [...pointers.entries()].find(([k]) => k !== e.pointerId)[1]
      let delta = (p) => Math.hypot(other.x - p.x, other.y - p.y)
      if (delta(prev) > 1) {
        scene.scale(delta({ x, y }) / delta(prev), (other.x + x) / 2, (other.y + y) / 2, true)
        scene.pan((x - prev.x) * 0.5, (y - prev.y) * 0.5)
      }
      return
    }
    if (!toolbox.drag) return
    let d = toolbox.drag
    if (!d.moved && !editMoved(d, x, y)) return
    d.moved = true
    if (d.original) return editPreview(d, x, y)
    if (d.mode === 'place') return hover({ x, y })
    let dx = x - d.lastX,
      dy = y - d.lastY
    if (d.mode === 'fence') {
      const p = scene.project(x,y)
      const result = traceFence(d, p, true)
      if (!result) return
      const { panels, blocked } = result
      scene.fencePreview(panels, blocked ? p : null)
    } else if (d.mode === 'circle') {
      if (d.center) scene.linePreview(circleStroke(d.center, scene.project(x, y), toolbox.chosen), toolbox.chosen, d.center, true)
    } else if (d.mode === 'draw') {
      let p = scene.project(x, y)
      if (appendPoint(d, p, .11)) {
        if (toolbox.chosen === 'river') {
          const hit = snapStream(p)
          if (d.path.length === 1) d.startSnap = hit
          scene.linePreview(streamStroke(d.path, d.startSnap, hit), toolbox.chosen, hit?.point, true)
        } else scene.linePreview(d.path, toolbox.chosen)
      }
    } else if (d.mode === 'pan') scene.pan(dx, dy)
    else if (d.mode === 'orbit') scene.orbit(dx, dy)
    scene.mark(toolbox.selected)
    d.lastX = x
    d.lastY = y
  }
  view.onpointerup = (e) => {
    if (!pointers.delete(e.pointerId)) return
    const d = toolbox.drag
    endDrag()
    if (!d) {
      context()
      return
    }
    if (d.original) return endEdit(d, e)
    if (d.mode === 'place') {
      // Use the final position even when there were no intermediate move events.
      return tap(e.clientX, e.clientY, e.pointerType === 'touch')
    }
    if (d.mode === 'fence') {
      scene.linePreview()
      if (!d.moved && !editMoved(d,e.clientX,e.clientY)) return tap(e.clientX,e.clientY,e.pointerType === 'touch')
      const { panels, blocked } = traceFence(d, scene.project(e.clientX,e.clientY))
      if (!panels.length) return say(blocked ? 'Start on clear snow' : 'Drag farther to draw a fence')
      commit(() => {
        for (const panel of panels) session.state.pieces.push({ ...panel, key: unique() })
      })
      sound.play('fence')
      if (blocked) say('Fence stopped at an obstacle')
      return
    }
    if (d.mode === 'circle') {
      scene.linePreview()
      if (!d.center) return say('Start the circle on the snow')
      const points = circleStroke(d.center, scene.project(e.clientX, e.clientY), toolbox.chosen)
      if (!points.length) return say('Drag farther from the center or start away from the rim')
      commit(() => session.state.lines.push({ key: unique(), id: toolbox.chosen, curved: true, points }))
      return
    }
    if (d.mode === 'draw') {
      scene.linePreview()
      scene.mark(null)
      let p = scene.project(e.clientX, e.clientY)
      if (d.path.length) appendPoint(d, p, .08)
      if (d.path.length < 2) {
        say('Drag across the snow to draw')
        return
      }
      const hit = toolbox.chosen === 'river' && inside(p) ? snapStream(p) : null
      const points = toolbox.chosen === 'river' ? streamStroke(d.path, d.startSnap, hit) : d.path
      if (points.length < 2 || !points.some(q => dist(q, points[0]) > 0.15)) return
      commit(() => {
        if (toolbox.chosen === 'river') pinStreamPonds(session.state, session.board, points, [d.startSnap, hit])
        session.state.lines.push({ key: unique(), id: toolbox.chosen, points })
      })
      if (hit || d.startSnap) say('Stream connected')
    } else if (!d.moved && e.button === 0) tap(e.clientX, e.clientY, e.pointerType === 'touch')
  }
  for (const target of [view, ...controls]) {
    target.onlostpointercapture = e => {
      if (pointers.has(e.pointerId)) view.onpointercancel(e)
    }
  }
  view.onpointercancel = (e) => {
    if (!pointers.delete(e.pointerId)) return
    endDrag()
    clearPreview()
    context()
    scene.linePreview()
  }
  view.onpointerleave = () => {
    if (toolbox.drag) return
    toolbox.cursor = null
    clearPreview()
    scene.linePreview()
    scene.mark(toolbox.selected)
  }
  view.onwheel = (e) => {
    e.preventDefault()
    if (pointers.size) return
    scene.scale(Math.exp(-Math.sign(e.deltaY) * 0.126), e.clientX, e.clientY)
    if (toolbox.chosen) hover({ x: e.clientX, y: e.clientY })
  }
  window.onkeydown = (e) => {
    if (busy() || $('dialog[open]')) return
    if (pointers.size && e.key !== 'Escape') return
    if (e.key === 'Escape') reset()
    if (e.key.toLowerCase() === 'r' && (toolbox.chosen || toolbox.selected) && !brush(toolbox.chosen || toolbox.selected.id))
      turn(e.shiftKey ? -1 : 1)
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      ;(e.shiftKey ? redo : undo).click()
    }
    if (e.key === 'Delete' && toolbox.selected) {
      commit(() => remove(toolbox.selected))
      reset()
    }
  }
}

export { bindGestures }
