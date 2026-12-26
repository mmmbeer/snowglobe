import { rect, gold, star, navy, dot, ivory, path, tree, pine, red, shape, holly, sprig, local, tau, flake, blue } from './motifs.js'
import { wash, teal, white, snowbank, brass, plum, bell, train, burst, poinsettia, fold, lantern } from './landscape-motifs.js'

export function landscape(g, art) {
  const border = (d, c, l = 1) => rect(g, c, d, d, 700 - 2 * d, 500 - 2 * d, l)
  const pair = (fn) => {
    for (const s of [-1, 1]) fn(s)
  }
  const rule = (x, y, len, c = gold) => {
    star(g, x, y, 8, c)
    pair((s) => rect(g, c, x + s * 16, y - 0.7, s * len, 1.4))
  }
  wash(g, true, 225, navy)
  wash(g, false, 155, navy)
  if (['eve', 'bells', 'express', 'robin', 'fold', 'cameo', 'parcel', 'book', 'twins'].includes(art)) {
    wash(g, true, 183, navy)
  }
  switch (art) {
    case 'eve':
      border(15, gold, 1.6)
      border(20, gold, 0.65)
      for (const [x, y, r] of [
        [47, 114, 11],
        [82, 60, 21],
        [110, 136, 6],
        [70, 170, 7],
      ]) {
        pair((s) => {
          const u = 350 + s * (350 - x)
          rect(g, gold, u - 0.5, 19, 1, y - r - 4)
          star(g, u, y, r)
          dot(g, ivory, u, y, 2)
        })
      }
      pair((s) => rule(350 + s * 251, 451, 21))
      break
    case 'summit':
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 9; i++) {
          const x = 90 * i + j * 54,
            y = 312 + 64 * j + Math.sin(i * 4) * 24 + Math.min(i, 8 - i) * 13
          const c = j ? teal : '#5b8593'
          path(g, c, [
            [x - 94, 422],
            [x, y],
            [x + 99, 422],
          ])
          path(g, white, [
            [x - 29, y + (422 - y) * 0.31],
            [x, y],
            [x + 33, y + (422 - y) * 0.34],
            [x + 4, y + 12],
            [x - 8, y + 19],
            [x - 10, y + 13],
          ])
        }
      snowbank(g, 390, white)
      pair((s) => {
        for (let i = 0; i < 5; i++) tree(g, 350 + s * (255 + i * 22), 488 - i * 6, 46 + i * 15, pine)
      })
      break
    case 'mail':
      rect(g, ivory, 394, 0, 306, 500)
      for (let y = 0; y < 525; y += 19) dot(g, ivory, 394, y, 10)
      rect(g, brass, 410, 30, 1, 440)
      border(14, red, 1.5)
      g.setLineDash([5, 5])
      rect(g, red, 570, 40, 83, 92, 4)
      g.setLineDash([])
      rect(g, pine, 577, 47, 69, 78)
      tree(g, 612, 115, 51, ivory)
      star(g, 612, 62, 9)
      for (let j = 0; j < 4; j++)
        shape(
          g,
          brass,
          () => {
            g.moveTo(458, 74 + j * 8)
            g.bezierCurveTo(500, 35 + j * 8, 535, 110 + j * 8, 588, 74 + j * 8)
          },
          1.4,
        )
      rule(546, 297, 69, brass)
      holly(g, 547, 412, 1.28, 0.98)
      break
    case 'bells':
      wash(g, true, 192, plum)
      pair((s) => {
        const x = 350 + s * 269
        rect(g, gold, x - 1, 0, 2, 55)
        bell(g, x - 12, 55, 0.29)
        bell(g, x + 12, 55, -0.29)
        holly(g, x, 55, -1.85, 0.94)
      })
      rect(g, plum, 0, 414, 700, 86)
      rect(g, gold, 0, 419, 700, 2)
      for (const x of [70, 630]) star(g, x, 455, 15, gold, 8)
      break
    case 'express':
      train(g)
      for (const x of [45, 655]) {
        tree(g, x, 415, 142, pine)
        star(g, x, 270, 10)
      }
      pair((s) => star(g, 350 + s * 202, 67, 11))
      break
    case 'robin':
      snowbank(g, 389, ivory)
      shape(
        g,
        '#734027',
        () => {
          g.moveTo(701, 405)
          g.quadraticCurveTo(620, 400, 494, 339)
        },
        6,
      )
      for (let i = 0; i < 5; i++) sprig(g, 552 + i * 35, 367 + i * 11, 2.84, 0.59)
      local(g, 594, 340, -0.14, 1, () => {
        path(
          g,
          '#754531',
          [
            [-8, 19],
            [-8, 40],
            [-19, 40],
          ],
          3,
        )
        path(g, '#6b453e', [
          [12, -1],
          [64, -23],
          [28, 15],
        ])
        dot(g, '#81564a', 0, -3, 34)
        dot(g, '#714637', -22, -25, 23)
        dot(g, '#ef6c3c', -17, -10, 25)
        shape(g, '#563a34', () => g.ellipse(15, -4, 27, 14, -0.3, 0, tau))
        path(g, navy, [
          [-44, -31],
          [-59, -26],
          [-42, -22],
        ])
        dot(g, navy, -30, -30, 4)
        dot(g, white, -31, -31, 1.3)
      })
      holly(g, 639, 395, 1.57, 0.96)
      break
    case 'ginger':
      for (const y of [0, 397]) {
        const h = y ? 103 : 146
        rect(g, '#934725', 0, y, 700, h)
        const edge = y ? y : y + h
        for (let x = 0; x <= 700; x += 27) {
          dot(g, '#934725', x, edge, 15)
          dot(g, ivory, x, edge, 6)
          dot(g, x % 2 ? red : teal, x, edge, 3.8)
        }
      }
      g.setLineDash([4, 6])
      border(14, ivory, 3)
      g.setLineDash([])
      for (let x of [60, 640]) for (let y of [79, 447]) flake(g, x, y, 26)
      break
    case 'bend':
      shape(g, pine, () => {
        g.moveTo(0, 0)
        g.lineTo(312, 0)
        g.bezierCurveTo(168, 200, 382, 280, 247, 500)
        g.lineTo(0, 500)
      })
      shape(
        g,
        gold,
        () => {
          g.moveTo(327, 0)
          g.bezierCurveTo(183, 200, 397, 280, 262, 500)
        },
        2,
      )
      rule(132, 277, 48)
      for (let i = 0; i < 6; i++) {
        sprig(g, 0, i * 16, 0.23 + i * 0.1, 1.5 - i * 0.14)
        sprig(g, 0, 499 - i * 17, -0.16 - i * 0.1, 1.67 - i * 0.14)
      }
      holly(g, 47, 42, 0.3, 1.1)
      holly(g, 45, 451, -0.89)
      break
    case 'fireworks':
      wash(g, true, 220, '#311e48')
      pair((s) => {
        burst(g, 350 + s * 249, 85, 54, gold)
        burst(g, 350 + s * 305, 153, 35, '#ffa3a0')
        burst(g, 350 + s * 183, 136, 28, blue)
      })
      rule(350, 415, 80)
      break
    case 'petals':
      rect(g, ivory, 0, 367, 700, 133)
      rect(g, gold, 0, 367, 700, 3)
      pair((s) => {
        const x = 350 + s * 263
        sprig(g, x, 424, -1.18, 1.08)
        sprig(g, x, 418, 2.14, 1.22)
        poinsettia(g, x, 422, 1.03)
        poinsettia(g, x + s * 52, 378, 0.62)
        poinsettia(g, x - s * 44, 37, 0.5)
      })
      break
    case 'glass':
      border(14, blue, 4)
      rect(g, '#19394b', 0, 408, 700, 92)
      rect(g, blue, 0, 408, 700, 3)
      for (const x of [16, 684])
        for (let j = 0; j < 15; j++) {
          const size = 11 + Math.cos(j * 2) * 5
          flake(g, x, 33 + j * 26, size, blue)
        }
      for (const x of [77, 623]) flake(g, x, 62, 27, white)
      flake(g, 350, 449, 21, blue)
      break
    case 'fold':
      wash(g, true, 211, pine)
      for (let s of [-1, 1]) {
        fold(g, 350 + s * 294, 64, 44, red)
        fold(g, 350 + s * 220, 123, 33, brass)
        fold(g, 350 + s * 312, 163, 20, teal)
      }
      rect(g, pine, 0, 412, 700, 88)
      rule(350, 419, 172)
      break
    case 'lamps':
      wash(g, false, 202, '#0a1b32')
      pair((s) => {
        lantern(g, 350 + s * 272)
        star(g, 350 + s * 187, 53, 11)
      })
      break
    case 'flags':
      for (let i = 0; i < 19; i++) {
        const x = i * 38 + 8,
          y = 29 - ((x - 350) / 69) ** 2
        rect(g, ivory, x - 19, y - 4, 38, 2)
        path(g, [red, pine, brass][i % 3], [
          [x - 17, y - 3],
          [x + 17, y - 3],
          [x, y + 23],
        ])
        dot(g, white, x, y + 5, 3)
      }
      rect(g, ivory, 0, 406, 700, 94)
      for (let x = 0; x <= 700; x += 20) dot(g, ivory, x, 406, 11)
      holly(g, 350, 446, 1.37, 0.7)
      break
    case 'cameo':
      for (let x of [104, 196]) flake(g, x, 61, 17)
      rule(350, 411, 92)
      break
    case 'parcel':
      rect(g, red, 452, 0, 248, 500)
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < 19; j++) star(g, 467 + i * 25, 12 + j * 27, 4, '#f5be8270')
      rect(g, gold, 453, 0, 11, 500)
      rect(g, gold, 452, 222, 248, 20)
      rect(g, gold, 559, 0, 20, 500)
      for (let s of [-1, 1]) shape(g, gold, () => g.ellipse(569 + s * 26, 86, 31, 14, -s * 0.53, 0, tau), 7)
      dot(g, ivory, 569, 99, 9)
      break
    case 'mantel':
      rect(g, '#692935', 0, 0, 242, 500)
      for (let i = 0; i < 8; i++) sprig(g, 12 + i * 24, 64, 0.28, 0.64)
      holly(g, 130, 65, 1.33, 0.86)
      rect(g, plum, 0, 383, 700, 117)
      rect(g, gold, 0, 383, 700, 3)
      for (let x of [81, 133, 185]) star(g, x, 442, 13, gold, 8)
      break
    case 'twins':
      border(15, gold)
      break
    case 'book':
      rect(g, ivory, 430, 0, 270, 500)
      for (let y = 0; y < 500; y += 19) {
        dot(g, ivory, 430, y, 9)
        dot(g, brass, 435, y, 3)
      }
      rect(g, pine, 461, 29, 209, 441)
      rect(g, gold, 466, 34, 199, 431, 1.5)
      rule(565, 244, 49)
      break
    case 'daytrip':
      snowbank(g, 342, ivory)
      pair((s) => {
        flake(g, 350 + s * 269, 73, 25, blue)
        flake(g, 350 + s * 191, 110, 10)
      })
      break
  }
}
