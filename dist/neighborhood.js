import { clashes } from './footprints.js'
import { nearby, pt, inside, spot, dist, radius, sampleLine, door, onPond, sin, cos } from './snow-base.js'
import { plans, gatehouse, items, pond } from './catalog.js'
import { residentsFor } from './residents.js'
import { spaced } from './streets.js'

const companions = {
  b8: 'mail',
  b9: 'bench',
  b17: 'snowman',
  b22: 'grove',
  b26: 'fence',
  b28: 'gifts',
  b34: 'gifts',
  b70: 'sled',
}

// Look up nearby samples without scanning every river or road for each step.
// Bucket keys are unique across the village (maximum diameter 48 units).

// Residents are derived after the streets and scenery. Moving or erasing
// one uses the same stable hidden key as other generated details.
function placeResidents(houses, pieces, water, occupied, hidden) {
  const wet = nearby(water.map(p => ({ ...p, r: p.bank ?? .62 })), true)
  for (const house of houses) {
    const [name,,, width,, depth] = plans[+house.id.slice(1)]
    const group = residentsFor(name)
    const front = depth * house.s / 2
    const side = width * house.s / 2
    const gate = gatehouse(house.id)
    for (const [i, id] of group.entries()) {
      // Retain removals and manual moves of the original Carol Hall choir.
      const key = house.key + (id === 'choir' ? 'companion' : ':resident:' + i)
      if (hidden.has(key)) continue
      const s = .9, r = items[id].r * s
      const sign = i === 1 ? 1 : -1
      const offset = gate ? 1.25 : .79
      const row = front + .69 + r
      const x = side + .3 + r
      const positions = [
        [offset, row + .19*i], [offset + .57, row], [offset, row + .77],
        [offset + .67, row + .7], [x, front], [x, .16], [x, -front],
        [x + .57, front], [x + .57, 0], [offset, -row],
      ]
      let placed = false
      for (const direction of [sign, -sign]) {
        for (const [dx, dz] of positions) {
          const p = pt(house, dx * direction, dz)
          if (!inside(p, r) || wet(p, r) || occupied(p, Math.max(0, r - .13))) continue
          const a = house.a - direction * (dz < 0 ? 2.43 : .47 + .17*i)
          const person = spot(key, id, p.x, p.z, a, s)
          if (pieces.some(q => {
            if (items[q.id].group === 'People') return dist(p, q) < r + radius(q) + .12
            if (items[q.id].group === 'Trees' && dist(p, q) < r + radius(q)) return true
            return clashes(person, q)
          })) continue
          pieces.push({ ...person, auto: true })
          placed = true
          break
        }
        if (placed) break
      }
    }
  }
}

function placeCompanions(lines, houses, add, pieces) {
  const nearRoad = nearby(lines.filter(l => l.id !== 'river' && l.id !== 'track').flatMap(l => sampleLine(l, .21)))
  for (let o of houses) {
    if (gatehouse(o.id)) continue
    let start = door(o),
      seed = +o.id.slice(1)
    let prop = companions[o.id]
    if (prop)
      for (const side of [1, -1]) {
        const p = pt(o, side * (radius(o) + items[prop].r + 0.28), 0.64)
        if (
          !nearRoad(p, items[prop].r + .52) &&
          add(spot(o.key + 'companion', prop, p.x, p.z, o.a, 0.91))
        )
          break
      }
    for (let [key, id, x, z, s] of [
      ['pine', seed % 2 ? 'tree' : 'cedar', -radius(o) - 0.55, -0.35, 0.77],
      ['holly', 'bush', -0.89, 0.04, 0.9],
    ]) {
      for (let v of [1, -1]) {
        let p = pt(key === 'pine' ? o : { ...start, a: o.a }, x * v, z)
        if (
          !inside(p, 0.4) ||
          nearRoad(p, .39) ||
          pieces.some((r) => r.id === id && dist(r, p) < 1.2)
        )
          continue
        if (add(spot(o.key + key, id, p.x, p.z, o.a, s))) break
      }
    }
  }
}
function placePonds({ lines, state, houses, pieces, water, add }) {
  let roads
  function overlapsRoad(o, margin) {
    roads ??= lines.filter(l => l.id !== 'river').flatMap(l => sampleLine(l, .29))
    return roads.some(q => onPond(q, o, margin))
  }
  if (state.auto)
    for (const house of houses) {
      if (house.id !== 'b66' || pieces.some((p) => pond(p.id) && dist(p, house) < 5.7)) continue
      for (const angle of [0.63, -0.63, 0, 1.4, -1.4, 2.6, -2.6]) {
        const p = pt({ ...house, a: house.a + angle }, 0, 4.1)
        const rink = spot(house.key + 'rink', 'pond', p.x, p.z, house.a, 0.87)
        if (
          !overlapsRoad(rink, .44) &&
          !water.some((q) => onPond(q, rink, 0.52)) &&
          add(rink)
        )
          break
      }
    }
  if (state.auto && houses.length >= 2 && !pieces.some((o) => pond(o.id))) {
    let a = houses[1]
    for (let t = 0; t < 24; t++) {
      let b = a.a + t * 2.4,
        r = 5.29 + t * 0.23
      let o = spot('autoIce', 'pond', a.x + sin(b) * r, a.z + cos(b) * r, b, 0.89)
      if (
        !water.some((p) => onPond(p, o, 0.38)) &&
        !overlapsRoad(o, .36) &&
        !houses.some((h) => onPond(door(h), o, 1.74)) &&
        add(o)
      )
        break
    }
  }
}
function placeLamps({ state, spacing, lanes, houses, squares, occupied, pieces, add }) {
  if (state.auto && isFinite(spacing)) {
    let paved = lanes.filter((l) => l.id !== 'path')
    const doors = houses.map(door)
    for (let l of paved.length ? paved : lanes) {
      if (state.starter && l.key.startsWith('l')) continue
      let row = spaced(l.points, 0.2)
      if (row.length < 13 || (l.id === 'path' && row.length < 22)) continue
      const limit = Math.max(1, Math.round((row.length * 0.2) / (spacing + 1)))
      for (let i = 0; i < limit; i++) {
        let placed = false
        for (let delta of [0, 4, -4, 7, -7]) {
          let j = Math.round(((i + 0.5) * (row.length - 1)) / limit) + delta
          if (j < 2 || j > row.length - 3) continue
          let p = row[j],
            a = Math.atan2(row[j + 2].x - row[j - 2].x, row[j + 2].z - row[j - 2].z)
          for (let side of [1, -1]) {
            let b = pt({ ...p, a }, side * (items[l.id].r + 0.312), 0)
            if (
              !inside(b, 0.34) ||
              squares.some((q) => dist(q, b) < q.r + 0.29) ||
              occupied(b, .205) ||
              doors.some(d => dist(b, d) < 1.06) ||
              pieces.some((q) => q.id === 'lamp' && dist(q, b) < spacing)
            )
              continue
            if (add(spot(l.key + 'lamp' + i, 'lamp', b.x, b.z, a, 0.85))) {
              placed = true
              break
            }
          }
          if (placed) break
        }
      }
    }
  }
}

export { placePonds, placeCompanions, placeLamps, placeResidents }
