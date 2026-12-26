import { pavingColor } from './colors.js'
// Distance along the centreline, independent of how often the pointer reported a position.
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const mix = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t })

export function circlePoints(center, radius, count) {
  const points = Array.from({ length: count }, (_, i) => {
    const a = 2 * Math.PI * i / count
    return { x: center.x + radius * Math.sin(a), z: center.z + radius * Math.cos(a) }
  })
  points.push({ ...points[0] })
  return points
}

// Sample a cubic with both endpoint directions fixed. These points are
// already smooth, so the street planner can use them without grid rounding.
export function curve(a, b, c, d, steps) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps
    const mid = mix(b, c, t)
    return mix(mix(mix(a, b, t), mid, t), mix(mid, mix(c, d, t), t), t)
  })
}

// Leave the doorstep straight ahead, then ease into the nearest side of
// the circular road. A slight offset follows the direction the house faces.
export function commonsWalk(start, angle, circle) {
  const { center, radius } = circle
  const span = distance(start, center) - radius
  const bearing = Math.atan2(center.x - start.x, center.z - start.z)
  const turn = Math.sin(angle - bearing)
  const join = bearing - turn * span * .32 / radius
  const outward = r => ({ x: center.x - r * Math.sin(join), z: center.z - r * Math.cos(join) })
  const step = { x: start.x + Math.sin(angle) * span * .42, z: start.z + Math.cos(angle) * span * .42 }
  return curve(start, step, outward(radius + span * .35), outward(radius), Math.ceil(span * 12))
}

export function spaced(points, step) {
  const result = [points[0]]
  let left = step
  for (let j = 1; j < points.length; j++) {
    let a = points[j - 1],
      b = points[j],
      len = distance(a, b)
    while (len >= left && len > 0) {
      result.push(mix(a, b, left / len))
      len -= left
      a = result.at(-1)
      left = step
    }
    left -= len
  }
  if (distance(result.at(-1), points.at(-1)) > 0.001) result.push(points.at(-1))
  return result
}
export function smoothLine(l, blocked = () => false) {
  if (l.points.length < 3 || !['road', 'stone', 'path'].includes(l.id)) return l
  const input = spaced(l.points, 0.14)
  const range = l.id === 'path' ? 5 : 8
  let points = input.map((p, i) => {
    const reach = Math.min(i, input.length - 1 - i, range)
    if (!reach) return p
    let x = 0,
      z = 0,
      weight = 0
    for (let k = -reach; k <= reach; k++) {
      let w = reach + 1 - Math.abs(k)
      x += input[i + k].x * w
      z += input[i + k].z * w
      weight += w
    }
    let q = { x: x / weight, z: z / weight }
    return blocked(q) ? p : q
  })
  return { ...l, points }
}
export const patterns = {
  mixed: 'Village mix',
  ring: 'Cobble circle',
  star: 'Brass star',
  square: 'Market square',
  frost: 'Snowflake',
  plain: 'Plain',
}
export const lighting = { sparse: 'Sparse', occasional: 'Occasional', none: 'Off' }
export const intervals = { sparse: 5.5, occasional: 8.5, none: Infinity }

