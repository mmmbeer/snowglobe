import * as scene from './scene.js'
import { button, edits, rule, camera } from './controls.js'
import { toolbox, session } from './edit-session.js'

let selectBtn, handBtn, eraseBtn, undo, redo
function bindToolbar(reset, historyStep) {
  selectBtn = button(edits, 'MousePointer2', 'Select piece', () => reset())
  handBtn = button(edits, 'Hand', 'Pan view', () => reset('pan'))
  eraseBtn = button(edits, 'Eraser', 'Erase a piece or path', () =>
    reset(toolbox.tool === 'erase' ? 'select' : 'erase'),
  )
  rule(edits)
  undo = button(edits, 'Undo2', 'Undo', () => historyStep(session.past, session.future))
  redo = button(edits, 'Redo2', 'Redo', () => historyStep(session.future, session.past))
  button(camera, 'Plus', 'Zoom in', () => scene.scale(1.135))
  button(camera, 'Minus', 'Zoom out', () => scene.scale(1 / 1.135))
  rule(camera)
  button(camera, 'RotateCcw', 'Turn camera left', () => scene.orbit(49, 0))
  button(camera, 'RotateCw', 'Turn camera right', () => scene.orbit(-49, 0))
  button(camera, 'Scan', 'Fit village', () => scene.home())
}

export { undo, redo, selectBtn, handBtn, eraseBtn, bindToolbar }
