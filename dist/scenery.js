import * as T from './vendor/three.module.min.js'
import { additions, decorate } from './decor.js'
import { driftGeometry } from './snowdrift.js'
import { items, pond, brush } from './catalog.js'
import { residents } from './residents.js'
import { wood, cos, sin, white, PI, red, gold, dark, fir, abs, cream } from './casting.js'

function scenery({ id, style, tube, shape, ball, glow, star, gifts, soft, line, nested, box, wreath, sign, person }) {
  function pine(height, color, snow, festive = false) {
    const porch = id === 'porchTree'
    const w = height * (festive ? .298 : .245) * (porch ? 1 : [1,.82,1.08,.94][style])
    if (!porch) height *= [1,1.16,.86,1.04][style]
    if (style === 2) snow = true
    tube(wood, 0, height * 0.15, 0, w * 0.16, height * 0.3)
    let layers = (festive ? 6 : 4) + [0,1,-1,0][style]
    for (let j = 0; j < layers; j++) {
      let f = j / layers,
        y = height * (0.105 + 0.8 * f),
        r = w * (1 - 0.84 * f),
        h = height * (0.38 - 0.08 * f)
      if (festive) h = height * (0.31 - 0.065 * f)
      if (style === 2) h *= 1.18
      if (style === 1) h *= .91
      const bend = style === 3 && !festive && !porch ? w * f*f * .55 : 0
      // Scalloped tiers and a raised glaze of snow.
      for (let k = 0; k < 2; k++) {
        if (k && !snow) continue
        let R = r * (k ? 0.91 : 1),
          H = h * (k ? 0.87 : 1),
          base = y + (k ? h * 0.19 : 0)
        let geo = new T.CylinderGeometry(0.015, 1, 1, 36, 4)
        let pos = geo.attributes.position
        for (let a = 0; a < pos.count; a++) {
          let x = pos.getX(a),
            z = pos.getZ(a),
            t = pos.getY(a) + 0.5,
            ang = Math.atan2(z, x) + j * 0.87
          let ripple = cos(ang * [9,7,10,6][style]) * .07 + sin(3 * ang) * .037
          if (style === 3) ripple += .105 * sin(ang - j*.87)
          let v = (1 + ripple * (1 - t)) * (1 - 0.35 * t)
          pos.setXYZ(a, x * v, t - 0.5 + (1 - t) * ripple * 0.73, z * v)
        }
        geo.computeVertexNormals()
        shape(geo, k ? white : color, bend, base + H / 2, 0, R, H, R)
      }
      if (festive) {
        let count = 32 - 4 * j
        for (let i = 0; i < count; i++) {
          let a = (i * 2 * PI) / count + j,
            b = y + 0.07 + 0.08 * cos(4 * a),
            x = r * 0.98 * sin(a),
            z = r * 0.98 * cos(a)
          ball(i % 3 === 0 ? [red, gold, 0x236578, red][style] : i % 3 === 1 ? -2 : [gold, white, gold, 0x0b533d][style], x, b, z, i % 3 === 1 ? 0.057 : 0.095)
          if (i % 3 === 1 && i % 2 === 0) glow(x, b, z, 0.48)
          if (i % 2 === 0) ball(-1, 0.77 * x, b + 0.25, 0.77 * z, 0.045)
        }
      }
    }
    if (festive) {
      star(height * 1.076, 0.35)
      gifts(-0.46, 1.03)
      gifts(0.76, 0.84)
    }
  }
  function lamp() {
    soft(dark, 0, 0.083, 0, 0.281, 0.167, 0.281)
    tube(dark, 0, 0.274, 0, 0.095, 0.42, 0.61)
    tube(dark, 0, 0.798, 0, 0.045, 1.03)
    for (let y of [0.434, 1.19, 1.29]) tube(gold, 0, y, 0, 0.078, 0.061)
    tube(dark, 0, 1.309, 0, 0.176, 0.112, 0.9, 4, 0, 0, PI / 4)
    tube(-2, 0, 1.51, 0, 0.147, 0.318, 1.35, 4, 0, 0, PI / 4)
    for (let a of [-1, 1])
      for (let b of [-1, 1]) line(dark, a * 0.101, 1.347, b * 0.101, a * 0.136, 1.681, b * 0.136, 0.017)
    tube(dark, 0, 1.738, 0, 0.269, 0.179, 0.132, 4, 0, 0, PI / 4)
    ball(gold, 0, 1.866, 0, 0.06)
    glow(0, 1.52, 0.155, 1.55)
    glow(0, 1.52, -0.155, 1.55)
    ball(red, 0, 1.12, 0.06, 0.109, 0.066, 0.044)
  }
  if (id === 'tree') pine(2.91, 0x115644, true)
  else if (id === 'cedar') pine(3.43, 0x236578, true)
  else if (id === 'sapling') pine(1.64, fir, true)
  else if (id === 'grove')
    for (let [x, z, h] of [
      [0, -0.33, 3.53],
      [-0.68, 0.24, 2.48],
      [0.64, 0.4, 1.93],
    ])
      nested(x, 0, z, 0, 1, () => pine(h, fir, true))
  else if (id === 'fir') pine(2.68, fir, false)
  else if (id === 'xmas') pine(4.175, 0x0d593c, false, true)
  else if (additions.some(([key]) => key === id))
    decorate(id, { nested, box, soft, tube, ball, line, glow, star, wreath, pine, sign })
  else if (id === 'gifts') gifts(0, 0)
  else if (id === 'lamp') lamp()
  else if (id === 'bare') {
    tube(wood, 0, 0.76, 0, 0.126, 1.53, 0.4)
    for (let i = 0; i < 9; i++) {
      let a = i * [2.36,2.19,2.65,2.28][style],
        length = [.61,.46,.77,.65][style] * (style ? .93 + .17*cos(i*2.8) : 1),
        x = sin(a) * length + (style === 3 ? .22 : 0),
        z = cos(a) * length,
        y = [ .63,.83,.47,.57 ][style] + i * [.116,.086,.121,.117][style]
      line(wood, 0, y, 0, x, y + 0.51, z, 0.048)
      line(white, 0, y + 0.06, 0, x, y + 0.57, z, 0.039)
      line(wood, x, y + 0.51, z, x * 1.16, y + [.88,1.15,.78,.96][style], z * 1.16, 0.032)
      line(wood, x * 0.56, y + 0.27, z * 0.56, x * 0.55, y + 0.67, z * 0.56, 0.03)
    }
  } else if (id === 'snowman') {
    ball(white, 0, 0.298, 0, 0.35)
    ball(white, 0, 0.679, 0, 0.255)
    tube(dark, 0, 0.865, 0, 0.281, 0.069)
    tube(dark, 0, 0.995, 0, 0.198, 0.255)
    tube(red, 0, 0.939, 0, 0.202, 0.063)
    tube(red, 0, 0.543, 0, 0.263, 0.083)
    box(red, 0.127, 0.432, 0.281, 0.107, 0.303, 0.059)
    tube(0xff811f, 0, 0.665, 0.285, 0.066, 0.189, 0.02, 10, 0, PI / 2)
    for (let s of [-1, 1]) {
      ball(dark, s * 0.09, 0.747, 0.23, 0.033)
      line(wood, s * 0.22, 0.41, 0, s * 0.548, 0.644, 0, 0.028)
    }
    for (let y of [0.195, 0.337, 0.445]) ball(dark, 0, y, 0.32, 0.039)
  } else if (id === 'bridge') {
    for (let i = -7; i <= 7; i++) {
      let x = i * 0.184,
        y = 0.383 - 0.195 * x * x
      box(wood, x, y, 0, 0.186, 0.127, 0.973, -x * 0.38)
      for (let s of [-1, 1]) {
        box(red, x, y - 0.012, s * 0.473, 0.203, 0.213, 0.08, -x * 0.38)
        if (i % 2 === 0) {
          box(red, x, y + 0.231, s * 0.466, 0.083, 0.465, 0.083)
          ball(gold, x, y + 0.503, s * 0.466, 0.072)
        }
        box(red, x, y + 0.437, s * 0.466, 0.202, 0.087, 0.104, -x * 0.38)
        soft(white, x, y + 0.483, s * 0.466, 0.211, 0.062, 0.109, -x * 0.38)
      }
    }
  } else if (id === 'fence' || id === 'arch') {
    for (let s of [-1, 1]) {
      let h = id === 'arch' ? 1.59 : 0.615
      box(wood, s * 0.681, h / 2, 0, 0.119, h, 0.119)
      ball(white, s * 0.681, h, 0, 0.102, 0.077, 0.103)
    }
    if (id === 'arch') {
      for (let i = 0; i < 17; i++) {
        let a = (i * PI) / 16
        ball(fir, 0.683 * cos(a), 1.475 + 0.472 * sin(a), 0, 0.136)
        ball(i % 2 ? red : -2, 0.687 * cos(a), 1.475 + 0.472 * sin(a), 0.124, 0.062)
      }
      wreath(0, 1.691, 0.111, 0.219)
    } else
      for (let y of [0.234, 0.484]) {
        box(wood, 0, y, 0, 1.34, 0.127, 0.071)
        soft(white, 0, y + 0.072, 0, 1.362, 0.064, 0.091)
      }
  } else if (id === 'bench' || id === 'sled') {
    const sled = id === 'sled'
    for (let s of [-1, 1]) {
      if (sled) {
        box(gold, 0, 0.055, s * 0.223, 1.19, 0.071, 0.061)
        ball(gold, 0.636, 0.11, s * 0.223, 0.116, 0.1, 0.036)
        soft(red, 0, 0.31, s * 0.223, 1.089, 0.303, 0.073)
      }
      for (let f of [-1, 1]) box(dark, s * 0.422, 0.159, f * 0.19, 0.063, 0.31, 0.071)
    }
    for (let i = 0; i < 3; i++) box(wood, 0, 0.32, i * 0.157 - 0.157, 1.115, 0.089, 0.139)
    if (sled) {
      box(red, -0.481, 0.54, 0, 0.132, 0.529, 0.55, 0.21)
      gifts(0.061, 0)
    } else for (let i = 0; i < 2; i++) box(wood, 0, 0.518 + i * 0.127, -0.193, 1.151, 0.096, 0.069)
  } else if (id === 'mail') {
    tube(red, 0, 0.485, 0, 0.191, 0.97)
    tube(dark, 0, 0.127, 0, 0.211, 0.246)
    ball(white, 0, 0.959, 0, 0.211, 0.109, 0.211)
    box(dark, 0, 0.736, 0.185, 0.168, 0.069, 0.039)
  } else if (id === 'cane') {
    for (let i = 0; i < 17; i++) {
      let a = (Math.max(0, i - 10) * PI) / 6
      ball(i % 2 ? white : red, 0.194 * (1 - cos(a)), Math.min(i, 10) * 0.1 + 0.194 * sin(a), 0, 0.087)
    }
  } else if (id === 'drift') {
    shape(driftGeometry(style), white, 0, 0, 0, 1, 1, 1)
  } else if (id === 'bush') {
    const crowns = [[.19,.321,.19],[.28,.36,.25],[.18,.21,.25],[.34,.23,.17]][style]
    for (let i = -1; i <= 1; i++) {
      const y = crowns[i+1], x = i * .26
      ball(fir, x, .145, 0, .252, y, .273)
      ball(white, x, y + .107, 0, .268, y * .63, .316)
      ball(red, x, y, .221, .072)
      if (style === 1 || style === 3) ball(red, x-.06, y-.08, .246, .047)
    }
  } else if (id === 'choir')
    for (let i = -1; i <= 1; i++)
      nested(i * 0.36, 0, 0.15 * abs(i), -i * 0.35, 1, () => person([red, fir, 0x25509a][i + 1], cream, 0))
  else if (Object.hasOwn(residents, id)) {
    const role = residents[id]
    nested(0, 0, 0, 0, role.scale, () => person(role.coat, role.scarf, -1, role))
  } else if (items[id]?.group === 'People')
    nested(0, 0, 0, 0, id === 'yellow' ? 0.76 : id === 'santa' ? 1.25 : 1, () =>
      person(
        { red, blue: 0x2968b5, yellow: gold, green: fir, santa: red }[id],
        id === 'blue' ? gold : cream,
        ['red', 'blue', 'green', 'santa'].indexOf(id),
      ),
    )
  else if (pond(id) || brush(id)) {
    let ice = pond(id) || id === 'river'
    if (pond(id)) {
      const r = items[id].r
      ball(white, 0, 0, 0, r + 0.15, 0.179, (r + 0.15) * 0.8)
      ball(0x60bae6, 0, 0.119, 0, r, 0.113, r * 0.8)
    } else
      for (let i = -6; i <= 6; i++) {
        let x = i * 0.183,
          z = sin(i * 0.61) * 0.37,
          r = id === 'road' ? 0.541 : 0.348
        ball(white, x, 0, z, 0.389, 0.156, r + 0.219)
        if (id === 'track') ball(0x8094b3, x, 0.161, z + 0.16 * (i % 2), 0.094, 0.058, 0.067)
        else
          ball(
            ice ? 0x56bdff : id === 'stone' ? 0x968575 : id === 'road' ? 0xc58c67 : 0xc2b6ac,
            x,
            0.096,
            z,
            0.29,
            0.094,
            r,
          )
      }
  }
}

export { scenery }
