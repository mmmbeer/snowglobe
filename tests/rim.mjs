import test from 'node:test'
import assert from 'node:assert/strict'
import { groups, items } from '../dist/catalog.js'
import { buildingReach } from '../dist/footprints.js'
import { sample, fresh, generate, grow, previewLayout, spot, rimPlacement, valid, onBoard } from '../dist/village.js'

test('orphanage clears the starter fence and drift with a short outward adjustment', () => {
  const s = sample(), initial = structuredClone(s), board = generate(s)
  const fits = o => valid(o, s.pieces, board.manualWater)
  const id = groups.Buildings.find(id => items[id].name === 'Orphanage')
  for (const a of [0, -Math.PI/8]) {
    const target = spot('new',id,5.89,9.5*Math.sqrt(1-.62**2),a)
    assert(!fits(target))
    const o = rimPlacement(target,fits)
    assert(fits(o))
    assert.equal(o.a,a)
    assert(Math.abs(o.x*target.z-o.z*target.x) < 1e-8)
    const distance = Math.hypot(o.x,o.z)
    assert(distance > 10 && distance < 11.3)
    assert.equal(rimPlacement(o,fits),o)
    const preview = previewLayout(s,o,true)
    assert.deepEqual(s,initial)
    assert(!onBoard({x:13,z:0},id))
    const placed = {...structuredClone(s), pieces:[...s.pieces,o]}
    assert(grow(placed,o))
    assert.equal(placed.extent,preview.extent)
    assert(placed.extent >= buildingReach(o))
    const final = generate(placed)
    assert(final.pieces.includes(o))
    generate(s)
  }
})

test('all decoration and tree bases fit after rotation and scaling, including at maximum size', () => {
  for (const extent of [10,22,24]) {
    generate({...fresh(),extent})
    for (const id of new Set([...groups.Decor,...groups.Trees])) {
      for (const size of [.25,1,2.5]) for (const a of [0,1.24,3.18]) {
        const o = rimPlacement(spot('new',id,0,extent+.6,a,size))
        assert(valid(o,[],[]), id)
        const state = {extent}
        grow(state,o)
        assert(state.extent <= 24 && buildingReach(o) + .1 <= state.extent, id)
        assert(!valid({...o,z:extent+3},[],[]))
      }
    }
  }
  generate(fresh())
})

test('blocked areas, distant drops, ponds and streams stay protected', () => {
  const o = spot('new','lamp',10,0)
  const fits = p => valid(p,[spot('old','b0',10,0)],[])
  assert(!fits(rimPlacement(o,fits)))
  assert(!valid(o,[],[{x:10,z:0}]))
  assert(!valid(spot('new','pond',10,0),[],[]))
  assert(!onBoard(o,'river'))
  const far = spot('new','b73',16,0)
  assert(!valid(rimPlacement(far, fits),[],[]))
})
