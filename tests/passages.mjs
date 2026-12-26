import test from 'node:test'
import assert from 'node:assert/strict'
global.document = { createElement: () => ({ getContext: () => ({
  createRadialGradient: () => ({ addColorStop() {} }), fillRect() {},
}) }) }
const { generate, fresh, spot, previewLayout, grow, valid, dist, rimPlacement, onBoard } =
  await import('../dist/village.js')
const { buildingReach } = await import('../dist/footprints.js')
const { plans } = await import('../dist/models.js')
const { axis } = await import('../dist/passages.js')
const line = (key, id, ...points) => ({ key, id, points })
const close = (p,q) => assert(dist(p,q) < .001, JSON.stringify([p,q]))
function through(l, f) {
  assert(l)
  const k = l.points.findIndex(p => dist(p,f.o) < .001)
  assert(k > 0 && k < l.points.length - 1)
  const a = l.points[k-1], b = l.points[k+1]
  assert(Math.abs(f.across(a)) < .001 && Math.abs(f.across(b)) < .001)
  assert(f.along(a)*f.along(b) < 0)
}

for (const id of ['b48','b81','bridge']) {
  test(id + ' joins a footpath and a road across a moved, rotated opening', () => {
    const s = fresh()
    s.pieces.push(spot('cross',id,-3,-1))
    for (const angle of [0,.37,1.57,2.8,4.38]) {
      const o = spot('cross',id,.72,.13,angle)
      const f = axis(o), { at, along, mouth } = f
      s.lines = [line('near','path',at(-4.6,-3),at(-4.6,3)),line('street','road',at(4.6,-3),at(4.6,3))]
      const saved = structuredClone(s)
      const board = previewLayout(s,o)
      assert.deepEqual(s,saved)
      assert.deepEqual(board.lines,generate({...s,pieces:[{...o,edited:true}]}).lines)
      const find = suffix => board.lines.find(l => l.key === 'cross'+suffix)
      through(find('pass'),f)
      if (id === 'bridge') through(find('water'),axis(o,true))
      for (const sign of [-1,1]) {
        const arm = find(sign < 0 ? 'backway' : 'way')
        assert.equal(arm.id, sign < 0 ? 'path' : 'road')
        close(arm.points[0],at(sign*mouth))
        assert(Math.abs(along(arm.points.at(-1))-sign*4.6)<.001)
      }
      assert(board.walkers.some(w => w.route && w.route.some(p => along(p) < -3)
        && w.route.some(p => along(p) > 3) && w.route.some(p => dist(p,o)<.11)))
    }
  })
}
test('turning a bridge guides both drawn lines without changing their saved courses', () => {
  const s = fresh()
  s.lines = [line('lane','road',{x:-8,z:.1},{x:8,z:.1}),line('stream','river',{x:.22,z:-8},{x:.22,z:8})]
  const before = structuredClone(s)
  for (const angle of [0,.68,Math.PI/2,2.2]) {
    const o = spot('new','bridge',.3,.3,angle)
    const d = previewLayout(s,o)
    through(d.lines.find(l=>l.key==='lane'),axis(o))
    through(d.lines.find(l=>l.key==='stream'),axis(o,true))
    assert.equal(d.lines.filter(l=>l.id==='river').length,1)
    assert.deepEqual(s,before)
  }
  assert.deepEqual(generate(s).lines,before.lines)
})
test('one-sided hand-drawn path keeps its other exit connected', () => {
  const o = spot('gate','b81',0,0)
  const { at } = axis(o)
  const d = generate({...fresh(),pieces:[o],lines:[
    line('walk','path',at(-6),at(0)),line('lane','road',at(5,-4),at(5,4))]})
  through(d.lines.find(l=>l.key==='walk'),axis(o))
  assert.equal(d.lines.find(l=>l.key==='gateway').points.at(-1).z,5)
  assert(!d.lines.some(l=>l.key==='gatebackway'))
})
test('a narrow bridge landing wins over a wider bypass between two gates', () => {
  const d=generate({...fresh(),pieces:[spot('one','b48',-4,0,Math.PI/2),
    spot('two','b81',4,0,Math.PI/2),spot('bridge','bridge',0,0)]})
  for (const key of ['oneway','twobackway']) {
    const l=d.lines.find(l=>l.key===key)
    assert(Math.abs(Math.abs(l.points.at(-1).x) - 1.64)<.001)
    assert(l.points.every(p=>Math.abs(p.z)<.18))
  }
  assert.equal(d.pieces.filter(o=>o.id==='bridge').length,1)
})
test('the full disc supports every building and its rotated footprint at the size limit', () => {
  for (const extent of [10,24]) {
    generate({...fresh(),extent})
    for (let i=0;i<plans.length;i++) for (const angle of [0,.78,1.57,2.53,3.8,5.7]) {
      const s = {...fresh(),extent}
      const o = rimPlacement(spot('new','b'+i,extent+.05,0,angle))
      assert(onBoard(o,o.id))
      assert(valid(o,[],[]),JSON.stringify(o))
      assert(!valid(o,[{...o,key:'other'}],[]))
      assert.equal(grow(s,o),extent===10)
      assert(buildingReach(o)<=s.extent)
      if (extent===10) assert.equal(o.x,10.05)
      else assert(buildingReach(o)>23.86)
    }
  }
  generate(fresh())
  assert(!grow(fresh(),spot('house','b0',7,0,0)))
  assert(grow(fresh(),spot('house','b0',8.1,0,0)))
  assert(onBoard({x:11,z:0},'b0'))
  assert(!onBoard({x:13,z:0},'b0'))
})
test('two bridges can share a channel without displacing either crossing', () => {
  const bridges = [spot('first','bridge',0,-1.25,.22),spot('second','bridge',0,1.25,-.19)]
  const d = generate({...fresh(),pieces:bridges,lines:[line('water','river',{x:.1,z:-8},{x:.1,z:8})]})
  const river = d.lines.find(l=>l.id==='river')
  for(const o of bridges) through(river,axis(o,true))
  assert.equal(d.networks.length,1)
})