// Search neighbouring samples for actual crossings or a T junction. Ignore
// parallel lanes, adjacent samples of the same curve and simple end-to-end joins.
export function junctions(lanes, style, clearance) {
  if (style === 'plain') return []
  const buckets = new Map(),
    candidates = []
  const stride = 0.34
  const code = (x, z) => (x + 200) * 600 + z + 200
  for (const l of lanes) {
    let samples = spaced(l.points, 0.14)
    if (samples.length < 4) continue
    for (let i = 0; i < samples.length; i++) {
      const p = samples[i],
        a = samples[Math.max(0, i - 3)],
        b = samples[Math.min(samples.length - 1, i + 3)]
      const angle = Math.atan2(b.z - a.z, b.x - a.x)
      const end = i < 3 || i > samples.length - 4
      const X = Math.floor(p.x / stride),
        Z = Math.floor(p.z / stride)
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++) {
          let near = buckets.get(code(X + dx, Z + dz))
          if (!near) continue
          for (let q of near) {
            if ((q.l === l && i - q.i < 15) || (end && q.end)) continue
            let gap = distance(p, q.p)
            if (gap > 0.32 || Math.abs(Math.sin(q.angle - angle)) < 0.43) continue
            if (
              (l.auto && l.id === 'path' && samples.length < 16) ||
              (q.l.auto && q.l.id === 'path' && q.short)
            )
              continue
            candidates.push({
              ...mix(p, q.p, 0.5),
              gap,
              small: l.id === 'path' && q.l.id === 'path',
              line: l.key,
            })
          }
        }
      let id = code(X, Z)
      if (!buckets.has(id)) buckets.set(id, [])
      buckets.get(id).push({ p, i, l, end, angle, short: samples.length < 16 })
    }
  }
  const circles = []
  for (let p of candidates.sort((a, b) => a.gap - b.gap)) {
    if (circles.some((q) => distance(q, p) < q.r + 1.15)) continue
    let r = Math.min(p.small ? 0.79 : 1.015, clearance(p))
    if (r < (p.small ? 0.58 : 0.714)) continue
    let pattern = style === 'mixed' ? ['ring', 'star', 'square', 'frost'][circles.length % 4] : style
    circles.push({ x: p.x, z: p.z, r, pattern, line: p.line })
  }
  return circles
}

// The same paving pattern is used for the palette previews and the snow texture.
export function paving(g, { x, z, r, pattern }) {
  const tau = Math.PI * 2
  g.save()
  g.translate(x, z)
  g.scale(r, r)
  function base(radius, color) {
    g.beginPath()
    if (pattern === 'square') g.roundRect(-radius * 0.86, -radius * 0.86, radius * 1.72, radius * 1.72, 0.21)
    else g.arc(0, 0, radius, 0, tau)
    g.fillStyle = color
    g.fill()
  }
  function ring(radius, color, width) {
    g.beginPath()
    g.arc(0, 0, radius, 0, tau)
    g.strokeStyle = color
    g.lineWidth = width
    g.stroke()
  }
  base(1.035, pavingColor('#796656'))
  base(1, pavingColor('#e2c49b'))
  base(0.936, pavingColor('#77655d'))
  if (pattern === 'square') {
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        g.fillStyle = (i + j) % 2 ? pavingColor('#b47c61') : pavingColor('#e0bc8d')
        g.beginPath()
        g.roundRect(i * 0.225 - 0.102, j * 0.225 - 0.102, 0.206, 0.206, 0.024)
        g.fill()
      }
    g.rotate(Math.PI / 4)
    base(0.445, pavingColor('#7b5143'))
    base(0.386, pavingColor('#efd9a8'))
    base(0.275, pavingColor('#934c3d'))
  } else {
    for (let [radius, n] of [
      [0.824, 23],
      [0.598, 17],
      [0.372, 11],
      [0.151, 6],
    ]) {
      for (let j = 0; j < n; j++) {
        let a = ((j + 0.13 * n) * tau) / n
        g.beginPath()
        g.arc(0, 0, radius, a, a + tau / n - 0.019 / radius)
        g.strokeStyle = [pavingColor('#b09b86'), pavingColor('#bca591'), pavingColor('#c9b198'), pavingColor('#ad9485')][j % 4]
        g.lineWidth = 0.201
        g.lineCap = 'butt'
        g.stroke()
      }
    }
    if (pattern === 'ring') {
      ring(0.699, pavingColor('#efe1c1'), 0.046)
      ring(0.244, pavingColor('#7b5744'), 0.049)
      base(0.215, pavingColor('#dba75e'))
    } else if (pattern === 'star') {
      base(0.685, pavingColor('#784334'))
      ring(0.666, pavingColor('#ffdf91'), 0.04)
      g.beginPath()
      for (let k = 0; k < 16; k++) {
        let a = (k * tau) / 16,
          len = k % 2 ? 0.224 : k % 4 ? 0.434 : 0.604
        g.lineTo(len * Math.cos(a), len * Math.sin(a))
      }
      g.closePath()
      g.fillStyle = pavingColor('#ffda88')
      g.fill()
      base(0.108, pavingColor('#fff4cf'))
    } else {
      base(0.687, pavingColor('#3b637b'))
      ring(0.655, pavingColor('#d9edf6'), 0.044)
      g.lineCap = 'round'
      g.lineWidth = 0.059
      g.strokeStyle = pavingColor('#fff8e3')
      for (let j = 0; j < 6; j++) {
        g.rotate(tau / 6)
        g.beginPath()
        g.moveTo(0, 0)
        g.lineTo(0, 0.557)
        g.moveTo(-0.13, 0.43)
        g.lineTo(0, 0.293)
        g.lineTo(0.13, 0.43)
        g.stroke()
      }
    }
  }
  g.restore()
}

