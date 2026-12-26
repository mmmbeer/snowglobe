import { fenceWidth, joined } from './fences.js'
import { bases } from './decor.js'
import { drifts, items, building, plans, pond, decoration, variantOf } from './catalog.js'

const { cos, sin, abs, hypot, max } = Math
// One dimension describes a disk. Two describe an oriented rectangle.
// Use the footprint where the piece meets the ground, excluding eaves and snow.
const sizes = new Map([
  ...bases,
  ['lamp', [0.137]],
  ['snowman', [0.319]],
  ['bench', [0.55, 0.21]],
  ['sled', [0.599, 0.244]],
  ['cane', [0.084]],
  ['mail', [0.196]],
  ['arch', [0.721, 0.073]],
  ['bridge', [1.316, 0.473]],
  ['bush', [0.399, 0.212]],
  ['bare', [0.15]],
  ['tree', [0.27]],
  ['cedar', [0.313]],
  ['sapling', [0.167]],
  ['fir', [0.254]],
  ['xmas', [0.78]],
])
const low = new Set(['gifts', 'drift', 'engine', 'candles', 'flowers', 'logs'])

function shape(o, w, d, x = 0, z = 0) {
  const s = o.s || 1,
    c = cos(o.a),
    t = sin(o.a)
  return { x: o.x + s * (x * c + z * t), z: o.z + s * (z * c - x * t), c, t, w: w * s, d: d * s || 0 }
}
function footprint(o, neighbor) {
  if (building(o.id)) {
    const [, , , w, , d, k, , motif] = plans[+o.id.slice(1)]
    if (k === 'beacon' || k === 'mill') return [shape(o, w * 0.47)]
    if (motif === 'gates' || motif === 'passage')
      return [shape(o, w * .5, d * .5 + .125), shape(o, .65, d * .5 + .54)]
    const parts = [shape(o, w * 0.5, d * 0.5)]
    // Protect the front steps, mill wheel and projecting side wing.
    parts.push(shape(o, 0.44, k === 'spire' ? 0.52 : 0.24, 0, d * 0.5 + (k === 'spire' ? 0.52 : 0.24)))
    if (k === 'wing') parts.push(shape(o, 0.58, (d + 0.36) * 0.39, w * 0.5 - 0.19, 0.137))
    if (o.id === 'b37') parts.push(shape(o, 0.74, 0.17, -w * 0.5 + 0.078, d * 0.5 + 0.336))
    // Reserve only the space occupied by projecting bays and street displays.
    const bay = (w / 2 + .28) * .51
    function front(x, halfWidth, depth) {
      parts.push(shape(o, halfWidth, depth / 2, x, d / 2 + depth / 2))
    }
    for (const side of [-1, 1]) {
      switch (motif) {
        case 'twins': front(side * 1.009, .565, .395); break
        case 'slate': front(side * .925, .323, .432); break
        case 'oven': front(side * bay, .38, side < 0 ? .69 : .556); break
        case 'tankard': front(side * bay, .23, .64); break
        case 'spokes': front(side * bay, side < 0 ? .5 : .416, .408); break
        case 'pendulum': front(side * bay, .19, .5); break
        case 'portico': front(side * .965, .565, .62); break
        case 'nursery':
        case 'lanterns':
        case 'hearth': front(side * (w / 2 - .078), .091, .603); break
      }
    }
    if (motif === 'bay') front(-bay, .45, .444)
    if (motif === 'cleaver' || motif === 'surgery' || motif === 'hearth') front(bay, .295, .626)
    if (motif === 'nest') front(.635, .055, .455)
    return parts
  }
  if (o.id === 'fence') return [shape(o, .699 * fenceWidth(o), .058)]
  if (o.id === 'xmas' && low.has(neighbor))
    return [shape(o, 0.219), shape(o, 0.412, 0.196, -0.46, 1.07), shape(o, 0.412, 0.196, 0.76, 0.88)]
  if (o.id === 'xmas' && (building(neighbor) || neighbor === 'xmas')) return [shape(o, 1.12)]
  if (o.id === 'grove')
    return [shape(o, 0.34, 0, 0, -0.33), shape(o, 0.26, 0, -0.68, 0.24), shape(o, 0.21, 0, 0.64, 0.4)]
  if (o.id === 'drift') {
    const [w, d, , , , curve] = drifts[variantOf(o)]
    return [shape(o, w*.81, d*.76 + abs(curve)*.4)]
  }
  if (o.id === 'gifts') return [shape(o, 0.409, 0.215, 0.049, 0.066)]
  return [shape(o, ...(sizes.get(o.id) || [items[o.id].r * 0.79]))]
}

