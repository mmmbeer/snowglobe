import * as scene from './scene.js'
import { $, say } from './controls.js'
import { building, pond, items, variations, variantOf } from './models.js'
import { obstacle } from './footprints.js'
import { preferences } from './atmosphere.js'
import { writeWorking } from './saves.js'

const session = {
  state: null, weather: 1, look: preferences(), board: null, past: [], future: [],
  initialView: null, saveError: '', villageName: '',
}
const toolbox = {
  tool: 'select', chosen: null, circleMode: false, selected: null, moving: null,
  angle: 0, group: 'Buildings', size: 1, style: 0, cursor: null, drag: null,
}
const nextStyle = new Map()
const tiles = new Map()
const pointers = new Map()
function endDrag() {
  toolbox.drag = null
  scene.holdFraming(false)
}
function snapshot() {
  return { state: session.state, weather: session.weather, scene: session.look, view: scene.cameraView(), name: session.villageName }
}
function adopt(saved) {
  session.state = saved.state
  session.weather = [0, 1, 2, 3].includes(saved.weather) ? saved.weather : 1
  session.look = preferences(saved)
  session.villageName = typeof saved.name === 'string' ? saved.name : ''
}
function save() {
  $('#start-empty')?.remove()
  try {
    writeWorking(snapshot())
    session.saveError = ''
  } catch {
    session.saveError = 'Autosave failed. Check browser storage and free space.'
    say(session.saveError)
  }
}
function remove(o) {
  if (!o) return
  if (o.auto) session.state.hidden.push(o.key)
  else if (o.points) session.state.lines = session.state.lines.filter((l) => l.key !== o.key)
  else session.state.pieces = session.state.pieces.filter((p) => p.key !== o.key)
}
let serial = 0
function unique() {
  return 'u' + Date.now().toString(36) + serial++
}
function affectsPaths(o) {
  return building(o.id) || o.id === 'bridge' || obstacle(o) || pond(o.id) || items[o.id].group === 'Trees'
}
function change(o, patch) {
  let n = { ...o, ...patch }
  if (variations(o.id) > 1) n.variant = variantOf(n)
  if (affectsPaths(o) && (o.x !== n.x || o.z !== n.z || o.a !== n.a || o.s !== n.s)) n.edited = true
  if (o.auto) {
    remove(o)
    n.key = unique()
    delete n.auto
    session.state.pieces.push(n)
  } else session.state.pieces[session.state.pieces.findIndex((p) => p.key === o.key)] = n
  return n
}

export { session, save, change, toolbox, adopt, snapshot, endDrag, nextStyle, tiles, pointers, remove, unique }
