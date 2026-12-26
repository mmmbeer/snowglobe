import * as scene from './scene.js'
import { adopt, session, toolbox } from './edit-session.js'
import { applySettings } from './preferences.js'
import { bindGestures } from './gestures.js'
import { bindHandleKeys, invalidateBounds } from './handles.js'
import { bindToolbar } from './toolbar.js'
import { buildVillage } from './edits.js'
import { button, $, settings, icon, say, cards } from './controls.js'
import { captureVillage, makeCard } from './photo-actions.js'
import { historyStep } from './history.js'
import { observer } from './thumbnail-queue.js'
import { page, show } from './shelf.js'
import { readWorking } from './saves.js'
import { replaceVillage, openMenu } from './village-menu.js'
import { reset, moveByTap, turn } from './selection.js'
import { sample, fitSnow, generate } from './village.js'
import { takePhoto } from './ui/photo.js'

try {
  const saved = readWorking()
  if (saved) {
    adopt(saved)
    session.initialView = saved.view
  }
} catch {
  session.saveError = 'Couldn’t open the autosave in this browser.'
}
if (!session.state) {
  session.state = sample()
  button($('.brand'), 'Snowflake', 'Start empty', () => replaceVillage('empty'), true, 'start-empty')
}
button(settings, 'Camera', 'Take a village photo', () => takePhoto(captureVillage, makeCard, icon, say))
  .setAttribute('aria-haspopup', 'dialog')
button(settings, 'Card', 'Make a Christmas card', makeCard, false, 'make-card').setAttribute('aria-haspopup', 'dialog')
button(settings, 'Menu', 'Village menu', openMenu)
bindToolbar(reset, historyStep)
bindHandleKeys(moveByTap, turn)
bindGestures()
window.onresize = () => {
  invalidateBounds()
  scene.resize()
  page()
}
export async function startVillage(job) {
  await job.step(19)
  scene.resize()
  applySettings()
  await job.step(32)
  fitSnow(session.state)
  session.board = generate(session.state)
  await job.step(48)
  // Populate the dock before measuring the final framing. Defer observing
  // thumbnails so they don't compete with the first frame.
  show(toolbox.group, false)
  buildVillage(true)
  if (session.initialView) scene.restoreView(session.initialView)
  if (session.saveError) say(session.saveError)
  await job.step(67)
  const bounds = cards.getBoundingClientRect()
  const first = []
  let visible = true
  for (const b of cards.children) {
    if (visible && b.getBoundingClientRect().left < bounds.right + 40) first.push(b)
    else {
      visible = false
      observer.observe(b)
    }
  }
  for (let i = 0; i < first.length; i++) {
    const b = first[i]
    b.querySelector('img').src = scene.thumbnail(b.dataset.id)
    if (i % 3 === 2) await job.step(67 + Math.round(21 * (i + 1) / first.length))
  }
  await Promise.allSettled(first.map(b => b.querySelector('img').decode()))
  await job.step(91)
  scene.frame(performance.now())
}
