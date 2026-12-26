import assert from 'node:assert/strict'
import { test } from 'node:test'
import { registerHooks } from 'node:module'

// Drive the app's real toolbar and pointer handlers. Substitute only the
// browser surface and renderer so each camera command is observable.
const elements = new Map()
function element() {
  return {
    children: [], get firstChild() { return this.children[0] }, dataset: {}, style: {}, classList: { toggle() {}, add() {}, remove() {} },
    append(...nodes) { this.children.push(...nodes) },
    replaceChildren(...nodes) { this.children = nodes },
    querySelector: find, querySelectorAll: () => [], setAttribute() {}, remove() {},
    getBoundingClientRect: () => ({ left: 0, right: 0, top: 540, bottom: 60 }),
    getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }),
    setPointerCapture(id) { this.capture = id },
    async decode() {}, addEventListener() {}, click() { this.onclick() },
  }
}
function find(id) {
  if (!elements.has(id)) elements.set(id, element())
  return elements.get(id)
}
globalThis.document = { ...element(), createElement: element, createElementNS: element }
globalThis.window = globalThis
globalThis.innerWidth = 390
globalThis.innerHeight = 844
globalThis.getComputedStyle = () => ({ display:'flex' })
globalThis.IntersectionObserver = class { observe() {} disconnect() {} }
globalThis.Image = element
globalThis.requestAnimationFrame = () => {}
const storage = new Map()
globalThis.localStorage = { getItem:k=>storage.get(k), setItem:(k,v)=>storage.set(k,v) }
const { fresh, snowReach } = await import('../dist/village.js')
const { groups, items, brush } = await import('../dist/models.js')
const { writeWorking, readWorking } = await import('../dist/saves.js')
writeWorking({state: fresh()})
const sceneURL = new URL('../dist/scene.js',import.meta.url).href
const hooks = registerHooks({
  load(url,context,next) {
    if (url !== sceneURL) return next(url,context)
    return { shortCircuit:true, format:'module', source:`
      export const calls = []
      export const orbit = () => calls.push('orbit'), pan = () => calls.push('pan'), scale = () => calls.push('zoom')
      export const project = (x,y) => ({ x:(x-195)/25, z:(y-300)/25 })
      export let held = false, preview = null
      export function holdFraming(value) { held = value }
      export function linePreview(points) { preview = points }
      export function fencePreview(panels) { preview = panels }
      export const handleAnchor = () => ({ x:150, y:200, radius:40, depthScale:.5, heading:0 })
      export const mark = () => {}, onCamera = () => {}, fitGrowth = () => {}, rebuild = () => {}
      export const frame = () => {}, resize = () => {}, weather = () => {}, setAppearance = () => {}
      export const thumbnail = () => '', cameraView = () => ({}), pick = () => null
    ` }
  }
})
const { startVillage } = await import('../dist/main.js')
const scene = await import('../dist/scene.js')
hooks.deregister()
await startVillage({step:async()=>{}})
const view = find('#view')
const choose = (parent, title) => find(parent).children.find(b=>b.title===title).click()
const event = (action,x,y=300,id=1,pointerType='touch') => {
  view['on'+action]({ pointerId:id, pointerType, button:0, clientX:x, clientY:y, currentTarget:view })
}
const saved = () => readWorking().state
const empty = () => [saved().lines.length,saved().pieces.length]
function select(menu,id) {
  choose('#tabs',menu)
  choose('#cards',items[id].name)
  scene.calls.length=0
}
for (const menu of ['Paths','Water']) for (const id of groups[menu]) {
  test(menu+' / '+items[id].name+' keeps the camera fixed through a touch drag and undo',()=>{
    select(menu,id)
    event('pointerdown',100)
    assert.equal(view.capture,1)
    assert(scene.held)
    event('pointermove',185,285)
    event('pointermove',250)
    view.onwheel({deltaY:1,preventDefault(){}})
    if (brush(id) || id === 'fence') assert(scene.preview?.length > 1)
    event('pointerup',295)
    assert(!scene.held)
    assert.deepEqual(scene.calls,[])
    const {lines,pieces} = saved()
    if (brush(id)) {
      assert.equal(lines.length,1)
      assert.equal(lines[0].id,id)
      assert.equal(lines[0].points[0].x,-3.8)
      assert.equal(lines[0].points.at(-1).x,4)
    } else if (id === 'fence') {
      assert(pieces.length>1 && pieces.every(p=>p.id===id))
    } else {
      assert.equal(pieces.length,1)
      assert.equal(pieces[0].id,id)
      assert.equal(pieces[0].x,4)
    }
    choose('#edit','Undo')
    assert.deepEqual(empty(),[0,0])
  })
  test(menu+' / '+items[id].name+' cancels cleanly on lost capture, cancellation and pinch',()=>{
    select(menu,id)
    for (const action of ['pointercancel','lostpointercapture']) {
      event('pointerdown',80)
      event('pointermove',145)
      event(action,150)
      event('pointerup',220)
      assert(!scene.held && !scene.preview)
      assert.deepEqual(scene.calls,[])
    }
    event('pointerdown',90)
    event('pointermove',140)
    event('pointerdown',215,300,2)
    event('pointermove',260,300,2)
    event('pointerup',260,300,2)
    event('pointermove',200)
    event('pointerup',225)
    assert.deepEqual(scene.calls,['zoom','pan'])
    assert(!scene.held && !scene.preview)
    assert.deepEqual(empty(),[0,0])
  })
}
for (const id of ['bridge', 'pond', 'pool']) {
  test(items[id].name+' supports taps and quick drags with no move event',()=>{
    for (const x of [100,235]) {
      select('Water',id)
      event('pointerdown',100)
      event('pointerup',x)
      assert.equal(saved().pieces[0].x,(x-195)/25)
      assert.deepEqual(scene.calls,[])
      choose('#edit','Undo')
    }
    select('Water',id)
    event('pointerdown',100)
    event('pointermove',235)
    event('pointerup',10000)
    assert.deepEqual(empty(),[0,0])
    assert.deepEqual(scene.calls,[])
  })
}
test('a quick stream drag joins a previous stroke and mouse drawing still works',()=>{
  select('Water','river')
  event('pointerdown',50)
  event('pointerup',170)
  event('pointerdown',176,300,2,'mouse')
  event('pointermove',240,310,2,'mouse')
  event('pointerup',295,315,2,'mouse')
  const {lines} = saved()
  assert.equal(lines.length,2)
  assert.deepEqual(lines[1].points[0],lines[0].points.at(-1))
  assert.deepEqual(scene.calls,[])
  choose('#edit','Undo')
  choose('#edit','Undo')
})
test('camera gestures return after leaving a tool',()=>{
  choose('#edit','Select piece')
  event('pointerdown',100)
  event('pointermove',195)
  event('pointerup',250)
  choose('#edit','Pan view')
  event('pointerdown',100)
  event('pointermove',195)
  event('pointerup',250)
  assert.deepEqual(scene.calls,['orbit','pan'])
})

