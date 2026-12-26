import assert from 'node:assert/strict'
import { test } from 'node:test'
import { groups, items, building } from '../dist/catalog.js'
import { residents, residentsFor } from '../dist/residents.js'
import { fresh, generate, spot, previewLayout, inside, radius } from '../dist/village.js'
import { clashes, onStream } from '../dist/footprints.js'
import { randomVillage } from '../dist/random-village.js'
import { readVillage, saveVillage } from '../dist/saves.js'

const people = board => board.pieces.filter(p => items[p.id].group === 'People')
const house = name => spot('home', groups.Buildings.find(id => items[id].name === name), 0, 0)
function checkSites(board) {
  for (const p of people(board).filter(p => p.auto)) {
    assert(inside(p, radius(p)))
    assert(!onStream(p, board.water))
    assert(!board.pieces.some(q => q !== p && clashes(p,q)), p.key)
  }
}

test('each building gets a cast on its own and every role is available in People', () => {
  const seen = new Set()
  for (const id of groups.Buildings) {
    const name = items[id].name
    const state = { ...fresh(), pieces: [spot('home',id,0,0,.74)] }
    const board = generate(state)
    const cast = people(board).map(p => p.id)
    assert.deepEqual(cast, residentsFor(name), name)
    assert(cast.length >= 2 && cast.length <= 3, name)
    assert.equal(state.pieces.length, 1)
    checkSites(board)
    for (const role of cast) seen.add(role)
  }
  for (const id of Object.keys(residents)) {
    assert(seen.has(id), id)
    assert(groups.People.includes(id))
    assert(!groups.Decor.includes(id))
  }
  assert.deepEqual(residentsFor('Orphanage'), ['orphanBear','orphanScarf','keeper'])
  assert.equal(residentsFor('Doctor’s Office')[0], 'doctor')
  assert.equal(residentsFor('Mayor’s House')[0], 'mayor')
  assert.equal(residentsFor('Bakery')[0], 'baker')
})

test('moving and rotating a building, reloading, disabling details and removing it preserve manual choices', t => {
  const state = { ...fresh(), pieces: [house('Doctor’s Office')] }
  const [doctor, nurse] = people(generate(state))
  const moved = { ...state.pieces[0], x: -4, z: 2, a: 1.27 }
  const preview = people(previewLayout(state, moved, true))
  state.pieces[0] = moved
  assert.deepEqual(people(generate(state)), preview)
  assert.deepEqual(preview.map(o => o.key), [doctor.key,nurse.key])
  assert.notEqual(preview[0].x, doctor.x)
  state.hidden.push(doctor.key)
  state.pieces.push(spot('manual','doctor',5,1))
  const data = new Map()
  globalThis.localStorage = { getItem: k => data.get(k) ?? null, setItem: (k,v) => data.set(k,v) }
  t.after(() => { delete globalThis.localStorage })
  saveVillage('Winter', { state })
  const loaded = readVillage('Winter').state
  assert.deepEqual(people(generate(loaded)), [state.pieces[1],preview[1]])
  assert.deepEqual(people(generate({...loaded,auto:false})), [state.pieces[1]])
  loaded.pieces.shift()
  assert.deepEqual(people(generate(loaded)), loaded.pieces)
})

test('residents find space around a river, a pond, a row of trees and the rim', () => {
  const state = { ...fresh(), pieces: [house('Orphanage'),spot('p','pool',2,2),spot('t','grove',-2,2)],
    lines: [{key:'r', id:'river', points:[{x:-7,z:2},{x:7,z:2}]}] }
  const board = generate(state)
  assert.equal(people(board).length,3)
  checkSites(board)
  const rim = generate({...fresh(), pieces:[{...house('Orphanage'), z:8.4}]})
  assert.equal(people(rim).length,3)
  checkSites(rim)
})

test('random villages keep their residents clear of other pieces', () => {
  for (let seed = 1; seed <= 48; seed++) {
    let n = seed
    const state = randomVillage(() => (n = (Math.imul(n,1664525) + 1013904223) >>> 0) / 4294967296)
    const board = generate(state)
    const houses = state.pieces.filter(o => building(o.id))
    assert.deepEqual(people(board).filter(o => o.auto).map(o => o.id),
      houses.flatMap(o => residentsFor(items[o.id].name)))
    checkSites(board)
  }
})
