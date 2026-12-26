import * as T from './vendor/three.module.min.js'
import { glass } from './porcelain.js'

export const lightNames = {
  candle: 'Candlelight',
  fire: 'Fireplace',
  steady: 'Steady light',
  off: 'Off',
}

export { defaultLight } from './catalog.js'

export function lightType(piece, item) {
  if (piece.off) return 'off'
  return ['fire', 'candle', 'steady'].includes(piece.lighting) ? piece.lighting : item.lighting
}

// Keep each light's rhythm through edits, camera changes and save/reload.
function phaseOf(key) {
  let h = 0
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  // Mix adjacent window numbers before choosing their phase and speed.
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296 * 997
}

function rhythm(key) {
  const phase = phaseOf(key)
  return { phase, speed: .9 + .2 * (phase % 1) }
}

// Smooth, overlapping variations. The hearth swells slowly while a candle
// has a smaller, quicker flutter. Time is in seconds, independent of frame rate.
export function fluctuation(t, fire) {
  const { sin } = Math
  const drift = sin(1.73*t + .68*sin(.83*t))
  const flutter = sin(7.13*t + 1.3*sin(2.39*t))
  const ripple = sin(13.71*t + .7*sin(4.19*t))
  return fire ? .077*drift + .041*flutter + .018*ripple
              : .021*drift + .038*flutter + .022*ripple
}

// All the window halos on one casting share a single draw. Each quad
// faces the camera but remains depth-tested against the cached village.
export function windowHalos(centers, material) {
  if (!centers.length) return
  const geo = new T.BufferGeometry()
  const positions = [], sizes = [], uv = [], indices = []
  for (const { center: p, size } of centers) {
    const i = sizes.length
    for (let j = 0; j < 4; j++) {
      positions.push(p.x, p.y, p.z)
      sizes.push(size)
      uv.push(j % 2, j >> 1)
    }
    indices.push(i, i+1, i+2, i+2, i+1, i+3)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.userData.windows = centers
  geo.setAttribute('windowId', new T.Float32BufferAttribute(sizes.map((_, i) => i >> 2), 1))
  geo.setAttribute('sizeOnWall', new T.Float32BufferAttribute(sizes, 1))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeBoundingSphere()
  geo.boundingSphere.radius += Math.max(...sizes) * .71
  return new T.Mesh(geo, material)
}

export function haloMaterial(map) {
  const mat = new T.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  })
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'attribute float sizeOnWall;\n' + shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.);
       mvPosition.xy += (uv - .5) * sizeOnWall * length(modelMatrix[0].xyz);
       gl_Position = projectionMatrix * mvPosition;`,
    )
  }
  return mat
}

// The same buffer drives the pane, halo and snow. No per-frame geometry
// changes or separate draw calls for individual windows.
const sourceVertex = `
  attribute float windowId;
  uniform float flicker[WINDOW_COUNT];
  varying float pulse;
