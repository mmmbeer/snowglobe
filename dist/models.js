import * as T from './vendor/three.module.min.js'
import { costume, headwear, bag, carrying } from './costumes.js'
import { disposeCasting, cache, repaint, instance, batch, white, casting, cube, round, bead, sphere, cylinder, Y, amber, shine, PI, sin, cos, light, red, gold, cream, fir, dark, wood, glossy, paneHalo, bulbs } from './casting.js'
import { house } from './house.js'
import { houseParts } from './house-parts.js'
import { porcelain, glass } from './porcelain.js'
import { scenery } from './scenery.js'
import { variantOf, building } from './catalog.js'
import { windowHalos } from './interiors.js'

export * from './catalog.js'
export { PI, sin, cos, abs, sqrt, hypot, canvas, texture, glowMap, paneHalo, repaint, setGlow, palette, setClockTime } from './casting.js'
const temporary = new WeakSet()
export function releaseThumbnail(group) {
  if (temporary.delete(group)) disposeCasting(group)
}
export function model(id, off = false, paint = {}, variant = 0, thumbnail = false) {
  const style = variantOf({ id, variant })
  let key = id + ':' + style + (off ? '_off' : '') + JSON.stringify(paint)
  if (cache.has(key)) {
    const template = cache.get(key)
    repaint(template, id, paint)
    return instance(template)
  }
  const slots = { wall: 'wall', roof: 'roof', trim: 'trim', accent: 'accent' }
  let body = batch()
  const group = new T.Group(),
    panes = batch(),
    halos = [],
    ceramic = building(id),
    lit = batch(),
    transform = new T.Matrix4()
  let frame = new T.Matrix4()
  function nested(x, y, z, angle, s, fn) {
    const old = frame
    frame = old.clone().multiply(
      new T.Matrix4()
        .makeRotationY(angle)
        .scale(new T.Vector3(s, s, s))
        .setPosition(x, y, z),
    )
    fn()
    frame = old
  }
  function shape(geo, c, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0) {
    let q = rz instanceof T.Quaternion ? rz : new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, 'YXZ'))
    transform.compose(new T.Vector3(x, y, z), q, new T.Vector3(w, h, d)).premultiply(frame)
    if (c === -4 && !off) panes.add(geo, transform, white, 2, halos.length - 1)
    else if (c < 0 && !off) lit.add(geo, transform, c === -1 ? 0xffdf85 : c === -2 ? 0xfffbd0 : 0xffa62d)
    else body.add(geo, transform, c < 0 ? 0x384760 : c, geo === casting ? 1 : ceramic ? 0 : -1)
  }
  function box(c, x, y, z, w, h, d, rz, rx, ry) {
    shape(cube, c, x, y, z, w, h, d, rz, rx, ry)
  }
  function soft(c, x, y, z, w, h, d, rz, rx, ry) {
    shape(round, c, x, y, z, w, h, d, rz, rx, ry)
  }
  function ball(c, x, y, z, w, h = w, d = w) {
    shape(w < 0.12 ? bead : sphere, c, x, y, z, w, h, d)
  }
  function tube(c, x, y, z, r, h, top = 1, n = 14, rz = 0, rx = 0, ry = 0) {
    shape(cylinder(top, n), c, x, y, z, r, h, r, rz, rx, ry)
  }
  function line(c, x, y, z, X, H, Z, r) {
    let v = new T.Vector3(X - x, H - y, Z - z),
      len = v.length()
    tube(
      c,
      (x + X) / 2,
      (y + H) / 2,
      (z + Z) / 2,
      r,
      len,
      1,
      8,
      new T.Quaternion().setFromUnitVectors(Y, v.normalize()),
    )
  }
  // Register the opening just before its glass. An arch and its rectangular
  // pane share one source, even inside a rotated or scaled bay.
  function windowGlow(x, y, z, size, width) {
    if (off) return
    const scale = frame.getMaxScaleOnAxis()
    halos.push({
      center: new T.Vector3(x, y, z).applyMatrix4(frame),
      outward: new T.Vector3(0, 0, 1).transformDirection(frame),
      size: size * scale, width: width * scale,
    })
  }
  function glow(x, y, z, size) {
    if (off) return
    let sp = new T.Sprite(ceramic ? amber : shine)
    sp.position.set(x, y, z).applyMatrix4(frame)
    sp.scale.setScalar(size * frame.getMaxScaleOnAxis())
    group.add(sp)
  }
  function star(y, r) {
    let path = new T.Shape()
    for (let i = 0; i < 10; i++) {
      let a = (PI * i) / 5,
        l = i % 2 ? r * 0.48 : r
      path[i ? 'lineTo' : 'moveTo'](sin(a) * l, cos(a) * l)
    }
    path.closePath()
    const geo = new T.ExtrudeGeometry(path, {
      depth: 0.085,
      bevelSegments: 2,
      bevelSize: 0.025,
      bevelThickness: 0.025,
    })
    shape(geo, light, 0, y, -0.04, 1, 1, 1)
    glow(0, y, 0.14, r * 5)
    glow(0, y, -0.14, r * 5)
  }
  function gifts(x, z) {
    for (let [a, b, s, c] of [
      [0, 0, 0.37, red],
      [0.35, 0.08, 0.27, 0x168369],
      [-0.27, 0.19, 0.22, gold],
    ]) {
      soft(c, x + a, s * 0.5, z + b, s, s, s)
      box(cream, x + a, s * 0.51, z + b, 0.055, s + 0.012, s + 0.01)
      box(gold, x + a, s * 0.51, z + b, s + 0.01, s + 0.012, 0.053)
      ball(gold, x + a, s + 0.026, z + b, 0.076, 0.042, 0.043)
    }
  }
  function wreath(x, y, z, r) {
    shape(new T.TorusGeometry(r, 0.048, 6, 14), fir, x, y, z, 1, 1, 1)
    ball(red, x, y + r, z + 0.04, 0.096, 0.059, 0.044)
    for (let i = 0; i < 5; i++)
      ball(i % 2 ? red : gold, x + sin(i * 1.25) * r, y + cos(i * 1.25) * r, z + 0.045, 0.029)
  }
  // Each glazed part follows a single bone. Keep the whole figure in one draw.
  function person(coat, cap, style, role) {
    const shapes = { tube, ball, box, soft, line }
    const face = role?.face ?? (style === 2 ? 0xab6445 : 0xffbd91),
      placement = frame,
      original = body
    body = batch()
    const bones = []
    function joint(parent, name, x, y, z, build) {
      const b = new T.Bone()
      b.name = name
      b.position.set(x, y, z)
      parent?.add(b)
      b.updateWorldMatrix(true, false)
      bones.push(b)
      body.joint = bones.length - 1
      frame = b.matrixWorld.clone()
      build?.()
      return b
    }
    let hips = joint(null, 'hips', 0, 0.302, 0, () => ball(dark, 0, -0.012, 0, 0.123, 0.067, 0.09))
    let chest = joint(hips, 'chest', 0, 0.016, 0, () => {
      tube(coat, 0, 0.069, 0, 0.162, 0.257, 0.71)
      ball(coat, 0, 0.148, 0, 0.146, 0.086, 0.137)
      tube(cap, 0, 0.192, 0, 0.148, 0.071)
      if (!role || role.prop === 'patch') soft(cap, 0.065, 0.102, 0.122, 0.068, 0.16, 0.043)
      if (role) costume(role, shapes)
      else for (let j of [0, 0.065, 0.13]) ball(gold, -0.014, j, 0.147 - j * 0.21, 0.016)
      if (style === 0) {
        for (let s of [-1, 1]) {
          soft(0x63212d, s * 0.064, 0.069, 0.209, 0.134, 0.144, 0.022, 0, -0.27, s * 0.2)
          box(cream, s * 0.064, 0.078, 0.199, 0.122, 0.143, 0.016, 0, -0.27, s * 0.2)
        }
      }
    })
    joint(chest, 'head', 0, 0.215, 0, () => {
      ball(face, 0, 0.077, 0, 0.139)
      if (role) headwear(role, shapes)
      else {
        ball(coat, 0, 0.177, 0, 0.155, 0.135, 0.155)
        tube(cap, 0, 0.155, 0, 0.157, 0.058)
        ball(white, 0, 0.322, 0, 0.057)
      }
      for (let s of [-1, 1]) {
        ball(dark, s * 0.058, 0.08, 0.126, 0.016)
        ball(0xf28267, s * 0.086, 0.045, 0.104, 0.024, 0.016, 0.012)
      }
      if (style === 3) ball(white, 0, -0.023, 0.11, 0.132, 0.108, 0.068)
    })
    for (let s of [1, -1]) {
      let leg = joint(hips, 'leg' + s, s * 0.071, 0, 0, () => {
        tube(dark, 0, -0.067, 0, 0.046, 0.137, 1.1)
      })
      let knee = joint(leg, 'knee' + s, 0, -0.132, 0, () => {
        ball(dark, 0, 0, 0, 0.047)
        tube(dark, 0, -0.059, 0, 0.042, 0.119, 1.07)
        tube(wood, 0, -0.092, 0, 0.054, 0.057)
      })
      joint(knee, 'foot' + s, 0, -0.122, 0, () => {
        soft(wood, 0, -0.003, 0.022, 0.103, 0.083, 0.161)
        soft(dark, 0, -0.038, 0.023, 0.104, 0.02, 0.166)
      })
      let arm = joint(chest, 'arm' + s, s * 0.134, 0.145, 0, () => {
        ball(coat, 0, 0, 0, 0.057)
        tube(coat, 0, -0.057, 0, 0.054, 0.116, 1.06)
      })
      let elbow = joint(arm, 'elbow' + s, 0, -0.115, 0, () => {
        ball(coat, 0, 0, 0, 0.055)
        tube(coat, 0, -0.045, 0, 0.052, 0.095)
        tube(cap, 0, -0.088, 0, 0.055, 0.034)
      })
      joint(elbow, 'hand' + s, 0, -0.119, 0, () => {
        ball(wood, 0, 0, 0, 0.052, 0.059, 0.055)
        if (s === 1 && (role?.prop === 'medical' || role?.prop === 'case')) bag(role.prop, shapes)
      })
    }
    let mesh = body.finish(group, glossy, bones)
    mesh.userData.handsForward = style === 0 || carrying(role)
    mesh.applyMatrix4(placement)
    frame = placement
    body = original
  }
  const { window, gable, sign, door, clock, spire } = houseParts({ soft, box, windowGlow, tube, line, shape, ball, group, slots, off, nested, wreath, getFrame: () => frame })
  if (building(id)) house(+id.slice(1), { slots, id, shape, nested, box, soft, ball, tube, line, window, gable, wreath, clock, glow, sign, door, spire, windowGlow, group, star, gifts })
  else scenery({ id, style, tube, shape, ball, glow, star, gifts, soft, line, nested, box, wreath, sign, person })
  const solid = body.finish(group, ceramic ? porcelain : glossy)
  if (id === 'drift') solid.castShadow = false
  panes.finish(group, glass)
  if (halos.length) group.add(windowHalos(halos, paneHalo))
  const emitter = lit.finish(group, bulbs)
  if (emitter) emitter.userData.emitter = true
  repaint(group, id, paint)
  if (thumbnail) {
    const copy = instance(group)
    temporary.add(copy)
    return copy
  }
  if (cache.size >= 160) {
    const first = cache.keys().next().value
    disposeCasting(cache.get(first))
    cache.delete(first)
  }
  cache.set(key, group)
  return instance(group)
}
