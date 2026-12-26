import { connectStreamEnds, streamChains, streamNetworks } from './streams.js'
import { gatehouse, building, items, pond, scalable, variantOf } from './catalog.js'
import { layStreets } from './street-plan.js'
import { millRace, paddle } from './mill-race.js'
import { obstacle, clearance } from './footprints.js'
import { passage, axis, alignStroke, underBridge } from './passages.js'
import { placeBridges, planWalkers } from './crossings.js'
import { placePonds, placeCompanions, placeLamps, placeResidents } from './neighborhood.js'
import { sampleLine, pt, dist, extent, radius, setExtent, inside, hypot, nearby, onPond, fitSnow } from './snow-base.js'
import { smoothLine, junctions, intervals, spaced } from './streets.js'
import { valid } from './placement.js'

export * from './snow-base.js'
export * from './starter.js'
export * from './placement.js'
export { paddle, millFits } from './mill-race.js'
function layoutLines(state, pieces, houses, live) {
  let lines = state.lines
      .filter((l) => {
        if (!state.starter || !/^l[2-7]$/.test(l.key)) return true
        const owner = ['p2', 'p1', 'p3', 'p0', 'p4', 'p5'][+l.key[1] - 2]
        return pieces.some((o) => o.key === owner && !o.edited)
      })
      .map((l) =>
        state.auto && state.starter && /^l[1-7]$/.test(l.key)
          ? smoothLine(
              l.key === 'l1' ? { ...l, id: 'road', role: 'main' } : { ...l, role: 'walk', width: 0.47 },
            )
          : l.ring || l.curved ? l : smoothLine(l),
      )
  // Re-plan the sample circuit if a new footprint covers it. The original
  // remains in the save, so cancel and undo always recover the same village.
  if (state.auto && state.starter) {
    const changes = pieces.filter(o =>
      gatehouse(o.id) ? false : building(o.id) ? o.edited || !/^p[0-5]$/.test(o.key) :
      o.edited && (obstacle(o) || items[o.id].group === 'Trees' || pond(o.id)))
    const blocked = lines.filter(l => /^l[1-7]$/.test(l.key) && changes.some(o => {
      const gap = clearance(o)
      return l.points.some(p => gap(p) < (l.key === 'l1' ? .49 : .22))
    }))
    if (blocked.some(l => l.key === 'l1')) lines = lines.filter(l => !/^l[1-7]$/.test(l.key))
    else if (blocked.length) lines = lines.filter(l => !blocked.includes(l))
  }
  const manualPonds = pieces.filter(o => pond(o.id))
  if (lines.some(l => l.id === 'river')) lines = connectStreamEnds(lines, manualPonds)
  const banks = l => sampleLine(l).map(p => ({ ...p, bank: (l.width || 1.24) / 2 }))
  let water = lines.filter((l) => l.id === 'river').flatMap(banks)
  const manualWater = live ? null : water.slice()
  if (state.auto)
    for (const o of houses)
      if (o.id === 'b37' && !state.hidden.includes(o.key + 'stream')) {
        const race = millRace(o, pieces, water, lines)
        if (race.points.length === 1) {
          const center = race.points[0]
          race.points.push(pt({ ...center, a: o.a }, -0.21, 0))
        }
        const wheel = paddle(o)
        race.pins = [race.points.reduce((p,q)=>dist(p,wheel) < dist(q,wheel) ? p : q)]
        lines.push(race)
        water.push(...banks(race))
      }
  // Align the displayed copy only. Moving, rotating or removing a model
  // restores the user's original strokes before calculating new approaches.
  const crossings = pieces.filter(passage)
  for (const o of crossings) {
    const frame = axis(o)
    lines = lines.map(l => {
      if (!['road', 'path', 'stone'].includes(l.id)) return l
      const adjusted = alignStroke(l, frame, o.id === 'bridge' ? .67 * o.s : 1.05 * o.s, extent)
      return adjusted ? { ...adjusted, passages: [...(l.passages || []), o.key] } : l
    })
    if (o.id !== 'bridge') continue
    const dry = p => houses.every(h => dist(p, h) > radius(h) + .58)
    underBridge(o, lines, manualPonds, extent, dry,
      state.auto && !state.hidden.includes(o.key + 'water'))
  }
  lines = lines.map(l => {
    if (!l.pins) return l
    const { pins, ...aligned } = l
    return aligned
  })
  if (crossings.some(o => o.id === 'bridge')) water = lines.filter(l => l.id === 'river').flatMap(banks)
  return { lines, water, manualWater, crossings }
}
export function generate(state, live = false) {
  setExtent(state.extent || 10)
  const pieces = state.pieces.slice(), walkers = []
  let houses = pieces.filter((o) => building(o.id))
  const { lines, water, manualWater, crossings } = layoutLines(state, pieces, houses, live)
  function add(o, force = false) {
    if (state.hidden.includes(o.key) || !inside(o, 0.08)) return false
    // Automatic companions cannot grow the board or hang off its edge.
    if (!force && ((scalable(o.id) && !inside(o, radius(o) * .9)) || !valid(o, pieces, water, extent))) return false
    o.auto = true
    pieces.push(o)
    return true
  }
  placePonds({ lines, state, houses, pieces, water, add })
  if (state.auto && (houses.length || crossings.length)) {
    layStreets(state, houses, pieces, lines, water)
    placeCompanions(lines, houses, add, pieces)
  }
  const paths = lines.filter(l => l.id !== 'river')
  const rivers = lines.filter(l => l.id === 'river')
  const stepsByLine = new Map()
  function stepsFor(l) {
    if (!stepsByLine.has(l)) stepsByLine.set(l, sampleLine(l))
    return stepsByLine.get(l)
  }
  placeBridges({ state, rivers, paths, stepsFor, pieces, houses, add })
  const ponds = pieces.filter(o => pond(o.id))
  planWalkers({ state, live, crossings, paths, pieces, water, walkers, houses, stepsFor, ponds })
  const lanes = lines.filter((l) => !['river', 'track'].includes(l.id))
  function room(p) {
    let r = extent - hypot(p.x, p.z) - 0.11
    for (let o of pieces) {
      if (items[o.id].group === 'People' || o.id === 'drift' || o.id === 'bush') continue
      let gap = dist(p, o) - radius(o)
      if (pond(o.id)) {
        let v = pt({ ...p, a: -o.a }, o.x - p.x, o.z - p.z)
        gap = (hypot(v.x - p.x, (v.z - p.z) * 1.25) - radius(o)) * 0.8 - 0.1
      }
      r = Math.min(r, gap - 0.044)
    }
    for (let q of water) r = Math.min(r, dist(p, q) - 0.78)
    return r
  }
  const squares = junctions(lanes.filter(l => !l.commons), state.crossings || 'mixed', room)
  // Only the streets supply lamps. Use actual world distance for both
  // spacing and the offset from the kerb, counting hand-placed lights too.
  let spacing = intervals[state.lamps] ?? intervals.sparse
  const occupied = state.auto && (isFinite(spacing) || houses.length) && nearby(lanes.flatMap((l) =>
    spaced(l.points, 0.21).map((p) => ({ ...p, r: l.width / 2 || items[l.id].r })),
  ), true)
  placeLamps({ state, spacing, lanes, houses, squares, occupied, pieces, add })
  if (state.auto && houses.length) placeResidents(houses, pieces, water, occupied, new Set(state.hidden))
  if (live) return { pieces, lines, water, extent, squares, streams: streamChains(lines) }
  const networks = streamNetworks(lines, ponds)
  return { pieces, lines, water, manualWater, walkers, extent, squares, networks, streams: networks.flatMap(n => n.chains) }
}

