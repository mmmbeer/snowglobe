import { advance } from './outings.js'
import { animate } from './figures.js'
import { bridges, instances } from './scene-pieces.js'
import { currents, flow, reaches } from './reflections.js'
import { isOutdoorLight } from './interiors.js'
import { pendingStroke, drawStroke } from './scene-selection.js'
import { reducedMotion, refresh, liveScene, selection, board, key, sky, fill, movableLights, renderer, clocks, syncClocks, animatedLights, render } from './render-stage.js'
import { refreshSky, advanceView } from './camera.js'
import { repaint, setGlow } from './models.js'
import { selectScheme, schemes, scheme, mix, classic } from './colors.js'
import { snow, ground, settleRim, terrain } from './terrain.js'
import { swirl, atmosphere } from './weather.js'
import { thumbs } from './thumbnails.js'
import { times } from './atmosphere.js'
import { windowLight } from './porcelain.js'

export { holdFraming, fitGrowth, onCamera, handleAnchor, resize, cameraView, restoreView, home, orbit, pan, scale, project } from './camera.js'
export { pick, personPosition, mark, fencePreview, linePreview } from './scene-selection.js'
export { rebuild } from './scene-pieces.js'
export { shakeSnow, weather } from './weather.js'
export { thumbnail } from './thumbnails.js'
export { photo, cardScene } from './capture.js'
reducedMotion.addEventListener('change', () => {
  refresh.overlayChanged = true
  swirl.clear()
  if (liveScene.data) currents(liveScene.data, false, bridges)
})
export function setAppearance(next, replacing = false) {
  const colorsChanged = next.scheme !== liveScene.look?.scheme
  const lightChanged = next.time !== liveScene.look?.time
  if (!colorsChanged && !lightChanged && next.sky === liveScene.look.sky && next.background === liveScene.look.background) return
  liveScene.look = { ...next }
  const preset = times[liveScene.look.time]
  if (colorsChanged) {
    selectScheme(schemes.find(s => s.name === liveScene.look.scheme))
    thumbs.clear()
    for (const { m, id, paint, effect } of instances.values()) {
      repaint(m, id, paint)
      if (effect && isOutdoorLight(id)) repaint(effect.group, id, paint)
    }
    if (selection.ghost) {
      repaint(selection.ghost, selection.ghost.userData.id, selection.ghost.userData.paint)
      if (selection.ghostLight && isOutdoorLight(selection.ghost.userData.id)) repaint(selection.ghostLight.group, selection.ghost.userData.id)
    }
    const { wood, ink, gold, ice, cream } = scheme
    const rim = [ink, gold, wood, gold, mix(ink, wood, .42), mix(gold, cream, .24),
      mix(ice, '#ffffff', .62), mix(ice, '#ffffff', .88)]
    board.children.forEach((part, i) => {
      if (part !== snow) part.material.color.set(classic ? part.userData.original : rim[i])
    })
    windowLight(classic ? null : scheme.glow)
  }
  refreshSky()
  if (!colorsChanged && !lightChanged) return
  document.body.classList.toggle('bright', liveScene.look.time === 'Day')
  setGlow(preset.glow)
  for (const lights of [{ key, sky, fill }, movableLights]) {
    lights.key.color.set(preset.sun)
    lights.key.position.fromArray(preset.pos).multiplyScalar((liveScene.data?.extent || 10) / 10)
    lights.key.intensity = preset.key
    lights.sky.color.set(classic ? preset.ambient : mix(preset.ambient, scheme.ice, .15))
    lights.sky.groundColor.set(classic ? '#e5c2ca' : mix(scheme.cream, scheme.wood, .2))
    lights.sky.intensity = preset.hemi
    lights.fill.color.set(classic ? '#8fc9ff' : mix('#8fc9ff', scheme.ice, .51))
    lights.fill.intensity = preset.fill
  }
  refresh.dirty = true
  if (lightChanged) renderer.shadowMap.needsUpdate = true
  if (liveScene.data && !replacing) ground(liveScene.data)
}
let previousWalk
function walk(t) {
  flow(t)
  const dt = Math.min(.15, t - (previousWalk ?? t))
  previousWalk = t
  if (!reducedMotion.matches) advance(liveScene.life, dt, selection.selectedPerson)
  for (const w of liveScene.walkers) animate(w,t,bridges,liveScene.life?.people.get(w.key))
}
export function frame(ms) {
  requestAnimationFrame(frame)
  if (refresh.cardOpen || ms - refresh.last < (refresh.dirty || refresh.overlayChanged || liveScene.walkers.length || swirl.points.visible ? 30 : 61) || !liveScene.data) return
  settleRim(ms - refresh.last)
  advanceView(ms - refresh.last)
  refresh.last = ms
  if (pendingStroke) drawStroke()
  if (clocks.size || selection.ghost?.userData.hasClock) syncClocks()
  const snowChanged = swirl.update(ms * .001, terrain.rim, liveScene.data.pieces)
  if (refresh.dirty || refresh.overlayChanged || liveScene.walkers.length || snowChanged ||
      (!reducedMotion.matches && (reaches.length || animatedLights.size || selection.ghostLight))) {
    walk(ms * .001)
    render()
    refresh.overlayChanged = false
  }
  atmosphere(ms * 0.001)
}
