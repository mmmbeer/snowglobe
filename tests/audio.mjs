import assert from 'node:assert/strict'
import { placement, villageAudio } from '../dist/audio/sound.js'
import { clips } from '../dist/audio/clips.js'
const handlers = {}
global.document = {
  addEventListener(type, listener) { handlers[type] = listener },
  createElement: () => ({ getContext: () => ({ createRadialGradient: () => ({addColorStop(){}}), fillRect(){}, fillText(){}, strokeRect(){} }) }),
}
const { groups, plans } = await import('../dist/models.js')
for (const id of [...groups.Buildings, ...groups.Decor]) {
  const layers = placement(id, plans[Number(id.slice(1))])
  assert(layers.length > 0, id)
  for (const [clip, level] of layers) {
    assert(clips[clip]?.[1] > 0, clip)
    assert(level > 0 && level <= 1)
  }
}
assert.deepEqual(placement('river'), [])
assert(placement('xmas').some(([clip]) => clip === 'green'))
assert(placement('snowman').some(([clip]) => clip === 'snow'))
assert(placement('b37', plans[37]).some(([clip]) => clip === 'water'))

let ctx, stored
const events = []
global.localStorage = { getItem: () => stored, setItem(k,v) { stored = v } }
global.fetch = async url => ({ ok: true, arrayBuffer: () => url.pathname })
global.window = { AudioContext: class {
  constructor() { ctx = this }
  state = 'suspended'
  currentTime = 0
  async resume() { this.state = 'running' }
  async suspend() { this.state = 'suspended' }
  createGain() { return { gain: { setTargetAtTime(value){this.value = value} }, connect(){} } }
  decodeAudioData(path) { return path }
  createBufferSource() {
    return { playbackRate:{}, connect(bus) {return bus}, start(...args) {events.push([this.buffer, ...args])} }
  }
} }
villageAudio({ music: false, effects: false })
handlers.pointerdown()
assert.equal(ctx, undefined, 'silent clones never start an audio context')
const audio = villageAudio({ music: true, effects: true })
assert.equal(ctx, undefined)
handlers.pointerdown()
handlers.click()
await new Promise(resolve => setImmediate(resolve))
assert.equal(events.length,1)
assert(events[0][0].endsWith('winter.mp3'))
await audio.play('snowman')
assert.deepEqual(events[1].slice(2), clips.snow)
ctx.currentTime++
audio.set('effects', 0)
await audio.play('bells')
assert.equal(events.length,2)
audio.set('music', 0)
audio.set('effects', 27)
document.hidden = true
handlers.visibilitychange()
assert.equal(ctx.state, 'suspended')
await audio.play('snowman')
assert.equal(events.length,2)
document.hidden = false
handlers.visibilitychange()
assert.equal(ctx.state, 'running')
await audio.play('bells')
assert.equal(events.length,5)
assert.deepEqual(villageAudio().levels, { music: 0, effects: 27 })
console.log('Audio checks passed for', groups.Buildings.length, 'buildings and', groups.Decor.length, 'decorations')
