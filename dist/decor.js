// The radius sets the selection ring. Half-width and half-depth describe
// the solid base, leaving room for branches, ribbons and other overhangs.
export const additions = [
  ['porchTree', 'Porch Tree', 0.52, 0.29],
  ['guard', 'Nutcracker', 0.29, 0.22, 0.17],
  ['deer', 'Reindeer', 0.55, 0.45, 0.16],
  ['garland', 'Garland Rail', 0.76, 0.72, 0.08],
  ['lantern', 'Lantern', 0.21, 0.15],
  ['pole', 'North Pole', 0.41, 0.14],
  ['wreath', 'Wreath Stand', 0.45, 0.34, 0.12],
  ['bells', 'Silver Bells', 0.54, 0.51, 0.1],
  ['flowers', 'Poinsettias', 0.46, 0.42, 0.15],
  ['logs', 'Log Pile', 0.49, 0.45, 0.23],
  ['fire', 'Fire Pit', 0.49, 0.46],
  ['engine', 'Toy Train', 0.57, 0.54, 0.18],
  ['mint', 'Peppermint', 0.37, 0.13],
  ['flake', 'Ice Crystal', 0.53, 0.32, 0.16],
  ['fort', 'Snow Fort', 0.79, 0.74, 0.3],
  ['birdhouse', 'Birdhouse', 0.32, 0.14],
  ['skis', 'Skis', 0.33, 0.28, 0.1],
  ['bear', 'Teddy Bear', 0.34, 0.28, 0.24],
  ['candles', 'Candles', 0.34, 0.29, 0.16],
  ['stars', 'Star Lights', 0.99, 0.96, 0.08],
]
export const bases = new Map(additions.map(([id, , , x, z]) => [id, [x, z]]))
const litPieces = new Set([
  'lamp',
  'xmas',
  'arch',
  'porchTree',
  'lantern',
  'pole',
  'garland',
  'fire',
  'candles',
  'stars',
])
export const lights = (id) => litPieces.has(id)

