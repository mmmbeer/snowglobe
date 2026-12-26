import { navy, rect, dot, star, gold, local, sprig, holly, shape, ivory, tau, path, red, pine, flake, blue, tree, bauble } from './motifs.js'

function fade(g, top, extent, c = navy) {
  const a = top ? 0 : 700,
    b = top ? extent : 700 - extent
  const color = g.createLinearGradient(0, a, 0, b)
  color.addColorStop(0, c + 'f2')
  color.addColorStop(0.49, c + 'a8')
  color.addColorStop(1, c + '00')
  rect(g, color, 0, a, 500, b - a)
}
function stationery(g, art) {
  const border = (d, c, w = 1) => rect(g, c, d, d, 500 - d * 2, 700 - d * 2, w)
  const rule = (y, c, l = 126) => {
    for (const s of [-1, 1]) {
      rect(g, c, 250 + s * 17, y - 0.65, s * l, 1.3)
      dot(g, c, 250 + s * (l + 17), y, 2.2)
    }
    star(g, 250, y, 10, c)
  }
  const opaque = (c, window) => {
    g.beginPath()
    g.rect(0, 0, 500, 700)
    window()
    g.fillStyle = c
    g.fill('evenodd')
    g.beginPath()
    window()
    g.strokeStyle = gold
    g.lineWidth = 3
    g.stroke()
  }
  const boughs = () => {
    for (let [x, y, a] of [
      [0, 0, 0],
      [500, 0, Math.PI / 2],
      [500, 700, Math.PI],
      [0, 700, -Math.PI / 2],
    ]) {
      local(g, x, y, a, 1, () => {
        for (let i = 0; i < 5; i++) {
          sprig(g, 5 + i * 21, 8, 0.18, 0.96 - i * 0.08)
          sprig(g, 8, 5 + i * 21, 1.38, 0.96 - i * 0.08)
        }
        holly(g, 31, 31, 0.53, 1.05)
      })
    }
  }
  fade(g, true, 340)
  // Keep lettering readable when a close camera puts a roof behind it.
  const band = (center, width) => {
    const tint = g.createLinearGradient(0, center - width, 0, center + width)
    for (let [pos, alpha] of [
      [0, '00'],
      [0.4, 'b0'],
      [0.6, 'b0'],
      [1, '00'],
    ])
      tint.addColorStop(pos, navy + alpha)
    rect(g, tint, 0, center - width, 500, width * 2)
  }
  if (['wreath', 'lockets', 'bauble'].includes(art)) {
    band(art === 'lockets' ? 281 : 303, 62)
    fade(g, false, 223)
  }
  if (['star', 'deco', 'lights', 'flake', 'candles', 'film'].includes(art)) fade(g, true, 298)
  fade(g, false, 192)
  switch (art) {
    case 'star':
      border(18, gold, 1.5)
      border(23, gold, 0.7)
      for (let [x, y, r] of [
        [250, 53, 21],
        [208, 55, 6],
        [292, 55, 6],
        [68, 209, 10],
        [432, 209, 10],
        [104, 231, 5],
        [396, 231, 5],
        [250, 661, 7],
      ])
        star(g, x, y, r)
      rule(583, gold, 77)
      for (const x of [18, 482]) for (const y of [18, 682]) dot(g, gold, x, y, 5)
      break
    case 'holly':
      shape(g, ivory, () => {
        g.moveTo(0, 0)
        g.lineTo(500, 0)
        g.lineTo(500, 163)
        g.quadraticCurveTo(250, 244, 0, 163)
      })
      rect(g, ivory, 0, 563, 500, 137)
      border(16, '#bd954f', 1.5)
      boughs()
      rule(583, '#b89149', 58)
      break
    case 'globe':
      opaque('#e2f0ed', () => {
        g.moveTo(467, 328)
        g.arc(250, 328, 217, 0, tau)
      })
      path(g, '#743523', [
        [123, 503],
        [377, 503],
        [401, 550],
        [99, 550],
      ])
      rect(g, gold, 99, 544, 302, 5)
      rect(g, red, 116, 501, 268, 12)
      dot(g, '#ffffff6b', 250, 328, 208, 3)
      shape(g, '#ffffffaa', () => g.arc(250, 328, 197, 3.5, 4.3), 8)
      rect(g, pine, 0, 0, 500, 110)
      rule(674, '#9a7033', 67)
      for (const x of [47, 453]) flake(g, x, 65, 17)
      break
    case 'velvet':
      fade(g, true, 235, red)
      rule(55, gold, 89)
      for (let x of [0, 500])
        path(g, '#67152b', [
          [x, 545],
          [x === 0 ? 78 : 422, 545],
          [x === 0 ? 78 : 422, 634],
          [x, 634],
          [x === 0 ? 28 : 472, 590],
        ])
      rect(g, red, 29, 528, 442, 99)
      rect(g, gold, 34, 534, 432, 87, 1.6)
      border(16, gold)
      break
    case 'arch':
      opaque(pine, () => {
        g.moveTo(44, 510)
        g.arc(250, 283, 206, Math.PI, tau)
        g.lineTo(456, 510)
        g.closePath()
      })
      border(18, gold)
      border(23, gold, 0.6)
      for (let x of [66, 434]) star(g, x, 83, 19)
      star(g, 250, 50, 18)
      break
    case 'stripe':
      rect(g, ivory, 0, 0, 500, 201)
      rect(g, ivory, 0, 556, 500, 144)
      border(12, ivory, 24)
      g.setLineDash([12, 10, 3, 10])
      border(12, red, 17)
      g.setLineDash([])
      border(26, pine, 2)
      rule(52, red, 82)
      rule(583, red, 58)
      break
    case 'flake':
      fade(g, true, 295, '#1f5076')
      fade(g, false, 190, '#1f5076')
      for (let i = 0; i < 22; i++) {
        let x = (i * 79) % 487,
          y = i % 2 ? 10 + i * 1.3 : 695 - i * 1.4
        flake(g, x, y, 7 + ((i * 19) % 26), i % 3 ? '#b9eaffaa' : ivory)
      }
      for (let x of [21, 479]) for (let y of [130, 214, 573]) flake(g, x, y, y === 214 ? 32 : 18)
      rule(211, blue, 87)
      break
    case 'post':
      opaque(ivory, () => g.rect(38, 139, 424, 371))
      g.setLineDash([14, 9])
      border(15, red, 6)
      g.lineDashOffset = 11.5
      g.setLineDash([6, 17])
      border(15, navy, 6)
      g.setLineDash([])
      rule(45, red, 99)
      rect(g, navy, 47, 652, 406, 1)
      local(g, 416, 501, -0.32, 1, () => {
        dot(g, red, 0, 0, 42, 2)
        dot(g, red, 0, 0, 36, 1)
        flake(g, 0, 0, 24, red)
        for (let y of [-9, 0, 9])
          shape(
            g,
            red,
            () => {
              g.moveTo(-129, y)
              g.bezierCurveTo(-90, y - 12, -77, y + 12, -37, y)
            },
            1.5,
          )
      })
      break
    case 'candles':
      fade(g, true, 310, '#42192a')
      fade(g, false, 200, '#42192a')
      border(17, gold, 1.5)
      for (let x of [48, 452]) {
        for (let i of [-1, 0, 1]) {
          let h = i ? 56 : 96,
            u = x + i * 21
          rect(g, ivory, u - 9, 670 - h, 18, h)
          dot(g, gold, u, 659 - h, 7)
          path(g, gold, [
            [u - 7, 659 - h],
            [u + 2, 637 - h],
            [u + 7, 659 - h],
          ])
          dot(g, ivory, u, 660 - h, 4)
        }
        holly(g, x, 663, -1.85, 0.94)
      }
      rule(57, gold, 65)
      break
    case 'forest':
      rect(g, pine, 0, 523, 500, 177)
      for (let i = 0; i < 27; i++)
        tree(g, i * 20, 526, 25 + Math.sin(i * 1.5) ** 2 * 30 + Math.abs(i - 12) * 4, pine)
      for (let x of [28, 472]) tree(g, x, 535, 158, pine)
      for (let i = 0; i < 18; i++) star(g, (i * 127) % 500, 42 + ((i * 37) % 123), i % 3 ? 4 : 11)
      break
    case 'deco':
      for (let j = 0; j < 3; j++) border(14 + j * 5, gold, j === 1 ? 2 : 0.7)
      for (let [x, y, a] of [
        [19, 19, 0],
        [481, 19, 1.57],
        [481, 681, 3.14],
        [19, 681, 4.71],
      ]) {
        local(g, x, y, a, 1, () => {
          for (let i = 0; i <= 9; i++)
            path(
              g,
              gold,
              [
                [0, 0],
                [72 - 8 * i, 8 * i],
              ],
              1.2,
            )
        })
      }
      for (let i = -6; i <= 6; i++)
        path(
          g,
          gold,
          [
            [250 + i * 4, 73],
            [250 + i * 9, 40 + Math.abs(i) * 4],
          ],
          1.6,
        )
      rule(586, gold, 115)
      break
    case 'knit':
      rect(g, ivory, 0, 0, 500, 208)
      rect(g, ivory, 0, 546, 500, 154)
      for (let y of [45, 652]) {
        rect(g, red, 0, y - 45, 500, 90)
        for (let x = 2; x < 530; x += 62) {
          for (let j = -4; j < 5; j++)
            for (let k = -4; k < 5; k++)
              if (Math.abs(k) === Math.abs(j) || Math.abs(j) + Math.abs(k) === 4 || !k || !j)
                rect(g, ivory, x + j * 5, y + k * 5, 4, 4)
          for (let s of [-1, 1])
            for (let j = 0; j < 12; j++) rect(g, ivory, x + j * 5, y + s * (32 + 4 * (j % 2)), 4, 4)
        }
      }
      break
    case 'lights':
      for (let j = 0; j < 2; j++) {
        const wire = (x) => 12 + j * 18 + 47 * Math.sin(x * 0.008 + j * 0.95)
        path(
          g,
          pine,
          Array.from({ length: 101 }, (_, i) => [5 * i, wire(i * 5)]),
          3,
        )
        for (let i = 0; i < 12; i++) {
          const x = 7 + 44 * i + j * 16,
            y = wire(x)
          local(g, x, y, Math.sin(i) * 0.35, 1, () => {
            rect(g, pine, -4, -1, 8, 9)
            const c = ['#ff6560', '#ffdb68', '#75f0c0', '#9fdbff'][i % 4]
            dot(g, c + '44', 0, 14, 15)
            shape(g, c, () => g.ellipse(0, 15, 6, 10, 0, 0, tau))
            dot(g, ivory, -2, 13, 2)
          })
        }
      }
      rule(595, gold, 71)
      break
    case 'old':
      rect(g, ivory, 0, 0, 500, 188)
      for (let x = 0; x < 530; x += 22) dot(g, ivory, x, 187, 12)
      border(16, '#c9a46b', 3)
      border(23, '#c9a46b', 1)
      for (let x of [49, 451]) for (let y of [50, 650]) star(g, x, y, 15, '#cf9d51', 8)
      rule(49, '#c59248', 90)
      rule(595, gold, 95)
      break
    case 'bauble':
      for (let x of [55, 445]) bauble(g, x, 114, 33, red)
      for (let x of [113, 387]) bauble(g, x, 61, 22, pine)
      for (let x of [87, 413]) star(g, x, 214, 12)
      break
    case 'album':
      rect(g, ivory, 0, 544, 500, 156)
      boughs()
      break
    case 'wreath':
      border(15, gold)
      break
    case 'pair':
      rect(g, ivory, 0, 551, 500, 149)
      rule(39, gold, 65)
      holly(g, 37, 657, -0.5, 0.89)
      holly(g, 463, 657, 3.15, 0.89)
      break
    case 'lockets':
      star(g, 250, 74, 14)
      star(g, 250, 182, 10)
      border(17, gold)
      break
    case 'film':
      rule(147, gold, 97)
  }
}

export { stationery }
