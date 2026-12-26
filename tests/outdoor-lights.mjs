import assert from 'node:assert/strict'
import { test } from 'node:test'
import { outdoorLight, isOutdoorLight } from '../dist/interiors.js'
import { schemes, selectScheme } from '../dist/colors.js'
globalThis.document = { createElement: () => ({ getContext: () => ({
  createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, strokeRect() {}, fillText() {},
}) }) }
const { model, repaint, setGlow } = await import('../dist/models.js')
const { sample, generate } = await import('../dist/village.js')
const snow = light => light.group.children.at(-1)
const glow = light => light.group.children.find(m => m.isSprite).material
const pulse = light => snow(light).material.uniforms.flicker.value[0]

for (const id of ['lamp','lantern','fire']) {
  test(id + ' flickers independently and shares its brightness with its snow and halo', () => {
    assert(isOutdoorLight(id))
    const m = model(id)
    const a = outdoorLight(m, 'piece1', id)
    const b = outdoorLight(model(id), 'piece2', id)
    const copy = outdoorLight(model(id), 'piece1', id)
    assert.notEqual(a.emitter.material,b.emitter.material)
    assert.notEqual(glow(a),glow(b))
    assert.equal(snow(a).geometry,snow(b).geometry)
    assert(!model(id,true).children.some(part => part.userData.emitter || part.isSprite))
    setGlow(1)
    a.update(0,true,1)
    const base = glow(a).opacity
    const changes = new Set()
    for (let frame=0; frame<100; frame++) {
      for (const light of [a,b,copy]) light.update(frame/24,false,1)
      assert.equal(pulse(a),pulse(copy))
      changes.add(Math.sign(pulse(a)-pulse(b)))
      assert(Math.abs(a.emitter.material.color.g - (.89 + 1.6*pulse(a))) < 1e-6)
      assert(Math.abs(glow(a).opacity / base - (1 + 1.65*pulse(a))) < 1e-6)
    }
    assert(changes.has(1) && changes.has(-1))
    a.update(1,false,1.2,24)
    const uniforms = snow(a).material.uniforms
    const night = uniforms.strength.value
    assert.equal(uniforms.radius.value,24)
    for (const s of schemes) {
      selectScheme(s)
      setGlow(.36)
      repaint(a.group,id)
      a.update(2,true,.36,10)
      assert.equal(pulse(a),0)
      assert.equal(uniforms.radius.value,10)
      assert(uniforms.strength.value < night*.2)
      assert.equal(uniforms.tint.value,glow(a).color)
    }
    m.visible = false
    a.update(3,false,1)
    assert.equal(a.group.visible,false)
    for (const light of [a,b,copy]) light.dispose()
  })
}
test('generated and manual street lights use distinct ids', () => {
  const lamps = generate(sample()).pieces.filter(o=>o.id==='lamp')
  assert(lamps.some(o=>o.auto) && lamps.some(o=>!o.auto))
  assert.equal(new Set(lamps.map(o=>o.key)).size,lamps.length)
  assert(!isOutdoorLight('xmas'))
})
