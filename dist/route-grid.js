import { building, pond, items, plans, gatehouse } from './catalog.js'
import { extent, hypot, radius, cos, sin, door, dist, abs, sampleLine, inside, PI } from './snow-base.js'
import { flowing } from './streets.js'
import { obstacle, clearance } from './footprints.js'

function routeGrid(state, pieces, lines, water) {
  const scale = 3,
    // Anchor the search lattice to the village center as the rim moves.
    origin = Math.ceil(extent),
    n = origin * scale * 2 + 1,
    count = n * n
  const cell = (p) => Math.round((p.x + origin) * scale) + n * Math.round((p.z + origin) * scale)
  const positions = new Array(count)
  const pos = i => positions[i] ??= { x: (i % n) / scale - origin, z: Math.floor(i / n) / scale - origin }
  const clear = new Float32Array(count)
  const wet = new Uint8Array(count),
    threshold = new Uint8Array(count)
  const network = new Set(),
    footways = new Set(),
    streetPoints = new Map(), walkPoints = new Map()
  const hidden = new Set(state.hidden)
  function stamp(center, r, fn) {
    let mid = cell(center),
      range = Math.ceil(r * scale)
    for (let z = -range; z <= range; z++)
      for (let x = -range; x <= range; x++) {
        let i = mid + z * n + x
        if (i >= 0 && i < count) fn(i, pos(i))
      }
  }
  for (let i = 0; i < count; i++) {
    let p = pos(i)
    clear[i] = extent - hypot(p.x, p.z) - 0.06
  }
  for (let o of pieces) {
    const isHouse = building(o.id),
      ice = pond(o.id)
    if (!isHouse && !ice && items[o.id].group !== 'Trees' && !obstacle(o) && o.id !== 'bridge') continue
    const r = radius(o),
      c = cos(o.a),
      s = sin(o.a)
    const baseGap = (obstacle(o) && o.id !== 'xmas') || o.id === 'bridge' ? clearance(o) : null
    const plan = isHouse ? plans[+o.id.slice(1)] : null
    if (isHouse && !gatehouse(o.id)) {
      const entry = door(o)
      stamp(entry, 1.25, (i, p) => {
        if (dist(p, entry) < 1.21) threshold[i] = 1
      })
    }
    stamp(o, r * 1.5 + 1.25, (i, p) => {
      let x = (p.x - o.x) * c - (p.z - o.z) * s,
        z = (p.x - o.x) * s + (p.z - o.z) * c
      let gap = baseGap ? baseGap(p) : hypot(x, z) - r * 0.91
      if (ice) gap = (hypot(x, z * 1.25) - r) * 0.8 - 0.13
      if (isHouse) {
        const halfW = plan[3] * o.s * 0.5,
          halfD = plan[5] * o.s * 0.5
        gap = hypot(Math.max(0, abs(x) - halfW), Math.max(0, abs(z) - halfD)) - 0.09
        if (plan[6] === 'spire') gap = Math.min(gap, hypot(x, z - halfD) - 0.55 * o.s)
        if (plan[6] === 'wing') gap = Math.min(gap, hypot(x - halfW, z) - 0.74 * o.s)
      }
      clear[i] = Math.min(clear[i], gap)
    })
  }
  for (let p of water)
    stamp(p, 0.74, (i, q) => {
      if (dist(p, q) < 0.68) wet[i] = 1
    })
  function register(l) {
    let streets = l.id === 'road' || l.id === 'stone'
    if (!streets && l.id !== 'path') return
    for (let p of sampleLine(l, 0.14)) {
      let i = cell(p)
      if (clear[i] <= .04 || !inside(p)) continue
      const samples = streets ? streetPoints : walkPoints
      const previous = samples.get(i)
      if (!previous || dist(pos(i), p) < dist(pos(i), previous)) samples.set(i, p)
      if (streets) network.add(i)
      else footways.add(i)
    }
  }
  // Delay indexing walks until the road network exists. Disconnected
  // decorative strokes must not pull an entrance away from a reachable street.
  for (const l of lines) if (l.id !== 'path') register(l)
  const cost = new Float32Array(count),
    parent = new Int32Array(count)
  const seen = new Uint32Array(count)
  let searchId = 0
  const offsets = [1, -1, n, -n, n + 1, n - 1, -n + 1, -n - 1]
  // Uniform-cost search can stop as soon as it reaches any connected street.
  function route(start, ends, width, allowStep = false) {
    if (!ends.size || !inside(start, 0.04)) return null
    const first = cell(start)
    if (ends.has(first)) return [start]
    cost.fill(Infinity)
    parent.fill(-1)
    cost[first] = 0
    let heap = [],
      priorities = []
    function push(i) {
      let a = heap.length
      heap.push(i)
      priorities.push(cost[i])
      while (a > 0) {
        let b = (a - 1) >> 1
        if (priorities[b] <= cost[i]) break
        heap[a] = heap[b]
        priorities[a] = priorities[b]
        a = b
      }
      heap[a] = i
      priorities[a] = cost[i]
    }
    function pop() {
      let first = heap[0],
        tail = heap.pop(),
        price = priorities.pop()
      if (heap.length) {
        let a = 0
        while (a * 2 + 1 < heap.length) {
          let b = a * 2 + 1
          if (b + 1 < heap.length && priorities[b + 1] < priorities[b]) b++
          if (price <= priorities[b]) break
          heap[a] = heap[b]
          priorities[a] = priorities[b]
          a = b
        }
        heap[a] = tail
        priorities[a] = price
      }
      return first
    }
    push(first)
    searchId++
    while (heap.length) {
      let i = pop()
      if (seen[i] === searchId) continue
      seen[i] = searchId
      if (ends.has(i)) {
        let path = []
        for (let j = i; j !== first; j = parent[j]) path.push(pos(j))
        path.push(start)
        path.reverse()
        return path.map((p, j) =>
          !j || j === path.length - 1
            ? p
            : {
                x: (path[j - 1].x + p.x * 2 + path[j + 1].x) / 4,
                z: (path[j - 1].z + p.z * 2 + path[j + 1].z) / 4,
              },
        )
      }
      for (let k = 0; k < 8; k++) {
        let j = i + offsets[k]
        if (
          j < 0 ||
          j >= count ||
          seen[j] === searchId ||
          (clear[j] < width && !(allowStep && i === first && clear[j] > 0.07))
        )
          continue
        if (
          k >= 4 &&
          (clear[i + Math.sign(offsets[k]) * n] < 0.02 || clear[j - Math.sign(offsets[k]) * n] < 0.02)
        )
          continue
        let next =
          cost[i] +
          (width > 0.5 && threshold[j] ? 2.7 : 0) +
          (k >= 4 ? 1.414 : 1) +
          (wet[j] ? 0.91 : 0) +
          (clear[j] < width + 0.24 ? 0.27 : 0) +
          (parent[i] !== -1 && i - parent[i] !== offsets[k] ? 0.26 : 0)
        if (next >= cost[j] - 1e-4) continue
        parent[j] = i
        cost[j] = next
        push(j)
      }
    }
    return null
  }
  // Continuous clearance avoids the square corners of the search grid.
  function clearanceAt(p) {
    const x = (p.x + origin) * scale,
      z = (p.z + origin) * scale
    const col = Math.floor(x),
      row = Math.floor(z),
      f = x - col,
      g = z - row,
      i = col + n * row
    return (
      (1 - g) * ((1 - f) * clear[i] + f * clear[i + 1]) + g * ((1 - f) * clear[i + n] + f * clear[i + n + 1])
    )
  }
  // Rounding can shave a corner off a walk that was clear on the grid.
  // Push the bend as a unit and pin both ends to their connections.
  function clearBends(path, margin) {
    const last = path.length - 1
    for (let i = 1; i < last; i++) {
      const p = path[i], gap = clearanceAt(p)
      if (gap >= margin) continue
      const dx = clearanceAt({ ...p, x: p.x + .08 }) - clearanceAt({ ...p, x: p.x - .08 })
      const dz = clearanceAt({ ...p, z: p.z + .08 }) - clearanceAt({ ...p, z: p.z - .08 })
      const length = hypot(dx, dz)
      if (length < .001) continue
      const shift = Math.min(.24, margin - gap + .018) / length
      for (let j = Math.max(1, i - 6); j <= Math.min(last - 1, i + 6); j++) {
        const reach = j < i ? Math.min(i, 7) : Math.min(last - i, 7)
        const weight = .5 + .5 * cos(PI * (i - j) / reach)
        const a = path[j]
        const b = { x: a.x + dx * shift * weight, z: a.z + dz * shift * weight }
        if (clearanceAt(b) > clearanceAt(a)) path[j] = b
      }
    }
  }
  function append(key, id, points, role, width = items[id].r, checkBends = false) {
    if (!points || points.length < 2 || hidden.has(key) || lines.some(l => l.key === key)) return
    const clearance = role === 'walk' ? 0.15 : width - 0.055
    const path = flowing(points, width, (p) => clearanceAt(p) >= clearance)
    if (checkBends) clearBends(path, clearance)
    let line = { key, id, auto: true, role, width: 2 * width, points: path }
    lines.push(line)
    register(line)
    return line
  }

  return { hidden, clearanceAt, wet, cell, clear, route, streetPoints, network, register, append, pos, offsets, walkPoints, footways }
}

export { routeGrid }