export function decorate(id, { nested, box, soft, tube, ball, line, glow, star, wreath, pine, sign }) {
  const { PI, sin, cos } = Math
  const red = 0xc52a2c,
    gold = 0xe7a538,
    leaf = 0x0b533d,
    white = 0xf7fbff,
    cream = 0xffedc6,
    ink = 0x213344,
    wood = 0x77412e,
    blue = 0x25509a,
    ice = 0x60bae6,
    brown = 0xa45836
  const sides = [-1, 1]
  function bow(x, y, z) {
    for (const s of sides) {
      soft(red, x + s * 0.092, y, z, 0.16, 0.13, 0.08, s * 0.32)
      box(red, x + s * 0.066, y - 0.1, z, 0.07, 0.2, 0.04, s * 0.4)
    }
    ball(gold, x, y, z + 0.04, 0.063)
  }
  function posts(w, h, c) {
    for (const s of sides) {
      box(c, w * s, h / 2, 0, 0.108, h, 0.108)
      tube(gold, w * s, h - 0.04, 0, 0.084, 0.055)
      ball(white, w * s, h + 0.022, 0, 0.094, 0.071, 0.094)
    }
  }
  switch (id) {
    case 'porchTree':
      tube(red, 0, 0.17, 0, 0.179, 0.34, 1.38)
      tube(gold, 0, 0.3, 0, 0.25, 0.06)
      ball(white, 0, 0.345, 0, 0.24, 0.063, 0.24)
      nested(0, 0.29, 0, 0, 1, () => pine(1.67, leaf, true))
      for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 11 - j * 2; i++) {
          const a = (i * 2 * PI) / (11 - j * 2) + j,
            r = 0.383 - j * 0.085
          ball(i % 2 ? red : -2, r * sin(a), 0.555 + j * 0.334 + 0.023 * cos(3 * a), r * cos(a), 0.051)
        }
      }
      star(2.02, 0.157)
      break
    case 'guard':
      tube(gold, 0, 0.04, 0, 0.226, 0.08)
      for (const s of sides) {
        const x = s * 0.085
        tube(blue, x, 0.392, 0, 0.078, 0.27)
        tube(ink, x, 0.206, 0, 0.082, 0.265)
        soft(ink, x, 0.129, 0.05, 0.15, 0.1, 0.226)
        tube(red, s * 0.222, 0.728, 0, 0.064, 0.349)
        tube(gold, s * 0.222, 0.89, 0, 0.079, 0.068)
        ball(cream, s * 0.222, 0.521, 0, 0.069)
        ball(white, s * 0.159, 1.044, -0.032, 0.079, 0.203, 0.126)
      }
      tube(red, 0, 0.709, 0, 0.174, 0.428, 1.09)
      tube(ink, 0, 0.56, 0, 0.183, 0.08)
      for (let i = 0; i < 3; i++) soft(gold, 0, 0.68 + 0.085 * i, 0.174, 0.216, 0.032, 0.034)
      tube(cream, 0, 1.084, 0, 0.171, 0.347)
      tube(ink, 0, 1.426, 0, 0.196, 0.384, 1.16)
      for (const y of [1.265, 1.594]) tube(gold, 0, y, 0, y < 1.3 ? 0.21 : 0.235, 0.045)
      ball(red, 0, 1.428, 0.207, 0.073, 0.096, 0.035)
      soft(white, 0, 0.936, 0.166, 0.114, 0.203, 0.071)
      for (const s of sides) {
        ball(ink, s * 0.064, 1.139, 0.165, 0.026)
        soft(ink, s * 0.071, 1.026, 0.18, 0.163, 0.052, 0.05, -s * 0.25)
      }
      ball(brown, 0, 1.078, 0.189, 0.046)
      break
    case 'deer':
      ball(brown, 0, 0.518, 0, 0.412, 0.217, 0.189)
      ball(cream, -0.383, 0.627, 0, 0.104, 0.09, 0.083)
      line(brown, 0.238, 0.56, 0, 0.397, 0.898, 0, 0.136)
      ball(brown, 0.409, 0.929, 0, 0.193, 0.175, 0.154)
      ball(cream, 0.555, 0.872, 0, 0.126, 0.098, 0.117)
      ball(red, 0.675, 0.904, 0, 0.074)
      tube(red, 0.323, 0.737, 0, 0.155, 0.086, 1, 14, -0.42)
      ball(gold, 0.466, 0.683, 0, 0.057)
      for (const s of sides) {
        for (const t of sides) {
          line(brown, t * 0.234, 0.477, s * 0.104, t * 0.302, 0.06, s * 0.123, 0.051)
          tube(ink, t * 0.302, 0.053, s * 0.123, 0.064, 0.106)
        }
        ball(ink, 0.491, 0.973, s * 0.131, 0.027)
        ball(brown, 0.315, 1.008, s * 0.163, 0.102, 0.051, 0.078)
        line(wood, 0.38, 1.02, s * 0.073, 0.176, 1.38, s * 0.217, 0.028)
        line(wood, 0.28, 1.19, s * 0.14, 0.372, 1.34, s * 0.205, 0.022)
        line(wood, 0.243, 1.26, s * 0.169, 0.098, 1.285, s * 0.19, 0.021)
      }
      break
    case 'garland':
      posts(0.667, 0.843, red)
      for (let i = -10; i <= 10; i++) {
        const x = i * 0.064,
          y = 0.55 + 0.25 * x * x * 2
        ball(leaf, x, y, 0, 0.115, 0.129, 0.11)
        ball(white, x, y + 0.104, 0, 0.094, 0.041, 0.08)
        if (!(i % 2)) ball(i % 4 ? -2 : gold, x, y, 0.101, 0.052)
      }
      bow(0, 0.548, 0.142)
      break
    case 'lantern':
      soft(ink, 0, 0.059, 0, 0.33, 0.118, 0.33)
      soft(-1, 0, 0.277, 0, 0.263, 0.359, 0.263)
      for (const s of sides) for (const t of sides) box(gold, s * 0.134, 0.277, t * 0.134, 0.033, 0.36, 0.033)
      tube(ink, 0, 0.532, 0, 0.275, 0.176, 0.2, 4, 0, 0, PI / 4)
      for (let i = 0; i < 14; i++)
        ball(gold, 0.092 * sin(i * 0.449), 0.689 + 0.092 * cos(i * 0.449), 0, 0.023)
      glow(0, 0.26, 0.139, 1.15)
      break
    case 'pole':
      for (let i = 0; i < 16; i++) tube(i % 2 ? red : white, 0, 0.05 + i * 0.1, 0, 0.088, 0.102)
      tube(gold, 0, 0.067, 0, 0.148, 0.134)
      ball(-1, 0, 1.683, 0, 0.146)
      glow(0, 1.683, 0, 1)
      soft(red, 0, 1.241, 0.114, 1.064, 0.343, 0.088)
      sign('NORTH POLE', 1.241, 0.161, 1.02, red)
      soft(white, 0, 1.417, 0.111, 1.08, 0.064, 0.133)
      break
    case 'wreath':
      soft(wood, 0, 0.073, 0, 0.683, 0.146, 0.249)
      tube(wood, 0, 0.644, -0.081, 0.049, 1.225)
      wreath(0, 0.811, 0, 0.361)
      for (let i = 0; i < 24; i++) {
        const a = (i * PI) / 12
        ball(leaf, 0.364 * sin(a), 0.811 + 0.364 * cos(a), 0, 0.089)
        if (!(i % 3)) ball(i % 2 ? gold : red, 0.364 * sin(a), 0.811 + 0.364 * cos(a), 0.084, 0.044)
      }
      bow(0, 1.175, 0.116)
      break
    case 'bells':
      posts(0.466, 1.074, leaf)
      soft(wood, 0, 0.977, 0, 0.955, 0.101, 0.114)
      for (const s of sides)
        nested(s * 0.163, 0.905, 0, 0, 1, () => {
          ball(gold, 0, -0.027, 0, 0.052)
          ball(0x94a8b1, 0, -0.171, 0, 0.148)
          tube(0x94a8b1, 0, -0.288, 0, 0.176, 0.225, 0.81)
          tube(white, 0, -0.406, 0, 0.202, 0.053)
          ball(gold, 0, -0.445, 0, 0.07)
        })
      bow(0, 1, 0.105)
      break
    case 'flowers':
      soft(leaf, 0, 0.132, 0, 0.818, 0.262, 0.309)
      box(gold, 0, 0.213, 0, 0.85, 0.04, 0.33)
      for (let i = -1; i <= 1; i++)
        nested(i * 0.258, 0.363 + 0.057 * cos(i * 2), 0.034, i * 0.39, 1, () => {
          ball(leaf, 0, -0.047, 0, 0.18, 0.129, 0.164)
          for (let k = 0; k < 6; k++) {
            const a = (k * PI) / 3
            soft(red, 0.083 * sin(a), 0.083 * cos(a), 0.122, 0.074, 0.146, 0.042, -a)
          }
          ball(gold, 0, 0, 0.158, 0.043)
        })
      break
    case 'logs':
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 4 - j; i++) {
          const x = (i - (3 - j) / 2) * 0.219,
            y = 0.107 + 0.19 * j
          tube(wood, x, y, 0, 0.113, 0.46, 1, 12, 0, PI / 2)
          for (const s of sides) tube(cream, x, y, s * 0.23, 0.085, 0.012, 1, 12, 0, PI / 2)
          if (j === 2) ball(white, x, y + 0.108, 0, 0.16, 0.07, 0.26)
        }
      break
    case 'fire':
      tube(ink, 0, 0.042, 0, 0.38, 0.084)
      for (let i = 0; i < 10; i++)
        nested(0, 0, 0, (i * PI) / 5, 1, () => {
          soft(0x847069, 0, 0.101, 0.37, 0.232, 0.191, 0.161)
          tube(i % 2 ? -3 : -1, 0, 0.297, 0.128, 0.092, 0.28 + 0.14 * cos(i * 2), 0.03, 7, 0.24)
        })
      tube(-2, 0, 0.334, 0, 0.123, 0.537, 0.01, 8, -0.162)
      glow(0, 0.406, 0, 1.73)
      break
    case 'engine':
      box(ink, 0, 0.198, 0, 1.044, 0.116, 0.34)
      soft(red, -0.292, 0.417, 0, 0.348, 0.44, 0.347)
      soft(leaf, -0.292, 0.672, 0, 0.451, 0.082, 0.44)
      tube(leaf, 0.172, 0.385, 0, 0.161, 0.57, 1, 16, PI / 2)
      tube(gold, 0.464, 0.385, 0, 0.163, 0.051, 1, 16, PI / 2)
      tube(ink, 0.312, 0.582, 0, 0.081, 0.234, 1.44)
      for (const s of sides) {
        box(cream, -0.292, 0.492, s * 0.173, 0.18, 0.16, 0.023)
        for (const x of [-0.347, 0, 0.347]) {
          tube(red, x, 0.136, s * 0.183, 0.131, 0.064, 1, 14, 0, PI / 2)
          ball(gold, x, 0.136, s * 0.221, 0.05)
        }
      }
      break
    case 'mint':
      tube(cream, 0, 0.452, 0, 0.042, 0.904)
      tube(white, 0, 0.935, 0, 0.342, 0.117, 1, 30, 0, PI / 2)
      for (let i = 0; i < 9; i++)
        for (let j = 1; j <= 6; j++) {
          const a = (i * PI * 2) / 9 + j * 0.081
          ball(
            red,
            j * 0.046 * sin(a),
            0.935 + j * 0.046 * cos(a),
            0,
            0.014 + j * 0.008,
            0.014 + j * 0.008,
            0.077,
          )
        }
      bow(0, 0.546, 0.05)
      break
    case 'flake':
      soft(ice, 0, 0.088, 0, 0.633, 0.176, 0.347)
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3,
          x = sin(a),
          y = cos(a)
        line(ice, 0, 0.68, 0, 0.551 * x, 0.68 + 0.551 * y, 0, 0.057)
        for (const s of sides)
          line(
            white,
            0.273 * x,
            0.68 + 0.273 * y,
            0,
            0.419 * x + s * 0.134 * y,
            0.68 + 0.419 * y - s * 0.134 * x,
            0,
            0.036,
          )
      }
      ball(white, 0, 0.68, 0, 0.127)
      break
    case 'fort':
      for (let i = -1; i <= 1; i++) {
        soft(white, i * 0.49, 0.151, 0, 0.476, 0.303, 0.51)
        soft(white, i * 0.49, 0.425, 0, 0.476, 0.23, 0.51)
        soft(white, i * 0.49, 0.641, 0, 0.247, 0.212, 0.47)
      }
      tube(wood, 0, 1, 0, 0.028, 0.653)
      box(red, 0.161, 1.179, 0, 0.324, 0.235, 0.043)
      ball(gold, 0, 1.35, 0, 0.052)
      break
    case 'birdhouse':
      tube(wood, 0, 0.544, 0, 0.061, 1.088)
      soft(red, 0, 1.213, 0, 0.435, 0.488, 0.384)
      for (const s of sides) {
        box(leaf, s * 0.137, 1.49, 0, 0.367, 0.071, 0.508, -s * 0.55)
        soft(white, s * 0.137, 1.536, 0, 0.368, 0.068, 0.524, -s * 0.55)
      }
      tube(ink, 0, 1.272, 0.193, 0.086, 0.016, 1, 16, 0, PI / 2)
      tube(wood, 0, 1.112, 0.266, 0.02, 0.149, 1, 10, 0, PI / 2)
      break
    case 'skis':
      for (const s of sides) {
        const z = s * 0.042
        soft(s > 0 ? red : blue, 0, 0.655, z, 0.141, 1.386, 0.072, s * 0.378)
        ball(cream, -s * 0.253, 1.291, z + 0.04, 0.07, 0.088, 0.078)
        soft(ink, -s * 0.072, 0.837, z + 0.056, 0.137, 0.185, 0.071, s * 0.378)
      }
      bow(0, 0.638, 0.105)
      break
    case 'bear':
      ball(brown, 0, 0.265, 0, 0.248, 0.265, 0.194)
      ball(brown, 0, 0.606, 0, 0.247, 0.223, 0.211)
      for (const s of sides) {
        ball(brown, s * 0.197, 0.763, 0, 0.109)
        ball(cream, s * 0.197, 0.763, 0.071, 0.063)
        ball(ink, s * 0.096, 0.635, 0.185, 0.031)
        ball(brown, s * 0.253, 0.308, 0, 0.094, 0.158, 0.1)
        ball(brown, s * 0.155, 0.103, 0.155, 0.128, 0.112, 0.16)
        ball(cream, s * 0.155, 0.103, 0.286, 0.068, 0.063, 0.035)
      }
      ball(cream, 0, 0.534, 0.184, 0.116, 0.09, 0.084)
      ball(ink, 0, 0.565, 0.258, 0.04)
      bow(0, 0.387, 0.183)
      break
    case 'candles':
      ball(leaf, 0, 0.066, 0, 0.345, 0.084, 0.226)
      for (const [x, z, h] of [
        [0, -0.077, 0.61],
        [-0.18, 0.057, 0.42],
        [0.158, 0.085, 0.311],
      ]) {
        tube(x ? red : cream, x, h / 2 + 0.065, z, 0.093, h)
        tube(gold, x, 0.155, z, 0.098, 0.036)
        ball(-1, x, h + 0.149, z, 0.043, 0.085, 0.043)
        glow(x, h + 0.149, z, 0.569)
      }
      break
    case 'stars':
      posts(0.904, 1.657, leaf)
      for (let i = -8; i <= 8; i++) {
        const x = i * 0.113,
          y = 1.316 + 0.28 * x * x
        if (i < 8) line(ink, x, y, 0, x + 0.113, 1.316 + 0.28 * (x + 0.113) ** 2, 0, 0.017)
        if (!(i % 4))
          nested(x, y - 0.195, 0, 0, 1, () => {
            tube(gold, 0, 0.145, 0, 0.013, 0.102)
            star(0, 0.123)
          })
        else ball(-2, x, y, 0, 0.036)
      }
      break
  }
}
