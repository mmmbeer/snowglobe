import * as T from './vendor/three.module.min.js'
import { auroraLayer } from './aurora.js'
import { building, hypot, sin, cos, abs } from './models.js'
import { cam, refresh, auroraCanvas, liveScene, view, skyLayer, renderer, backdrop, fx, reducedMotion } from './render-stage.js'
import { drawSky } from './atmosphere.js'
import { radius } from './village.js'
import { terrain } from './terrain.js'

let yaw = 0,
  tilt = 0.319,
  zoom = 1,
  cx = 0,
  cz = 0,
  unit = 0,
  mid = 0
let W, H
// A recent village expansion may still be zooming out. Freeze that
// animation while a stroke is projected from the screen onto the snow.
let framingHeld = false
export function holdFraming(held) {
  framingHeld = held
}
let step = 0,
  desired = 0
export function fitGrowth(state, initial = false) {
  let count = 0, reach = 0
  for (const o of state.pieces) {
    if (!building(o.id)) continue
    count++
    reach = Math.max(reach, hypot(o.x, o.z) + radius(o))
  }
  desired = Math.max(
    Math.min(4, Math.floor(count / 3)),
    reach > 8.6 ? 3 : reach > 7.5 ? 2 : reach > 5.2 ? 1 : 0,
    Math.min(2, terrain.restingRim - 10) + Math.log(terrain.restingRim / 10) / Math.log(1.135),
  )
  const x = T.MathUtils.clamp(cx, -terrain.restingRim, terrain.restingRim)
  const z = T.MathUtils.clamp(cz, -terrain.restingRim, terrain.restingRim)
  if (cx !== x || cz !== z) { cx = x; cz = z; camera() }
  if (initial) {
    step = desired
    measureCamera()
    camera()
  }
}
// The closer phone view is for portrait. In landscape it clips the rooflines.
function closeView() {
  return W < 680 && W <= H
}
function autoZoom() {
  return (closeView() ? 1.65 : 1.01) * 1.135 ** (2 - step)
}
let cameraChanged
export function onCamera(fn) {
  cameraChanged = fn
}
function ringSize(o) {
  return building(o.id) ? Math.max(radius(o) * 1.27, 48 / unit) : Math.max(radius(o) + 0.12, 0.37, 24 / unit)
}
export function handleAnchor(o) {
  // The orthographic projection of a horizontal circle has a depth
  // proportional to sin(tilt). Use the same center as the placement ring.
  const c = new T.Vector3(o.x, 0.061, o.z).project(cam)
  return {
    x: (1 + c.x) * W / 2,
    y: (1 - c.y) * H / 2,
    radius: ringSize(o) * unit + 22,
    depthScale: sin(tilt),
    heading: o.a - yaw,
  }
}
const toolbar = document.querySelector('#toolset')
const dock = document.querySelector('#dock')
let avail
function measureCamera() {
  avail = (toolbar.getBoundingClientRect().top || dock.getBoundingClientRect().top) - 13
}
function camera() {
  refresh.dirty = true
  const narrow = closeView()
  // Leave the shelf and the phone tool row clear at the starting zoom.
  const heightLimit = (avail - 47) / (10.87 * (narrow ? 1.65 : 1))
  let base = Math.min((W - (W > 700 ? 119 : 15)) / 20.5, heightLimit)
  let elevated = Math.max(0, (sin(tilt) - 0.314) / 0.686)
  unit = (Math.max(4, base) * zoom * autoZoom()) / (1 + 0.845 * elevated)
  mid = avail * 0.5 + base * 1.49 * (1 - elevated) + 16
  if (W < 680 && avail > W * 1.06) mid = avail * 0.5 + base * 1.4 + 21
  Object.assign(cam, { left: -W / 2 / unit, right: W / 2 / unit, top: mid / unit, bottom: (mid - H) / unit })
  cam.position.set(cx + sin(yaw) * cos(tilt) * 37, sin(tilt) * 37, cz + cos(yaw) * cos(tilt) * 37)
  cam.lookAt(cx, 0, cz)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  cameraChanged?.()
}
let aurora, skyTime = 0
function refreshSky() {
  auroraCanvas.hidden = liveScene.look.sky !== 'Aurora'
  aurora = auroraCanvas.hidden ? null : auroraLayer(auroraCanvas, view.width, view.height, liveScene.look.time)
  drawSky(skyLayer, liveScene.look, aurora?.terrain)
  aurora?.draw(skyTime)
}
export function resize() {
  const ratio = Math.min(devicePixelRatio, 1.8)
  measureCamera()
  if (W === innerWidth && H === innerHeight && ratio === renderer.getPixelRatio()) return camera()
  W = innerWidth
  H = innerHeight
  renderer.setDrawingBufferSize(W, H, ratio)
  backdrop.setSize(view.width, view.height)
  skyLayer.canvas.width = view.width
  skyLayer.canvas.height = view.height
  if (liveScene.look) refreshSky()
  fx.width = W
  fx.height = H
  camera()
}
export function cameraView() {
  return { yaw, tilt, zoom, cx, cz }
}
export function restoreView(view) {
  if (!view || ![view.yaw, view.tilt, view.zoom, view.cx, view.cz].every(Number.isFinite)
    || view.tilt < 0.18 || view.tilt > 1.48 || view.zoom <= 0 || view.zoom > 7) return home()
  ;({ yaw, tilt, zoom, cx, cz } = view)
  camera()
}
export function home(close = false) {
  yaw = cx = cz = 0
  tilt = 0.319
  zoom = close === true ? 1 : ((closeView() ? 0.57 : 0.95) * 1.135 ** (desired - 2) * 10) / terrain.restingRim
  camera()
}
export function orbit(dx, dy) {
  yaw -= dx * 0.008
  tilt = T.MathUtils.clamp(tilt + dy * 0.006, 0.18, 1.48)
  camera()
}
export function pan(dx, dy) {
  cx = T.MathUtils.clamp(cx - (dx * cos(yaw) + (dy * sin(yaw)) / sin(tilt)) / unit, -liveScene.data.extent, liveScene.data.extent)
  cz = T.MathUtils.clamp(cz + (dx * sin(yaw) - (dy * cos(yaw)) / sin(tilt)) / unit, -liveScene.data.extent, liveScene.data.extent)
  camera()
}
export function scale(f, x = W / 2, y = mid, followedByPan = false) {
  const next = T.MathUtils.clamp(zoom * f, 0.43, 7)
  if (next === zoom) return
  // On an orthographic camera the offset from the center scales as 1 / zoom.
  // Keep the world point under the fingers fixed in a single projection.
  const anchor = project(x, y)
  const ratio = zoom / next
  cx = T.MathUtils.clamp(anchor.x + (cx - anchor.x) * ratio, -liveScene.data.extent, liveScene.data.extent)
  cz = T.MathUtils.clamp(anchor.z + (cz - anchor.z) * ratio, -liveScene.data.extent, liveScene.data.extent)
  zoom = next
  if (followedByPan) unit /= ratio
  else camera()
}
const ray = new T.Raycaster(),
  plane = new T.Plane(new T.Vector3(0, 1, 0), 0)
export function project(x, y) {
  ray.setFromCamera(new T.Vector2((x * 2) / W - 1, 1 - (y * 2) / H), cam)
  let p = ray.ray.intersectPlane(plane, new T.Vector3()) || new T.Vector3(100, 0, 100)
  return { x: p.x, z: p.z }
}
function advanceView(elapsed) {
  if (!framingHeld && step !== desired) {
    const diff = (step - desired) * Math.exp(-(elapsed) / 190)
    step = reducedMotion.matches || abs(diff) < .003 ? desired : desired + diff
    camera()
  }
  if (aurora && !reducedMotion.matches) {
    // Don't jump ahead when returning from a background tab.
    skyTime += Math.min(150, elapsed)
    aurora.draw(skyTime)
  }
}

export { ray, W, H, ringSize, unit, aurora, zoom, skyTime, refreshSky, advanceView }
