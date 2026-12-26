import { items, brush } from './catalog.js'

// Keep the original working copy separate from named snapshots. One write per
// snapshot means a full storage quota can't leave a partial index or save.
const working = 'hollywick.v1'
const prefix = 'hollywick.villages.v1.'
const keyFor = name => prefix + name.trim().normalize().toLowerCase()

function point(p) {
  return Number.isFinite(p?.x) && Number.isFinite(p?.z)
}
function valid(save) {
  const s = save?.state
  return Array.isArray(s?.pieces) && Array.isArray(s.lines) && Array.isArray(s.hidden)
    && (s.extent == null || (Number.isFinite(s.extent) && s.extent >= 10 && s.extent <= 24))
    && (s.minExtent == null || (Number.isFinite(s.minExtent) && s.minExtent >= 10 && s.minExtent <= 24))
    && s.pieces.every(p => point(p) && typeof p.key === 'string' && Object.hasOwn(items, p.id)
      && (p.id !== 'fence' || p.fenceSpan == null || (Number.isFinite(p.fenceSpan) && p.fenceSpan > 0 && p.fenceSpan <= 1.5))
      && !brush(p.id) && Number.isFinite(p.a) && Number.isFinite(p.s))
    && s.lines.every(l => typeof l?.key === 'string' && brush(l.id)
      && Array.isArray(l.points) && l.points.length >= 2 && l.points.every(point))
}

export function readWorking() {
  const save = JSON.parse(localStorage.getItem(working))
  if (save && !valid(save)) throw new Error('Invalid village')
  return save
}
export function writeWorking(snapshot) {
  localStorage.setItem(working, JSON.stringify(snapshot))
}

export function saveVillage(name, snapshot, replace = false) {
  name = name.trim()
  if (!name) throw new Error('Missing name')
  const key = keyFor(name)
  if (!replace && localStorage.getItem(key) !== null) return false
  localStorage.setItem(key, JSON.stringify({ ...snapshot, name, date: Date.now() }))
  return true
}
export function readVillage(name) {
  const record = JSON.parse(localStorage.getItem(keyFor(name)))
  if (!valid(record) || keyFor(record.name) !== keyFor(name) || !Number.isFinite(record.date) || Math.abs(record.date) > 8.64e15)
    throw new Error('Invalid village')
  return record
}
export function listVillages() {
  const entries = []
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key?.startsWith(prefix)) continue
    const id = key.slice(prefix.length)
    try {
      const { name, date, state } = readVillage(id)
      entries.push({ name, date, count: state.pieces.length })
    } catch {
      entries.push({ name: id, damaged: true, date: 0 })
    }
  }
  return entries.sort((a, b) => b.date - a.date)
}
export function deleteVillage(name) {
  localStorage.removeItem(keyFor(name))
}