// Distance to the nearest point on the base, in the piece's local axes.
function gap(a, p) {
  const x = p.x - a.x,
    z = p.z - a.z
  if (!a.d) return hypot(x, z) - a.w
  return hypot(max(0, abs(x * a.c - z * a.t) - a.w), max(0, abs(x * a.t + z * a.c) - a.d))
}
function overlaps(a, b) {
  if (!a.d) return gap(b, a) < a.w - 1e-6
  if (!b.d) return gap(a, b) < b.w - 1e-6
  // Separating axes of both rectangles. Edges may touch.
  const c = abs(a.c * b.c + a.t * b.t),
    t = abs(a.c * b.t - a.t * b.c)
  const x = b.x - a.x,
    z = b.z - a.z
  const inside = (a, b) =>
    abs(x * a.c - z * a.t) < a.w + b.w * c + b.d * t - 1e-6 &&
    abs(x * a.t + z * a.c) < a.d + b.d * c + b.w * t - 1e-6
  return inside(a, b) && inside(b, a)
}
function onIce(p, base) {
  // Transform the pond to a circle and test all four edges of a long base.
  const c = cos(p.a),
    t = sin(p.a),
    r = items[p.id].r * p.s
  const x = base.x - p.x,
    z = base.z - p.z
  const u = x * c - z * t,
    v = (x * t + z * c) * 1.25
  if (!base.d) return hypot(u, v) < r + base.w * 0.78
  if (!gap(base, p)) return true
  const a = c * base.c + t * base.t,
    b = c * base.t - t * base.c
  function edge(x, y, dx, dy) {
    const s = Math.max(-1, Math.min(1, -(x * dx + y * dy) / (dx * dx + dy * dy)))
    return hypot(x + s * dx, y + s * dy) < r
  }
  for (const s of [-1, 1]) {
    if (
      edge(u + s * base.w * a, v - s * base.w * b * 1.25, base.d * b, base.d * a * 1.25) ||
      edge(u + s * base.d * b, v + s * base.d * a * 1.25, base.w * a, -base.w * b * 1.25)
    )
      return true
  }
  return false
}
export function clashes(o, p) {
  // Skip distant pairs before constructing oriented bases. Only decoration
  // pairs enter here, so at most one piece can be a pond.
  if (hypot(o.x - p.x, o.z - p.z) > 2 * (items[o.id].r * o.s + items[p.id].r * p.s)) return false
  if (o.id === 'fence' && p.id === 'fence' && joined(o,p)) return false
  if (pond(o.id)) return footprint(p, o.id).some((base) => onIce(o, base))
  if (pond(p.id)) return footprint(o, p.id).some((base) => onIce(p, base))
  const a = footprint(o, p.id),
    b = footprint(p, o.id)
  return a.some((left) => b.some((right) => overlaps(left, right)))
}
export function onStream(o, water) {
  const base = footprint(o)[0]
  return water.some((p) => gap(base, p) < (p.bank ?? 0.62) - 0.055)
}
export function obstacle(o) {
  return decoration(o.id) && !['arch', 'stars', 'drift'].includes(o.id)
}
export function clearance(o) {
  const base = footprint(o)[0]
  return (p) => gap(base, p)
}

// Furthest load-bearing corner, including the porch, wings and wheel.
// The clearance in front of a door remains available for the approach.
export function buildingReach(o) {
  let reach = 0
  // The outer presents and drift skirt need snow even where their softer
  // collision shapes permit neighbouring pieces to tuck in close.
  if (o.id === 'drift') {
    const [w, d, , , , bow] = drifts[variantOf(o)]
    return hypot(o.x, o.z) + (max(w, d) + abs(bow) * .55) * (o.s || 1)
  }
  const parts = footprint(o)
  if (o.id === 'xmas') parts.push(...footprint(o, 'gifts').slice(1))
  for (const part of parts) {
    if (!part.d) {
      reach = max(reach, hypot(part.x, part.z) + part.w)
      continue
    }
    const x = abs(part.x * part.c - part.z * part.t)
    const z = abs(part.x * part.t + part.z * part.c)
    reach = max(reach, hypot(x + part.w, z + part.d))
  }
  return reach
}
