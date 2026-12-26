import assert from 'node:assert/strict'
import { additions, lights } from '../dist/decor.js'
import { schemes, selectScheme } from '../dist/colors.js'
global.document = {
  createElement: () => ({
    getContext: () => ({
      createRadialGradient: () => ({ addColorStop() {} }),
      fillRect() {},
      strokeRect() {},
      fillText() {},
    }),
  }),
}
const { model, groups, decoration, items } = await import('../dist/models.js')
const { fresh, generate, valid, pt, spot, canTurnHouse } = await import('../dist/village.js')
assert.equal(additions.length, 20)
assert.equal(new Set(groups.Decor).size, 31)
assert.equal(groups.Decor[0], 'xmas')
assert(groups.Trees.includes('xmas'))
assert.equal(items.xmas.group, 'Trees')
const origin = (id) => spot('old', id, 0, 0)
const check = (id, x, z, near, a = 0, water = []) =>
  valid(spot('new', id, x, z, a), near ? [near] : [], water)
for (const id of groups.Decor) {
  assert(decoration(id))
  assert(check(id, 0, 0))
  assert(!check(id, 0, 0, origin(id)), id)
  assert(valid(origin(id), [origin(id)], []))
  assert(!check(id, 0, 0, origin('b0')))
  assert(!check(id, 0, 0, origin('pond')))
  assert(!check(id, 0, 0, null, 0, [{ x: 0, z: 0 }]))
  assert(check(id, 10.5, 0))
  assert(!check(id, 12, 0))
  for (const scheme of schemes) {
    selectScheme(scheme)
    const m = model(id)
    assert(m.children.length)
    for (const mesh of m.children)
      if (mesh.isMesh) {
        mesh.geometry.computeBoundingSphere()
        assert(Number.isFinite(mesh.geometry.boundingSphere.radius))
        const color = mesh.geometry.attributes.color
        if (color) assert(color.array.every(Number.isFinite))
      }
    if (lights(id)) assert(model(id, true).children.length < m.children.length, id)
  }
}
const fence = origin('fence')
assert(check('lantern', 0, 0.215, fence))
assert(!check('lantern', 0, 0.18, fence))
assert(check('bench', 0, 0.28, fence))
assert(!check('bench', 0, 0.28, fence, Math.PI / 2))
assert(check('fence', 1.4, 0, fence))
assert(check('gifts', -0.1, -0.61, origin('xmas')))
assert(!check('gifts', 0, 0, origin('xmas')))
assert(!check('gifts', -0.46, 1.03, origin('xmas')))
assert(check('cane', 0.25, 0, origin('lamp')))
assert(check('lantern', 0, 0.64, origin('bridge')))
assert(check('guard', 0, 1.72, origin('pond')))
assert(!check('guard', 0, 1.64, origin('pond')))
assert(check('fence', 0, 0.69, null, 0, [{ x: 0, z: 0, bank: 0.62 }]))
assert(!check('fence', 0, 0.69, null, Math.PI / 2, [{ x: 0, z: 0, bank: 0.62 }]))
for (let i = 0; i < 16; i++) {
  const a = (i * Math.PI) / 8
  const b = spot('house', 'b1', 1, -1, a, 1.2)
  const near = (id, x, z) => ({ ...spot('decor', id, 0, 0, a), ...pt(b, x, z) })
  const flush = near('bench', 0, -1.3)
  assert(valid(flush, [b], []))
  assert(valid(b, [flush], []))
  assert(canTurnHouse(b, [flush]))
  assert(!canTurnHouse({ ...b, a: a + Math.PI/2 }, [flush]))
  assert(!valid(near('bench', 0, -1.17), [b], []))
  assert(valid(near('lantern', 0.94, 1.24), [b], []))
  assert(!valid(near('lantern', 0, 1.24), [b], []))
  const pond = spot('ice', 'pool', 1, -1, a, 1.2)
  assert(valid(near('fence', 0, 1.17), [pond], []))
  assert(!valid(near('fence', 0, 1.155), [pond], []))
}
const village = fresh()
village.pieces = [origin('b1'), spot('bench', 'bench', 0, -1.14), spot('lantern', 'lantern', 0.725, -1.14)]
const snapshot = structuredClone(village)
const board = generate(village)
assert.deepEqual(village, snapshot)
assert.deepEqual(board.pieces.slice(0, 3), snapshot.pieces)
console.log(
  'Passed 31 decoration models, 12 palettes, lights, rotated close placement, protected steps, water, trees and movement checks.',
)
