import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fenceRun, joined, fenceWidth } from '../dist/fences.js'
globalThis.document = { createElement: () => ({ getContext: () => ({
  createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, strokeRect() {}, fillText() {},
}) }) }
const { valid, pt, fresh, generate } = await import('../dist/village.js')
const { clashes } = await import('../dist/footprints.js')
const { readWorking, writeWorking } = await import('../dist/saves.js')
const point = (x,z) => ({x,z})
const run = (path, size=1, pieces=[], water=[]) => fenceRun(path,size,pieces,
  (o,previous) => valid(o,pieces,water) && !previous.some(p=>clashes(o,p)))
const end = (o,side) => pt(o,.681*side*o.s*fenceWidth(o),0)
test('sparse and dense strokes connect the same posts, with constant height around turns', () => {
  const path = [point(-4,0),point(0,0),point(0,3)]
  const dense = Array.from({length:40},(_,i)=>point(-4+i/10, .04*Math.sin(i))).concat(path.slice(1))
  for (const s of [.25,1,2.5]) {
    const { panels, blocked } = run(path,s)
    assert(!blocked)
    assert.deepEqual(panels,run(dense,s).panels)
    assert.deepEqual(end(panels[0],-1),path[0])
    assert(Math.abs(end(panels.at(-1),1).z - 3)<1e-6)
    for (let i=1;i<panels.length;i++) {
      assert(joined(panels[i-1],panels[i]))
      assert.equal(panels[i].s,s)
    }
  }
})
test('strokes snap at an existing end and stop at obstacles, water and backtracking', () => {
  const existing = { id:'fence', x:0,z:0,s:1,a:0,key:'old' }
  const {panels} = run([point(.71,.11),point(4,2)],1,[existing])
  assert(joined(panels[0],existing))
  assert(!clashes(panels[0],existing))
  assert(clashes(existing,{...existing,a:Math.PI}))
  for (const obstacle of ['b0','fire','pond']) {
    const result = run([point(-5,0),point(5,0)],1,[{...existing,id:obstacle}])
    assert(result.blocked && result.panels.length>0 && result.panels.at(-1).x<0)
  }
  assert(run([point(-4,0),point(4,0)],1,[],[point(0,0)]).blocked)
  assert(run([point(-4,0),point(0,0),point(-4,0)]).blocked)
})
test('drawn fences save and reload as editable decorations', () => {
  const state = fresh()
  state.pieces = run([point(-2,0),point(1,2)]).panels
  const data = new Map()
  globalThis.localStorage = { setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k) }
  writeWorking({state})
  const loaded = readWorking().state
  assert.deepEqual(loaded,state)
  assert.deepEqual(generate(loaded).pieces.filter(o=>o.id==='fence'),state.pieces)
  assert.equal(fenceWidth({id:'fence'}),1)
})
