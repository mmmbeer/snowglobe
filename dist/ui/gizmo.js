const clamp = (n, lo, hi) => Math.max(lo, Math.min(n, hi))

// Measure turns in screen space. Perspective and camera tilt must not change
// the response, even when the finger crosses the center of the piece.
export function turnFromDrag(piece, dx) {
  return { ...piece, a: piece.a + dx * Math.PI / 180, edited: true }
}

export function moveFromDrag(piece, start, point) {
  return {
    ...piece,
    x: piece.x + (point.x - start.x),
    z: piece.z + (point.z - start.z),
    edited: true,
  }
}

// The ground plane's positive rotation runs counterclockwise on screen.
// Accumulate the shortest change so crossing the angle seam is continuous.
export function turnOnRing(piece, center, from, to) {
  if (Math.hypot(to.x - center.x, to.y - center.y) < 10) return piece
  // Undo the foreshortening before measuring the angle on the ground.
  const angle = p => Math.atan2((p.y - center.y) / center.depthScale, p.x - center.x)
  const delta = angle(from) - angle(to)
  return { ...piece, a: piece.a + Math.atan2(Math.sin(delta), Math.cos(delta)), edited: true }
}

export function handlePositions({ x, y, radius, depthScale }, { left, right, top, bottom }) {
  const r = Math.max(65, radius)
  const h = r * depthScale
  const cy = clamp(y, top, bottom)
  const move = { x: clamp(x - r, left, right), y: cy }
  const rotate = { x: clamp(x + r, left, right), y: cy }
  // Keep both touch targets available when the base is near the screen edge.
  if (rotate.x - move.x < 60) {
    const mid = clamp(x, left + 30, right - 30)
    move.x = mid - 30
    rotate.x = mid + 30
  }
  return { x, y, r, h, move, rotate }
}
