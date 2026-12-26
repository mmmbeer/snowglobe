import * as T from './vendor/three.module.min.js'
import { RoundedBoxGeometry } from './vendor/round.js'
import { building, plans } from './catalog.js'
import { haloMaterial } from './interiors.js'
import { porcelain, glass } from './porcelain.js'
import { scheme, pigment, classic, facade } from './colors.js'

export const PI = Math.PI,
  { sin, cos, abs, sqrt, hypot } = Math
const white = 0xf7fbff,
  cream = 0xffedc6,
  gold = 0xe7a538,
  red = 0xc52a2c,
  fir = 0x0b533d,
  dark = 0x213344,
  wood = 0x77412e,
  light = -1
export function canvas(w, h = w) {
  let c = document.createElement('canvas')
  c.width = w
  c.height = h
  return c.getContext('2d')
}
export function texture(ctx) {
  let t = new T.CanvasTexture(ctx.canvas)
  t.colorSpace = T.SRGBColorSpace
  return t
}
const glossy = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x68605a, shininess: 32 })
const bulbs = new T.MeshBasicMaterial({ vertexColors: true })
const g = canvas(128),
  fade = g.createRadialGradient(64, 64, 0, 64, 64, 64)
for (let [s, a] of [
  [0, 1],
  [0.12, 0.76],
  [0.35, 0.34],
  [0.65, 0.1],
  [1, 0],
])
  fade.addColorStop(s, 'rgba(255,255,255,' + a + ')')
g.fillStyle = fade
g.fillRect(0, 0, 128, 128)
export const glowMap = texture(g)
const shine = new T.SpriteMaterial({
  map: glowMap,
  color: 0xff9027,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
  opacity: 0.67,
})
const amber = shine.clone()
amber.color.set(0xff771b)
amber.opacity = 0.86
export const paneHalo = haloMaterial(glowMap)
paneHalo.color.copy(amber.color)
paneHalo.opacity = amber.opacity
const casting = new RoundedBoxGeometry(1, 1, 1, 2, 0.045)
const cache = new Map(),
  geometries = {}
const cube = new T.BoxGeometry(),
  round = new RoundedBoxGeometry(1, 1, 1, 1, 0.105),
  sphere = new T.SphereGeometry(1, 10, 7),
  bead = new T.SphereGeometry(1, 7, 5)
