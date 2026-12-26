import { variations, building } from './catalog.js'
import { buildingReach, clashes } from './footprints.js'
import { fresh, spot, valid, radius, dist, door } from './village.js'
import { circlePoints, curve, commonsWalk } from './streets.js'

// Bearings from the back of the commons, landmark first. Leave a gap
// between the two ends of the street for the pond and the way into town.
const plans = [
  [-17, 23, -60, 63, -99, -137],
  [0, -36, 37, -72, 73, -107, -141],
  [28, -17, -56, 72, -104],
]
const landmarks = [2, 4, 9, 10, 15, 17, 24, 29, 32, 35, 36, 38, 40, 50, 53, 67, 69, 70, 72, 78]
const shops = [1, 3, 6, 8, 11, 14, 16, 21, 25, 34, 39, 42, 43, 44, 45, 47, 55, 57, 63, 68, 74, 75, 76, 79, 80, 87, 88]
const homes = [0, 5, 19, 30, 33, 60, 61, 83, 84, 85]

export function randomVillage(random = Math.random) {
  const between = (a, b) => a + (b - a) * random()
  const pick = list => list[Math.floor(random() * list.length)]
  const state = fresh()
  const { pieces } = state
  const entrances = []
  state.crossings = pick(['plain', 'ring', 'star', 'frost'])
  const plan = pick(plans)
  const flip = pick([-1, 1])
  const turn = between(-.18, .18)
  const c = Math.cos(turn), s = Math.sin(turn)

  const world = (x, z) => ({ x: flip * x * c + z * s, z: z * c - flip * x * s })
  const centerX = between(-.28, .28)
  const center = world(centerX, -.55)
  const ring = { center, radius: 2.8 }
  const circle = circlePoints(center, ring.radius, 144)
  // Follow a gentle S bend past the pond from the edge of the snow.
  const offset = between(-.62, -.12)
  const start = world(centerX + offset, -.55 + Math.sqrt(ring.radius ** 2 - offset ** 2))
  const endX = between(-1.8, -.55)
  const approach = curve(start, world(offset * 2.1 - .65, 4.9), world(.8, 6.8),
    world(endX, Math.sqrt(9.9 ** 2 - endX ** 2)), 80)
  state.lines.push(
    { key: 'commons', id: 'road', role: 'main', width: 1.02, points: circle, ring },
    { key: 'arrival', id: 'road', role: 'approach', curved: true, width: .91, points: approach },
  )
  const walks = []

  function place(id, x, z, a, size, inCommons = false) {
    const o = spot('v' + pieces.length, id, x, z, a, size)
    if (variations(id) > 1) o.variant = Math.floor(random() * variations(id))
    if (!inCommons && dist(o, center) < ring.radius + .7 + radius(o)) return false
    if (approach.some(p => dist(p, o) < radius(o) + .62)) return false
    if (walks.some(path => path.some(p => dist(p, o) < radius(o) + .34))) return false
    // The current village may have an expanded base. Always fit the new one on ten units.
    if (Math.hypot(x, z) + radius(o) > 9.75 || buildingReach(o) > 9.85) return false
    if (pieces.some(p => dist(o, p) < radius(o) + radius(p) + .12 || clashes(o, p))) return false
    if (entrances.some(p => dist(p, o) < radius(o) + .65)) return false
    if (!valid(o, pieces, [])) return false
    if (building(id)) {
      const step = door(o)
      if (dist(step, center) < ring.radius + 1.1) return false
      const path = commonsWalk(step, a, ring)
      // Keep the junction clear and avoid two paths pinching together.
      if (dist(path.at(-1), start) < 1.42 || walks.some(w => dist(w.at(-1), path.at(-1)) < 1.08)) return false
      if (path.some(q => pieces.some(p => dist(q, p) < radius(p) + .32))) return false
      entrances.push(step)
      walks.push(path)
      o.commons = true
    }
    pieces.push(o)
    return true
  }

  place('xmas', center.x, center.z, between(-.32, .32), between(.94, 1.07), true)
  for (const side of [-1, 1])
    place('lantern', center.x + side * 1.46, center.z + .8, side * .25, .94, true)
  const ice = world(3.6, 4.65)
  place('pond', ice.x, ice.z, between(-.6, .6), between(.93, 1.14))
  plan.forEach((degrees, i) => {
    const pool = i === 0 ? landmarks : i % 2 ? shops : homes
    const choices = pool.map(n => 'b' + n).filter(id => !pieces.some(p => p.id === id))
    for (let j = 0; j < 16; j++) {
      const bearing = flip * (degrees + between(-3.5, 3.5)) * Math.PI / 180 - turn
      const r = between(5.7, 6.86)
      const x = center.x + r * Math.sin(bearing), z = center.z - r * Math.cos(bearing)
      const facing = -bearing + between(-.38, .38)
      if (place(pick(choices), x, z, facing, 1)) break
    }
  })

  // Leave space for door paths and keep tall trees out of the foreground.
  const houses = pieces.filter(o => building(o.id))
  function scatter(id, front, size) {
    for (let j = 0; j < 24; j++) {
      const angle = front ? between(-1.06, 1.06) : between(.95, 2 * Math.PI - .95)
      const r = front ? between(3.5, 8.6) : between(6.9, 9.2)
      const { x, z } = world(Math.sin(angle) * r, Math.cos(angle) * r)
      if (place(id, x, z, between(-.85, .85), size)) return
    }
  }
  for (let i = 0; i < houses.length * 3; i++)
    scatter(pick(['tree', 'tree', 'fir', 'cedar', 'sapling', 'bare']), false, between(.63, 1.14))
  for (const id of ['snowman', 'bench', 'sled', 'lantern', pick(['fire', 'fort', 'deer']), pick(['santa', 'choir'])])
    scatter(id, true, between(.9, 1.05))
  for (let i = 0; i < 10; i++) scatter(pick(['drift', 'bush', 'sapling']), i < 6, between(.6, .94))
  return state
}
