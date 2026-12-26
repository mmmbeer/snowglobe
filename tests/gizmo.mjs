import assert from 'node:assert/strict'
import { test } from 'node:test'
import { handlePositions, moveFromDrag, turnFromDrag, turnOnRing } from '../dist/ui/gizmo.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' != ' + b)
for (const id of ['b3', 'sled', 'xmas']) {
  const piece = Object.freeze({ key: 'p', id, x: 1, z: -4, a: 0.37, s: 1.2, off: true })
  test(id + ' moves relative to the grab point without snapping the center to the finger', () => {
    const moved = moveFromDrag(piece, { x: -1, z: 2 }, { x: 0.25, z: 1.5 })
    assert.deepEqual(moved, { ...piece, x: 2.25, z: -4.5, edited: true })
  })
  test(id + ' turns left and right continuously without moving', () => {
    for (const dx of [-381, -42.57, -0.91, 0, 1.725, 63.2, 750]) {
      const result = turnFromDrag(piece, dx)
      near(result.a, piece.a + dx * Math.PI / 180)
      near(turnFromDrag(result, -dx).a, piece.a)
      assert.equal(result.x, piece.x)
      assert.equal(result.z, piece.z)
    }
  })
  test(id + ' follows ground angles across the seam at any camera tilt', () => {
    for (const tilt of [0.18, 0.319, 0.9, 1.48]) {
      const center = { x: 175, y: 205, depthScale: Math.sin(tilt) }
      const at = a => ({ x: center.x + 65 * Math.sin(a), y: center.y + 65 * center.depthScale * Math.cos(a) })
      for (const direction of [-1, 1]) {
        let next = piece
        for (let i = 1; i < 145; i++) {
          const step = direction * Math.PI / 36
          next = turnOnRing(next, center, at((i - 1) * step), at(i * step))
          near(next.a, piece.a + i * step)
        }
      }
      assert.equal(turnOnRing(piece, center, at(0), center), piece)
    }
  })
}
test('ground ring and touch targets stay aligned and separated on phone and desktop layouts', () => {
  for (const [left, right, top, bottom] of [[30, 290, 88, 287], [30, 360, 94, 510],
    [75, 769, 80, 173], [96, 1245, 115, 582]]) {
    for (const x of [-20, left, (left + right) / 2, right, right + 70])
      for (const y of [top - 90, top, 145, bottom + 140])
        for (const radius of [12, 66, 100, 335]) {
          const p = handlePositions({ x, y, radius, depthScale: 0.31 }, { left, right, top, bottom })
          near(p.h, p.r * 0.31)
          assert.equal(p.x, x)
          assert.equal(p.y, y)
          assert.ok(p.rotate.x - p.move.x >= 60)
          for (const b of [p.move, p.rotate]) {
            assert.ok(b.x >= left && b.x <= right)
            assert.ok(b.y >= top && b.y <= bottom)
          }
        }
  }
})
