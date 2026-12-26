import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fluctuation, interior, lightType } from '../dist/interiors.js'
import { glass } from '../dist/porcelain.js'
import { schemes, selectScheme } from '../dist/colors.js'

globalThis.document = { createElement: () => ({ getContext: () => ({
  createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, strokeRect() {}, fillText() {},
}) }) }
const { groups, items, model, paneHalo, setGlow } = await import('../dist/models.js')

test('every building has independently controllable window glass and halos', () => {
  assert.equal(groups.Buildings.length, 90)
  for (const id of groups.Buildings) {
    const item = items[id]
    assert(['candle','fire','steady'].includes(item.lighting))
    assert.equal(lightType({ id }, item), item.lighting)
    assert.equal(lightType({ id, off: true }, item), 'off')
    assert.equal(lightType({ id, lighting: 'invalid' }, item), item.lighting)
    assert.equal(lightType({ id, lighting: 'fire' }, item), 'fire')
    const m = model(id)
    const room = interior(m, 'p0', 'candle', paneHalo)
    assert.equal(room.group.children.length, 3, item.name)
    const [pane, halo, snow] = room.group.children
    const windows = halo.geometry.userData.windows
    assert(windows.length > 0)
    const ids = windows.map((_, i) => i)
    for (const mesh of [pane, halo, snow]) {
      const attributes = mesh.geometry.attributes
      assert.deepEqual([...new Set(attributes.windowId.array)], ids, item.name)
      assert(attributes.position.array.every(Number.isFinite))
    }
    const { position, spill } = snow.geometry.attributes
    for (const [i, { center, outward }] of windows.entries()) {
      const a = i * 4
      const dx = position.getX(a+2) - position.getX(a)
      const dz = position.getZ(a+2) - position.getZ(a)
      assert(Math.abs(dx*outward.z - dz*outward.x) < 1e-5, item.name)
      assert(dx*outward.x + dz*outward.z > 1.3, item.name)
      assert(Math.abs((position.getX(a) + position.getX(a+1))*.5 + .1*outward.x - center.x) < 1e-5)
      assert(Math.abs((position.getZ(a) + position.getZ(a+1))*.5 + .1*outward.z - center.z) < 1e-5)
      assert(spill.getX(a) > 0 && spill.getX(a) <= 1.13)
    }
    assert(!model(id,true).children.some(c => c.material === glass || c.material === paneHalo))
    assert(model(id).children.some(c => c.material === glass))
    room.dispose()
  }
})

test('firelight is warmer, rooms have independent phases, reduced motion keeps a fixed glow', () => {
  const cottage = model('b0')
  const a = interior(cottage,'p0','candle',paneHalo)
  const b = interior(model('b0'),'p1','candle',paneHalo)
  const c = interior(model('b0'),'p0','fire',paneHalo)
  const pane = room => room.group.children[0].material
  const glow = room => room.group.children[1].material
  const snow = room => room.group.children[2].material.uniforms
  const levels = room => snow(room).flicker.value
  const steady = interior(model('b0'), 'p0', 'steady', paneHalo)
  for (const room of [a,b,c,steady]) room.update(3,false,1)
  assert.notDeepEqual(levels(a), levels(b))
  assert.notDeepEqual(levels(a), levels(c))
  assert(levels(steady).every(f => f === 0))
  // The very same array is bound to the glass, halo and snow shaders.
  for (const mat of [pane(a), glow(a)]) {
    const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <opaque_fragment>' }
    mat.onBeforeCompile(shader)
    assert.equal(shader.uniforms.flicker.value, levels(a))
    assert(shader.vertexShader.includes('flicker[int(windowId)]'))
  }
  const count = a.group.children[1].geometry.userData.windows.length
  const before = levels(a).slice()
  assert.equal(new Set(before.slice(0,count)).size, count)
  a.update(4,false,1)
  assert.notDeepEqual(levels(a), before)
  const changes = levels(a).slice(0,count).map((value,i) => value - before[i])
  assert(changes.some(x => x < 0) && changes.some(x => x > 0))
  a.update(3,false,1)
  assert.deepEqual(levels(a), before)
  for (const room of [a,b,c]) room.update(1,true,1)
  assert(pane(a).color.g > pane(c).color.g)
  a.update(82,true,1)
  assert(levels(a).every(f => f === 0))
  assert.equal(glow(a).opacity,glow(b).opacity)
  a.update(2,false,1.2,24)
  assert.equal(snow(a).radius.value,24)
  const night = snow(a).strength.value
  for (const colors of schemes) {
    selectScheme(colors)
    setGlow(.36)
    a.update(2,false,.36)
    assert(snow(a).strength.value < night * .2)
    assert(glow(a).color.equals(paneHalo.color))
    assert(glow(a).opacity < .35)
  }
  cottage.visible = false
  a.update(3,false,1)
  assert(!a.group.visible)
  for (const room of [a,b,c,steady]) room.dispose()
})

test('subtle variation stays bounded and changes smoothly at 16 fps', () => {
  for (const fire of [true,false]) {
    let min = 1, max = -1, last = fluctuation(0,fire)
    for (let i=1; i<1600; i++) {
      const current = fluctuation(i/16,fire)
      assert(Math.abs(current-last) < .07)
      assert(Math.abs(current) <= (fire ? .136 : .081))
      min = Math.min(min,current)
      max = Math.max(max,current)
      last = current
    }
    assert(max-min > (fire ? .22 : .13))
  }
})
