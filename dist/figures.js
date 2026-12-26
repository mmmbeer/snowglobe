import { walk, idle } from './motion.js'
import { dist, pt, radius } from './village.js'

// Joint rotations are in milliradians, sampled from Mixamo clips.
// Reconstruct local angles for the porcelain bind pose. The coat, scarf,
// book and mittens are solid pieces so they must never stretch.
function bind(mesh) {
  const bone = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b]))
  return { mesh, bone, pose: new Float32Array(24) }
}
function sample(v, clip, cycle, weight=1, loop=true) {
  const keys = clip.frames
  const f = loop ? (cycle % 1)*keys.length : cycle*(keys.length-1)
  const j = Math.floor(f), a = keys[j], b = keys[(j+1)%keys.length]
  for (let k=0;k<v.length;k++) {
    const value = k<a.length ? (a[k]+(b[k]-a[k])*(f-j))*.001 : 0
    v[k] += (value-v[k])*weight
  }
}
function pose({ mesh, bone, pose: v }, clip, cycle, ice, rest, trip) {
  sample(v,clip,cycle)
  if (trip?.blend) sample(v,trip.clip,trip.cycle,trip.blend)
  if (trip?.gesture) {
    const duration = trip.gesture.duration
    const t = trip.elapsed-trip.offset
    const weight = Math.min(1,t/.34,(duration-t)/.35,trip.delay/.35)
    if (weight>0) sample(v,trip.gesture,t/duration,weight,false)
  }
  const swing = ice ? Math.sin(cycle * Math.PI * 2) : 0
  bone.hips.position.x = v[0] * 0.26 + swing * 0.031
  bone.hips.rotation.y = v[1]
  bone.chest.rotation.set(v[3] + 0.07 + (ice ? 0.23 : 0), v[2] - v[1], v[4] - swing * 0.13)
  bone.head.rotation.set(v[5] - 0.34 - v[3] * 0.4 - (ice ? 0.18 : 0), v[20]-v[2] * 0.58, v[21]-v[4] * 0.6)
  let floor = 0
  for (let side of [1, -1]) {
    const k = side === 1 ? 6 : 13
    let hip = v[k],
      knee = v[k + 1],
      foot = 0.38 * v[k + 2],
      lateral = v[k + 3]
    if (ice) {
      const push = Math.max(0, -side * swing)
      hip = hip * 0.32 + 0.32 * push - 0.18
      knee = 0.3 + push * 0.32
      lateral = side * (0.04 + push * 0.63)
      foot = push * 0.25
    }
    if (rest) {
      hip *= 1 - rest
      knee *= 1 - rest
      foot *= 1 - rest
      lateral *= 1 - rest
    }
    bone['leg' + side].rotation.set(hip, 0, lateral)
    bone['knee' + side].rotation.x = knee
    bone['foot' + side].rotation.set(foot - hip - knee, -v[1], -lateral)
    const arm = bone['arm' + side],
      elbow = bone['elbow' + side]
    if (mesh.userData.handsForward) {
      arm.rotation.set(-0.65, 0, 0.19 * side)
      elbow.rotation.set(-1.15, 0, -0.34 * side)
    } else {
      arm.rotation.set(
        v[k + 4] * (1 - rest),
        0,
        side * (ice ? 1.07 + 0.18 * side * swing : 0.18) + v[k + 6] * 0.73,
      )
      elbow.rotation.set(v[k + 5] - 0.13, 0, v[side===1 ? 22 : 23])
    }
    // Support the pose on the lower boot, including toe and heel roll.
    floor = Math.max(
      floor,
      0.132 * Math.cos(hip) * Math.cos(lateral) +
        0.122 * Math.cos(hip + knee) * Math.cos(lateral) +
        0.048 * Math.cos(foot) +
        Math.max(0.106 * Math.sin(foot), -0.06 * Math.sin(foot)),
    )
  }
  bone.hips.position.y = floor
}
export function actor(m, i, w = {}) {
  let lengths = [0],
    length = 0
  if (w.route)
    for (let j = 1; j < w.route.length; j++) {
      length += dist(w.route[j], w.route[j - 1])
      lengths.push(length)
    }
  return { ...w, i, m, length, lengths, rigs: m.children.filter((o) => o.isSkinnedMesh).map(bind) }
}
export function disposeFigure(m) {
  for (const part of m.children) part.skeleton?.dispose()
}
function at(w, s) {
  const { lengths, route } = w
  s = Math.max(0, Math.min(s, w.length))
  let lo = 0,
    hi = route.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (lengths[mid] < s) lo = mid
    else hi = mid
  }
  let a = route[lo],
    b = route[hi],
    t = (s - lengths[lo]) / (lengths[hi] - lengths[lo] || 1)
  return { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) }
}
export function deckHeight(p,bridges) {
  let y = 0
  for (const o of bridges) {
    const dx = p.x - o.x,
      dz = p.z - o.z,
      x = dx * Math.cos(o.a) - dz * Math.sin(o.a),
      z = dz * Math.cos(o.a) + dx * Math.sin(o.a)
    if (Math.abs(z) < 0.55 * o.s) y = Math.max(y, 0.45 * o.s - (0.21 * x * x) / o.s)
  }
  return y
}
function place(m,p,bridges) {
  m.position.set(p.x, deckHeight(p,bridges) + 0.004, p.z)
}
export function animate(w, time, bridges, trip) {
  const { m, i, ice, length, phase, rigs } = w
  let t = time + i * 1.817,
    cycle,
    rest = 0
  if (trip) {
    place(m,trip,bridges)
    m.rotation.y=trip.a
    for (const rig of rigs) pose(rig,idle,t/idle.duration,false,0,trip)
    return
  }
  if (ice) {
    let b = t * 0.46 + (phase * 2 * Math.PI) / 3,
      r = radius(ice) * (0.39 + 0.101 * phase)
    let p = pt(ice, Math.cos(b) * r, Math.sin(b) * r * 0.83)
    m.position.set(p.x, 0.004, p.z)
    m.rotation.y = ice.a + Math.atan2(-Math.sin(b), 0.83 * Math.cos(b))
    cycle = t / 2.15
  } else if (length) {
    const stride = 0.54 * m.scale.x * rigs[0].mesh.scale.x,
      speed = stride / walk.duration
    const duration = length / speed,
      half = duration + 0.64,
      back = t % (2 * half) >= half
    const leg = t % half,
      s = Math.min(length, leg * speed),
      d = back ? length - s : s
    const p = at(w, d),
      start = at(w, d - 0.17),
      end = at(w, d + 0.17)
    const turn = Math.max(0, (leg - duration) / 0.64)
    rest = Math.max(0, 1 - Math.min(s, length - s) / 0.14)
    m.rotation.y =
      Math.atan2(end.x - start.x, end.z - start.z) + Math.PI * ((back ? 1 : 0) + turn * turn * (3 - 2 * turn))
    place(m,p,bridges)
    cycle = s / stride
  } else {
    rigs.forEach((r, j) => pose(r, idle, (t + 2.53 * j) / idle.duration, false, 0))
    return
  }
  for (let rig of rigs) pose(rig, walk, cycle, !!ice, rest)
}
