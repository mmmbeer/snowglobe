import { commonsWalk } from './streets.js'
import { gatehouse, plans } from './catalog.js'
import { passage, axis } from './passages.js'
import { routeGrid } from './route-grid.js'
import { sampleLine, dist, door, inside, pt, cos } from './snow-base.js'

// Route a road between frontages, then a narrower walk from each doorstep.
function layStreets(state, houses, pieces, lines, water) {
  const { hidden, clearanceAt, wet, cell, clear, route, streetPoints, network, register, append, pos, offsets, walkPoints, footways } = routeGrid(state, pieces, lines, water)
  // Survey all frontages before laying any new street. Preserve hand-drawn
  // roads as the trunk. Otherwise use the widest pair of gates as its ends.
  const ring = lines.find(l => l.ring)?.ring
  const entries = []
  surveyDoors()
  const gates = entries.filter((e) => e.gate)
  reserveCrossings()
  seedMainStreet()
  const streets = Array.from(network, pos)
  const gap = (p) => streets.reduce((r, q) => Math.min(r, dist(q, p)), Infinity)
  connectGates()
  addAlleys()
  registerWalks()
  connectEntrances()

  function surveyDoors() {
    const starterSamples = new Map()
    function nearStarterWalk(l, start) {
      if (!starterSamples.has(l)) starterSamples.set(l, sampleLine(l, .25))
      return starterSamples.get(l).some(p => dist(p, start) < .57)
    }
    for (let o of houses) {
      if (gatehouse(o.id)) continue
      const start = door(o),
        way = o.key + 'way'
      if (!inside(start, 0.04) || hidden.has(way)) continue
      if (
        state.starter &&
        !o.edited &&
        o.key.startsWith('p') &&
        lines.some(
          (l) =>
            !l.auto &&
            !['river', 'track'].includes(l.id) &&
            nearStarterWalk(l, start),
        )
      )
        continue
      // A commons frontage has a clear curved walk at creation. Recheck
      // each time so a new obstacle or a moved door can use normal routing.
      if (ring && o.commons && !o.edited) {
        const points = commonsWalk(start, o.a, ring)
        if (points.every((p, i) => !i || (clearanceAt(p) > .14 && !wet[cell(p)]))) {
          lines.push({ key: way, id: 'path', auto: true, role: 'walk', width: .47, points, commons: true })
          continue
        }
      }
      let gate = null
      search: for (let length of [1.6, 1.2, 2, 0.84]) {
        for (let angle of [0, 0.5, -0.5, 0.96, -0.96, 1.44, -1.44]) {
          const p = pt({ ...start, a: o.a + angle }, 0, length),
            end = cell(p)
          if (!inside(p, 0.6) || clear[end] < 0.585 || wet[end]) continue
          const walk = route(start, new Set([end]), 0.216, true)
          if (walk && walk.length <= 9) {
            gate = walk.at(-1)
            break search
          }
        }
      }
      entries.push({ o, start, gate, way })
    }
  }
  function reserveCrossings() {
    // Reserve a straight centerline through each opening. Route both ends
    // independently before indexing it, so neither side can join itself.
    const crossings = pieces.filter(passage).map(o => axis(o))
    for (const frame of crossings) {
      const { o, at, along, mouth } = frame
      if (hidden.has(o.key + 'pass')) continue
      const drawn = lines.filter(l => l.passages?.includes(o.key))
      const covered = side => drawn.some(l => l.points.some(p => side * along(p) > mouth + .1))
      if (covered(-1) && covered(1)) continue
      const roadSamples = new Map(streetPoints)
      const paths = new Map()
      for (const l of lines) if (l.id === 'path') {
        for (const p of sampleLine(l, .14)) if (clear[cell(p)] > .07) paths.set(cell(p), p)
      }
      const targets = new Map()
      for (const entry of entries) {
        for (const p of [entry.gate, entry.start])
          if (p && clear[cell(p)] >= .15) targets.set(cell(p), p)
      }
      // Two crossings can form one continuous approach on an otherwise empty disc.
      for (const other of crossings) if (other !== frame) {
        for (const sign of [-1, 1]) {
          const p = other.at(sign * other.mouth)
          if (clear[cell(p)] > .12) targets.set(cell(p), p)
        }
      }
      function approach(side) {
        const start = at(side * mouth)
        if (covered(side)) return { path: [start] }
        let best, score = Infinity
        for (const [map, id, bias] of [[roadSamples, 'road', 0], [paths, 'path', .15], [targets, 'road', .45]]) {
          if (!map.size) continue
          const ends = new Set()
          for (const [i, p] of map)
            if (side * along(p) > mouth + (drawn.length ? .12 : -.23) && !wet[i]) ends.add(i)
          if (!ends.size) continue
          // A bridge landing may be too narrow for the first search. Compare
          // its cost even when a wide route goes all the way around the deck.
          for (const width of [id === 'road' ? .37 : .21, .16]) {
            const path = connection(start, ends, map, width)
            if (!path || path.some(p => side * along(p) < mouth - .26)) continue
            const cost = walkCost(path) + bias + (width === .16 ? .12 : 0)
            if (cost < score) {
              best = { id, path }
              score = cost
            }
          }
        }
        if (best) return best
        let end = start
        for (let i = 1; i <= 9; i++) {
          const p = at(side * (mouth + .19 * i))
          if (!inside(p, .14) || clearanceAt(p) < .21 || wet[cell(p)]) break
          end = p
        }
        return { path: [start, end] }
      }
      const arms = [-1, 1].map(approach)
      const id = drawn.length ? (drawn[0].id === 'path' ? 'path' : 'road') : arms.some(a => a.id === 'road') || !arms.some(a => a.id === 'path') ? 'road' : 'path'
      const width = Math.min(id === 'path' ? .59 : 1.1, (o.id === 'bridge' ? .8 : 1.17) * o.s)
      const pass = { key: o.key + 'pass', owner: o.key, id, auto: true, width,
        role: id === 'road' && !network.size ? 'main' : 'passage',
        points: [at(-mouth), at(0), at(mouth)] }
      if (!drawn.length) {
        lines.push(pass)
        register(pass)
      }
      for (const [index, arm] of arms.entries()) {
        if (walkCost(arm.path) < .095) continue
        const kind = arm.id || id
        const key = o.key + (index ? 'way' : 'backway')
        const width = kind === 'path' ? .28 : arm.path.some(p => clearanceAt(p) < .39) ? .36 : .5
        const approach = append(key, kind, arm.path, kind === 'path' ? 'walk' : 'approach', width)
        if (approach) approach.owner = o.key
      }
    }
  }
  // Build from stationary frontages first. A moved outlier should not pull
  // the main street away from an established pair of buildings.
  function seedMainStreet() {
    if (!network.size && gates.length) {
      const pairs = []
      for (let i = 0; i < gates.length; i++)
        for (let j = i + 1; j < gates.length; j++) {
          const a = gates[i],
            b = gates[j],
            span = dist(a.gate, b.gate)
          if (span > 1) pairs.push({ a, b, span, stable: !a.o.edited && !b.o.edited })
        }
      // A pond or a crowded block can split the available right of way.
      // Try the next longest corridor before falling back to a short lane.
      for (const { a, b } of pairs.sort((a, b) => b.stable - a.stable || b.span - a.span).slice(0, 12)) {
        if (append(b.o.key + 'street', 'road', route(a.gate, new Set([cell(b.gate)]), 0.575), 'main')) break
      }
      for (const { o, gate } of gates) {
        if (network.size) break
        const ends = [-1, 1].map((side) => {
          let end = gate
          for (let j = 1; j <= 5; j++) {
            let p = pt({ ...gate, a: o.a }, (side * j) / 3, 0)
            if (!inside(p, 0.65) || clear[cell(p)] < 0.58 || wet[cell(p)]) break
            end = p
          }
          return end
        })
        if (dist(...ends) > 0.66) append(o.key + 'street', 'road', [ends[0], gate, ends[1]], 'main')
      }
    }
  }
  // Branch from outlying gates first. Nearby houses can share the same lane.
  function connectGates() {
    for (let entry of gates) entry.distance = gap(entry.gate)
    for (let { o, start, gate } of gates.sort((a, b) => b.distance - a.distance)) {
      // Moved doors connect after the other walks. This keeps a new lane
      // from being laid parallel to a shorter connection built moments later.
      if (o.edited) continue
      const near = route(start, network, 0.22, true)
      if (near && near.length <= 9) continue
      const branch = route(gate, network, 0.37)
      if (branch?.length >= 5) append(o.key + 'street', 'stone', branch, 'lane', 0.37)
    }
  }
  function addAlleys() {
    // Where an actual block has two accessible backs, provide a through alley.
    // It needs two different exits. Avoid spurs, long detours and wet alleys.
    if (houses.length >= 3 && network.size) {
      const yards = houses.filter(o => !gatehouse(o.id) && !(ring && o.commons && !o.edited))
        .map((o) => ({ o, p: pt(o, 0, (-plans[+o.id.slice(1)][5] * o.s) / 2 - 0.84) }))
        .filter(({ p }) => inside(p, 0.5) && clear[cell(p)] > 0.32 && !wet[cell(p)] && gap(p) > 1.35)
      const pairs = []
      for (let a of yards)
        for (let b of yards) {
          const d = dist(a.p, b.p)
          if (a.o.key < b.o.key && d > 2.1 && d < 6.6 && cos(a.o.a - b.o.a) > 0.45) pairs.push({ a, b, d })
        }
      let made = 0
      const used = new Set()
      for (const { a, b, d } of pairs.sort((a, b) => a.d - b.d)) {
        if (made >= Math.floor(houses.length / 3)) break
        if (used.has(a) || used.has(b)) continue
        const mid = route(a.p, new Set([cell(b.p)]), 0.31)
        if (!mid || mid.length > d * 4.1 || mid.some((p) => network.has(cell(p)))) continue
        const left = route(a.p, network, 0.31),
          right = route(b.p, network, 0.31)
        if (!left || !right || left.length > 23 || right.length > 23 || dist(left.at(-1), right.at(-1)) < 2.1)
          continue
        // Trim retraced steps where the approach already runs along the yard.
        const points = []
        for (const p of [...left.reverse(), ...mid.slice(1, -1), ...right]) {
          const k = points.findIndex((q) => dist(p, q) < 0.48)
          if (k >= 0 && k < points.length - 2) points.length = k + 1
          points.push(p)
        }
        if (points.some((p) => wet[cell(p)]) || points.length < 11) continue
        if (append(a.o.key + 'alley' + b.o.key, 'stone', points, 'alley', 0.284)) {
          made++
          used.add(a)
          used.add(b)
        }
      }
    }
  }
  function registerWalks() {
    const pending = lines.filter(l => l.id === 'path')
    const neighbors = [0, ...offsets]
    function joins(p) {
      const i = cell(p)
      for (const offset of neighbors) {
        const road = streetPoints.get(i + offset), path = walkPoints.get(i + offset)
        if ((road && dist(p, road) <= .56) || (path && dist(p, path) <= .45)) return true
      }
      return false
    }
    for (let changed = true; changed && pending.length;) {
      changed = false
      for (let j = pending.length - 1; j >= 0; j--) {
        if (network.size && !sampleLine(pending[j], .17).some(joins)) continue
        register(pending[j])
        pending.splice(j, 1)
        changed = true
      }
    }
  }
  // Compare the cost of actual routes, not straight-line distances across
  // buildings or water. Join the painted centerline, not a rounded grid cell.
  function connection(start, ends, samples, width) {
    const path = route(start, ends, width, true)
    if (!path) return null
    const target = samples.get(cell(path.at(-1)))
    if (target) {
      if (path.length === 1) path.push(target)
      else path[path.length - 1] = target
    }
    return path
  }
  function walkCost(path) {
    if (!path) return Infinity
    let score = 0, previous
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1], b = path[i]
      const heading = Math.atan2(b.z - a.z, b.x - a.x)
      score += dist(a, b) * (wet[cell(b)] ? 2.5 : 1)
      if (previous !== undefined) score += .27 * (1 - cos(heading - previous))
      previous = heading
    }
    return score
  }
  function bestWalk(start, width, compare) {
    const road = connection(start, network, streetPoints, width)
    if (road && !compare) return road
    const path = connection(start, footways, walkPoints, width)
    // A small bias to the road avoids branching for a negligible saving.
    return walkCost(path) + .18 < walkCost(road) ? path : road
  }
  function connectEntrances() {
    // Revisit the edited entrances nearest the network first. Their paths
    // become candidates for more distant doors in this same layout.
    const moved = entries.filter(e => e.o.edited)
    if (moved.length > 1) {
      for (const e of moved) e.walkDistance = gap(e.start)
      moved.sort((a, b) => a.walkDistance - b.walkDistance)
    }
    const ordered = [...entries.filter(e => !e.o.edited), ...moved]
    for (let { o: owner, start, way } of ordered) {
      let walk = bestWalk(start, .21, owner.edited)
      if (!walk || (owner.edited && walkCost(walk) > 2.5)) {
        // A small gap beside a tree can be a much shorter approach.
        const narrow = bestWalk(start, .15, true)
        if (walkCost(narrow) + .55 < walkCost(walk)) walk = narrow
      }
      if (!walk || (owner.edited && walkCost(walk) > 3.5)) {
        for (const side of [-1, 1]) {
          const step = pt({ ...start, a: owner.a }, side * .36, .12)
          if (clearanceAt(step) < .1) continue
          const alternative = bestWalk(step, .15, true)
          if (alternative && walkCost([start, ...alternative]) + .25 < walkCost(walk))
            walk = [start, ...alternative]
        }
      }
      if (!walk || walkCost(walk) < .13) continue
      // On a long approach, widen only the clear part of the winning
      // route. Avoid a second spur or a lane ending at a narrow footpath.
      if (owner.edited && walk.length >= 12 && streetPoints.get(cell(walk.at(-1))) === walk.at(-1)) {
        let split = walk.length - 1
        while (split > 5 && clearanceAt(walk[split - 1]) >= .39) split--
        if (walk.length - split >= 6 &&
            append(owner.key + 'street', 'stone', walk.slice(split), 'lane', .37, true))
          walk = walk.slice(0, split + 1)
      }
      append(way, 'path', walk, 'walk', .235, owner.edited)
    }
  }
}

export { layStreets }
