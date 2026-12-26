// The two posts of the original porcelain casting are at x = ±.681.
const span = 1.362
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const fenceWidth = o => o.id === 'fence' ? o.fenceSpan ?? 1 : 1

function post(o, side) {
  const dx = side * span * .5 * o.s * fenceWidth(o)
  return { x: o.x + dx * Math.cos(o.a), z: o.z - dx * Math.sin(o.a) }
}

// A shared post is allowed at a corner, but folding a run back over
// the previous panel is still a collision.
export function joined(a, b) {
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    if (i*j*Math.cos(a.a - b.a) > .65) continue
    if (distance(post(a,i), post(b,j)) < .025 * Math.min(a.s,b.s)) return true
  }
  return false
}

function snap(p, pieces, size) {
  let best = .32 * size, point = p
  for (const o of pieces) if (o.id === 'fence') {
    for (const side of [-1, 1]) {
      const q = post(o, side), d = distance(p,q)
      if (d < best) {
        point = q
        best = d
      }
    }
  }
  return point
}

// Preserve deliberate bends and filter finger jitter before spacing posts.
// Use a stack so long strokes don't require deep recursion.
function corners(points, size) {
  const sections = [[0, points.length-1]]
  const result = [points[0]]
  while (sections.length) {
    const [start,end] = sections.pop()
    const a = points[start], b = points[end]
    const dx = b.x - a.x, dz = b.z - a.z
    let error = Math.max(.06, .15 * size), split = -1
    for (let k = start+1; k < end; k++) {
      const p = points[k]
      const t = Math.max(0, Math.min(1, ((p.x-a.x)*dx + (p.z-a.z)*dz) / (dx*dx+dz*dz || 1)))
      const d = Math.hypot(p.x-a.x-t*dx, p.z-a.z-t*dz)
      if (d > error && distance(p,a) > .48*size && distance(p,b) > .48*size) {
        error = d
        split = k
      }
    }
    if (split === -1) result.push(b)
    else sections.push([split,end], [start,split])
  }
  return result
}

export function fenceRun(path, size, pieces, allowed) {
  const panels = []
  if (path.length < 2) return { panels, blocked: false }
  const points = path.slice()
  points[0] = snap(points[0], pieces, size)
  points[points.length-1] = snap(points.at(-1), pieces, size)
  const turns = corners(points, size)
  for (let i = 1; i < turns.length; i++) {
    const a = turns[i-1], b = turns[i]
    const length = distance(a,b)
    if (length < .42 * size) continue
    const count = Math.max(1, Math.round(length / (span*size)))
    const dx = (b.x-a.x)/count, dz = (b.z-a.z)/count
    for (let j = 0; j < count; j++) {
      const panel = {
        key: 'preview-fence-' + panels.length, id: 'fence',
        x: a.x + (j+.5)*dx, z: a.z + (j+.5)*dz,
        a: Math.atan2(-dz,dx), s: size, fenceSpan: length/(count*span*size),
      }
      if (!allowed(panel, panels)) return { panels, blocked: true }
      panels.push(panel)
    }
  }
  return { panels, blocked: false }
}
