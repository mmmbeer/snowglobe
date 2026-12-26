import { gatehouse, plans } from './catalog.js'
import { streamSnap } from './streams.js'

const { abs, sin, cos, hypot, PI, min, max } = Math
const distance = (p, q) => hypot(p.x - q.x, p.z - q.z)
const blend = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t })
export const passage = o => o.id === 'bridge' || gatehouse(o.id)

// Local longitudinal and lateral coordinates. Deck boards span local X,
// gatehouse passages and the water under a bridge run along local Z.
export function axis(o, water = false) {
  const bridge = o.id === 'bridge'
  const angle = o.a + (bridge && !water ? PI / 2 : 0)
  const x = sin(angle), z = cos(angle), scale = o.s || 1
  const half = (bridge ? water ? .61 : 1.26 : plans[+o.id.slice(1)][5] / 2) * scale
  const along = p => (p.x - o.x) * x + (p.z - o.z) * z
  const across = p => (p.x - o.x) * z - (p.z - o.z) * x
  const at = (u, v = 0) => ({ x: o.x + x * u + z * v, z: o.z + z * u - x * v })
  return { o, along, across, at, half, mouth: half + (water ? .09 : .38) * scale }
}

// Retain both distant ends of a drawn stroke. Only replace the span close
// to the crossing. Tangents at the two mouths are parallel to the arch/deck.
function lead(p, q, control, approach) {
  const result = []
  const n = max(8, Math.ceil(distance(p, q) / .09))
  for (let i = 1; i < n; i++) {
    const t = i / n
    const a = blend(p, control, t), b = blend(control, approach, t), c = blend(approach, q, t)
    result.push(blend(blend(a, b, t), blend(b, c, t), t))
  }
  return result
}
export function alignStroke(l, frame, reach, limit) {
  const { o, at, along, across, mouth } = frame
  if (l.points.length < 2) return null
  // Split long segments without dropping any existing vertex. In
  // particular the wheel, earlier crossings and joins must stay pinned.
  const points = [l.points[0]]
  for (let i=1; i<l.points.length; i++) {
    const p = l.points[i-1], q = l.points[i]
    const n = Math.ceil(distance(p,q)/.095)
    for (let j=1; j<n; j++) points.push(blend(p,q,j/n))
    points.push(q)
  }
  let k = 0
  for (let i = 1; i < points.length; i++)
    if (distance(points[i], o) < distance(points[k], o)) k = i
  if (distance(points[k], o) > reach) return null
  const span = mouth + (l.id === 'river' ? 1.42 : o.id === 'bridge' ? 1.07 : 1.84)
  const pins = new Set(l.pins)
  let lo = k, hi = k
  while (lo > 0 && !pins.has(points[lo]) && distance(points[lo], o) < span) lo--
  while (hi < points.length - 1 && !pins.has(points[hi]) && distance(points[hi], o) < span) hi++
  const sign = along(points[lo]) > along(points[hi]) ? 1 : -1
  function side(i, dir, outward) {
    const p = points[i], end = at(dir * mouth)
    if (!pins.has(p) && distance(p, o) < mouth + .12) return []
    const outside = outward < 0 ? points.slice(0, i + 1) : points.slice(i).reverse()
    if (distance(p,end) < .22 || (pins.has(p) && distance(p,o) < mouth + .4)) return outside
    const u = along(p) * dir, v = across(p)
    const ahead = min(1.3, max(.25, (u - mouth) * .48 + abs(v) * .51))
    const tangent = points[i + outward]
    let control = tangent ? blend(p, tangent, -min(8, distance(p, end) * 3)) : blend(p, end, .26)
    // A stroke arriving sideways must go around the tower before turning in.
    if (u < mouth + .4) control = at(dir * (mouth + ahead), v * 1.24)
    const curve = lead(p, end, control, at(dir * (mouth + ahead)))
    return [...outside, ...curve.filter(q => hypot(q.x,q.z) < limit)]
  }
  const core = [at(sign * mouth), at(0), at(-sign * mouth)]
  return { ...l, pins: [...pins, ...core],
    points: [...side(lo, sign, -1), ...core, ...side(hi, -sign, 1).reverse()] }
}

export function underBridge(o, lines, ponds, limit, clear, allowNew) {
  const frame = axis(o, true)
  const { at, mouth } = frame
  const rivers = lines.filter(l => l.id === 'river')
  const hit = streamSnap(o, rivers, [], 1.5 * o.s)
  if (hit) {
    const river = rivers.find(l => l.key === hit.key)
    const adjusted = alignStroke(river, frame, 1.5 * o.s, limit)
    if (adjusted) {
      lines[lines.indexOf(river)] = adjusted
      return
    }
  }
  if (!allowNew) return
  function bank(sign) {
    const points = [at(sign * mouth)]
    for (let j = 1; j <= 39; j++) {
      const t = j * .165
      const v = (.46 * sin(t * 1.22 + o.a) + .17 * sin(t * 2.09)) * min(1, t * .56)
      const p = at(sign * (mouth + t), sign * v)
      if (!clear(p)) break
      const r = hypot(p.x, p.z)
      if (r >= limit - .12) {
        points.push({ x: p.x * limit / r, z: p.z * limit / r })
        break
      }
      const snap = streamSnap(p, rivers, ponds, .35)
      if (snap) {
        points.push(snap.point)
        break
      }
      points.push(p)
    }
    return points
  }
  lines.push({ id: 'river', key: o.key + 'water', auto: true, owner: o.key,
    width: 1.08 * o.s, points: [...bank(-1).reverse(), at(0), ...bank(1)] })
  const created = lines.at(-1)
  created.pins = created.points.filter(p => distance(p,o) <= mouth + .001)
}

// For automatic bridges the routes already exist. Use the actual segment
// intersection so neither the road nor the channel has to move.
export function crossingFinder(streams) {
  // Reject whole stretches of stream outside each road segment. Preserve
  // stroke order so the same crossing wins at a confluence.
  const stretches = []
  for (const { points } of streams) {
    for (let first = 0; first < points.length - 1; first += 16) {
      const end = min(first + 16, points.length - 1)
      let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity
      for (let i = first; i <= end; i++) {
        const p = points[i]
        left = min(left, p.x)
        right = max(right, p.x)
        top = min(top, p.z)
        bottom = max(bottom, p.z)
      }
      stretches.push({ points, first, end, left, right, top, bottom })
    }
  }
  return (a, b) => {
    const dx = b.x - a.x, dz = b.z - a.z
    const left = min(a.x, b.x), right = max(a.x, b.x)
    const top = min(a.z, b.z), bottom = max(a.z, b.z)
    for (const s of stretches) {
      if (right < s.left || left > s.right || bottom < s.top || top > s.bottom) continue
      for (let i = s.first; i < s.end; i++) {
        const p = s.points[i], q = s.points[i + 1]
        const vx = q.x - p.x, vz = q.z - p.z
        const det = dx * vz - dz * vx
        if (abs(det) < 1e-9) continue
        const t = ((p.x - a.x) * vz - (p.z - a.z) * vx) / det
        const u = ((p.x - a.x) * dz - (p.z - a.z) * dx) / det
        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return blend(a, b, t)
      }
    }
  }
}
