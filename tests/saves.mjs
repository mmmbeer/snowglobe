import assert from 'node:assert/strict'

globalThis.document = { createElement: () => ({ getContext: () => ({
  createRadialGradient: () => ({ addColorStop() {} }), fillRect() {}, strokeRect() {}, fillText() {},
}) }) }
const { fresh, generate, sample, spot } = await import('../dist/village.js')
const { readWorking, writeWorking, saveVillage, readVillage, listVillages, deleteVillage } = await import('../dist/saves.js')
const data = new Map()
let full = false
globalThis.localStorage = {
  get length() { return data.size },
  key(i) { return [...data.keys()][i] },
  getItem(key) { return data.get(key) ?? null },
  setItem(key, value) {
    if (full) throw new Error('QuotaExceededError')
    data.set(key, value)
  },
  removeItem(key) { data.delete(key) },
}

assert.equal(readWorking(), null)
const legacy = { state: sample(), weather: 2, day: true }
data.set('hollywick.v1', JSON.stringify(legacy))
assert.deepEqual(readWorking(), legacy)
data.set('other', 'unrelated')
assert.deepEqual(listVillages(), [])
const state = fresh()
state.extent = 16
state.crossings = 'ring'
state.lamps = 'sparse'
state.pieces.push({ ...spot('house', 'b3', -2, -1, 0.43), off: true, lighting: 'fire', paint: { wall: 123 } },
  spot('tree', 'xmas', 1, -3))
state.lines.push({ key: 'r', id: 'river', points: [{ x: -6, z: 4 }, { x: 5, z: 6 }] })
state.hidden.push('houseway')
const scene = { time: 'Night', scheme: 'Classic', sky: 'Aurora', background: 'Pines' }
const view = { yaw: 0.22, tilt: 0.5, zoom: 1.8, cx: 2, cz: -1 }
const village = { state, weather: 3, scene, view }
assert.ok(saveVillage(' Winter ', village))
assert.deepEqual(readWorking(), legacy)
const empty = { ...village, state: fresh() }
writeWorking(empty)
assert.ok(saveVillage('Empty', empty))
assert.equal(saveVillage('WINTER', empty), false)
assert.deepEqual(readWorking(), empty)
const board = generate(readWorking().state)
for (const type of ['pieces','lines','walkers','water','streams','squares']) assert.deepEqual(board[type], [])
assert.equal(listVillages().length, 2)
const loaded = readVillage('winter')
for (const [key, value] of Object.entries(village)) assert.deepEqual(loaded[key], value)
assert.deepEqual(generate(loaded.state), generate(state))
loaded.state.pieces.pop()
assert.equal(readVillage('Winter').state.pieces.length, 2)
full = true
assert.throws(() => saveVillage('Winter', empty, true), /QuotaExceeded/)
assert.deepEqual(readVillage('Winter').state, state)
full = false
assert.ok(saveVillage('Winter', empty, true))
assert.deepEqual(readVillage('Winter').state, empty.state)
deleteVillage('Winter')
assert.equal(listVillages().length, 1)
assert.equal(data.get('other'), 'unrelated')
assert.deepEqual(readWorking(), empty)
data.set('hollywick.villages.v1.broken', '{')
assert.throws(() => readVillage('broken'))
assert.equal(listVillages().filter(s => s.damaged).length, 1)
assert.deepEqual(readVillage('Empty').state, fresh())
console.log('Verified legacy autosave, empty board, snapshot isolation, scene, camera, overwrite, quota, delete and damaged records.')

const { plans, latestBuildings } = await import('../dist/models.js')
const expanded = fresh()
expanded.pieces = plans.flatMap((plan, i) => latestBuildings.has(plan)
  ? [{ ...spot('new' + i, 'b' + i, (i % 6 - 2.5) * 5, (Math.floor((i - 72) / 6) - 1) * 5, .18),
    paint: { byScheme: { Nordic: { wall: 0x123456 } } }, off: i % 2 === 0 }]
  : [])
expanded.extent = 18
assert.equal(expanded.pieces.length, 18)
const winter = { state: expanded, scene: { ...scene, scheme: 'Nordic' } }
assert(saveVillage('Winter Lane', winter))
assert.deepEqual(readVillage('Winter Lane').state, expanded)
console.log('Verified all 18 new buildings with per-scheme paint and lighting in a named save.')
