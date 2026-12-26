import test from 'node:test'
import assert from 'node:assert/strict'
import { nearby, generate, previewLayout, sample, fresh, spot, dist } from '../dist/village.js'
import { crossingFinder } from '../dist/passages.js'
import { layoutPreview } from '../dist/preview.js'

test('spatial lookups match full scans near cell boundaries, gates and the disc edge', () => {
  const points = Array.from({length: 230}, (_, i) => ({
    x: 23 * Math.sin(i), z: 22 * Math.cos(3 * i), r: (i % 9) * .27, skip: i % 5 === 0,
  }))
  const accept = (p, q) => !q.skip
  const fixed = nearby(points), varying = nearby(points, true, accept)
  for (let i = 0; i < 600; i++) {
    const p = { x: i % 47 - 23, z: 22 * Math.sin(i / 5) }
    const r = (i % 7) * .2
    assert.equal(fixed(p, r), points.some(q => dist(p, q) < r))
    assert.equal(varying(p, r), points.some(q => !q.skip && dist(p, q) < r + q.r))
  }
})

test('automatic bridges retain segment order across stream blocks and intersections', () => {
  const a = { x: -1, z: 0 }, b = { x: 1, z: 0 }
  const stream = x => ({ points: Array.from({length: 34}, (_, i) => ({x, z: i - 16})) })
  assert.deepEqual(crossingFinder([stream(.5), stream(-.5)])(a, b), { x: .5, z: 0 })
  assert.equal(crossingFinder([stream(2)])(a, b), undefined)
})

test('worker handles repeated moves without DOM, terrain mutation or walker generation', async t => {
  const state = sample(), saved = structuredClone(state)
  const results = []
  globalThis.self = { postMessage: data => results.push(structuredClone(data)) }
  t.after(() => { delete globalThis.self })
  await import('../dist/layout-worker.js')
  for (let i = 0; i < 3; i++) {
    const piece = { ...state.pieces[0], a: .51 + i / 10 }
    self.onmessage({ data: { piece, state: i === 0 ? state : undefined } })
    const full = previewLayout(state, piece)
    const live = results.at(-1)
    for (const key of ['pieces', 'lines', 'squares', 'water', 'extent', 'streams'])
      assert.deepEqual(live[key], full[key])
    assert(!('walkers' in live))
  }
  assert.deepEqual(state, saved)
})

test('one preview at a time, latest pending position wins and late replies cannot revert a drop', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const messages = [], calls = []
  let worker
  globalThis.Worker = class {
    constructor() { worker = this }
    postMessage(data) { messages.push(data) }
  }
  t.after(() => { delete globalThis.Worker })
  const preview = layoutPreview(d => calls.push(d), () => calls.push('restore'))
  const state = fresh()
  preview.request(state, 1)
  t.mock.timers.tick(100)
  for (let i = 2; i <= 20; i++) preview.request(state, i)
  t.mock.timers.tick(200)
  assert.equal(messages.length, 1)
  worker.onmessage({data:'first'})
  t.mock.timers.tick(100)
  assert.deepEqual(messages, [{state, piece:1}, {state:undefined, piece:20}])
  preview.clear()
  preview.request(state, 21)
  worker.onmessage({data:'stale'})
  t.mock.timers.tick(100)
  assert.equal(messages[2].state, state)
  preview.clear(false)
  worker.onmessage({data:'stale again'})
  assert.deepEqual(calls,['first','restore'])
  preview.request(state, 22)
  preview.clear()
  t.mock.timers.tick(100)
  assert.equal(messages.length, 3)
  assert.equal(calls.length, 2)
})

test('a blocked worker falls back to the same live layout', t => {
  t.mock.timers.enable({apis:['setTimeout']})
  globalThis.Worker = class { constructor() { throw Error('blocked') } }
  t.after(() => { delete globalThis.Worker })
  const state = fresh(), piece = spot('new', 'b0', 1, -1)
  let layout
  layoutPreview(result => { layout = result }).request(state, piece)
  t.mock.timers.tick(1)
  t.mock.timers.tick(200)
  assert.deepEqual(layout.pieces, generate({...state, pieces:[piece]}).pieces)
})

test('thumbnail disposal frees temporary geometry and leaves village geometry alive', async t => {
  globalThis.document = { createElement: () => ({ getContext: () => ({
    createRadialGradient: () => ({addColorStop(){}}), fillRect(){}, strokeRect(){}, fillText(){},
  }) }) }
  t.after(() => { delete globalThis.document })
  const { model, releaseThumbnail } = await import('../dist/models.js')
  const body = group => group.children.find(child => child.isMesh && child.castShadow).geometry
  const live = model('b0')
  let disposed = 0
  body(live).addEventListener('dispose', () => disposed++)
  const shared = model('b0', false, {}, 0, true)
  assert.equal(body(shared), body(live))
  releaseThumbnail(shared)
  assert.equal(disposed, 0)
  const temp = model('b1', false, {}, 0, true)
  body(temp).addEventListener('dispose', () => disposed++)
  releaseThumbnail(temp)
  releaseThumbnail(temp)
  assert.equal(disposed, 1)
  assert.notEqual(body(temp), body(model('b1')))
})

test('audio starts once, limits failed asset retries and persists one slider gesture once', async t => {
  const { villageAudio } = await import('../dist/audio/sound.js')
  const events = {}
  let requests = 0, writes = 0, resumes = 0
  globalThis.document = { addEventListener: (k, fn) => { events[k] = fn } }
  globalThis.localStorage = { getItem: () => null, setItem: () => writes++ }
  globalThis.window = { AudioContext: class {
    state = 'suspended'
    resume() { resumes++; this.state = 'running'; return Promise.resolve() }
    createGain() { return { gain: { setTargetAtTime() {} }, connect() {} } }
  }}
  t.mock.method(globalThis, 'fetch', async () => { requests++; return { ok: false } })
  t.after(() => {
    delete globalThis.window
    delete globalThis.localStorage
    delete globalThis.document
  })
  const audio = villageAudio({ music: true, effects: true })
  events.pointerdown()
  events.click()
  await new Promise(resolve => setImmediate(resolve))
  for (let i = 20; i < 80; i++) audio.set('music', i, false)
  assert.equal(writes, 0)
  audio.persist()
  audio.persist()
  assert.equal(writes, 1)
  assert.equal(requests, 2)
  assert.equal(resumes, 1)
})
