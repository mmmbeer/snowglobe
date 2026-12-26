import { plans, building, pond, items } from './catalog.js'
import { pt, hypot, maxExtent, dist, radius, inside, door, sin, cos, abs, extent, onPond } from './snow-base.js'
import { smoothLine } from './streets.js'
import { streamSnap } from './streams.js'

// The paddle blades sit just outside the front, on the left side.
export function paddle(o) {
  const plan = plans[+o.id.slice(1)]
  return pt(o, (-plan[3] / 2 + 0.078) * o.s, (plan[5] / 2 + 0.336) * o.s)
}
export function millFits(o, pieces) {
  const p = paddle(o)
  return (
    hypot(p.x, p.z) < maxExtent - 0.22 &&
    !pieces.some((b) => b.key !== o.key && building(b.id) && dist(b, p) < radius(b) + 0.33)
  )
}
function millRace(o, pieces, water, lines) {
  const anchor = paddle(o),
    scale = o.s
  const obstacles = pieces.filter(
    (p) => p !== o && !pond(p.id) && !['bridge', 'drift'].includes(p.id) && items[p.id].group !== 'People',
  )
  const targets = [...water, ...pieces.filter((p) => pond(p.id))]
  const clear = (p) =>
    inside(p, 0.02) && dist(p, door(o)) > 0.79 && obstacles.every((b) => dist(p, b) > radius(b) * 0.94 + 0.39)
  // Trace outwards from the wheel in both directions. Prefer a stream
  // or a pond within reach, otherwise end at a bank or a spring.
  function arm(side) {
    const points = [anchor]
    let angle = o.a + side * (side > 0 ? 0.92 : 1.48)
    for (let j = 1; j <= 48; j++) {
      const prev = points.at(-1)
      const aim =
        o.a +
        side *
          (side > 0
            ? 0.92 * Math.max(0, 1 - (j - 1) / 3.5) +
              (0.42 * sin((j - 5) * 0.33) + 0.3 * sin(j * 0.17 - 1.4)) * Math.min(1, (j - 1) / 5)
            : 1.39 + 0.43 * sin(j * 0.29) + 0.23 * cos(j * 0.57))
      let best = null,
        cost = Infinity,
        heading = angle
      const closest = targets.reduce((q, p) => (!q || dist(p, prev) < dist(q, prev) ? p : q), null)
      for (let turn of [0, -0.18, 0.18, -0.38, 0.38, -0.64, 0.64]) {
        const a = angle + turn,
          p = pt({ ...prev, a }, 0, 0.305)
        if (!clear(p) || dist(p, o) < 1.71 * scale || points.slice(0, -3).some((q) => dist(p, q) < 1.04))
          continue
        let score = abs(a - aim) + 0.33 * abs(turn)
        if (closest && dist(closest, prev) < 4.5) score += (dist(closest, p) - dist(closest, prev)) * 6
        if (!inside(p, 0.34)) score -= 0.85
        if (score < cost) {
          best = p
          cost = score
          heading = a
        }
      }
      if (!best) break
      points.push(best)
      angle = heading
      if (!inside(best, 0.34)) {
        const k = extent / hypot(best.x, best.z)
        points.push({ x: best.x * k, z: best.z * k })
        break
      }
      if (targets.some((p) => (p.id ? onPond(best, p, -0.17) : dist(best, p) < 0.28))) break
    }
    return points
  }
  let left = arm(-1),
    right = arm(1)
  // Round both banks together. Keep the centre beneath the paddle.
  const raw = [...left.reverse(), ...right.slice(1)]
  const curve = raw.length < 3 ? raw : smoothLine({ id: 'path', points: raw }).points
  const index = curve.reduce((best, p, i) => (dist(p, anchor) < dist(curve[best], anchor) ? i : best), 0)
  const center = curve[index]
  const points = curve.map((p, i) => {
    const weight = Math.exp(-(((index - i) / 5) ** 2))
    return { x: p.x + (anchor.x - center.x) * weight, z: p.z + (anchor.z - center.z) * weight }
  })
  // Trace to the exact channel or pond rather than stopping on a nearby sample.
  for (const i of [0, points.length-1]) {
    if (dist(points[i], anchor) < 0.5) continue
    const hit = streamSnap(points[i], lines, pieces.filter(p => pond(p.id)), 0.6)
    if (!hit || hit.distance < 0.001 || !clear(hit.point)) continue
    const from = points[i]
    // Avoid an abrupt final turn: blend the correction into the last few samples.
    const count = Math.min(6, Math.floor(points.length/2))
    for (let k=0; k<count; k++) {
      const j = i === 0 ? k : i-k, t = (1-k/count)**2
      const q = { x: points[j].x+(hit.point.x-from.x)*t, z: points[j].z+(hit.point.z-from.z)*t }
      if (clear(q)) points[j] = q
    }
  }
  // A mill close to the rim may finish with a short radial step. Ease
  // that last bend without moving the wheel or either stream endpoint.
  for (const dir of [1, -1]) {
    const first = dir === 1 ? 0 : points.length - 1
    if (hypot(points[first].x, points[first].z) < extent - .05) continue
    const count = Math.min(6, abs(first - index) - 1)
    for (let pass = 0; pass < 4; pass++) for (let j = 1; j <= count; j++) {
      const i = first + j * dir, a = points[i-1], b = points[i], c = points[i+1]
      const q = { x: (a.x + 2*b.x + c.x)/4, z: (a.z + 2*b.z + c.z)/4 }
      if (clear(q)) points[i] = q
    }
  }
  return { id: 'river', key: o.key + 'stream', auto: true, owner: o.key, width: 0.84 * scale, points }
}

export { millRace }
