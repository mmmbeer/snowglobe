import { rect, local, shape, path, tau, red, dot, gold, ivory, blue, navy, holly, star } from './motifs.js'

const scarlet = '#ca3840',
  teal = '#14655d',
  brass = '#b5894d',
  plum = '#521d33',
  white = '#fffdf3'
function wash(g, top, reach, c) {
  const y = top ? 0 : 500,
    distance = top ? reach : -reach
  const tint = g.createLinearGradient(0, y, 0, y + distance)
  tint.addColorStop(0, c + 'fb')
  tint.addColorStop(0.48, c + 'bc')
  tint.addColorStop(1, c + '00')
  rect(g, tint, 0, y, 700, distance)
}
function petal(g, x, y, size, angle, color) {
  local(g, x, y, angle, size, () => {
    shape(g, color, () => {
      g.moveTo(0, 0)
      g.bezierCurveTo(-18, -16, -9, -28, 0, -46)
      g.bezierCurveTo(9, -29, 19, -16, 0, 0)
    })
    path(
      g,
      '#fff3c45e',
      [
        [0, 0],
        [0, -36],
      ],
      1,
    )
  })
}
function poinsettia(g, x, y, size) {
  local(g, x, y, 0.2, size, () => {
    for (let i = 0; i < 6; i++) petal(g, 0, 0, 1.36, (i * tau) / 6 + 0.2, teal)
    for (let i = 0; i < 8; i++) petal(g, 0, 0, 1.05, (i * tau) / 8, red)
    for (let i = 0; i < 6; i++) petal(g, 0, 0, 0.71, (i * tau) / 6 + 0.36, scarlet)
    for (let i = 0; i < 7; i++) dot(g, gold, 6 * Math.sin((tau * i) / 7), 6 * Math.cos((tau * i) / 7), 3)
    dot(g, ivory, 0, 0, 3)
  })
}
function bell(g, x, y, angle) {
  local(g, x, y, angle, 1, () => {
    dot(g, gold, 0, 0, 8, 3)
    dot(g, gold, 0, 55, 8)
    shape(g, blue, () => {
      g.moveTo(-29, 52)
      g.bezierCurveTo(-12, 28, -27, 4, 0, 4)
      g.bezierCurveTo(27, 4, 12, 28, 29, 52)
      g.closePath()
    })
    shape(
      g,
      white,
      () => {
        g.moveTo(-14, 35)
        g.quadraticCurveTo(-13, 10, -4, 11)
      },
      4,
    )
    rect(g, brass, -27, 43, 54, 4)
    rect(g, ivory, -31, 49, 62, 6)
  })
}
function train(g) {
  const dark = '#0e2937'
  rect(g, dark, 0, 417, 700, 83)
  rect(g, gold, 0, 417, 700, 2)
  for (let x = -28; x < 482; x += 87) {
    rect(g, red, x, 383, 79, 27)
    rect(g, dark, x - 2, 377, 83, 9)
    rect(g, white, x - 1, 377, 81, 4)
    for (let j = 0; j < 5; j++) rect(g, gold, x + 5 + j * 15, 390, 9, 11)
    for (let j of [12, 63]) dot(g, dark, x + j, 412, 7)
    rect(g, dark, x, 405, 90, 5)
  }
  rect(g, teal, 500, 358, 43, 52)
  rect(g, dark, 494, 352, 55, 7)
  rect(g, gold, 509, 366, 23, 19)
  rect(g, red, 542, 378, 58, 27)
  rect(g, brass, 588, 377, 7, 27)
  path(g, dark, [
    [567, 379],
    [561, 349],
    [587, 349],
    [580, 379],
  ])
  dot(g, gold, 602, 389, 6)
  rect(g, dark, 495, 402, 116, 6)
  for (let [x, r] of [
    [522, 16],
    [554, 12],
    [583, 10],
  ]) {
    dot(g, dark, x, 418 - r, r)
    dot(g, brass, x, 418 - r, r - 3, 2)
    dot(g, ivory, x, 418 - r, 2)
  }
  for (let [x, y, r] of [
    [573, 338, 6],
    [565, 326, 8],
    [551, 316, 10],
    [534, 313, 12],
  ])
    dot(g, '#ffffffae', x, y, r)
}
function lantern(g, x) {
  local(g, x, 416, 0, 1, () => {
    rect(g, navy, -5, -138, 10, 146)
    dot(g, navy, 0, -222, 7, 3)
    path(g, '#ffdb8a', [
      [-23, -193],
      [23, -193],
      [16, -140],
      [-16, -140],
    ])
    path(
      g,
      navy,
      [
        [-25, -193],
        [-16, -140],
        [16, -140],
        [25, -193],
      ],
      5,
    )
    rect(g, navy, -2, -193, 4, 53)
    path(g, navy, [
      [-34, -191],
      [0, -221],
      [34, -191],
    ])
    path(
      g,
      ivory,
      [
        [-32, -196],
        [0, -222],
        [32, -196],
      ],
      5,
    )
    rect(g, navy, -23, -141, 46, 7)
    holly(g, 0, -115, 1.42, 0.84)
    rect(g, navy, -11, -16, 22, 33)
    rect(g, navy, -18, 12, 36, 6)
  })
}
function burst(g, x, y, r, c) {
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24,
      l = r * (i % 2 ? 0.71 : 1)
    local(g, x, y, a, 1, () => {
      path(
        g,
        c,
        [
          [0, l * 0.21],
          [0, l * 0.74],
        ],
        1.4,
      )
      dot(g, c, 0, l * 0.86, 2)
      if (i % 2 === 0) star(g, 0, l, 5, c)
    })
  }
}
function fold(g, x, y, r, c) {
  rect(g, gold, x - 0.75, 0, 1.5, y)
  local(g, x, y, 0, r, () => {
    for (let i = 0; i < 5; i++) {
      path(g, c, [
        [0, 0],
        [-0.22, -0.31],
        [0, -1],
      ])
      path(g, ivory, [
        [0, 0],
        [0.22, -0.31],
        [0, -1],
      ])
      g.rotate(tau / 5)
    }
  })
}
function snowbank(g, y, c) {
  shape(g, c, () => {
    g.moveTo(0, y - 34)
    g.bezierCurveTo(210, y + 10, 350, y + 11, 519, y - 12)
    g.quadraticCurveTo(607, y - 30, 700, y - 24)
    g.lineTo(700, 500)
    g.lineTo(0, 500)
  })
}

export { wash, teal, white, snowbank, brass, plum, bell, train, burst, poinsettia, fold, lantern }