`
const readSource = 'pulse = flicker[int(windowId)];'

function modulated(base, values, halo) {
  const mat = base.clone()
  mat.defines = { ...mat.defines, WINDOW_COUNT: values.length }
  mat.customProgramCacheKey = () => halo ? 'window-halos' : 'window-panes'
  mat.onBeforeCompile = shader => {
    base.onBeforeCompile(shader)
    shader.uniforms.flicker = { value: values }
    shader.vertexShader = sourceVertex + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n' + readSource,
    )
    const adjust = halo ? 'diffuseColor.a *= 1. + 1.6 * pulse;'
      : 'outgoingLight *= 1. + vec3(1.,1.55,2.) * pulse;'
    shader.fragmentShader = 'varying float pulse;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', adjust + '\n#include <opaque_fragment>',
    )
  }
  return mat
}

// One ground-facing patch per opening. Height spreads the light over a
// larger area, while the width of the glass controls its reach sideways.
function snowLight(windows, values, tint) {
  const geo = new T.BufferGeometry()
  const positions = [], uv = [], spill = [], ids = [], indices = []
  for (const [id, { center, outward, width, size }] of windows.entries()) {
    const height = center.y
    const length = 1.32 + .58 * height
    const halfWidth = .31 + .64 * width + .115 * height
    const intensity = Math.min(1.12, size / 1.22) / (1 + 1.48 * Math.max(0, height - .7) ** 2)
    const start = ids.length
    for (let j = 0; j < 4; j++) {
      const u = j % 2, v = j >> 1
      const side = (2*u - 1) * halfWidth, distance = v * length - .1
      positions.push(center.x + outward.x*distance + outward.z*side, .009,
                     center.z + outward.z*distance - outward.x*side)
      uv.push(u, v)
      spill.push(intensity)
      ids.push(id)
    }
    indices.push(start, start+2, start+1, start+2, start+3, start+1)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('windowId', new T.Float32BufferAttribute(ids, 1))
  geo.setAttribute('spill', new T.Float32BufferAttribute(spill, 1))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  return new T.Mesh(geo, snowMaterial(values, tint))
}

function snowMaterial(values, tint, radial = false) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    // Mix in warm light while retaining the shadows and grain of the snow.
    blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
    defines: { WINDOW_COUNT: values.length, RADIAL_POOL: radial },
    uniforms: {
      flicker: { value: values }, tint: { value: tint },
      strength: { value: 1 }, radius: { value: 10 },
    },
    vertexShader: sourceVertex + `
      #ifndef RADIAL_POOL
        attribute float spill;
      #endif
      varying float intensity;
      varying vec2 ground, patchUV;
      void main() {
        #ifdef RADIAL_POOL
          pulse = flicker[0];
          intensity = 1.;
        #else
          ${readSource}
          intensity = spill;
        #endif
        patchUV = uv;
        vec4 world = modelMatrix * vec4(position, 1.);
        ground = world.xz;
        world.y = .009;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float strength, radius;
      varying float pulse, intensity;
      varying vec2 ground, patchUV;
      void main() {
        float rim = 1. - smoothstep(radius - .09, radius, length(ground));
        #ifdef RADIAL_POOL
          vec2 offset = 2. * patchUV - 1.;
          float falloff = max(0., 1. - dot(offset, offset));
          float pool = falloff * falloff * falloff;
        #else
          float v = patchUV.y;
          float across = abs(2. * patchUV.x - 1.) / (.67 + .33*v);
          float along = (v - .32) / .68;
          float soft = 1. - smoothstep(.04, 1., across*across + along*along);
          float pool = smoothstep(0., .2, v) * soft * (1. - .46*v);
        #endif
        float light = rim * pool * intensity * strength * (1. + 2.35*pulse);
        gl_FragColor = vec4(mix(tint, vec3(1.,.82,.36), .27), 1.);
        #include <colorspace_fragment>
        gl_FragColor *= light;
        gl_FragColor.a *= .67;
      }`,
  })
}

export function interior(model, key, type, halo) {
  const group = new T.Group()
  const glassMesh = model.children.find(part => part.material === glass)
  const halos = model.children.find(part => part.material === halo)
  const windows = halos.geometry.userData.windows
  // Bucket sizes for shader reuse across the entire collection.
  const values = new Float32Array(2 ** Math.ceil(Math.log2(Math.max(16, windows.length))))
  const rhythms = windows.map((_, i) => rhythm(key + '/' + i))
  const panes = glassMesh.material = modulated(glass, values, false)
  const glow = halos.material = modulated(halo, values, true)
  const snow = snowLight(windows, values, glow.color)
  const uniforms = snow.material.uniforms
  group.add(glassMesh, halos, snow)
  const fire = type === 'fire', steady = type === 'steady'
  if (!steady) panes.color.setRGB(.96, fire ? .68 : .91, fire ? .49 : .85)
  return {
    group, emitter: glassMesh,
    update(seconds, reduced, strength, radius = 10) {
      group.visible = model.visible
      if (!group.visible) return
      const amount = reduced || steady ? 0 : Math.min(1, strength)
      for (let i = 0; i < rhythms.length; i++) {
        const { phase, speed } = rhythms[i]
        values[i] = amount ? fluctuation(seconds * speed + phase, fire) * amount : 0
      }
      glow.color.copy(halo.color)
      if (fire) glow.color.g *= .72
      glow.opacity = halo.opacity * (steady ? 1 : .91)
      uniforms.strength.value = .37 * strength ** 1.5
      uniforms.radius.value = radius
    },
    dispose() {
      panes.dispose()
      glow.dispose()
      snow.geometry.dispose()
      snow.material.dispose()
    },
  }
}

// Radii are in model units, so the pool follows the decoration's scale.
const fixtures = {
  lamp:    { radius: 1.54, power: .39, flutter: .74, rate: .8 },
  lantern: { radius: .93, power: .40, flutter: 1, rate: 1 },
  fire:    { radius: 1.68, power: .52, flutter: 1, rate: 1.28 },
}
export const isOutdoorLight = id => Object.hasOwn(fixtures, id)
const poolPlane = new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)

export function outdoorLight(model, key, id) {
  const profile = fixtures[id]
  const fire = id === 'fire'
  const { phase, speed } = rhythm(id + '/' + key)
  const group = new T.Group()
  // Only move the luminous parts into the animation layer. The post,
  // lantern frame and fire pit stones stay in the cached shadow pass.
  const emitter = model.children.find(part => part.userData.emitter)
  const sprites = model.children.filter(part => part.isSprite)
  const source = sprites[0].material
  const glow = source.clone()
  const bulb = emitter.material = emitter.material.clone()
  for (const sprite of sprites) sprite.material = glow
  const values = new Float32Array(1)
  const snow = new T.Mesh(poolPlane, snowMaterial(values, glow.color, true))
  snow.scale.setScalar(profile.radius)
  const uniforms = snow.material.uniforms
  group.add(emitter, ...sprites, snow)
  return {
    group, emitter,
    update(seconds, reduced, strength, radius = 10) {
      group.visible = model.visible
      if (!group.visible) return
      const t = seconds * speed * profile.rate + phase
      const pulse = reduced ? 0 : fluctuation(t, fire) * profile.flutter * Math.min(1, strength)
      // A single sample keeps the glass or flame, halo and snow in step.
      values[0] = pulse
      bulb.color.setRGB(.97 + pulse, .89 + 1.6*pulse, .80 + 2*pulse)
      glow.color.copy(source.color)
      if (fire) glow.color.g *= .58
      glow.opacity = source.opacity * (1 + 1.65*pulse)
      uniforms.strength.value = profile.power * strength ** 1.5
      uniforms.radius.value = radius
    },
    dispose() {
      bulb.dispose()
      glow.dispose()
      snow.material.dispose()
    },
  }
}
