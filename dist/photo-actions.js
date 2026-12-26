import * as scene from './scene.js'
import { $, modal, icon, say } from './controls.js'
import { busy, loading } from './ui/loading.js'
import { clearPreview } from './edits.js'
import { toolbox } from './edit-session.js'

function captureVillage() {
  clearPreview()
  scene.linePreview()
  scene.mark(null)
  try {
    return scene.photo()
  } finally {
    scene.mark(toolbox.selected)
  }
}
async function makeCard() {
  if (busy() || $('#stationery')) return
  modal.close()
  clearPreview()
  scene.linePreview()
  const job = loading('Preparing Christmas cards')
  let sceneCopy
  try {
    const { openCards, prepareFonts } = await import('./cards/editor.js')
    await job.step(24)
    const fontsReady = prepareFonts(fraction => job.update(58 + Math.round(fraction * 28)))
    sceneCopy = scene.cardScene()
    await job.step(58)
    await fontsReady
    await job.step(92)
    await job.finish()
    openCards(sceneCopy, icon)
  } catch (error) {
    job.close()
    sceneCopy?.close()
    $('#stationery')?.remove()
    console.error(error)
    say('Could not open cards. Try reloading Hollywick.')
  }
}

export { makeCard, captureVillage }
