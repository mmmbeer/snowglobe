import * as T from './vendor/three.module.min.js'
import { board, refresh, liveScene, reducedMotion } from './render-stage.js'
import { canvas, texture, PI, items, pond, sin, cos, abs } from './models.js'
import { isOutdoorLight } from './interiors.js'
import { lights } from './decor.js'
import { sampleLine, dist, radius, nearby, strokeExtent } from './village.js'
import { scheme, classic, mix } from './colors.js'
import { spaced, paving } from './streets.js'
import { times } from './atmosphere.js'

function disk(y, r, rb, h, color) {
  let o = new T.Mesh(
    new T.CylinderGeometry(r, rb, h, 160),
    new T.MeshPhongMaterial({ color, shininess: 42, specular: 0x7d6240 }),
  )
  o.position.y = y
  o.userData.original = color
  board.add(o)
}
disk(-0.928, 9.93, 9.72, 0.23, 0x40222a)
disk(-0.814, 10.054, 9.96, 0.094, 0xe4ae5d)
disk(-0.609, 9.99, 10.045, 0.35, 0x683127)
disk(-0.47, 10.03, 10.03, 0.045, 0xe4a34d)
disk(-0.351, 10.124, 10.023, 0.194, 0x45232a)
disk(-0.259, 10.125, 10.129, 0.079, 0xf7bf68)
disk(-0.169, 10.08, 10.08, 0.145, 0xd8e5fa)
disk(-0.052, 10, 10.08, 0.099, 0xf2f4ff)
let draftSurface = canvas(768),
  draftMap = texture(draftSurface),
  surface = canvas(1536),
  groundMap = texture(surface)
