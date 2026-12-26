import * as T from './vendor/three.module.min.js'
import { abs, white, gold, PI, wood, sin, cos, dark, fir, red, cream } from './casting.js'

function addMotifs({ k, X, h, soft, c, Z, w, trim, box, motif, clock, ball, d, tube, nested, windowGlow, t, line, accent, turret, top, wheel, shape, star, sign, label, window, gifts }) {
  if (k === 'steps') {
    for (let j = -3; j <= 3; j++) {
      let x = (X * j) / 3.5,
        y = h + 1.37 - abs(j) * 0.271
      soft(c, x, (y + h) * 0.5, Z + 0.169, w / 7 + 0.024, y - h, 0.179)
      soft(trim, x, y, Z + 0.174, w / 7 + 0.06, 0.112, 0.235)
      soft(white, x, y + 0.063, Z + 0.174, w / 7 + 0.078, 0.071, 0.257)
      if (abs(j) === 2) box(gold, x, h + 0.37, Z + 0.268, 0.061, 0.47, 0.024)
    }
    if (motif !== 'crest' && motif !== 'scales') clock(h + 0.531, Z + 0.275, 0.263)
    ball(gold, 0, h + 1.555, Z + 0.168, 0.107)
  }
  if (k === 'dome') {
    let r = Math.min(w, d) * 0.389,
      y = h + 1.118
    tube(trim, 0, y - 0.2, 0, r, 0.65, 1, 24)
    for (let i = 0; i < 12; i++)
      nested(0, y - 0.19, 0, (i * PI) / 6, 1, () => {
        box(wood, 0, 0, r, 0.228, 0.34, 0.05)
        windowGlow(0, 0, r + .067, .52, .183)
        box(-4, 0, 0, r + 0.031, 0.183, 0.271, 0.027)
      })
    tube(gold, 0, y + 0.071, 0, r + 0.109, 0.092, 1, 28)
    ball(t, 0, y + 0.086, 0, r + 0.095, r * 0.975, r + 0.095)
    ball(white, 0, y + 0.294, 0, r * 0.941, r * 0.842, r * 0.941)
    for (let i = 0; i < 12; i++)
      nested(0, y + 0.074, 0, (i * PI) / 6, 1, () => {
        for (let j = 0; j < 6; j++) {
          let a = (j * PI) / 12,
            b = a + PI / 12
          line(
            gold,
            0,
            sin(a) * (r + 0.144),
            cos(a) * (r + 0.102),
            0,
            sin(b) * (r + 0.144),
            cos(b) * (r + 0.102),
            0.018,
          )
        }
      })
    tube(t, 0, y + r + 0.197, 0, 0.155, 0.32)
    ball(gold, 0, y + r + 0.387, 0, 0.105)
    if (motif === 'telescope') {
      line(gold, 0.08, y + 0.574, 0.472, 0.835, y + 1.167, 1.088, 0.137)
      line(dark, 0.79, y + 1.132, 1.04, 0.907, y + 1.234, 1.154, 0.171)
    }
  }
  if (k === 'fort') {
    for (let j = 0; j < 4; j++)
      nested(0, h, 0, (j * PI) / 2, 1, () => {
        let width = j % 2 ? d : w,
          depth = (j % 2 ? w : d) / 2
        box(c, 0, 0.28, depth, width, 0.61, 0.19)
        for (let i = -2; i <= 2; i++) {
          soft(trim, width * i * 0.221, 0.702, depth, width * 0.132, 0.317, 0.246)
          soft(white, width * i * 0.221, 0.872, depth, width * 0.151, 0.092, 0.265)
        }
      })
    if (motif === 'flag') {
      line(gold, 0, h + 0.8, 0, 0, h + 1.87, 0, 0.028)
      soft(accent, 0.32, h + 1.61, 0, 0.64, 0.364, 0.069)
      box(trim, 0.25, h + 1.61, 0.039, 0.078, 0.357, 0.012)
      box(trim, 0.32, h + 1.61, 0.04, 0.61, 0.066, 0.012)
      ball(gold, 0, h + 1.913, 0, 0.064)
    }
  }
  if (motif === 'turrets')
    for (let s of [-1, 1]) turret(s * (X - 0.193), Z - 0.137, h + 0.539, 0.41)
  if (k === 'belfry') {
    let y = top - 0.08
    box(trim, 0, y, 0, 0.896, 0.14, 0.868)
    for (let a of [-1, 1]) for (let b of [-1, 1]) box(wood, a * 0.33, y + 0.43, b * 0.33, 0.1, 0.882, 0.1)
    tube(gold, 0, y + 0.423, 0, 0.262, 0.345, 0.53)
    ball(gold, 0, y + 0.23, 0, 0.068)
    tube(t, 0, y + 1.128, 0, 0.802, 0.697, 0.04, 4, 0, 0, PI / 4)
    tube(white, 0, y + 1.263, 0, 0.701, 0.622, 0.04, 4, 0, 0, PI / 4)
    ball(gold, 0, y + 1.635, 0, 0.088)
  }
  if (motif === 'wheel') wheel(-X + 0.078, 0.852, Z + 0.336, 0.744, true)
  if (motif === 'coach') wheel(-X + 0.219, 0.503, Z + 0.37, 0.444, false)
  if (motif === 'crest' || motif === 'book' || motif === 'gem') {
    let y = motif === 'crest' ? h + 0.516 : motif === 'gem' ? h + 0.446 : 1.278
    tube(accent, 0, y, Z + 0.413, 0.293, 0.107, 1, 12, 0, PI / 2)
    if (motif === 'book')
      for (let s of [-1, 1]) box(trim, s * 0.104, y, Z + 0.478, 0.192, 0.261, 0.062, s * 0.144)
    else if (motif === 'gem')
      shape(new T.OctahedronGeometry(1), 0x34aab3, 0, y, Z + 0.518, 0.222, 0.244, 0.14)
    else nested(0, y, Z + 0.482, 0, 0.64, () => star(0, 0.27))
  }
  if (motif === 'marquee') {
    soft(accent, 0, 1.332, Z + 0.51, w * 0.81, 0.382, 0.796)
    for (let i = -8; i <= 8; i++) for (let y of [1.155, 1.518]) ball(-2, i * w * 0.046, y, Z + 0.91, 0.039)
    sign(label, 1.329, Z + 0.918, w * 0.593, accent)
    for (let s of [-1, 1]) tube(gold, s * w * 0.385, 0.581, Z + 0.805, 0.047, 1.16)
  }
  if (motif === 'oriel' || motif === 'veranda') {
    for (let s of [-1, 1]) {
      let x = s * w * 0.286
      if (motif === 'oriel') {
        for (let j = -1; j <= 1; j++)
          nested(x, 0, Z - 0.101, j * 0.806, 1, () => {
            box(c, 0, 0.663, 0.361, 0.36, 1.224, 0.232)
            window(0, 0.722, 0.488, 0.255, 0.604, trim)
          })
        tube(t, x, 1.397, Z, 0.59, 0.422, 0.179, 8)
        tube(white, x, 1.47, Z, 0.56, 0.371, 0.176, 8)
      } else {
        for (let u of [-0.42, -0.19, 0.19, 0.42]) {
          tube(trim, u * w, 0.678, Z + 0.628, 0.056, 1.334)
          tube(gold, u * w, 0.137, Z + 0.628, 0.091, 0.26)
        }
        soft(t, 0, 1.208, Z + 0.376, w + 0.114, 0.118, 0.818)
        box(wood, 0, 1.61, Z + 0.751, w + 0.044, 0.067, 0.06)
        for (let j = -9; j <= 9; j++) box(trim, (w * j) / 19, 1.404, Z + 0.745, 0.044, 0.393, 0.061)
        sign('HOTEL', 1.423, Z + 0.822, 1.03, accent)
        break
      }
    }
  }
  if (motif === 'ivy' || motif === 'icing' || motif === 'presents') {
    for (let j = 0; j < 27; j++) {
      let x = (j / 26 - 0.5) * w
      let y = h + 0.981 - 0.973 * abs(x / X)
      ball(motif === 'icing' ? white : fir, x, y, Z + 0.24, 0.104)
      if (j % 2 === 0) ball(j % 4 ? red : gold, x, y, Z + 0.306, 0.065)
    }
    if (motif === 'presents') gifts(-0.91, Z + 0.672)
    if (motif === 'icing')
      for (let s of [-1, 1])
        for (let j = 0; j < 12; j++) ball(j % 2 ? red : white, s * 0.366, 0.1 + j * 0.088, Z + 0.19, 0.068)
  }
  if (motif === 'chimneys' || motif === 'anvil') {
    for (let j = 0; j < (motif === 'chimneys' ? 3 : 1); j++) {
      let x = X * 0.42 + j * 0.29,
        y = top + 0.287 + j * 0.213
      tube(c, x, y - 0.658, -0.38, 0.162, 1.49, 0.69)
      tube(trim, x, y + 0.05, -0.38, 0.157, 0.109)
    }
    if (motif === 'anvil') {
      tube(wood, -0.807, 0.217, Z + 0.341, 0.211, 0.419)
      soft(dark, -0.807, 0.494, Z + 0.341, 0.319, 0.157, 0.175)
      soft(dark, -0.807, 0.599, Z + 0.341, 0.532, 0.07, 0.207)
    }
  }
  if (motif === 'stars' || motif === 'snowflake') {
    for (let s of [-1, 1]) nested(s * 0.735, h + 0.022, Z + 0.313, 0, 0.68, () => star(0, 0.231))
    if (motif === 'snowflake')
      for (let i = 0; i < 6; i++) box(white, 0, h + 1.475, 0.874, 0.061, 0.684, 0.069, (i * PI) / 6)
  }
  if (motif === 'organ')
    for (let j = -4; j <= 4; j++) {
      let height = 0.634 - 0.11 * abs(j)
      tube(gold, j * 0.134, h + 0.038 + height * 0.5, Z + 0.287, 0.052, height)
    }
  if (motif === 'casks' || motif === 'milk' || motif === 'urns') {
    for (let j = 0; j < 3; j++) {
      let x = 0.599 + 0.207 * j,
        z = Z + 0.3 + (j % 2) * 0.253
      let col = motif === 'milk' ? 0x94a8b1 : motif === 'casks' ? wood : [0x526aa1, trim, accent][j]
      ball(col, x, 0.276, z, 0.21, 0.277, 0.21)
      tube(col, x, 0.421, z, 0.172, 0.197, motif === 'urns' ? 0.54 : 0.88)
      for (let y of [0.112, 0.427]) tube(gold, x, y, z, 0.18, 0.039)
      tube(col, x, 0.527, z, motif === 'urns' ? 0.12 : 0.168, 0.061)
    }
  }
}
function shopWindow({ motif, X, Z, soft, tube, ball, box }) {
  // Little window displays identify the high street trades.
  if (['bottles', 'candles', 'hats', 'fish', 'shoes', 'skates', 'truffles'].includes(motif)) {
    for (let s of [-1, 1])
      for (let j = -1; j <= 1; j++) {
        let x = s * (X + 0.28) * 0.51 + j * 0.14,
          z = Z + 0.214
        soft(wood, x, 0.409, z, 0.153, 0.053, 0.256)
        if (motif === 'candles' || motif === 'bottles') {
          let y = 0.568 + 0.047 * j
          tube(
            motif === 'candles' ? cream : [fir, 0x3959a7, 0xb64d2c][j + 1],
            x,
            y,
            z,
            0.055,
            2 * (y - 0.422),
          )
          tube(gold, x, 2 * y - 0.391, z, 0.027, 0.086)
          if (motif === 'candles') ball(-2, x, 2 * y - 0.329, z, 0.03, 0.06, 0.029)
        } else if (motif === 'truffles') ball(j === 0 ? cream : wood, x, 0.514, z, 0.075)
        else if (j === 0) {
          if (motif === 'hats') {
            tube(dark, x, 0.49, z, 0.201, 0.054)
            tube(dark, x, 0.594, z, 0.131, 0.19)
            tube(red, x, 0.547, z, 0.134, 0.058)
          } else if (motif === 'fish') {
            ball(0x56849a, x, 0.581, z, 0.156, 0.074, 0.051)
            ball(gold, x + 0.08, 0.59, z + 0.052, 0.022)
            box(0x438987, x - 0.159, 0.575, z, 0.111, 0.123, 0.031, 0.72)
          } else {
            let color = motif === 'skates' ? cream : wood
            soft(color, x, 0.536, z, 0.327, 0.123, 0.154)
            soft(color, x - 0.089, 0.63, z, 0.15, 0.174, 0.147)
            box(gold, x, 0.46, z, 0.369, 0.021, 0.036)
          }
        }
      }
  }
}

export { addMotifs, shopWindow }
