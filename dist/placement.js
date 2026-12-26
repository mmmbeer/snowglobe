import { building, items, decoration, pond, plans, gatehouse } from './catalog.js'
import { obstacle, clashes, onStream } from './footprints.js'
import { paddle, millFits } from './mill-race.js'
import { radius, support, canExpand, onBoard, maxExtent, inside, dist, onPond, cos, sin, hypot, abs, door, PI } from './snow-base.js'

export function valid(o, pieces, water, fenceLimit) {
  let r = radius(o)
  if (o.id === 'fence' && fenceLimit != null) {
    // A painted run can continue beyond the drop zone for a single panel.
    if (support(o) > fenceLimit) return false
  } else if (canExpand(o.id)) {
    if (!onBoard(o, o.id) || support(o) > maxExtent) return false
  } else if (!inside(o, r * .9)) return false
  if (building(o.id) && !entryFits(o, pieces)) return false
  if (
    building(o.id) &&
    pieces.some((b) => b.id === 'b37' && b.key !== o.key && dist(o, paddle(b)) < r + 0.33)
  )
    return false
  if (o.id === 'bridge')
    return !pieces.some(p => p.key !== o.key && (building(p.id) || p.id === 'bridge' || obstacle(p)) && clashes(o, p))
  if (items[o.id].group === 'People')
    return !pieces.some((p) => building(p.id) && dist(p, o) < radius(p) * 0.86)
  const decor = decoration(o.id)
  if (decor && onStream(o, water)) return false
  if (!decor && !pond(o.id) && water.some((p) => dist(o, p) < 0.47 + 0.77 * r)) return false
  return !pieces.some((p) => {
    if (p.key === o.key) return false
    if (decor || decoration(p.id) || (building(o.id) && p.id === 'bridge')) return clashes(o, p)
    if (pond(p.id)) return onPond(o, p, r * 0.8)
    if (pond(o.id)) return onPond(p, o, radius(p) * 0.87) && items[p.id].group !== 'People'
    return dist(o, p) < (r + radius(p)) * 0.89
  })
}
// Leave space to reach both the new front step and neighbouring doors.
// Check the oriented footprint rather than a circle around the building.
export function canTurnHouse(o, pieces) {
  return entryFits(o, pieces) && !pieces.some(p => decoration(p.id) && clashes(o, p))
}
export function entryFits(o, pieces) {
  if (o.id === 'b37' && !millFits(o, pieces)) return false
  function blocked(point, house) {
    const plan = plans[+house.id.slice(1)]
    const dx = point.x - house.x,
      dz = point.z - house.z
    const x = dx * cos(house.a) - dz * sin(house.a),
      z = dz * cos(house.a) + dx * sin(house.a)
    return (
      hypot(Math.max(0, abs(x) - (plan[3] * house.s) / 2), Math.max(0, abs(z) - (plan[5] * house.s) / 2)) <
      0.46
    )
  }
  const entrances = gatehouse(o.id) ? [door(o), door({ ...o, a: o.a + PI })] : [door(o)]
  return !entrances.some(start => pieces.some(b => {
    if (b.key === o.key) return false
    if (pond(b.id)) return onPond(start, b, .21)
    if (items[b.id].group === 'Trees') return dist(start, b) < radius(b) * .91 + .12
    return building(b.id) && (blocked(start, b) || blocked(door(b), o) ||
      (gatehouse(b.id) && blocked(door({ ...b, a: b.a + PI }), o)))
  }))
}