for (const id of ['road','path','stone','track','fence']) {
  test(id + ' expands past the rim, saves and undoes as a single touch edit',()=>{
    select('Paths',id)
    const before = saved()
    event('pointerdown',395)
    event('pointermove',470)
    assert(scene.preview?.length > 1)
    assert.deepEqual(saved(),before)
    event('pointercancel',470)
    assert.deepEqual(saved(),before)
    assert(!scene.preview)
    event('pointerdown',395)
    event('pointerup',470)
    const after = saved()
    const limit = id === 'fence' ? snowReach(after.pieces.at(-1)) : 11 + items[id].r + .1
    assert(Math.abs(after.extent - limit) < 1e-6)
    if (id === 'fence') {
      const last = after.pieces.at(-1)
      assert(Math.abs(last.x + .681*last.fenceSpan*last.s - 11) < 1e-6)
    } else assert.equal(after.lines[0].points.at(-1).x,11)
    assert.deepEqual(scene.calls,[])
    choose('#edit','Undo')
    assert.deepEqual(saved(),before)
    choose('#edit','Redo')
    assert.deepEqual(saved(),after)
    choose('#edit','Undo')
  })
}
test('mouse drawing accounts for a bend beyond the rim and clamps to the size limit',()=>{
  select('Paths','road')
  const mouse = (action,x,y) => event(action,x,y,1,'mouse')
  mouse('pointerdown',445,300)
  mouse('pointermove',505,300)
  mouse('pointerup',400,350)
  assert.equal(saved().extent,12.4 + items.road.r + .1)
  assert.equal(saved().lines[0].points[1].x,12.4)
  choose('#edit','Undo')
  select('Paths','road')
  mouse('pointerdown',500,300)
  mouse('pointerup',600,300)
  assert.deepEqual(empty(),[0,0])
  mouse('pointerdown',415,300)
  mouse('pointerup',1200,300)
  assert.equal(saved().extent,24)
  assert(Math.abs(saved().lines[0].points.at(-1).x + items.road.r + .1 - 24)<1e-6)
  choose('#edit','Undo')
})
test('stopped fences grow only for panels that fit',()=>{
  select('Paths','fence')
  event('pointerdown',395)
  event('pointerup',395)
  select('Paths','fence')
  event('pointerdown',260)
  event('pointermove',390)
  event('pointerup',550)
  assert(saved().pieces.length > 1)
  assert.equal(saved().extent ?? 10,10)
  assert(saved().pieces.every(p => p.x <= 8))
  choose('#edit','Undo')
  choose('#edit','Undo')
})
for (const id of ['road','stone','path','track']) {
  test(id + ' circle uses the same closed ground-plane loop for preview, save and redo', () => {
    select('Paths', id)
    choose('#context','Circle')
    event('pointerdown',195)
    event('pointermove',255,345)
    const preview = scene.preview
    assert(preview.length >= 49)
    assert.deepEqual(preview[0], preview.at(-1))
    assert(preview.every(p => Math.abs(Math.hypot(p.x,p.z) - 3) < 1e-8))
    event('pointerup',255,345)
    assert.deepEqual(scene.calls,[])
    assert(!scene.held && !scene.preview)
    const after = saved()
    assert.equal(after.lines.length,1)
    assert.deepEqual(after.lines[0].points,preview)
    assert.equal(after.lines[0].curved,true)
    choose('#edit','Undo')
    assert.deepEqual(empty(),[0,0])
    choose('#edit','Redo')
    assert.deepEqual(saved(),after)
    choose('#edit','Undo')
  })
}
test('circle supports cancellation, switching to freehand, pinch and a quick mouse drag near the rim',()=>{
  select('Paths','road')
  choose('#context','Circle')
  event('pointerdown',195)
  event('pointermove',295)
  event('pointercancel',295)
  assert(!scene.preview && !scene.held)
  event('pointerdown',195)
  event('pointermove',265)
  event('pointerdown',320,300,2)
  event('pointerup',320,300,2)
  event('pointerup',265)
  event('pointerdown',195)
  event('pointerup',196)
  assert.deepEqual(empty(),[0,0])
  event('pointerdown',395,300,1,'mouse')
  event('pointerup',295,300,1,'mouse')
  const after = saved()
  assert.equal(after.extent,12 + items.road.r + .1)
  assert(after.lines[0].points.every(p => Math.abs(Math.hypot(p.x-8,p.z)-4)<1e-8))
  choose('#edit','Undo')
  select('Paths','road')
  choose('#context','Circle')
  event('pointerdown',395)
  event('pointerup',1400)
  assert.equal(saved().extent,24)
  assert(saved().lines[0].points.every(p => Math.hypot(p.x,p.z) + items.road.r < 24))
  choose('#edit','Undo')
  select('Paths','road')
  choose('#context','Circle')
  choose('#context','Circle')
  event('pointerdown',195)
  event('pointerup',295)
  assert.equal(saved().lines[0].points.length,2)
  choose('#edit','Undo')
})

