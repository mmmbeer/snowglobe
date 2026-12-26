import { buildingReach } from './footprints.js'
import { circlePoints } from './streets.js'
import { drifts, variantOf, items, building, scalable, pond, brush, plans } from './catalog.js'
import { fenceWidth } from './fences.js'

const { sin, cos, PI, hypot, abs } = Math
export const dist = (a, b) => hypot(a.x - b.x, a.z - b.z)
export const radius = (o) => (o.id === 'drift' ? drifts[variantOf(o)][0] : items[o.id].r * fenceWidth(o)) * (o.s || 1)
export const pt = (o, x, z) => ({
  x: o.x + x * cos(o.a) - z * -sin(o.a),
  z: o.z + z * cos(o.a) - x * sin(o.a),
})
export let extent = 10
export const inside = (p, r = 0) => hypot(p.x, p.z) + r < extent - 0.06
export const maxExtent = 24
const support = o => buildingReach(o) + .1
const canExpand = id => building(id) || scalable(id)
// The routing limit is separate from the visible skirt of snow. Generated
// companions may need a wider skirt, but must never trigger a new layout.
export const snowMargin = .85
export function snowReach(o) {
  const center = hypot(o.x, o.z)
  if (pond(o.id)) return center + radius(o) * 1.1 + snowMargin
  if (items[o.id].group === 'People') return center + radius(o) + snowMargin
  const base = buildingReach(o)
  return (items[o.id].group === 'Trees' ? Math.max(base, center + radius(o)) : base) + snowMargin
}
export const needsGrowth = o => canExpand(o.id) && snowReach(o) > extent

// Keep the drop zone tied to the committed globe, even during a larger preview.
export function onBoard(p, id) {
  const d = hypot(p.x, p.z)
  if (canExpand(id)) return d <= extent + (building(id) ? 2 : 1)
  return brush(id) && id !== 'river' ? d <= extent + .18 : inside(p)
}

export function rimPlacement(o, fits) {
  if (!canExpand(o.id) || !onBoard(o, o.id)) return o
  const distance = hypot(o.x, o.z)
  if (distance < extent - 5) return o
  const at = r => ({ ...o, x: o.x * r / distance, z: o.z * r / distance })
  if (support(o) <= maxExtent) {
    // At a crowded edge, try the nearest free spot straight out from the
    // pointer. Never slide a rotation, jump sideways or bypass a collision.
    if (!fits || distance < extent - .95 || extent >= maxExtent || fits(o)) return o
    const shift = Math.min(1.8, Math.max(.4, radius(o)))
    for (let i = 1; i <= 12; i++) {
      const next = at(distance + shift * i / 12)
      if (!onBoard(next, o.id) || support(next) > maxExtent) break
      if (fits(next)) return next
    }
    return o
  }
  // At the size limit, keep the entire rotated base on the last strip of snow.
  let hi = distance
  let lo = 0
  for (let j = 0; j < 16; j++) {
    const mid = (hi + lo) / 2
    if (support(at(mid)) <= maxExtent) lo = mid
    else hi = mid
  }
  return at(lo)
}
// Start on the snow. A continuous drag can then cross the original rim.
// Reserve space for the round road cap or the outer corners of a scaled post.
export function strokePoint(p, id, size, started) {
  if (id === 'river') return inside(p) ? p : null
  if (!started && !onBoard(p, id)) return null
  const margin = id === 'fence' ? .1 + .07 * size : items[id].r + .1
  const limit = Math.min(started ? maxExtent : extent, maxExtent - margin)
  const d = hypot(p.x, p.z)
  return d <= limit ? p : { x: p.x * limit / d, z: p.z * limit / d }
}

// Clamp the whole circle once. Clipping individual points flattens
// the far side when a stroke reaches the largest possible snow base.
export function circleStroke(center, edge, id) {
  const width = items[id].r
  const available = maxExtent - hypot(center.x, center.z) - width - .1
  const r = Math.min(dist(center, edge), available)
  if (r < width + .24) return []
  return circlePoints(center, r, Math.max(48, Math.min(360, 4 * Math.ceil(r * 12))))
}

// Use every bend and only the fence panels that cleared collision checks.
export function strokeExtent(id, parts) {
  if (id === 'river') return extent
  let needed = extent
  for (const p of parts) {
    const reach = id === 'fence' ? snowReach(p) : hypot(p.x, p.z) + items[id].r + .1
    needed = Math.max(needed, reach)
  }
  return Math.min(maxExtent, needed)
}

// Recompute from the authored layout, never from the last preview. Strokes
// are immutable and shared across undo snapshots and successive previews.
const lineBounds = new WeakMap()
function strokeReach(line) {
  if (lineBounds.has(line)) return lineBounds.get(line)
  let far = 0
  for (const p of line.points) far = Math.max(far, p.x*p.x + p.z*p.z)
  const width = line.id === 'river' ? 0 : (line.width / 2 || items[line.id].r)
  const r = Math.sqrt(far) + width + (line.id === 'river' ? .06 : .1)
  lineBounds.set(line, r)
  return r
}
export function fitSnow(state) {
  let needed = Math.max(10, state.minExtent || 0)
  for (const o of state.pieces) needed = Math.max(needed, snowReach(o))
  for (const line of state.lines) needed = Math.max(needed, strokeReach(line))
  const r = Math.min(maxExtent, needed)
  if (r === 10) delete state.extent
  else state.extent = r
  return r
}
export function grow(state, o) {
  const r = state.extent || 10
  const next = Math.min(maxExtent, o ? snowReach(o) : r + 2)
  if (next <= r) return false
  if (!o) state.minExtent = next
  state.extent = next
  return true
}
export const spot = (key, id, x, z, a = 0, s = 1) => ({ key, id, x, z, a, s })
export function sampleLine(l, step = 0.16) {
  let result = [l.points[0]]
  for (let i = 1; i < l.points.length; i++) {
    let a = l.points[i - 1],
      b = l.points[i],
      n = Math.ceil(dist(a, b) / step)
    for (let j = 1; j <= n; j++)
      result.push({ x: a.x + ((b.x - a.x) * j) / n, z: a.z + ((b.z - a.z) * j) / n })
  }
  return result
}
export function onPond(p, o, extra = 0) {
  let v = pt({ ...p, a: -o.a }, o.x - p.x, o.z - p.z)
  return hypot(v.x - p.x, (v.z - p.z) * 1.25) < radius(o) + extra
}
export function door(o) {
  const pl = plans[+o.id.slice(1)]
  return pt(o, 0, (pl[5] / 2 + (pl[6] === 'spire' ? 0.83 : 0.38)) * o.s)
}
export function nearby(points, variableRadius = false, accept) {
  if (!points.length) return () => false
  const cells = new Map()
  let padding = 0
  for (const q of points) {
    const key = Math.floor(q.x) * 128 + Math.floor(q.z)
    let bucket = cells.get(key)
    if (!bucket) cells.set(key, bucket = [])
    bucket.push(q)
    if (variableRadius) padding = Math.max(padding, q.r)
  }
  return (p, r) => {
    const reach = r + padding
    for (let x = Math.floor(p.x - reach); x <= p.x + reach; x++) {
      for (let z = Math.floor(p.z - reach); z <= p.z + reach; z++) {
        const bucket = cells.get(x * 128 + z)
        if (!bucket) continue
        for (const q of bucket) {
          if (dist(p, q) < (variableRadius ? r + q.r : r) && (!accept || accept(p, q))) return true
        }
      }
    }
    return false
  }
}
function setExtent(r) { extent = r }

export { support, canExpand, cos, sin, hypot, abs, PI, setExtent }
