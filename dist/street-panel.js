import { button, dialog, content, modal, para } from './controls.js'
import { commit } from './edits.js'
import { session } from './edit-session.js'
import { reset } from './selection.js'
import { paving, patterns, lighting } from './streets.js'

export function streetSettings() {
  dialog('Streets & paths')
  para('Intersection paving', 'h3')
  let grid = document.createElement('div')
  grid.id = 'crossings'
  content.append(grid)
  function preview(pattern) {
    let tile = document.createElement('canvas')
    tile.width = tile.height = 104
    let g = tile.getContext('2d')
    if (pattern === 'mixed') {
      for (let [i, id] of ['ring', 'square', 'star', 'frost'].entries())
        paving(g, { pattern: id, x: 26 + (i % 2) * 51, z: 26 + Math.floor(i / 2) * 51, r: 23 })
    } else if (pattern === 'plain') {
      g.fillStyle = '#c2a38b'
      g.fillRect(0, 36, 104, 32)
      g.fillRect(36, 0, 32, 104)
    } else paving(g, { pattern, x: 52, z: 52, r: 48 })
    return tile
  }
  let choice = session.state.crossings || 'mixed',
    density = session.state.lamps || 'sparse'
  function highlight(row, id) {
    for (let b of row.children) {
      const active = String(b.dataset.id === id)
      if (b.getAttribute('aria-pressed') !== active) b.setAttribute('aria-pressed', active)
    }
  }
  for (let [id, label] of Object.entries(patterns)) {
    let b = document.createElement('button')
    b.dataset.id = id
    b.append(preview(id), label)
    b.onclick = () => {
      choice = id
      highlight(grid, id)
    }
    grid.append(b)
  }
  highlight(grid, choice)
  para('Automatic street lamps', 'h3')
  const row = document.createElement('div')
  row.id = 'lamps'
  content.append(row)
  for (let [id, label] of Object.entries(lighting)) {
    let b = document.createElement('button')
    b.textContent = label
    b.dataset.id = id
    b.onclick = () => {
      density = id
      highlight(row, id)
    }
    row.append(b)
  }
  highlight(row, density)
  para(
    session.state.auto
      ? 'Occasional leaves larger gaps between lamps. Lamps you place stay where you put them.'
      : 'Turn on Generate village details in the village menu to use automatic lamps.',
    'small',
  )
  button(
    content,
    'Check',
    'Apply to village',
    () => {
      modal.close()
      if (choice === (session.state.crossings || 'mixed') && density === (session.state.lamps || 'sparse')) return
      reset()
      commit(() => {
        session.state.crossings = choice
        session.state.lamps = density
      })
    },
    true,
  ).className = 'primary'
}
