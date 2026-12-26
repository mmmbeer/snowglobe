import assert from 'node:assert/strict'
import test from 'node:test'

global.document = { createElement: () => ({ getContext: () => ({
  createRadialGradient: () => ({ addColorStop() {} }), fillRect() {},
}) }) }
const { generate, fresh, sample, spot, previewLayout, grow, valid, pt, dist, canTurnHouse } =
  await import('../dist/village.js')
const { clearance } = await import('../dist/footprints.js')
const { plans, latestBuildings } = await import('../dist/models.js')
const line = (id, key, x, z, X, Z) => ({ id, key, points: [{ x, z }, { x: X, z: Z }] })
const street = () => ({
  ...fresh(),
  pieces: [spot('shop', 'b0', -5, -4)],
  lines: [line('road', 'main', -6, 4, 6, 4), line('path', 'short', 1, 4, 1, -6)],
})
const walk = board => board.lines.find(l => l.key === 'shopway')
const entrance = o => pt(o, 0, (plans[+o.id.slice(1)][5] / 2 + .38) * o.s)
test('moving a shop compares the road and a connected nearby path in both directions', () => {
  const s = street(), before = structuredClone(s)
  const moved = { ...s.pieces[0], x: 3, z: -2 }
  const preview = previewLayout(s, moved)
  assert.deepEqual(walk(preview).points[0], entrance(moved))
  assert.equal(walk(preview).points.at(-1).x, 1)
  assert(!preview.lines.some(l => l.role === 'lane'))
  const close = previewLayout(s, { ...moved, x: -3, z: 1.5 })
  assert.equal(walk(close).points.at(-1).z, 4)
  assert.deepEqual(s, before)
  assert.deepEqual(preview.lines, generate({ ...s, pieces: [{ ...moved, edited: true }] }).lines)
})
test('a detached path or a blocked shortcut does not attract the new walk', () => {
  const s = street(), moved = spot('shop', 'b0', 3, -2)
  s.lines[1].points[0].z = 1
  const result = previewLayout(s, moved)
  assert(result.lines.some(l => l.auto && l.points.at(-1).z === 4))
  s.lines[1].points[0].z = 4
  s.pieces.push(spot('fence', 'fence', 1.75, -.3, Math.PI / 2, 4))
  const blocked = previewLayout(s, moved)
  assert(blocked.lines.some(l => l.auto && l.points.at(-1).z === 4))
})
test('the main street stays between stationary buildings when a third house moves farther away', () => {
  const s = fresh()
  s.pieces = [spot('a','b0',-4,-3), spot('b','b0',4,-3), spot('shop','b0',0,3.4)]
  const main = d => d.lines.find(l => l.role === 'main')
  const original = main(generate(s))
  const preview = previewLayout(s, { ...s.pieces[2], x: 4, z: 5.4 })
  assert.deepEqual(main(preview), original)
  assert(walk(preview))
})
test('each new building routes from its rotated entrance after a move, preview and drop agree', () => {
  for (const [index, plan] of plans.entries()) {
    if (!latestBuildings.has(plan)) continue
    const s = street()
    s.pieces[0].id = 'b' + index
    const o = { ...s.pieces[0], x: -2.4, z: -.8, a: .57, edited: true }
    const preview = previewLayout(s, o)
    assert.deepEqual(walk(preview).points[0], entrance(o), plan[0])
    s.pieces[0] = o
    grow(s, o)
    assert.deepEqual(generate(s).lines, preview.lines, plan[0])
  }
})
test('starter moves replace old paths, clear corners and reject entrances on ice or inside trees', () => {
  const s = sample(), before = structuredClone(s)
  const moved = { ...s.pieces[3], a: 53 * Math.PI / 36 }
  const preview = previewLayout(s, moved)
  assert(!preview.lines.some(l => l.key === 'l4'))
  const path = preview.lines.find(l => l.key === 'p3way')
  assert.deepEqual(path.points[0], entrance(moved))
  assert(path.points.every(p => clearance(moved)(p) > .1))
  assert(!valid({ ...s.pieces[5], x: 5.104, z: .871 }, s.pieces, []))
  assert(!canTurnHouse({ ...s.pieces[0], a: 19 * Math.PI / 36 }, s.pieces))
  assert.deepEqual(s, before)
})

test('moving a generated tree previews the same street detour as dropping it', () => {
  const s = fresh()
  s.pieces = [spot('a', 'b0', -4, -3), spot('b', 'b0', 4, -3)]
  const board = generate(s)
  const tree = board.pieces.find(o => o.auto && o.key === 'apine')
  assert(tree)
  const main = d => d.lines.find(l => l.role === 'main').points
  const middle = main(board)[Math.floor(main(board).length / 2)]
  const moved = { ...tree, ...middle, edited: true }
  const preview = previewLayout(s, moved)
  assert(main(preview).every(p => dist(p, moved) > .75))
  assert.equal(s.pieces.length, 2)
  assert.deepEqual(s.hidden, [])
  s.hidden.push(tree.key)
  s.pieces.push({ ...moved, auto: false, key: 'manual' })
  assert.deepEqual(main(preview), main(generate(s)))
})
