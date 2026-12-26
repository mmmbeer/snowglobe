import { building, items, gatehouse } from './catalog.js'
import { crossingFinder, axis } from './passages.js'
import { dist, radius, spot, nearby, abs, onPond } from './snow-base.js'
import { spaced } from './streets.js'

function placeBridges({ state, rivers, paths, stepsFor, pieces, houses, add }) {
  const crossingPoint = state.auto && rivers.length && crossingFinder(rivers)
  if (crossingPoint) for (const l of paths) {
    if (l.id === 'track') continue
    const steps = stepsFor(l)
    const crosses = []
    for (let j = 1; j < steps.length; j++) {
      const p = crossingPoint(steps[j-1], steps[j])
      if (!p || crosses.some(q => dist(p, q) < 2.3)) continue
      if (pieces.some(q => q.id === 'bridge' && dist(q, p) < 2.43)) continue
      if (houses.some(o => dist(p, o) < radius(o) + .33)) continue
      const a = steps[Math.max(j - 4, 0)], b = steps[Math.min(j + 3, steps.length - 1)]
      crosses.push(p)
      add(spot(l.key + 'span' + crosses.length, 'bridge', p.x, p.z, Math.atan2(a.z - b.z, b.x - a.x)), true)
    }
  }
}
function planWalkers({ state, live, crossings, paths, pieces, water, walkers, houses, stepsFor, ponds }) {
  // During a drag the current walkers continue on their committed routes.
  if (state.auto && !live) {
    // Walk over the entire approach, crossing and exit as one connected route.
    const passages = new Set(crossings.map(o => o.key))
    const byKey = new Map(paths.map(l => [l.key, l]))
    const bridges = pieces.filter(o => o.id === 'bridge')
    const nearWater = nearby(water)
    const blocked = nearby(pieces.filter(o => building(o.id) || items[o.id].group === 'Trees')
      .map(o => ({ x: o.x, z: o.z, r: radius(o) * .87, gate: gatehouse(o.id) && axis(o), half: .5 * o.s })),
      true, (p, q) => !(q.gate && abs(q.gate.across(p)) < q.half))
    for (const l of paths) {
      if (walkers.length >= Math.max(houses.length + 1, 4)) break
      if (l.id === 'track') continue
      let steps = stepsFor(l)
      if (passages.has(l.owner) && byKey.has(l.owner + 'pass')) {
        if (l.key !== l.owner + 'pass') continue
        const back = byKey.get(l.owner + 'backway')
        const front = byKey.get(l.owner + 'way')
        if (back) steps = stepsFor(back).slice(1).reverse().concat(steps)
        if (front) steps = steps.concat(stepsFor(front).slice(1))
      }
      if (steps.length < 6) continue
      let segments = [],
        part = []
      for (let p of steps) {
        if (
          blocked(p, 0) ||
          ponds.some(o => onPond(p, o)) ||
          (nearWater(p, .58) && !bridges.some(o => dist(o, p) < 1.3))
        ) {
          if (part.length > 1) segments.push(part)
          part = []
        } else part.push(p)
      }
      segments.push(part)
      let longest = segments.sort((a, b) => b.length - a.length)[0]
      let route = longest.length ? spaced(longest, 0.16) : []
      if (route.length > 5)
        walkers.push({ route, id: ['red', 'green', 'yellow', 'blue'][walkers.length % 4] })
    }
    for (let p of ponds) {
      for (let i = 0; i < (p.id === 'pond' ? 3 : 1); i++)
        walkers.push({ ice: p, id: ['blue', 'red', 'yellow'][i], phase: i })
    }
  }
}

export { placeBridges, planWalkers }
