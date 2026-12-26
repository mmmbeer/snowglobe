import assert from 'node:assert/strict'
// No GPU is needed to validate model geometry and procedural rules.
global.document = {
  createElement: () => ({
    getContext: () => ({
      createRadialGradient: () => ({ addColorStop() {} }),
      fillRect() {},
      fillText() {},
      strokeRect() {},
    }),
  }),
}
const { building } = await import('../dist/models.js')
const { randomVillage } = await import('../dist/random-village.js')
const { generate, dist, door, entryFits, fresh, radius, previewLayout } = await import('../dist/village.js')
const { buildingReach, clashes } = await import('../dist/footprints.js')
const { readWorking, writeWorking } = await import('../dist/saves.js')
const data = new Map()
global.localStorage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, value) }

const sizes = new Set()
const mixes = new Set()
for (let seed = 1; seed <= 48; seed++) {
  let n = seed
  const random = () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
  generate({ ...fresh(), extent: 24 })
  const state = randomVillage(random)
  const board = generate(state)
  const houses = state.pieces.filter(p => building(p.id))
  sizes.add(houses.length)
  mixes.add(houses.map(p => p.id).join(','))
  assert.equal(board.extent, 10)
  assert.equal(state.auto, true)
  const tree = state.pieces.find(p => p.id === 'xmas')
  const loop = board.lines.find(l => l.key === 'commons')
  const approach = board.lines.find(l => l.key === 'arrival')
  assert.equal(loop.id, 'road')
  assert.deepEqual(loop.points[0], loop.points.at(-1))
  const r = dist(tree, loop.points[0])
  assert.ok(r > radius(tree) + loop.width)
  assert.ok(loop.points.every(p => Math.abs(dist(p, tree) - r) < 1e-6))
  assert.ok(loop.points.slice(1).every((p, i) => dist(p, loop.points[i]) < .15))
  assert.ok(Math.abs(dist(approach.points[0], tree) - r) < 1e-6)
  assert.ok(Math.hypot(approach.points.at(-1).x, approach.points.at(-1).z) > 9.8)
  assert.ok(approach.points.every(p => dist(tree, p) > r - 1e-6))
  assert.ok(!board.lines.some(l => l.role === 'alley' || l.role === 'lane'))
  for (const p of state.pieces) {
    assert.ok(Math.abs(dist(tree, p) - r) > radius(p) + loop.width / 2)
    assert.ok(approach.points.every(q => dist(p, q) > radius(p) + approach.width / 2))
  }
  assert.ok(board.walkers.some(w => w.ice))
  assert.equal(new Set(board.pieces.map(p => p.key)).size, board.pieces.length)
  for (const [i, p] of state.pieces.entries()) {
    assert.ok(buildingReach(p) < 10)
    assert.ok(!state.pieces.slice(0, i).some(q => clashes(p, q)))
  }
  for (const h of houses) {
    assert.ok(entryFits(h, state.pieces))
    const walk = board.lines.find(l => l.key === h.key + 'way')
    assert.deepEqual(walk.points[0], door(h))
    assert.ok(Math.abs(dist(walk.points.at(-1), tree) - r) < .001)
    assert.ok(walk.points.every(p => dist(p, tree) >= r - .001))
    assert.ok(dist(walk.points.at(-1), approach.points[0]) > 1.4)
  }
  if (seed <= 3) {
    const rotated = { ...houses[0], a: houses[0].a + .25 }
    const preview = previewLayout(state, rotated)
    assert.deepEqual(preview.lines.find(l => l.key === rotated.key + 'way').points[0], door(rotated))
    assert.deepEqual(preview.lines.find(l => l.key === 'commons'), loop)
    assert.ok(!generate({ ...state, lines: [] }).lines.some(l => l.ring))
  }
  writeWorking({ state })
  assert.deepEqual(readWorking().state, state)
  if (seed <= 3) assert.deepEqual(generate(readWorking().state), board)
}
assert.deepEqual(sizes, new Set([5, 6, 7]))
assert.equal(mixes.size, 48)
console.log('Verified commons, circular roads, curved walks, placement, rerouting, skating and autosave across 48 villages.')
