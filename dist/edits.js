import * as scene from './scene.js'
import { fitSnow, generate } from './village.js'
import { layoutPreview } from './preview.js'
import { session, save, change, toolbox } from './edit-session.js'
import { undo, redo } from './toolbar.js'

function update(initial = false) {
  clearPreview(false)
  fitSnow(session.state)
  session.board = generate(session.state)
  buildVillage(initial)
}
function buildVillage(initial) {
  scene.rebuild(session.board, false, initial ? 'initial' : 'layout')
  scene.fitGrowth(session.state, initial)
  undo.disabled = !session.past.length
  redo.disabled = !session.future.length
  if (!initial) save()
}
function remember(entry) {
  session.past.push(entry)
  if (session.past.length > 80) session.past.shift()
  session.future = []
}
// Edits replace pieces and add or remove whole strokes. Keep unchanged
// records and their point arrays shared across the 80 undo slots.
function beginEdit() {
  remember({ state: session.state })
  session.state = { ...session.state, pieces: session.state.pieces.slice(), lines: session.state.lines.slice(), hidden: session.state.hidden.slice() }
}
function commit(fn) {
  beginEdit()
  fn()
  update()
}
function changeAppearance(pieces, patch, refreshSelection) {
  beginEdit()
  const replacements = new Map()
  for (const o of pieces) {
    const n = change(o, patch(o))
    replacements.set(o.key, n)
    if (toolbox.selected === o) toolbox.selected = n
  }
  session.board.pieces = session.board.pieces.map(o => replacements.get(o.key) ?? o)
  scene.rebuild(session.board, false, 'appearance')
  undo.disabled = false
  redo.disabled = true
  save()
  refreshSelection()
}
const previews = layoutPreview((layout, piece) => {
  // Keep manual records (especially custom paint) referentially stable across
  // worker messages. The moving piece is represented by the pointer ghost.
  for (let i = 0; i < session.state.pieces.length; i++) {
    const original = session.state.pieces[i]
    layout.pieces[i] = original.key === piece.key ? piece : original
  }
  scene.rebuild(layout, true)
}, () => scene.rebuild(session.board, false, 'restore'))
const clearPreview = previews.clear
function preview(o) {
  previews.request(session.state, o)
}

export { update, commit, remember, changeAppearance, clearPreview, preview, buildVillage }