const Y = new T.Vector3(0, 1, 0)
function cylinder(ratio, n) {
  let key = ratio + ',' + n
  return (geometries[key] ??= new T.CylinderGeometry(ratio, 1, 1, n))
}
// Geometry is shared by live pieces and the catalogue. Record one pigment per
// shape, so changing schemes updates only the color buffers, once per casting.
const paintRuns = new WeakMap(), signs = new WeakMap()
export function repaint(group, id, paint) {
  let colors
  for (const mesh of group.children) {
    const geo = mesh.geometry, runs = paintRuns.get(geo)
    const sign = signs.get(mesh.material?.map)
    if ((!runs || runs.scheme === scheme) && (!sign || sign.scheme === scheme)) continue
    if (building(id)) colors ??= palette(id, paint)
    if (sign) {
      sign.draw(colors)
      sign.scheme = scheme
      mesh.material.map.needsUpdate = true
    }
    if (!runs || runs.scheme === scheme) continue
    const attr = geo.attributes.color, tint = new T.Color()
    for (const [start, end, key] of runs) {
      if (typeof key === 'number') tint.setHex(pigment(key))
      else if (key === 'shadow' || key === 'highlight') {
        tint.setHex(colors.wall).multiplyScalar(key === 'shadow' ? .79 : 1.19)
        tint.setHex(tint.getHex())
      } else tint.setHex(colors[key])
      for (let i = start; i < end; i++) attr.setXYZ(i, tint.r, tint.g, tint.b)
    }
    attr.needsUpdate = true
    runs.scheme = scheme
  }
}
export function setGlow(strength) {
  shine.color.set(classic ? 0xff9027 : scheme.glow)
  amber.color.set(classic ? 0xff771b : scheme.glow)
  shine.opacity = .67 * strength
  amber.opacity = .86 * strength
  paneHalo.color.copy(amber.color)
  paneHalo.opacity = amber.opacity
}
function batch() {
  const runs = []
  const positions = [],
    uvs = [],
    windowIds = [],
    kind = [],
    normals = [],
    skin = [],
    weights = [],
    indices = [],
    p = new T.Vector3(),
    normal = new T.Matrix3()
  return {
    add(geo, m, c, surface = 0, windowId) {
      let offset = positions.length / 3,
        a = geo.attributes
      runs.push([offset, offset + a.position.count, c])
      normal.getNormalMatrix(m)
      for (let i = 0; i < a.position.count; i++) {
        p.fromBufferAttribute(a.position, i).applyMatrix4(m)
        if (this.joint !== undefined) {
          skin.push(this.joint, 0, 0, 0)
          weights.push(1, 0, 0, 0)
        }
        positions.push(p.x, p.y, p.z)
        p.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal)
        normals.push(p.x, p.y, p.z)
        if (surface === 2) {
          uvs.push(a.uv.getX(i), a.uv.getY(i))
          windowIds.push(windowId)
        }
        else if (surface >= 0) kind.push(surface)
      }
      if (geo.index) {
        for (let i of geo.index.array) indices.push(i + offset)
      } else for (let i = 0; i < a.position.count; i++) indices.push(i + offset)
    },
    finish(group, material, bones) {
      if (!indices.length) return
      let geo = new T.BufferGeometry()
      for (let [k, v] of Object.entries({ position: positions, normal: normals }))
        geo.setAttribute(k, new T.Float32BufferAttribute(v, 3))
      geo.setAttribute('color', new T.BufferAttribute(new Float32Array(positions.length), 3))
      paintRuns.set(geo, runs)
      if (material === porcelain) geo.setAttribute('surfaceKind', new T.Float32BufferAttribute(kind, 1))
      if (material === glass) {
        geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
        geo.setAttribute('windowId', new T.Float32BufferAttribute(windowIds, 1))
      }
      geo.setIndex(indices)
      const mesh = bones ? new T.SkinnedMesh(geo, material) : new T.Mesh(geo, material)
      if (bones) {
        geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(skin, 4))
        geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
        mesh.add(bones[0])
        mesh.bind(new T.Skeleton(bones))
        mesh.frustumCulled = false
      }
      mesh.castShadow = mesh.receiveShadow = material === glossy || material === porcelain
      group.add(mesh)
      return mesh
    },
  }
}
export function palette(id, paint = {}) {
  const [, wall, roof] = plans[+id.slice(1)]
  return facade({
    wall,
    roof,
    trim: cream,
    accent: [fir, 0x9b2527, 0x793526, 0x992528, 0x25504b, 0x8f2227][+id.slice(1) % 6],
  }, paint)
}
// Each face has its own local axes, including the sides and back of a tower.
// Share the hand shapes across all buildings. Only the rotations change.
const handMaterial = new T.MeshBasicMaterial({ color: 0x172338 })
const hourHand = new T.BoxGeometry(.145, .61, .052).translate(0, .235, 0)
const minuteHand = new T.BoxGeometry(.093, .82, .042).translate(0, .31, .05)
export function setClockTime(group, date) {
  const minutes = date.getMinutes()
  const hours = date.getHours() % 12 + minutes / 60
  for (const face of group.children) {
    if (!face.userData.clockFace) continue
    face.children[0].rotation.z = -hours * PI / 6
    face.children[1].rotation.z = -minutes * PI / 30
  }
}
function instance(template) {
  let copy = template.clone()
  if (copy.userData.hasClock) setClockTime(copy, new Date())
  for (let mesh of copy.children)
    if (mesh.isSkinnedMesh) {
      const source = mesh.skeleton
      const bones = source.bones.map((b) => mesh.getObjectByName(b.name))
      mesh.bind(new T.Skeleton(bones, source.boneInverses), mesh.bindMatrix)
      for (let side of [1, -1]) {
        mesh.getObjectByName('arm' + side).rotation.set(mesh.userData.handsForward ? -0.65 : 0, 0, 0.27 * side)
        mesh
          .getObjectByName('elbow' + side)
          .rotation.set(mesh.userData.handsForward ? -1.15 : -0.38, 0, mesh.userData.handsForward ? -0.31 * side : 0)
      }
    }
  return copy
}
function disposeCasting(group) {
  for (const part of group.children) {
    if (!part.isMesh) continue
    part.geometry.dispose()
    if (signs.has(part.material.map)) {
      part.material.map.dispose()
      part.material.dispose()
    }
  }
}

// Thumbnail-only castings are short-lived. A hit in the village cache
// borrows shared geometry and must never release it on behalf of the shelf.

export { cream, wood, white, gold, red, signs, dark, hourHand, handMaterial, minuteHand, casting, cylinder, light, fir, bead, disposeCasting, cache, instance, batch, cube, round, sphere, Y, amber, shine, glossy, bulbs }
