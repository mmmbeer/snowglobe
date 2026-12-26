// All geometry is in hundredths of an inch, independent of display size.
export const clamp = (value, min, max) => Math.min(max, Math.max(min, value))

export function slotPoint(box, x, y) {
  const c = Math.cos(box.angle),
    s = Math.sin(box.angle)
  return { x: (x - box.x) * c + (y - box.y) * s, y: (y - box.y) * c - (x - box.x) * s }
}

export function contains(box, x, y, padding = 0) {
  const p = slotPoint(box, x, y)
  return box.round
    ? Math.hypot(p.x, p.y) <= box.w / 2 + padding
    : Math.abs(p.x) <= box.w / 2 + padding && Math.abs(p.y) <= box.h / 2 + padding
}

export function extents(box) {
  const c = Math.abs(Math.cos(box.angle)),
    s = Math.abs(Math.sin(box.angle))
  const margin = box.size ? 5 : 10
  if (box.round) return { x: box.w / 2 + margin, y: box.h / 2 + margin }
  return { x: (box.w * c + box.h * s) / 2 + margin, y: (box.h * c + box.w * s) / 2 + margin }
}

export function move(box, dx, dy, card) {
  const pad = extents(box)
  return {
    ...box,
    x: clamp(box.x + dx, pad.x, card.width - pad.x),
    y: clamp(box.y + dy, pad.y, card.height - pad.y),
  }
}

// Preserve the frame size. Shift its center only if a corner would leave the card.
export function rotate(box, angle, card) {
  const next = { ...box, angle: Math.atan2(Math.sin(angle), Math.cos(angle)) }
  const pad = extents(next)
  if (2 * pad.x > card.width || 2 * pad.y > card.height) return box
  return move(next, 0, 0, card)
}

// Derive every drag from the initial box to avoid accumulating rounding error.
// Keep the opposite edge or corner stationary, including for tilted photos.
export function resize(box, dx, dy, hx, hy, card) {
  const { x, y, w, h, angle, size } = box
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const u = hx * (c * dx + s * dy),
    v = hy * (c * dy - s * dx)
  let dw = u,
    dh = v
  if (hx && hy) {
    const minScale = size ? 8 / size : 48 / Math.min(w, h)
    const change = Math.max(Math.min(minScale, 1) - 1, (w * u + h * v) / (w * w + h * h))
    dw = w * change
    dh = h * change
  } else {
    dw = Math.max(48 - w, dw)
    dh = Math.max(48 - h, dh)
  }
  const rx = (hx * dw * c - hy * dh * s) / 2,
    ry = (hx * dw * s + hy * dh * c) / 2
  const pad = extents(box)
  const ex = box.round ? dw / 2 : (Math.abs(c) * dw + Math.abs(s) * dh) / 2
  const ey = box.round ? dh / 2 : (Math.abs(s) * dw + Math.abs(c) * dh) / 2
  // Stop at the first card edge reached by the expanding rectangle.
  let portion = 1
  for (const [room, growth] of [
    [x - pad.x, ex - rx],
    [y - pad.y, ey - ry],
    [card.width - x - pad.x, ex + rx],
    [card.height - y - pad.y, ey + ry],
  ]) {
    if (growth > 1e-7) portion = Math.min(portion, Math.max(0, room) / growth)
  }
  const result = { ...box, x: x + rx * portion, y: y + ry * portion, w: w + dw * portion, h: h + dh * portion }
  if (size) result.size = size * (1 + (portion * dw) / w)
  return result
}
