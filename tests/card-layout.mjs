import assert from 'node:assert/strict'
import { test } from 'node:test'
import { designs } from '../dist/cards/designs.js'
import { contains, extents, move, resize } from '../dist/cards/layout.js'
import { lettering } from '../dist/cards/art.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} != ${b}`)
function inside(box, card) {
  const pad = extents(box)
  assert.ok(
    box.x >= pad.x - 1e-6 &&
      box.y >= pad.y - 1e-6 &&
      box.x + pad.x <= card.width + 1e-6 &&
      box.y + pad.y <= card.height + 1e-6,
    card.name,
  )
}
function anchor(b, hx, hy) {
  const c = Math.cos(b.angle),
    s = Math.sin(b.angle)
  return [b.x - (hx * b.w * c - hy * b.h * s) / 2, b.y - (hx * b.w * s + hy * b.h * c) / 2]
}
function exercise(original, d) {
  assert.ok(contains(original, original.x, original.y))
  const b = move(original, d.width / 2 - original.x, d.height / 2 - original.y, d)
  for (const hx of [-1, 0, 1])
    for (const hy of [-1, 0, 1]) {
      if (!hx && !hy) continue
      inside(move(b, hx * 2000, hy * 2000, d), d)
      if ((b.round || b.size) && !(hx && hy)) continue
      for (const delta of [-2000, -12, 20, 2000]) {
        const result = resize(b, hx * delta, hy * delta, hx, hy, d)
        inside(result, d)
        const fixed = anchor(b, hx, hy)
        anchor(result, hx, hy).forEach((v, i) => near(v, fixed[i]))
        if (!hx) near(result.w, b.w)
        if (!hy) near(result.h, b.h)
        if (hx && hy) near(result.w / result.h, b.w / b.h)
        if (b.size) near(result.size / b.size, result.w / b.w)
        else assert.ok(Math.min(result.w, result.h) >= 48 - 1e-6)
        if (delta === -2000)
          near(b.size ? result.size : Math.min(result.w, result.h), b.size ? Math.min(8, b.size) : 48)
        if (delta === 20) assert.ok(result.w > b.w || result.h > b.h)
      }
    }
}
const mock = {
  save() {},
  restore() {},
  translate() {},
  scale() {},
  fillText() {},
  measureText(s) {
    return {
      actualBoundingBoxLeft: 2,
      actualBoundingBoxRight: s.length * 50,
      actualBoundingBoxAscent: 72,
      actualBoundingBoxDescent: 22,
      width: s.length * 51,
    }
  },
}
for (const d of designs) {
  test(d.name + ' editing and print geometry', () => {
    for (const slot of d.photos) {
      exercise(slot, d)
      if (slot.round) assert.ok(!contains(slot, slot.x + slot.w * 0.45, slot.y + slot.h * 0.45))
    }
    for (const line of d.lines) {
      const render = (field, factor) => lettering({ ...mock, canvas: { width: d.width * factor } }, field, d)
      const box = render(line, 1.6)
      exercise(box, d)
      const { x, y, size } = resize(move(box, 2000, 2000, d), 32, 18, -1, -1, d)
      const updated = { ...line, x, y, size, resized: true, width: d.width - 10, height: d.height - 10 }
      const proof = render(updated, 1.6)
      near(proof.x, x)
      near(proof.y, y)
      near(proof.size, size)
      assert.deepEqual(proof, render(updated, 3))
    }
  })
}
