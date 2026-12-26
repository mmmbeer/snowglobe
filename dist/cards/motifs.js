// Vector stationery, drawn at the target resolution for previews and print.
const ivory = '#fff6df',
  gold = '#f0c378',
  pine = '#103e35',
  red = '#a11f31',
  navy = '#112842',
  blue = '#cce9fa'
const tau = 2 * Math.PI
function shape(g, color, path, stroke = 0) {
  g.beginPath()
  path()
  if (stroke) {
    g.lineWidth = stroke
    g.strokeStyle = color
    g.stroke()
  } else {
    g.fillStyle = color
    g.fill()
  }
}
const rect = (g, c, x, y, w, h, l) => shape(g, c, () => g.rect(x, y, w, h), l)
const dot = (g, c, x, y, r, l) => shape(g, c, () => g.arc(x, y, r, 0, tau), l)
const path = (g, c, p, l) => shape(g, c, () => p.forEach(([x, y]) => g.lineTo(x, y)), l)
function local(g, x, y, angle, scale, paint) {
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  g.scale(scale, scale)
  paint()
  g.restore()
}
function star(g, x, y, r, c = gold, n = 4) {
  path(
    g,
    c,
    Array.from({ length: 2 * n }, (_, i) => {
      const a = (i * Math.PI) / n,
        d = i % 2 ? r * 0.31 : r
      return [x + Math.sin(a) * d, y - Math.cos(a) * d]
    }),
  )
}
function flake(g, x, y, r, c = ivory) {
  local(g, x, y, 0, r / 20, () => {
    for (let i = 0; i < 6; i++) {
      g.rotate(tau / 6)
      path(
        g,
        c,
        [
          [0, 0],
          [0, 20],
        ],
        1.5,
      )
      for (let y of [9, 14])
        path(
          g,
          c,
          [
            [-5, y],
            [0, y + 4],
            [5, y],
          ],
          1.4,
        )
      dot(g, c, 0, 20, 1.8)
    }
  })
}
function sprig(g, x, y, angle, size = 1) {
  local(g, x, y, angle, size, () => {
    path(
      g,
      '#80653c',
      [
        [0, 0],
        [84, -8],
      ],
      2,
    )
    for (let i = 0; i < 22; i++) {
      const u = i * 3.5,
        len = 17 - i * 0.38
      for (let s of [-1, 1]) {
        path(
          g,
          ['#164737', '#367155', '#54906a'][i % 3],
          [
            [u, -u * 0.1],
            [u + len, -u * 0.1 + s * len * 0.8],
            [u + 5, -u * 0.1],
          ],
          1.6,
        )
      }
    }
  })
}
function holly(g, x, y, a = 0, s = 1) {
  local(g, x, y, a, s, () => {
    for (let angle of [-0.75, 0.24, 1.18]) {
      local(g, 0, 0, angle, 1, () => {
        shape(g, '#1b6246', () => {
          g.moveTo(2, 0)
          g.quadraticCurveTo(10, -3, 11, -14)
          g.quadraticCurveTo(19, -7, 28, -15)
          g.quadraticCurveTo(31, -5, 43, 0)
          g.quadraticCurveTo(31, 5, 28, 15)
          g.quadraticCurveTo(19, 7, 11, 14)
          g.quadraticCurveTo(10, 3, 2, 0)
        })
        path(
          g,
          '#9cb46a',
          [
            [4, 0],
            [37, 0],
          ],
          1.4,
        )
      })
    }
    for (let [u, v] of [
      [-4, 1],
      [4, 6],
      [5, -4],
    ]) {
      dot(g, red, u, v, 5.9)
      dot(g, '#ef4850', u - 1, v - 1, 4)
      dot(g, ivory, u - 2, v - 3, 1)
    }
  })
}
function tree(g, x, y, h, c) {
  for (let i = 0; i < 5; i++) {
    let w = h * (0.11 + 0.035 * i),
      b = y - h * (0.64 - i * 0.16)
    path(g, c, [
      [x - w, b],
      [x, b - h * 0.36],
      [x + w, b],
    ])
  }
}
function bauble(g, x, y, r, c) {
  rect(g, gold, x - 0.8, 0, 1.6, y - r)
  rect(g, gold, x - r * 0.16, y - r - 7, r * 0.32, 11)
  dot(g, c, x, y, r)
  dot(g, gold, x, y, r, 1.8)
  flake(g, x, y, r * 0.63)
}

export {
  ivory,
  gold,
  pine,
  red,
  navy,
  blue,
  tau,
  shape,
  rect,
  dot,
  path,
  local,
  star,
  flake,
  sprig,
  holly,
  tree,
  bauble,
}
