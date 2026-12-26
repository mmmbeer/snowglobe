import * as T from './vendor/three.module.min.js'
import { isOutdoorLight, outdoorLight, interior } from './interiors.js'
import { setClockTime, paneHalo } from './models.js'
import { times } from './atmosphere.js'

const view = document.querySelector('#view'),
  skyLayer = document.querySelector('#sky').getContext('2d'),
  auroraCanvas = document.querySelector('#aurora'),
  reducedMotion = matchMedia('(prefers-reduced-motion: reduce)'),
  fx = document.querySelector('#snow'),
  air = fx.getContext('2d')
const renderer = new T.WebGLRenderer({
  canvas: view,
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: true,
})
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate = false
const world = new T.Scene(),
  cam = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 100)
function lighting(scene) {
  const sky = new T.HemisphereLight(0xdee9ff, 0xe5c2ca, 1.58)
  const key = new T.DirectionalLight(0xffecd6, 2.16)
  key.position.set(-7, 13, 4)
  let fill = new T.DirectionalLight(0x8fc9ff, 1.66)
  fill.position.set(5, 6, -7)
  scene.add(sky, key, fill)
  return { sky, key, fill }
}
const { key, sky, fill } = lighting(world)
key.castShadow = true
Object.assign(key.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 0.1, far: 38 })
key.shadow.mapSize.set(2048, 2048)
key.shadow.bias = -0.00023
key.shadow.normalBias = 0.026
const animation = new T.Scene()
const movableLights = lighting(animation)
const refresh = { dirty: true, overlayChanged: true, last: 0, cardOpen: false }
const liveScene = { look: null, data: null, walkers: [], smoke: [], pickable: [], life: null }
const selection = { ghost: null, ghostLight: null, dragLine: null, hiddenPiece: null, selectedPerson: null }
const backdrop = new T.WebGLRenderTarget(1, 1, {
  samples: 4,
  depthTexture: new T.DepthTexture(1, 1, T.UnsignedIntType),
})
const blit = new T.Scene()
const quad = new T.Mesh(
  new T.PlaneGeometry(2, 2),
  new T.ShaderMaterial({
    uniforms: { layer: { value: backdrop.texture }, depth: { value: backdrop.depthTexture } },
    vertexShader: `varying vec2 uv0;
 void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader: `varying vec2 uv0;uniform sampler2D layer;uniform sampler2D depth;
 void main(){
 gl_FragDepth=texture2D(depth,uv0).r;
 gl_FragColor=texture2D(layer,uv0);
 #include <colorspace_fragment>
 }`,
  }),
)
quad.frustumCulled = false
blit.add(quad)
const animatedLights = new Set()
const clocks = new Set()
let lastMinute
function syncClocks() {
  const minute = Math.floor(Date.now() / 60000)
  if (minute === lastMinute) return
  lastMinute = minute
  const now = new Date(minute * 60000)
  for (const m of clocks) setClockTime(m, now)
  if (selection.ghost?.userData.hasClock) setClockTime(selection.ghost, now)
  // Buildings are cached in the static scene. Refresh just that layer.
  if (clocks.size) refresh.dirty = true
  if (selection.ghost?.userData.hasClock) refresh.overlayChanged = true
}
function render() {
  const seconds = refresh.last * .001, strength = times[liveScene.look.time].glow
  for (const light of animatedLights) light.update(seconds, reducedMotion.matches, strength, liveScene.data.extent)
  selection.ghostLight?.update(seconds, reducedMotion.matches, strength, liveScene.data.extent)
  if (refresh.dirty) {
    renderer.setRenderTarget(backdrop)
    renderer.render(world, cam)
    renderer.setRenderTarget(null)
    refresh.dirty = false
  }
  renderer.render(blit, cam)
  renderer.autoClear = false
  renderer.render(animation, cam)
  renderer.autoClear = true
}
const stage = new T.Group(),
  board = new T.Group()
world.add(board, stage)
function attachLight(m, o, type) {
  if (o.off) return
  if (isOutdoorLight(o.id)) return outdoorLight(m, o.key, o.id)
  if (type) return interior(m, o.key, type, paneHalo)
}

export { board, refresh, liveScene, reducedMotion, cam, auroraCanvas, view, skyLayer, renderer, backdrop, fx, animation, selection, attachLight, animatedLights, clocks, stage, key, air, lighting, syncClocks, render, world, sky, fill, movableLights }