for (const [menu, id] of [['Buildings','b73'], ['Decor','lamp'], ['Trees','cedar']]) {
  test(items[id].name+' can be placed past the snow and undone with the base',()=>{
    select(menu,id)
    const before = saved()
    event('pointerdown',195,700)
    event('pointerup',195,700)
    assert.deepEqual(saved(),before)
    event('pointermove',195,565,1,'mouse')
    assert.deepEqual(saved(),before)
    event('pointerdown',195,565)
    event('pointerup',195,565)
    const after = saved()
    assert.equal(after.pieces[0].id,id)
    assert.equal(after.pieces[0].z,10.6)
    assert.equal(after.extent, snowReach(after.pieces[0]))
    choose('#edit','Undo')
    assert.deepEqual(saved(),before)
    choose('#edit','Redo')
    assert.deepEqual(saved(),after)
    choose('#edit','Undo')
  })
}

for (const [menu,id] of [['Buildings','b73'], ['Decor','drift']]) {
  test(items[id].name+' move handle can cross the rim, cancel, then commit',()=>{
    select(menu,id)
    event('pointerdown',195)
    event('pointerup',195)
    const before = saved()
    const handle = find('#handles').children.find(b=>b.title==='Drag to move piece')
    for (const end of ['pointercancel','pointerup']) {
      handle.onpointerdown({pointerId:1,button:0,currentTarget:handle,clientX:100,clientY:200,preventDefault(){}})
      event('pointermove',100,465)
      assert.deepEqual(saved(),before)
      event(end,100,465)
      if (end==='pointercancel') assert.deepEqual(saved(),before)
    }
    const after = saved()
    assert.equal(after.pieces.length,1)
    assert.equal(after.pieces[0].z,10.6)
    assert.equal(after.pieces[0].key,before.pieces[0].key)
    assert.equal(after.extent, snowReach(after.pieces[0]))
    choose('#edit','Undo')
    assert.deepEqual(saved(),before)
    choose('#edit','Undo')
  })
}

test('removing a rim decoration contracts the saved base, undo restores its size',()=>{
  choose('#tabs','Trees')
  select('Decor','bench')
  event('pointerdown',195,565)
  event('pointerup',195,565)
  const expanded = saved()
  assert(expanded.extent>11)
  choose('#context','Remove')
  assert.equal(saved().extent ?? 10,10)
  assert.deepEqual(empty(),[0,0])
  choose('#edit','Undo')
  assert.deepEqual(saved(),expanded)
  choose('#edit','Undo')
})
