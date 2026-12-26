import * as T from './vendor/three.module.min.js'
import { actor, deckHeight, disposeFigure } from './figures.js'
import { building, items, variantOf, model, pond } from './models.js'
import { currents } from './reflections.js'
import { fenceWidth } from './fences.js'
import { lightType, isOutdoorLight } from './interiors.js'
import { lights } from './decor.js'
import { maxExtent, snowReach } from './village.js'
import { outings } from './outings.js'
import { reducedMotion, liveScene, refresh, attachLight, animatedLights, animation, clocks, stage, key, renderer } from './render-stage.js'
import { swirl } from './weather.js'
import { terrain, ground, restoreSnow } from './terrain.js'
import { times } from './atmosphere.js'

let bridges = [], instances = new Map()
export function rebuild(d, quick = false, mode = 'layout') {
  if (mode === 'initial') swirl.clear()
  const appearance = mode === 'appearance'
  if (!appearance) {
    terrain.restingRim = d.extent
    for (const o of d.pieces) {
      if (o.auto || d.extent === maxExtent) terrain.restingRim = Math.max(terrain.restingRim, snowReach(o))
    }
    if (mode === 'initial' || reducedMotion.matches) terrain.rim = terrain.restingRim
  }
  const resized = d.extent !== liveScene.data?.extent
  let shadows = resized
  let redrawGround = !appearance && mode !== 'restore'
  refresh.dirty = true
  // Keep walkers on their existing routes until a placement is committed.
  if (quick) d = { ...d, walkers: liveScene.data.walkers }
  if (!quick && (mode === 'layout' || mode === 'initial')) {
    liveScene.life = outings(d, mode === 'initial' ? null : liveScene.life)
  }
  if (!appearance) bridges = d.pieces.filter(o => o.id === 'bridge')
  liveScene.data = d
  const previous = instances
  instances = new Map()
  function piece(key, o) {
    const old = previous.get(key)
    const type = building(o.id) ? lightType(o, items[o.id]) : null
    const variant = variantOf(o)
    if (old && old.type === type && old.id === o.id && old.off === o.off && old.paint === o.paint && old.variant === variant) {
      previous.delete(key)
      instances.set(key, old)
      return old
    }
    const m = model(o.id, o.off, o.paint, variant)
    const effect = attachLight(m, o, type)
    if (effect) {
      animatedLights.add(effect)
      animation.add(effect.group)
    }
    if (m.userData.hasClock) clocks.add(m)
    const entry = { m, effect, type, id: o.id, off: o.off, paint: o.paint, variant }
    instances.set(key, entry)
    if (appearance && lights(o.id) && !isOutdoorLight(o.id) && old?.off !== o.off) redrawGround = true
    return entry
  }
  const nextWalkers = []
  function addWalker(entry, i, route) {
    if (!entry.actor || entry.route !== route || entry.actor.i !== i) {
      entry.route = route
      entry.actor = actor(entry.m, i, route)
    }
    nextWalkers.push(entry.actor)
  }
  liveScene.smoke = []
  if (!quick) liveScene.pickable = []
  for (const o of d.pieces) {
    if (pond(o.id) || (quick && o.key === 'new')) continue
    const entry = piece(o.key, o)
    const { m, effect } = entry
    const person = items[o.id].group === 'People'
    const width = o.s * fenceWidth(o)
    if (!m.parent || m.position.x !== o.x || m.position.z !== o.z || m.rotation.y !== o.a ||
        m.scale.x !== width || m.scale.y !== o.s) {
      if (!person && m.visible && !appearance) shadows = true
      m.position.set(o.x, 0, o.z)
      m.rotation.y = o.a
      m.scale.set(width, o.s, o.s)
      if (!m.parent) (person ? animation : stage).add(m)
      if (effect) {
        effect.group.position.copy(m.position)
        effect.group.quaternion.copy(m.quaternion)
        effect.group.scale.copy(m.scale)
      }
      if (m.userData.smoke) entry.chimney = m.localToWorld(new T.Vector3(...m.userData.smoke))
    }
    if (person) {
      addWalker(entry, nextWalkers.length)
      entry.actor.key = o.key
      if (!liveScene.life?.people.has(o.key)) m.position.y = deckHeight(o,bridges)
    }
    if (entry.chimney && !o.off && (!quick || m.visible)) liveScene.smoke.push(entry.chimney)
    if (quick) continue
    // Only the source is selectable, never its glow.
    for (const ch of effect ? m.children.concat(effect.emitter) : m.children) {
      if (!ch.isMesh) continue
      ch.userData.piece = o
      liveScene.pickable.push(ch)
    }
  }
  for (const [i, w] of d.walkers.entries()) {
    // Residents supply street traffic. Keep skaters and the original
    // background pedestrians on roads without a resident population.
    if (w.route && liveScene.life?.people.size) continue
    const entry = piece('actor:' + i, w)
    if (!entry.m.parent) {
      animation.add(entry.m)
      entry.m.scale.setScalar(.84)
      entry.m.children.forEach(o => o.castShadow = false)
    }
    addWalker(entry, i, w)
  }
  liveScene.walkers = nextWalkers
  for (const { m, effect } of previous.values()) {
    if (m.parent === stage && m.visible && !appearance) shadows = true
    m.removeFromParent()
    clocks.delete(m)
    if (effect) {
      animation.remove(effect.group)
      animatedLights.delete(effect)
      effect.dispose()
    }
    disposeFigure(m)
  }
  if (resized) {
    const r = d.extent
    key.position.fromArray(times[liveScene.look.time].pos).multiplyScalar(r / 10)
    Object.assign(key.shadow.camera, { left: -r - 1, right: r + 1, top: r + 1, bottom: -r - 1, far: r * 4 })
    key.shadow.camera.updateProjectionMatrix()
  }
  if (shadows) renderer.shadowMap.needsUpdate = true
  if (redrawGround) ground(d, quick)
  else restoreSnow()
  if (!appearance) currents(d, quick, bridges)
}

export { instances, bridges }