// Tension the whole route before rounding it. Keep both junctions fixed and
// widen the bend in open snow. A blocked corner limits the pull on its neighbours.
export function flowing(points, width, free) {
  if (points.length < 2) return points
  let path = spaced(points, 0.27)
  if (path.length > 2 && distance(path.at(-2), path.at(-1)) < 0.13) path.splice(-2, 1)
  const n = path.length - 1,
    length = n * 0.27
  const a = path[0],
    b = path[n],
    span = distance(a, b) || 1
  const bow = Math.min(width * 0.88, length * 0.068) * Math.sign(Math.sin(a.x + 2 * b.z + 0.3) || 1)
  // A subtle camber in long, unobstructed runs avoids ruler-straight roads.
  path = path.map((p, i) => {
    if (!i || i === n) return p
    const f = (bow * Math.sin((Math.PI * i) / n)) / span
    const q = { x: p.x - (b.z - a.z) * f, z: p.z + (b.x - a.x) * f }
    return free(q) ? q : p
  })
  for (let j = 0; j < 24; j++) {
    const k = Math.max(1, Math.min(Math.ceil(n / 3), 5 - Math.floor(j / 5)))
    path = path.map((p, i) => {
      if (!i || i === n) return p
      const lo = Math.max(0, i - k),
        hi = Math.min(n, i + k)
      const q = mix(p, mix(path[lo], path[hi], (i - lo) / (hi - lo)), 0.38)
      return free(q) ? q : p
    })
  }
  // In open snow, restore a gentle sweep that tension tends to flatten.
  // Test a full curve at a time, so clearance never creates a local kink.
  if (length > 1 && span > length * 0.65) {
    for (const amount of [1, -0.93, 0.6, -0.48]) {
      const sweep = path.map((p, i) => {
        const f =
          (bow * amount * Math.sin((Math.PI * i) / n) * (1 + 0.32 * Math.cos((Math.PI * i) / n))) / span
        return { x: p.x - (b.z - a.z) * f, z: p.z + (b.x - a.x) * f }
      })
      if (sweep.every((p, i) => !i || i === n || free(p))) {
        path = sweep
        break
      }
    }
  }
  // Quadratic B-spline, continuous tangents even at constrained bends.
  const result = [a]
  for (let i = 1; i < n; i++) {
    const start = mix(path[i - 1], path[i], 0.5),
      end = mix(path[i], path[i + 1], 0.5)
    for (let j = 0; j < 4; j++) {
      let t = j / 4
      result.push(mix(mix(start, path[i], t), mix(path[i], end, t), t))
    }
  }
  result.push(b)
  // Finish with a small continuous rounding pass so a narrow obstacle
  // cannot leave a crease where a control point stopped moving.
  let final = spaced(result, 0.08)
  for (let j = 0; j < 8; j++)
    final = final.map((p, i) => {
      if (!i || i === final.length - 1) return p
      const k = Math.min(3, i, final.length - 1 - i)
      return mix(p, mix(final[i - k], final[i + k], 0.5), 0.32)
    })
  return spaced(final, 0.096)
}