// An explicitly connected generated pond becomes part of the manual layout.
 // Otherwise the next automatic layout would reject the pond for overlapping water.
export function pinStreamPonds(state, board, points, snaps = []) {
  for (const o of board.pieces) {
    if (!o.auto || !pond(o.id) || state.pieces.some(p => p.key === o.key)) continue
    if (!snaps.some(s => s?.kind === 'pond' && s.key === o.key) &&
        !points.some(p => onPond(p, o, 0.1))) continue
    const { auto, ...manual } = o
    state.pieces.push(manual)
    if (!state.hidden.includes(o.key)) state.hidden.push(o.key)
  }
}

// Never let growth in a temporary layout expand the legal drop area.
export function previewLayout(state, o, live = false) {
  const saved = extent
  const moved = o.key === 'new' ? o : { ...o, edited: true }
  const s = { ...state, pieces: state.pieces.map(p => p.key === o.key ? moved : p) }
  if (o.key === 'new') s.pieces.push(o)
  else if (o.auto) {
    // Match promotion to a hand-placed piece without mutating the save.
    s.hidden = [...state.hidden, o.key]
    s.pieces.push({ ...moved, auto: false, variant: variantOf(moved) })
  }
  fitSnow(s)
  try {
    return generate(s, live)
  } finally {
    setExtent(saved)
  }
}
