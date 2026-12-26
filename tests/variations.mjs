import test from 'node:test'
import assert from 'node:assert/strict'
import { moveFromDrag, turnFromDrag } from '../dist/ui/gizmo.js'
import { schemes, selectScheme } from '../dist/colors.js'
global.document = { createElement: () => ({ getContext: () => ({
  createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, strokeRect() {}, fillText() {},
}) }) }
const { groups, variantOf, variations, scalable, model } = await import('../dist/models.js')
const { spot, fresh, valid, generate, radius } = await import('../dist/village.js')
const { saveVillage, readVillage } = await import('../dist/saves.js')
const storage = new Map()
global.localStorage = { getItem: key => storage.get(key) ?? null, setItem: (k,v) => storage.set(k,v) }
for (const id of [...groups.Trees,'porchTree','drift']) {
  test(id+' has distinct, reusable shapes with finite geometry', () => {
    const count = variations(id)
    assert.equal(count,id==='drift'?6:4)
    const forms = new Set()
    for(let i=0;i<count;i++) {
      const mesh = model(id,false,{},i).children.find(o=>o.isMesh)
      const { position, normal } = mesh.geometry.attributes
      assert(position.array.every(Number.isFinite) && normal.array.every(Number.isFinite))
      let signature = 0
      for (const v of position.array) signature = (Math.imul(signature,31)+Math.round(v*1e4))|0
      forms.add(signature)
      if (id==='drift') {
        assert(!mesh.castShadow && mesh.receiveShadow)
        for (let k=0;k<normal.count;k++) assert(normal.getY(k) > 0)
      }
      assert.equal(model(id,false,{},i).children.find(o=>o.isMesh).geometry,mesh.geometry)
    }
    assert.equal(forms.size,count)
  })
}
test('all decorations support proportional sizing and preserve style through moves, rotation and named saves',()=>{
  const s = fresh()
  for(const id of new Set([...groups.Decor,...groups.Trees])) {
    assert(scalable(id))
    const piece = {...spot(id,id,1,1,0,1.45),variant:variations(id)-1}
    assert(Math.abs(radius(piece)-1.45*radius({...piece,s:1}))<.001)
    const moved = turnFromDrag(moveFromDrag(piece,{x:1,z:1},{x:2,z:3}),110)
    assert.equal(moved.s,1.45)
    assert.equal(variantOf(moved),piece.variant)
    s.pieces.push(moved)
  }
  assert(saveVillage('Winter',{state:s}))
  assert.deepEqual(readVillage('Winter').state,s)
  assert(!scalable('b48') && !scalable('road'))
})
test('a larger base cannot overlap a neighbour or water',()=>{
  const lamp = spot('lamp','lamp',0,.52)
  const bench = spot('bench','bench',0,0)
  assert(valid(bench,[lamp],[]))
  assert(!valid({...bench,s:2.5},[lamp],[]))
  const stream = [{x:0,z:.88,bank:.58}]
  assert(valid(bench,[],stream))
  assert(!valid({...bench,s:2.5},[],stream))
})
test('automatic variations remain deterministic across rebuilds and palette changes',()=>{
  const s = {...fresh(),pieces:[spot('a','b3',0,0)]}
  const trees = () => generate(s).pieces.filter(p=>p.auto && variations(p.id)>1).map(variantOf)
  const before = trees()
  assert(before.length)
  for(const palette of schemes) {
    selectScheme(palette)
    assert.deepEqual(trees(),before)
    for(const id of [...groups.Trees,'porchTree','drift']) {
      for (let i=0; i<variations(id); i++) {
        const g = model(id,false,{},i).children.find(o=>o.isMesh).geometry
        assert(g.attributes.color.array.every(Number.isFinite))
      }
    }
  }
})
