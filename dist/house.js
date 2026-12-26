import * as T from './vendor/three.module.min.js'
import { addMotifs, shopWindow } from './shop-details.js'
import { casting, cylinder, PI, wood, light, white, gold, sin, cos, abs, red, dark, fir, cream, bead } from './casting.js'
import { northGate, fittings } from './winter-lane.js'
import { plans, latestBuildings, gatehouse } from './catalog.js'

function house(index, { slots, id, shape, nested, box, soft, ball, tube, line, window, gable, wreath, clock, glow, sign, door, spire, windowGlow, group, star, gifts }) {
  let [name, c, t, w, h, d, k, label, motif] = plans[index]
  const { wall, roof, trim, accent } = slots
  c = wall
  t = roof
  let Z = d / 2,
    X = w / 2
  let church = k === 'spire',
    pointy = ['spire', 'gable', 'timber', 'logs', 'steps', 'belfry'].includes(k)
  let shop = !!label
  const stone = 0x847069
  const doorColor = accent
  const latest = latestBuildings.has(plans[index])
  const tools = (latest || gatehouse(id)) && {
    shape, casting, cylinder, nested, box, soft, ball, tube, line, window, gable, wreath,
    clock, glow, sign, wheel, turret, wall, roof, trim, accent,
  }
  if (gatehouse(id)) return northGate(plans[index], tools)
  if (k === 'beacon' || k === 'mill') {
    const mill = k === 'mill',
      r = w * 0.47
    tube(c, 0, h / 2, 0, r, h, 0.7, 24)
    for (let j = 0; j < 4; j++) {
      let y = 0.27 + (j * (h - 0.43)) / 3
      tube(j % 2 ? accent : trim, 0, y, 0, r * (1.04 - (0.3 * y) / h), mill ? 0.105 : 0.35, 1, 24)
    }
    for (let j = 0; j < 6; j++)
      nested(0, 0, 0, (j * PI) / 3, 1, () => window(0, h * 0.62, r * 0.81, 0.23, 0.41, trim, true))
    door(r, accent)
    tube(wood, 0, h, 0, r * 0.98, 0.16)
    tube(trim, 0, h + 0.077, 0, r, 0.086)
    tube(light, 0, h + 0.46, 0, r * 0.67, 0.73, 1, 12)
    for (let j = 0; j < 8; j++)
      nested(0, 0, 0, (j * PI) / 4, 1, () => box(wood, 0, h + 0.46, r * 0.66, 0.085, 0.72, 0.08))
    tube(t, 0, h + 1.11, 0, r * 0.96, 0.73, 0.05)
    tube(white, 0, h + 1.25, 0, r * 0.83, 0.65, 0.05)
    ball(gold, 0, h + 1.62, 0, 0.09)
    if (mill) {
      for (let j = 0; j < 4; j++) {
        let a = PI * 0.19 + (j * PI) / 2
        for (let i = 0; i < 6; i++) {
          let u = 0.63 + i * 0.225
          box(trim, -sin(a) * u, h + 0.16 + cos(a) * u, r + 0.13, 0.37, 0.193, 0.05, a)
        }
        box(wood, -sin(a) * 0.9, h + 0.16 + cos(a) * 0.9, r + 0.19, 0.079, 1.87, 0.085, a)
      }
      ball(gold, 0, h + 0.16, r + 0.2, 0.17)
    } else glow(0, h + 0.5, r, 1.7)
    return
  }
  if (k === 'tower' && w < 2) {
    spire(h, c, t, false)
    door(Z - 0.115, accent)
    window(0, 1.74, 0.56, 0.31, 0.48, trim, true)
    return
  }
  soft(stone, 0, 0.145, 0, w + 0.18, 0.29, d + 0.18)
  shape(casting, c, 0, h * 0.5 + 0.082, 0, w, h - 0.1, d)
  soft(trim, 0, 0.229, 0, w + 0.141, 0.075, d + 0.141)
  soft(gold, 0, 0.18, 0, w + 0.154, 0.029, d + 0.154)
  soft(white, 0, 0.053, 0, w + 0.31, 0.118, d + 0.3)
  let top = h + (pointy ? (k === 'gable' && w < 2.3 ? 1.22 : 1.05) : 0.84)
  wallsAndRoof({ h, soft, k, trim, X, Z, w, d, box, line, tube, church, pointy, gable, top, c, t, windowGlow, shape, motif, index, nested, window, ball, stone, group })
  facadeDetails({ nested, w, d, Z, X, church, window, trim, h, door, doorColor, shop, motif, box, accent, ball, index, tube, soft, star, sign, label, t, wreath, glow, k, spire, c, gable })
  paintTrim({ nested, shape, ball, church, pointy, k, motif, X, h, Z, shop, box, trim, tube, soft, t })
  // Cast roof structures and shop-specific fittings.
  function turret(x, z, y, r) {
    tube(c, x, y / 2, z, r, y, 1, 20)
    for (let j = 0; j < 7; j++)
      nested(x, y - 0.528, z, (j * 2 * PI) / 7, 1, () => {
        windowGlow(0, .045, r + .044, .53, .127)
        box(-4, 0, 0, r, 0.127, 0.383, 0.023)
        ball(-4, 0, 0.18, r, 0.064, 0.084, 0.022)
      })
    for (let i of [0, -0.124, -0.824]) tube(trim, x, y + i, z, r * 1.125, 0.085)
    tube(t, x, y + 0.52, z, r * 1.25, 1.08, 0.039, 16)
    tube(white, x, y + 0.736, z, r * 0.894, 0.84, 0.036, 16)
    ball(gold, x, y + 1.199, z, 0.097)
  }
  function wheel(x, y, z, r, paddles) {
    shape(new T.TorusGeometry(r, 0.051, 6, 28), wood, x, y, z, 1, 1, 1)
    ball(gold, x, y, z, 0.12)
    for (let i = 0; i < 12; i++) {
      let a = (i * PI) / 6
      line(wood, x, y, z, x + r * sin(a), y + r * cos(a), z, 0.032)
      if (paddles)
        box(wood, x + (r + 0.03) * sin(a), y + (r + 0.03) * cos(a), z - 0.077, 0.104, 0.128, 0.255, -a)
    }
  }
  addMotifs({ k, X, h, soft, c, Z, w, trim, box, motif, clock, ball, d, tube, nested, windowGlow, t, line, accent, turret, top, wheel, shape, star, sign, label, window, gifts })
  if (latest) fittings(plans[index], tools)
  shopWindow({ motif, X, Z, soft, tube, ball, box })
}
function wallsAndRoof({ h, soft, k, trim, X, Z, w, d, box, line, tube, church, pointy, gable, top, c, t, windowGlow, shape, motif, index, nested, window, ball, stone, group }) {
  // Cut-stone corners, string courses, corbels and individually painted brick faces
  for (let j = 0; j < Math.floor(h / 0.225); j++) {
    let y = 0.23 + j * 0.221
    for (let side of [-1, 1]) {
      for (let f of [-1, 1])
        soft(
          k === 'logs' ? wood : trim,
          side * (X - 0.053),
          y,
          f * (Z - 0.042),
          j % 2 ? 0.18 : 0.23,
          0.185,
          j % 2 ? 0.22 : 0.16,
        )
    }
    if (k === 'logs') soft(wood, 0, y, 0, w + 0.08, 0.2, d + 0.075)
    else
      for (let m = 0; m < 4; m++) {
        let x = sin(j * 18 + m * 35) * (X - 0.29),
          v = m % 2 ? 'shadow' : 'highlight'
        if (y < h) box(v, x, y, Z + 0.003, 0.189, 0.082, 0.012)
      }
  }
  soft(trim, 0, h - 0.045, 0, w + 0.12, 0.105, d + 0.105)
  box(gold, 0, h - 0.109, 0, w + 0.133, 0.024, d + 0.118)
  if (h > 1.55)
    for (let side of [-1, 1]) {
      let x = side * (X - 0.13)
      line(0x594633, x, 0.19, -Z - 0.087, x, h, -Z - 0.087, 0.035)
      for (let y of [0.31, h * 0.55, h - 0.15]) tube(gold, x, y, -Z - 0.087, 0.051, 0.041)
    }
  if (h > 1.95 && !church) {
    box(trim, 0, 1.27, 0, w + 0.08, 0.079, d + 0.1)
    box(wood, 0, 1.21, 0, w + 0.125, 0.064, d + 0.14)
  }
  if (pointy) {
    gable(w, h, d, top - h, c, t)
    if (['timber', 'gable'].includes(k)) {
      for (let i = -3; i <= 3; i++) {
        let f = abs(i) / 4,
          l = (top - h) * (1 - f)
        box(wood, (X * i) / 4, h + l / 2, Z + 0.03, 0.072, l, 0.063)
      }
      for (let s of [-1, 1]) {
        line(wood, s * 0.31, h + 0.05, Z + 0.064, s * X * 0.65, h + (top - h) * 0.29, Z + 0.064, 0.041)
      }
    }
    if (!church) {
      windowGlow(0, h + 0.422, Z + 0.168, 1.21, .428)
      tube(trim, 0, h + 0.422, Z + 0.05, 0.275, 0.092, 1, 20, 0, PI / 2)
      tube(-4, 0, h + 0.422, Z + 0.109, 0.214, 0.041, 1, 20, 0, PI / 2)
      box(wood, 0, h + 0.422, Z + 0.137, 0.039, 0.423, 0.029)
      box(wood, 0, h + 0.422, Z + 0.137, 0.42, 0.039, 0.029)
    }
  } else {
    // A mansard with dormer windows and snow cornices
    for (let [y, r, size, ratio, col] of [
      [0.32, 1, 0.71, 0.63, t],
      [0.46, 0.96, 0.66, 0.63, white],
    ]) {
      shape(
        cylinder(ratio, 4),
        col,
        0,
        h + y,
        0,
        (w + 0.42) * 0.707 * r,
        size,
        (d + 0.39) * 0.707 * r,
        0,
        0,
        PI / 4,
      )
    }
    soft(white, 0, h + 0.795, 0, (w + 0.42) * 0.626, 0.104, (d + 0.42) * 0.626)
    if (!['clock', 'dome', 'fort'].includes(k) && motif !== 'twins')
      for (let u of index === 23 || index === 29 ? [-0.29, 0, 0.29] : w > 2.28 ? [-0.24, 0.24] : [0]) {
        nested(u * w, h - 0.018, Z - 0.12, 0, 1, () => {
          box(c, 0, 0.243, 0, 0.54, 0.48, 0.49)
          gable(0.54, 0.46, 0.51, 0.274, c, t)
          window(0, 0.251, 0.25, 0.274, 0.296, trim)
        })
      }
    for (let i = 0; i < 13; i++) {
      let x = (i / 12 - 0.5) * w
      box(trim, x, h - 0.126, Z + 0.044, 0.067, 0.142, 0.095)
      ball(i % 3 ? -2 : red, x, h - 0.062, Z + 0.213, 0.043)
    }
  }
  if (!church && !['castle', 'dome', 'fort'].includes(k)) {
    let ch = top + 0.324
    shape(casting, c, -X * 0.64, ch - 0.56, -0.34, 0.361, 1.19, 0.382)
    for (let a of [0, 0.16]) box(stone, -X * 0.64, ch - a, -0.34, 0.429, 0.092, 0.44)
    soft(white, -X * 0.64, ch + 0.076, -0.34, 0.47, 0.122, 0.49)
    for (let a of [-0.1, 0.1]) {
      tube(wood, -X * 0.64 + a, ch + 0.177, -0.34, 0.078, 0.212)
      tube(0xa45836, -X * 0.64 + a, ch + 0.27, -0.34, 0.092, 0.065)
      tube(dark, -X * 0.64 + a, ch + 0.304, -0.34, 0.066, 0.01)
    }
    group.userData.smoke = [-X * 0.64, ch + 0.3, -0.34]
  }
}
function facadeDetails({ nested, w, d, Z, X, church, window, trim, h, door, doorColor, shop, motif, box, accent, ball, index, tube, soft, star, sign, label, t, wreath, glow, k, spire, c, gable }) {
  for (let a of [1, -1, 2]) {
    nested(0, 0, 0, (a * PI) / 2, 1, () => {
      let width = a === 2 ? w : d,
        depth = a === 2 ? Z : X
      let n = church ? 3 : width > 2.49 ? 3 : 2
      for (let j = 0; j < n; j++) {
        let x = width * ((j + 0.5) / n - 0.5) * 0.87
        window(x, church ? 0.96 : 0.71, depth, 0.33, church ? 1.13 : 0.54, trim, church)
        if (!church && h >= 2.05) window(x, h - 0.467, depth, 0.314, 0.395, trim)
      }
    })
  }
  if (!church) {
    door(Z, doorColor)
    for (let s of [-1, 1]) {
      let x = s * (X + 0.28) * 0.51,
        ww = Math.max(0.225, (X - 0.5) * (shop ? 0.81 : 0.64))
      if (motif === 'twins' || (motif === 'bay' && s < 0)) continue
      window(x, 0.669, Z, ww, shop ? 0.603 : 0.54, trim)
      if (!shop && w > 2.08)
        for (let v of [-1, 1]) box(accent, x + v * (ww / 2 + 0.099), 0.673, Z + 0.061, 0.107, 0.626, 0.068)
      box(wood, x, 0.319, Z + 0.1, ww + 0.147, 0.117, 0.195)
      for (let j = -2; j <= 2; j++) ball(j % 2 ? red : fir, x + j * ww * 0.226, 0.388, Z + 0.176, 0.068)
    }
    if (index === 3 || motif === 'dolls') {
      // Wind-up soldiers guard the toy shop.
      for (let s of [-1, 1])
        nested(s * (X - 0.15), 0.08, Z + 0.4, 0, 0.78, () => {
          tube(gold, 0, 0.05, 0, 0.179, 0.1)
          for (let f of [-1, 1]) box(dark, f * 0.064, 0.223, 0, 0.094, 0.26, 0.106)
          box(red, 0, 0.482, 0, 0.264, 0.293, 0.18)
          for (let j = 0; j < 3; j++) box(gold, 0, 0.401 + j * 0.076, 0.104, 0.19, 0.026, 0.025)
          ball(0xffd2a6, 0, 0.749, 0, 0.129)
          for (let f of [-1, 1]) ball(dark, 0.055 * f, 0.76, 0.119, 0.017)
          tube(dark, 0, 0.94, 0, 0.141, 0.253)
          tube(gold, 0, 0.867, 0, 0.151, 0.039)
        })
    }
    if ([5, 9, 11, 15, 18, 19, 22, 28, 30].includes(index)) {
      let y = h > 2 ? 1.315 : 1.157
      soft(wood, 0, y, Z + 0.273, w + 0.106, 0.108, 0.587)
      for (let j = 0; j < 15; j++) {
        let x = (j / 14 - 0.5) * (w - 0.075)
        box(wood, x, y + 0.203, Z + 0.521, 0.049, 0.399, 0.053)
        ball(j % 2 ? red : -1, x, y + 0.371 + 0.065 * cos(j * 0.9), Z + 0.58, 0.043)
      }
      soft(wood, 0, y + 0.397, Z + 0.518, w, 0.073, 0.086)
      soft(white, 0, y + 0.443, Z + 0.518, w, 0.066, 0.11)
      for (let s of [-1, 1]) tube(trim, s * (X - 0.075), y / 2, Z + 0.471, 0.061, y)
    }
    if (h > 1.93) {
      let n = motif === 'twins' ? 1 : w > 2.9 ? 4 : w > 2.12 ? 3 : 2
      for (let i = 0; i < n; i++) {
        let x = n === 1 ? 0 : (i / (n - 1) - 0.5) * w * 0.63
        window(x, h - 0.436, Z, 0.315, 0.412, trim, [3, 9, 17, 21, 29].includes(index))
      }
    }
    if (shop) {
      let bg = accent
      // A projecting bracket and painted trade sign
      let signX = -X - 0.256
      box(wood, signX + 0.115, 1.525, Z + 0.178, 0.82, 0.067, 0.09)
      for (let s of [-1, 1]) box(gold, signX + s * 0.104, 1.395, Z + 0.177, 0.025, 0.249, 0.033)
      tube(gold, signX, 1.167, Z + 0.179, 0.244, 0.098, 1, 20, 0, PI / 2)
      tube(bg, signX, 1.167, Z + 0.185, 0.209, 0.114, 1, 20, 0, PI / 2)
      if (index === 1) {
        ball(0xffbc53, signX, 1.16, Z + 0.248, 0.17, 0.084, 0.037)
        for (let j = -1; j <= 1; j++)
          box(cream, signX + j * 0.067, 1.19, Z + 0.28, 0.022, 0.058, 0.012, -0.36)
      } else if (index === 6) {
        for (let f of [-1, 1]) box(cream, signX + f * 0.069, 1.17, Z + 0.251, 0.127, 0.159, 0.033, f * 0.14)
      } else nested(signX, 1.17, Z + 0.248, 0, 0.43, () => star(0, 0.29))

      for (let j = 0; j < 13; j++) {
        let x = ((j - 6) * w) / 13,
          col = j % 2 ? trim : bg
        box(col, x, 1.157, Z + 0.25, w / 13 + 0.006, 0.075, 0.566, 0, 0.255)
        soft(col, x, 1.048, Z + 0.501, w / 13 + 0.006, 0.166, 0.073)
      }
      sign(label, 1.38, Z + 0.198, Math.min(w - 0.37, label.length * 0.174 + 0.35), bg)
    } else {
      soft(t, 0, 1.107, Z + 0.165, 0.886, 0.134, 0.545, 0, 0.168)
      soft(white, 0, 1.174, Z + 0.165, 0.936, 0.111, 0.589, 0, 0.168)
      wreath(0, 0.805, Z + 0.152, 0.126)
    }
    for (let s of [-1, 1]) {
      if (motif === 'twins' || (motif === 'bay' && s < 0)) continue
      let x = s * (X - 0.14)
      box(dark, x, 0.875, Z + 0.163, 0.112, 0.265, 0.12)
      box(-2, x, 0.877, Z + 0.182, 0.133, 0.174, 0.142)
      glow(x, 0.877, Z + 0.272, 0.879)
    }
    if (k === 'timber') for (let s of [-1, 1]) box(wood, s * (X - 0.116), h / 2, Z + 0.062, 0.13, h, 0.075)
    if (index === 4 || index === 29 || index === 17 || motif === 'columns' || motif === 'book') {
      for (let u of [-0.42, -0.174, 0.174, 0.42]) {
        let x = u * w
        tube(trim, x, 0.59, Z + 0.253, 0.066, 1.18)
        for (let y of [0.18, 1.107]) tube(trim, x, y, Z + 0.253, 0.108, 0.093)
      }
      box(trim, 0, 1.21, Z + 0.232, w + 0.05, 0.156, 0.518)
      for (let i = 0; i <= 30; i++) {
        let x = (i / 30 - 0.5) * w
        let y = 1.21 + 0.093 * cos((i * PI) / 5)
        ball(i % 5 === 0 ? red : fir, x, y, Z + 0.497, 0.089)
        if (i % 2) ball(-1, x, y, Z + 0.576, 0.032)
      }
    }
    // Seat the lower trim above the snow cap (h + .847), leaving
    // the full gold bezel visible even on the short rooftop towers.
    if (k === 'clock' || k === 'tower')
      nested(k === 'tower' ? X - 0.44 : 0, h + .68, 0, 0, 0.83, () => spire(1.234, c, t, false))
    if (k === 'wing')
      nested(X - 0.19, 0, 0.137, 0, 0.78, () => {
        box(c, 0, 0.764, 0, 1.48, 1.54, d + 0.36)
        gable(1.48, 1.53, d + 0.36, 0.807, c, t)
        window(0, 0.78, Z + 0.191, 0.658, 0.713, trim, true)
      })
    if (k === 'castle')
      for (let s of [-1, 1]) nested(s * X * 0.82, 0, Z - 0.32, 0, 0.91, () => spire((h + 1.83) / .91, c, t, false))
  } else {
    nested(0, 0, Z + 0.05, 0, 1, () => spire(h + 1.21, c, t, true))
    for (let s of [-1, 1]) window(s * X * 0.76, 1, Z, 0.27, 1.1, trim, true)
    if (index === 24)
      for (let s of [-1, 1]) nested(s * X * 0.83, 0, Z - 0.38, 0, 0.64, () => spire(4, c, t, true))
  }
}
function paintTrim({ nested, shape, ball, church, pointy, k, motif, X, h, Z, shop, box, trim, tube, soft, t }) {
  // Painted holly and gilded pinstripes on the lintel. The marks lie
  // flush to the casting and retain their colour when a player repaints it.
  function sprig(x, y, z, scale) {
    nested(x, y, z, 0, scale, () => {
      for (let s of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          shape(
            bead,
            j === 1 ? 0x1b6f4b : fir,
            s * (0.081 + j * 0.056),
            0.034 + j * 0.039,
            0.002,
            0.091,
            0.041,
            0.009,
            s * (j === 1 ? 0.89 : 0.22),
          )
        }
        ball(red, s * 0.049, 0.034, 0.016, 0.049, 0.047, 0.015)
      }
      ball(0xe64128, 0, -0.024, 0.019, 0.052, 0.049, 0.017)
      ball(gold, -0.014, -0.012, 0.038, 0.015)
    })
  }
  if (!church && pointy && k !== 'steps' && motif !== 'organ') {
    for (let side of [-1, 1]) sprig(side * X * 0.48, h + 0.123, Z + 0.117, Math.min(0.89, X * 0.71))
    shape(new T.TorusGeometry(0.261, 0.019, 5, 24), gold, 0, h + 0.422, Z + 0.107, 1, 1, 1)
  }
  if (shop || h > 1.9) {
    for (let side of [-1, 1]) {
      let x = side * (X - 0.21)
      sprig(x, 1.225, Z + 0.127, 0.65)
    }
  }
  if (k === 'mansard') {
    for (let s of [-1, 1]) {
      let x = s * X * 0.51
      box(trim, x, h + 0.905, 0, 0.51, 0.186, 0.79)
      for (let i = -1; i <= 1; i++) tube(gold, x + i * 0.183, h + 1.087, 0, 0.045, 0.231)
      soft(t, x, h + 1.204, 0, 0.588, 0.095, 0.196)
    }
  }
}

export { house }
