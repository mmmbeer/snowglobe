import { clamp, contains, move, resize, rotate, slotPoint } from './layout.js'
import { placement } from './art.js'

const corners = [
  [-1, -1, 'top left'],
  [1, -1, 'top right'],
  [-1, 1, 'bottom left'],
  [1, 1, 'bottom right'],
  [-1, 0, 'left'],
  [1, 0, 'right'],
  [0, -1, 'top'],
  [0, 1, 'bottom'],
]
const arrows = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

export function attachHandles({
  dialog,
  preview,
  draft,
  photos,
  labels,
  change,
  draw,
  edit,
  upload,
  reset,
  locked,
  icon,
}) {
  const surface = preview.parentElement
  const outline = surface.querySelector('.card-selection')
  const controls = dialog.querySelector('.object-tools')
  const framing = dialog.querySelector('.framing')
  const tip = dialog.querySelector('.proof small')
  function frameButton(label, glyph, extraClass = '') {
    const button = document.createElement('button')
    button.type = 'button'
    button.className = ('frame-grip ' + extraClass).trim()
    button.title = label
    button.setAttribute('aria-label', label)
    button.innerHTML = icon(glyph)
    outline.append(button)
    return button
  }
  const frameGrip = frameButton('Move frame', 'Move')
  const handles = corners.map(([hx, hy, label]) => {
    const b = document.createElement('button')
    b.dataset.hx = hx
    b.dataset.hy = hy
    b.style.left = (hx + 1) * 50 + '%'
    b.style.top = (hy + 1) * 50 + '%'
    b.style.cursor = (hx === 0 ? 'ns' : hy === 0 ? 'ew' : hx === hy ? 'nwse' : 'nesw') + '-resize'
    b.setAttribute('aria-label', 'Resize from ' + label)
    b.type = 'button'
    outline.append(b)
    return b
  })
  const rotateGrip = frameButton('Rotate frame', 'RotateCw', 'rotate-grip')
  let active = null,
    drag = null,
    ink = [],
    zoomInput = null
  const boxFor = (hit) => (hit.kind === 'text' ? ink[hit.i] : draft().photos[hit.i])
  const nameFor = (hit) => (hit.kind === 'text' ? labels[hit.i] : 'Photo ' + (hit.i + 1))
  function sync(fit = ink, design) {
    ink = fit
    if (active) design ??= draft()
    const box = active && (active.kind === 'text' ? ink[active.i] : design.photos[active.i])
    const placeGrips = box && active.kind === 'photo' && (!drag || (drag.grip && !drag.pinch))
    const scale = placeGrips ? preview.clientHeight / design.height : 0
    if (outline.hidden !== !box) outline.hidden = !box
    if (!box) return
    const { width, height } = design
    const { x, y, w, h, angle } = box
    const pad = active.kind === 'text' ? 0 : 8
    Object.assign(outline.style, {
      left: (x / width) * 100 + '%',
      top: (y / height) * 100 + '%',
      width: ((w + pad * 2) / width) * 100 + '%',
      height: ((h + pad * 2) / height) * 100 + '%',
      transform: 'translate(-50%, -50%) rotate(' + angle + 'rad)',
    })
    outline.classList.toggle('text-bounds', active.kind === 'text')
    frameGrip.hidden = rotateGrip.hidden = active.kind !== 'photo'
    if (placeGrips) {
      // Try each edge in frame coordinates so both controls stay on the card.
      // Keep the controls under the pointer during a move or rotation.
      const halfW = Math.max(18, (w / 2 + pad) * scale)
      const halfH = Math.max(18, (h / 2 + pad) * scale)
      const c = Math.cos(angle), s = Math.sin(angle)
      const fits = ([u, v]) => {
        const px = x * scale + u * c - v * s
        const py = y * scale + v * c + u * s
        return px >= 20 && px <= width * scale - 20 && py >= 20 && py <= height * scale - 20
      }
      const row = (v) => [[-23, v], [23, v]]
      const column = (u) => [[u, -23], [u, 23]]
      const edges = [row(-halfH - 35), row(halfH + 35), column(halfW + 35), column(-halfW - 35)]
      const positions = edges.find(pair => pair.every(fits)) ||
        (halfW >= halfH ? row(35 - halfH) : column(halfW - 35))
      for (const [i, button] of [frameGrip, rotateGrip].entries()) {
        const [u, v] = positions[i]
        button.style.left = 'calc(50% + ' + u + 'px)'
        button.style.top = 'calc(50% + ' + v + 'px)'
      }
    }
    for (let i = 0; i < handles.length; i++) {
      handles[i].hidden = i >= 4 && (box.round || active.kind === 'text')
    }
  }
  const observer = new ResizeObserver(() => sync())
  observer.observe(preview)
  dialog.addEventListener('close', () => observer.disconnect(), { once: true })
  function tool(text, action, glyph) {
    const b = document.createElement('button')
    if (glyph) {
      b.innerHTML = icon(glyph)
      b.setAttribute('aria-label', text)
      b.title = text
    } else b.textContent = text
    b.onclick = action
    controls.append(b)
    return b
  }
  function toolbar() {
    zoomInput = null
    controls.replaceChildren()
    controls.hidden = !active
    framing.hidden = !!active
    if (!active) {
      tip.textContent = 'Drag text, photos or the village. Pull corners to resize.'
      return
    }
    const { kind, i } = active
    const name = nameFor(active)
    if (kind === 'photo' && photos[i]) {
      const label = document.createElement('label')
      label.textContent = 'Zoom'
      const input = document.createElement('input')
      input.type = 'range'
      input.min = 1
      input.max = 4
      input.step = 0.01
      zoomInput = input
      input.value = photos[i].zoom
      input.oninput = () => {
        photos[i].zoom = Number(input.value)
        const slider = dialog.querySelector('[aria-label="Photo ' + (i + 1) + ' zoom"]')
        if (slider) slider.value = input.value
        draw()
      }
      label.append(input)
      controls.append(label)
      tip.textContent = 'Drag to pan. Pinch to zoom. Red handle rotates.'
    } else {
      const label = document.createElement('span')
      label.textContent = name
      controls.append(label)
      if (kind === 'text') tool('Edit text', () => edit(i))
      else tool('Add photo', () => upload(i))
      tip.textContent = 'Drag to move. Pull a corner to resize.'
    }
    tool('Reset ' + name.toLowerCase() + ' layout', () => reset(active), 'RefreshCcw')
    tool('Done', () => select(null))
  }
  function select(next) {
    if (drag && (next?.kind !== drag.hit?.kind || next?.i !== drag.hit?.i)) drag = null
    active = next
    toolbar()
    sync()
  }
  function point(e, r = preview.getBoundingClientRect()) {
    const { width, height } = draft()
    return {
      x: ((e.clientX - r.left) * width) / r.width,
      y: ((e.clientY - r.top) * height) / r.height,
      unit: width / r.width,
    }
  }
  function hitTest(p) {
    const d = draft()
    // Prefer the visible ink, then the topmost frame. Only expand small
    // targets when no other element is directly under the pointer.
    if (active) {
      const current = boxFor(active)
      if (current && contains(current, p.x, p.y, active.kind === 'photo' ? 9 : 0)) return active
    }
    for (let pad of [0, 7 * p.unit]) {
      for (let i = ink.length - 1; i >= 0; i--) {
        if (ink[i] && contains(ink[i], p.x, p.y, pad)) return { kind: 'text', i }
      }
      for (let i = d.photos.length - 1; i >= 0; i--) {
        if (contains(d.photos[i], p.x, p.y, 9 + pad)) return { kind: 'photo', i }
      }
    }
    return null
  }
  function moveVillage(origin, dx, dy) {
    const { width, height, view } = draft()
    view.x = clamp(origin.x + dx, -500, width + 500)
    view.y = clamp(origin.y + dy, -450, height + 450)
    draw()
  }
  function crop(photo, start, box, dx, dy) {
    const range = placement(box, photo)
    const delta = slotPoint(box, box.x + dx, box.y + dy)
    if (range.dx > 0.001) photo.x = clamp(start.x + delta.x / range.dx, -1, 1)
    if (range.dy > 0.001) photo.y = clamp(start.y + delta.y / range.dy, -1, 1)
    draw()
  }
  // Store the image point under the initial midpoint at unit zoom. Working in
  // frame coordinates also keeps that point under the fingers on tilted cards.
  function pinchGeometry(first, second, box) {
    const bounds = preview.getBoundingClientRect()
    const a = point(first, bounds), b = point(second, bounds)
    const middle = slotPoint(box, (a.x + b.x) / 2, (a.y + b.y) / 2)
    return { ...middle, distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) }
  }
  function startPinch(e) {
    if (!drag.touch || drag.pinch || e.pointerType !== 'touch' || e.pointerId === drag.id) return
    const { box, hit, touch } = drag
    const photo = hit?.kind === 'photo' && photos[hit.i]
    // A finger landing on a resize target can start a pinch until it actually resizes.
    if (!photo || !(drag.crop || (drag.grip && !drag.moved))) return
    e.preventDefault()
    const mid = pinchGeometry(touch, e, box)
    const range = placement(box, photo)
    drag.pinch = {
      second: e, distance: mid.distance, zoom: photo.zoom,
      x: (mid.x - photo.x * range.dx) / photo.zoom,
      y: (mid.y - photo.y * range.dy) / photo.zoom,
    }
    surface.setPointerCapture(e.pointerId)
  }
  function updatePinch() {
    const { pinch, touch, box, hit } = drag
    const photo = photos[hit.i]
    const mid = pinchGeometry(touch, pinch.second, box)
    photo.zoom = clamp(pinch.zoom * mid.distance / pinch.distance, 1, 4)
    const range = placement(box, photo)
    photo.x = range.dx > 0.001 ? clamp((mid.x - pinch.x * photo.zoom) / range.dx, -1, 1) : 0
    photo.y = range.dy > 0.001 ? clamp((mid.y - pinch.y * photo.zoom) / range.dy, -1, 1) : 0
    if (zoomInput) zoomInput.value = photo.zoom
    const slider = dialog.querySelector('[aria-label="Photo ' + (hit.i + 1) + ' zoom"]')
    if (slider) slider.value = photo.zoom
    draw()
  }
  surface.onpointerdown = (e) => {
    if (locked() || e.button !== 0) return
    if (drag) return startPinch(e)
    const p = point(e)
    const grip = e.target.closest('[data-hx]')
    const frameControl = [frameGrip, rotateGrip].find(button => button.contains(e.target))
    const hit = grip || frameControl ? active : hitTest(p)
    if (hit !== active) select(hit)
    const photo = hit?.kind === 'photo' && photos[hit.i]
    const box = hit ? boxFor(hit) : draft().view
    if (!box) return
    e.preventDefault()
    const focusTarget = grip || frameControl || preview
    focusTarget.focus({ preventScroll: true })
    const plus =
      hit?.kind === 'photo' &&
      !photo && !frameControl && !grip &&
      Math.hypot(p.x - box.x, p.y - box.y) <= Math.max(19, 12 * p.unit)
    drag = {
      id: e.pointerId,
      touch: e.pointerType === 'touch' ? e : null,
      rotating: frameControl === rotateGrip,
      startAngle: frameControl === rotateGrip ? Math.atan2(p.y - box.y, p.x - box.x) : null,
      startX: e.clientX,
      startY: e.clientY,
      box: { ...box },
      plus,
      hit,
      moved: false,
      crop: photo && !grip && !frameControl ? { x: photo.x, y: photo.y } : null,
      grip: grip ? [Number(grip.dataset.hx), Number(grip.dataset.hy)] : null,
    }
    surface.setPointerCapture(e.pointerId)
  }
  function apply(e) {
    if (!drag) return
    if (e.pointerId === drag.id) {
      if (drag.touch) drag.touch = e
    } else if (e.pointerId === drag.pinch?.second.pointerId) {
      drag.pinch.second = e
    } else return
    if (drag.pinch) return updatePinch()
    const { startX, startY, box, grip, hit } = drag
    // Focusing the canvas may dismiss the mobile keyboard and reflow the card.
    const { x, y, unit } = point(e)
    const dx = (e.clientX - startX) * unit,
      dy = (e.clientY - startY) * unit
    if (!drag.moved && Math.hypot(dx, dy) < unit * 2) return
    drag.moved = true
    if (!hit) moveVillage(box, dx, dy)
    else if (drag.rotating) {
      if (Math.hypot(x - box.x, y - box.y) < 5 * unit) return
      const angle = box.angle + Math.atan2(y - box.y, x - box.x) - drag.startAngle
      change(hit, rotate(box, angle, draft()), false)
    } else if (drag.crop) crop(photos[hit.i], drag.crop, box, dx, dy)
    else change(hit, grip ? resize(box, dx, dy, ...grip, draft()) : move(box, dx, dy, draft()), !!grip)
  }
  surface.onpointermove = (e) => {
    if (drag) apply(e)
    else if (e.target === preview && e.pointerType === 'mouse') {
      const hit = hitTest(point(e))
      preview.style.cursor = hit && (hit.kind === 'text' || !photos[hit.i]) ? 'move' : 'grab'
    }
  }
  function finish(e, cancelled) {
    if (!drag || (e.pointerId !== drag.id && e.pointerId !== drag.pinch?.second.pointerId)) return
    if (!cancelled) apply(e)
    const { plus, moved, hit, pinch } = drag
    if (pinch) {
      // Either finger can lift first. Rebase one-finger panning at the final crop.
      const touch = drag.id === e.pointerId ? pinch.second : drag.touch
      const { x, y } = photos[hit.i]
      drag = {
        hit, box: drag.box, touch, id: touch.pointerId, crop: { x, y },
        startX: touch.clientX, startY: touch.clientY, moved: false,
      }
      return
    }
    drag = null
    sync()
    if (!cancelled && plus && !moved) upload(hit.i)
  }
  surface.onpointerup = (e) => finish(e, false)
  surface.onlostpointercapture = surface.onpointercancel = (e) => {
    if (e.target === surface) finish(e, true)
  }
  preview.tabIndex = 0
  surface.onkeydown = (e) => {
    if (locked() || drag) return
    if (e.key === 'Escape' && active) {
      e.preventDefault()
      select(null)
      preview.focus()
      return
    }
    const arrow = arrows[e.key]
    const scale = ['+', '=', '-'].includes(e.key)
    if (!arrow && !(scale && active)) return
    e.preventDefault()
    const step = e.shiftKey ? 10 : 1
    const [dx, dy] = arrow ? arrow.map((n) => n * step) : [0, 0]
    if (!active) return moveVillage(draft().view, dx, dy)
    const box = boxFor(active)
    if (!box) return
    if (arrow && e.target === rotateGrip) {
      change(active, rotate(box, box.angle + (dx + dy) * Math.PI / 180, draft()), false)
      return
    }
    if (arrow && e.target === preview && active.kind === 'photo' && photos[active.i]) {
      const photo = photos[active.i]
      return crop(photo, photo, box, dx, dy)
    }
    if (scale) {
      const factor = e.key === '-' ? -0.05 : 0.05
      change(active, resize(box, box.w * factor, box.h * factor, 1, 1, draft()), true)
    } else if (e.target.dataset.hx) {
      change(
        active,
        resize(box, dx, dy, Number(e.target.dataset.hx), Number(e.target.dataset.hy), draft()),
        true,
      )
    } else change(active, move(box, dx, dy, draft()), false)
  }
  return {
    sync,
    select,
    clear() {
      drag = null
      ink = []
      select(null)
    },
    refresh() {
      drag = null
      toolbar()
      sync()
    },
  }
}
