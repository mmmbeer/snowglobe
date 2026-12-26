import assert from 'node:assert/strict'
import { schemes, selectScheme, painted, pigment, pavingColor } from '../dist/colors.js'
import { preferences, options, drawSky } from '../dist/atmosphere.js'

assert.deepEqual(preferences(), { time: 'Dusk', sky: 'Stars', background: 'Open', scheme: 'Classic' })
assert.equal(preferences({ day: true }).time, 'Day')
assert.equal(preferences({ day: true }).sky, 'Clear')
assert.deepEqual(preferences({ scene: { time: 'invalid', sky: 55, scheme: 'Nope' } }), preferences())
assert.equal(new Set(options.scheme).size, 12)

const gradient = () => ({ addColorStop(_, c) { if (!c.startsWith('rgba(')) assert.match(c, /^#[a-f0-9]{6}([a-f0-9]{2})?$/i) } })
let labels = 0
const context = {
  canvas: { width: 390, height: 844 },
  createRadialGradient: gradient, createLinearGradient: gradient,
  fillRect() {}, strokeRect() {}, fillText() { labels++ }, save() {}, restore() {}, translate() {}, scale() {},
  arc() {}, fill() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
}
global.document = { createElement: () => ({ getContext: () => context }) }
const { model, palette, repaint, plans } = await import('../dist/models.js')
const legacy = { wall: 0x314159, accent: 0xbeefcd }
const ids = [...plans.slice(72).map((_, i) => 'b' + (72 + i)), 'b0', 'b1', 'xmas', 'tree', 'lamp', 'gifts', 'bridge', 'choir', 'red', 'river']
const cases = ids.map(id => {
  const paint = id === 'b0' ? legacy : undefined
  const group = model(id, false, paint)
  const geo = group.children.find(child => child.geometry?.attributes.color).geometry
  const initial = geo.attributes.color.array.slice()
  return { id, paint, group, geo, initial }
})
const previous = labels
for (const s of schemes) {
  selectScheme(s)
  const seen = new Set()
  for (let i = 0; i < plans.length; i++) {
    const paint = palette('b' + i)
    for (const c of Object.values(paint)) assert(Number.isInteger(c) && c >= 0 && c <= 0xffffff)
    seen.add(paint.wall)
  }
  assert(seen.size >= 10)
  if (s.name !== 'Classic') {
    assert.notEqual(pigment(0xc52a2c), 0xc52a2c)
    assert.notEqual(pavingColor('#784334'), '#784334')
  }
  assert.equal(pigment(0xffbd91), 0xffbd91)
  for (const { id, paint, group, geo, initial } of cases) {
    repaint(group, id, paint)
    const buffer = geo.attributes.color
    const version = buffer.version
    assert(model(id, false, paint).children.some(c => c.geometry === geo))
    assert.equal(buffer.version, version)
    assert(buffer.array.every(n => Number.isFinite(n) && n >= 0 && n <= 1))
    if (s.name !== 'Classic') assert(buffer.array.some((n,i) => n !== initial[i]), s.name + ' ' + id)
  }
  for (const time of options.time)
    for (const sky of options.sky)
      for (const background of options.background) {
        const scene = { time, sky, background, scheme: s.name }
        assert.deepEqual(preferences({ scene }), scene)
        drawSky(context, scene)
      }
}
assert(labels >= previous + 11)
const custom = painted(legacy, { wall: 0x123456 })
assert.equal(palette('b0', custom).wall, 0x123456)
selectScheme(schemes[0])
assert.equal(palette('b0', custom).wall, legacy.wall)
assert.equal(palette('b0', custom).accent, legacy.accent)
for (const { id, paint, group, geo, initial } of cases) {
  repaint(group, id, paint)
  assert.deepEqual(geo.attributes.color.array, initial)
}
selectScheme(schemes.at(-1))
assert.equal(palette('b0', JSON.parse(JSON.stringify(custom))).wall, 0x123456)
console.log('Passed all 960 scene combinations, paint restoration, color buffers, signs and cache reuse.')