groundMap.anisotropy = 4
const snow = new T.Mesh(
  new T.CircleGeometry(10, 160),
  new T.MeshPhongMaterial({ map: groundMap, specular: 0x151a25, shininess: 12 }),
)
snow.rotation.x = -PI / 2
snow.receiveShadow = true
board.add(snow)
let seed = 1
function rand() {
  seed = (seed * 16807) % 2147483647
  return seed / 2147483647
}
// The disc moves independently of the painted terrain. Changing the UV
// window keeps streets and shadows fixed without repainting every frame.
const terrain = { rim: 10, restingRim: 10, draftRadius: null }
function setRim(r) {
  terrain.rim = r
  board.scale.set(r / 10, 1, r / 10)
  const map = snow.material.map
  const ratio = r / map.userData.radius
  map.repeat.set(ratio, ratio)
  refresh.dirty = true
}
function ground(data, quick = false) {
  seed = 1938
  const { cream, ink, wood, ice, glow } = scheme
  const roads = classic ? { road: '#957e75', path: '#e4d6c6', stone: '#a39999' } : {
    road: mix(wood, cream, .37), path: mix(cream, wood, .16), stone: mix(ink, cream, .58),
  }
  const shades = {}
  for (const type of ['road', 'stone']) {
    const base = type === 'road' ? [161,138,125] : [151,151,156]
    shades[type] = Array.from({ length: 27 }, (_, i) => classic
      ? 'rgb(' + base.map(n => n + i).join(',') + ')'
      : mix(roads[type], cream, .05 + i / 85))
  }
  const warm = classic ? '#ffdd77' : mix(glow, cream, .5)
  const shadow = classic ? '#28437a' : mix(ink, ice, .23)
  const strength = Math.min(255, Math.round(times[liveScene.look.time].glow * 236)).toString(16).padStart(2,'0')
  let g = quick ? draftSurface : surface,
    R = Math.ceil(Math.max(terrain.rim, terrain.draftRadius ?? terrain.restingRim)),
    K = g.canvas.width / (R * 2)
  g.setTransform(K, 0, 0, K, K * R, K * R)
  g.fillStyle = classic ? '#eff6ff' : mix(ice, '#ffffff', .86)
  g.fillRect(-R, -R, R * 2, R * 2)
  function dot(x, z, r, color, f = 1) {
    g.fillStyle = color
    g.beginPath()
    g.ellipse(x, z, r, r * f, 0, 0, 2 * PI)
    g.fill()
  }
  function halo(x, z, r, col, f = 1) {
    let gr = g.createRadialGradient(x, z, 0, x, z, r)
    gr.addColorStop(0, col)
    gr.addColorStop(1, col.slice(0, 7) + '00')
    dot(x, z, r, gr, f)
  }
  for (let i = 0; i < 170; i++) halo(rand() * R * 2 - R, rand() * R * 2 - R, 0.33 + rand() * 1.3, classic ? '#93b1e539' : ice + '39')
  function stroke(points, w, c) {
    g.beginPath()
    g.moveTo(points[0].x, points[0].z)
    for (let i = 1; i < points.length; i++) g.lineTo(points[i].x, points[i].z)
    g.lineJoin = 'round'
    g.lineCap = 'round'
    g.strokeStyle = c
    g.lineWidth = w
    g.stroke()
  }
  const lanes = data.lines
    .filter((l) => l.id !== 'river' && l.id !== 'track')
    .sort((a, b) => items[a.id].r - items[b.id].r)
  paintRoads()
  paintTracks()
  paintWater()
  scatterSnow()
  paintGroundLight()
  paintDoorsteps()
  for (let square of data.squares) paving(g, square)
  snow.material.map = quick ? draftMap : groundMap
  snow.material.map.userData.radius = R
  snow.material.map.center.set(.5, .5)
  snow.material.map.needsUpdate = true
  setRim(terrain.rim)

  function paintRoads() {
    for (let [extra, c] of [
      [0.18, '#9faecc55'],
      [0.11, '#ffffff'],
      [0.04, (classic ? '#9eafd0' : mix(ice, ink, .31))],
      [0, ''],
    ]) {
      for (let l of lanes)
        stroke(
          l.points,
          (l.width || items[l.id].r * 2) + extra,
          c || roads[l.id],
        )
    }
    if (!quick)
      for (let l of lanes) {
        let r = l.width / 2 || items[l.id].r
        for (let p of sampleLine(l, 0.08)) {
          for (let i = 0; i < 7; i++) {
            let x = p.x + (rand() - 0.5) * r * 2,
              z = p.z + (rand() - 0.5) * r * 2
            dot(x, z, 0.015 + rand() * 0.052, rand() < 0.5 ? '#fff5e766' : '#685e6a20', 0.73)
          }
        }
        if (l.id === 'stone' || l.id === 'road') {
          const stones = spaced(l.points, 0.155)
          let previous = -1
          for (let i = 0; i < stones.length; i++) {
            let p = stones[i]
            if (previous >= 0 && dist(p, stones[previous]) < 0.119) continue
            previous = i
            let before = stones[Math.max(0, i - 2)],
              after = stones[Math.min(stones.length - 1, i + 2)]
            g.save()
            g.translate(p.x, p.z)
            g.rotate(-Math.atan2(after.x - before.x, after.z - before.z))
            for (let row = -2; row <= 2; row++) {
              let shade = Math.floor(rand() * 27)
              g.fillStyle = shades[l.id][shade]
              g.beginPath()
              g.roundRect(row * r * 0.373 - r * 0.172, -0.072 + (row % 2) * 0.054, r * 0.348, 0.14, 0.037)
              g.fill()
            }
            g.restore()
          }
        }
      }
  }
  function paintTracks() {
    for (let l of data.lines.filter((l) => l.id === 'track'))
      sampleLine(l, 0.185).forEach((p, i, a) => {
        let v = a[i - 1] || a[1] || p,
          ang = Math.atan2(p.x - v.x, p.z - v.z)
        g.save()
        g.translate(p.x, p.z)
        g.rotate(-ang)
        dot(i % 2 ? 0.088 : -0.088, 0, 0.049, (classic ? '#8195b5' : shadow), 1.7)
        g.restore()
      })
  }
  function paintWater() {
    const ponds = data.pieces.filter((o) => pond(o.id))
    for (let [edge, col] of [
      [0.22, '#849ec631'],
      [0.15, '#ffffff'],
      [0.052, (classic ? '#6691bd' : mix(ice, ink, .48))],
      [0, (classic ? '#76bddc' : mix(ice, ink, .18))],
      [-0.09, (classic ? '#90d0eb' : ice)],
    ]) {
      for (let l of data.streams || data.lines.filter((l) => l.id === 'river'))
        stroke(l.points, (l.width || 1.24) + edge * 2, col)
      for (let o of ponds) {
        let r = radius(o)
        g.save()
        g.translate(o.x, o.z)
        g.rotate(-o.a)
        g.beginPath()
        for (let i = 0; i < 100; i++) {
          let a = (i * PI) / 50,
            f = r * (1 + 0.047 * sin(5 * a) + 0.044 * cos(3 * a) + 0.018 * cos(9 * a)) + edge
          g.lineTo(f * cos(a), f * sin(a) * 0.8)
        }
        g.closePath()
        g.fillStyle = col
        g.fill()
        if (edge < 0) {
          g.clip()
          g.scale(1, 0.8)
          halo(-0.12, 0.16, r * 1.25, (classic ? '#387bbeed' : mix(ice, ink, .51) + 'ed'))
          for (let i = 0; i < 97; i++) {
            let x = rand() * r * 2 - r,
              z = rand() * r * 2 - r
            stroke(
              [
                { x, z },
                { x: x + 0.1 + rand() * 0.65, z: z - 0.079 },
              ],
              0.011 + rand() * 0.046,
              '#efffff69',
            )
          }
          for (let j = 0; j < 9; j++) {
            g.beginPath()
            g.ellipse(rand() * r - r * 0.5, rand() * r - r * 0.5, r * 0.6, r * 0.36, j, 0, 5)
            g.strokeStyle = '#f5ffff70'
            g.lineWidth = 0.014
            g.stroke()
          }
        }
        g.restore()
      }
    }
  }
  function scatterSnow() {
    for (let i = 0; i < (quick ? 0 : 13600); i++)
      dot(
        rand() * R * 2 - R,
        rand() * R * 2 - R,
        0.005 + rand() * 0.012,
        rand() > 0.6 ? '#95abce52' : '#ffffffad',
      )
  }
  function paintGroundLight() {
    for (let o of data.pieces) {
      let r = radius(o)
      if (pond(o.id) || o.id === 'drift') continue
      if (o.id === 'fence') {
        // Adjacent panels cast one narrow shadow along the rails.
        g.save()
        g.translate(o.x, o.z)
        g.rotate(-o.a)
        g.scale(r * 1.48, o.s * .23)
        halo(0, 0, 1, shadow + '95')
        g.restore()
        continue
      }
      halo(o.x, o.z, r * 1.72, (classic ? '#28437ad9' : shadow + 'd9'))
      halo(o.x, o.z, r * 1.21, (classic ? '#263863b5' : ink + 'b5'))
      if (o.off) continue
      if (lights(o.id) && !isOutdoorLight(o.id)) {
        halo(o.x, o.z, (o.id === 'xmas' ? 2.47 : 1.34)*o.s, (classic ? '#ffaa3a' : glow) + strength)
        halo(o.x, o.z, (o.id === 'xmas' ? 1.84 : .84)*o.s, (classic ? '#ffe78d' : warm) + strength)
      }
    }
  }
  function paintDoorsteps() {
    const nearWater = nearby(data.water)
    // Shallow, snow-dusted stepping stones lead to the wider carriageway.
    for (let l of lanes)
      if (l.auto && l.id === 'path') {
        let points = sampleLine(l, 0.11),
          last = null
        for (let i = 1; i < points.length; i++) {
          let p = points[i]
          if (last && dist(last, p) < 0.27) continue
          if (dist(p, points.at(-1)) < 0.56 || nearWater(p, .65)) continue
          last = p
          let a = points[i - 1],
            b = points[i + 1] || p
          g.save()
          g.translate(p.x, p.z)
          g.rotate(Math.atan2(b.z - a.z, b.x - a.x))
          g.beginPath()
          g.roundRect(-0.11, -0.255, 0.22, 0.51, 0.073)
          g.fillStyle = (classic ? '#8a6b579e' : wood + '9e')
          g.fill()
          g.beginPath()
          g.roundRect(-0.115, -0.251, 0.187, 0.49, 0.067)
          g.fillStyle = (classic ? '#f4e0c8a3' : cream + 'a3')
          g.fill()
          g.restore()
        }
      }
  }
}
// Reuse a draft texture until a stroke goes beyond its painted area.
function previewSnow(id, parts) {
  const next = parts?.length > 1 || (id === 'fence' && parts?.length)
    ? strokeExtent(id, parts) : 0
  const r = next > terrain.restingRim ? next : null
  if (r === terrain.draftRadius) return
  terrain.draftRadius = r
  if (r) {
    if (snow.material.map !== draftMap || r > draftMap.userData.radius) ground(liveScene.data, true)
  } else restoreSnow()
}
function restoreSnow() {
  if (terrain.rim > groundMap.userData.radius) ground(liveScene.data)
  else {
    snow.material.map = groundMap
    setRim(terrain.rim)
  }
}
function settleRim(dt) {
  const target = terrain.draftRadius ?? terrain.restingRim
  if (terrain.rim === target) return
  const gap = terrain.rim - target
  const remaining = gap * Math.exp(-dt / (gap > 0 ? 145 : 78))
  setRim(reducedMotion.matches || abs(remaining) < .003 ? target : target + remaining)
}

export { terrain, previewSnow, ground, restoreSnow, setRim, snow, settleRim }
