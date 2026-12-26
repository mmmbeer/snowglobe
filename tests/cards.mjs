import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { crc32 } from 'node:zlib'
import { designs } from '../dist/cards/designs.js'
import { fonts } from '../dist/cards/fonts.js'
import { compose, slotPoint, placement } from '../dist/cards/art.js'
import { printDensity } from '../dist/cards/png.js'

assert.equal(new Set(fonts).size, 30)
for (const name of fonts) {
  const file = name.toLowerCase().replaceAll(' ', '-') + '.woff2'
  assert.equal(
    readFileSync(new URL('../dist/cards/fonts/' + file, import.meta.url)).toString('ascii', 0, 4),
    'wOF2',
  )
}
assert.equal(new Set(designs.map((d) => d.name)).size, 40)
assert.equal(new Set(designs.map((d) => d.art)).size, 40)
for (const [width, height] of [
  [500, 700],
  [700, 500],
]) {
  const collection = designs.filter((d) => d.width === width && d.height === height)
  assert.deepEqual(
    [0, 1, 2].map((n) => collection.filter((d) => d.photos.length === n).length),
    [14, 3, 3],
  )
}

// Exercise every layout at both scales, with and without photo crops.
let stack = 0
const context = {
  createLinearGradient() {
    return { addColorStop() {} }
  },
  measureText(s) {
    return {
      width: s.length * 55,
      actualBoundingBoxLeft: 2,
      actualBoundingBoxRight: s.length * 55 + 6,
      actualBoundingBoxAscent: 70,
      actualBoundingBoxDescent: 23,
    }
  },
  save() {
    stack++
  },
  restore() {
    stack--
  },
}
for (const method of [
  'setTransform',
  'translate',
  'rotate',
  'scale',
  'beginPath',
  'stroke',
  'fill',
  'closePath',
  'strokeRect',
  'moveTo',
  'lineTo',
  'rect',
  'arc',
  'ellipse',
  'quadraticCurveTo',
  'bezierCurveTo',
  'setLineDash',
  'drawImage',
  'clip',
  'fillText',
]) {
  context[method] = (...args) =>
    args.forEach((a) => {
      if (typeof a === 'number') assert.ok(Number.isFinite(a))
    })
}
for (const d of designs) {
  assert.equal(d.lines.length, 3)
  const photos = d.photos.map((slot, i) => {
    const c = Math.abs(Math.cos(slot.angle)),
      s = Math.abs(Math.sin(slot.angle))
    const rx = (c * slot.w + s * slot.h) / 2 + 10,
      ry = (s * slot.w + c * slot.h) / 2 + 10
    assert.ok(slot.x >= rx && slot.y >= ry && slot.x + rx <= d.width && slot.y + ry <= d.height, d.name)
    const photo = {
      image: i ? { width: 800, height: 1400 } : { width: 2100, height: 700 },
      x: 1,
      y: -1,
      zoom: 1.6,
    }
    const { width, height, dx, dy } = placement(slot, photo)
    assert.ok(width >= slot.w && height >= slot.h && dx >= 0 && dy >= 0)
    const center = slotPoint(slot, slot.x, slot.y)
    assert.equal(Math.abs(center.x) + Math.abs(center.y), 0)
    return photo
  })
  for (const print of [false, true]) {
    const factor = print ? 3 : 1.6
    const canvas = { width: d.width * factor, height: d.height * factor, getContext: () => context }
    if (print) assert.equal(canvas.width * canvas.height, 1500 * 2100)
    context.canvas = canvas
    const fit = compose(
      canvas,
      {
        draw(g, view, full, width, height) {
          assert.equal(width, d.width)
          assert.equal(height, d.height)
          assert.equal(print, full)
          assert.deepEqual(view, d.view)
        },
      },
      d,
      print ? photos : [],
      print,
    )
    assert.equal(stack, 0)
    fit.forEach(({ height, width }, i) => {
      const f = d.lines[i]
      assert.ok(fonts.includes(f.font))
      assert.ok(width <= f.width + 0.01 && height <= f.height + 0.01)
      assert.ok(
        f.x - width / 2 > 20 &&
          f.x + width / 2 < d.width - 20 &&
          f.y - height / 2 > 20 &&
          f.y + height / 2 < d.height - 20,
        d.name,
      )
    })
  }
}
// Match pHYs against an independent CRC implementation, with and without
// browser-provided resolution. Preserve the image bytes and chunk order.
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64',
)
const stamped = Buffer.from(await printDensity(png).arrayBuffer())
assert.equal(stamped.toString('ascii', 37, 41), 'pHYs')
assert.equal(stamped.readUInt32BE(41), 11811)
assert.equal(stamped.readUInt32BE(45), 11811)
assert.equal(stamped[49], 1)
assert.equal(stamped.readUInt32BE(50), crc32(stamped.subarray(37, 50)))
assert.deepEqual(stamped.subarray(54), png.subarray(33))
assert.deepEqual(Buffer.from(await printDensity(stamped).arrayBuffer()), stamped)
console.log(
  'Passed 20 portrait and 20 landscape card designs, photo crops, 30 font files and 300 dpi PNG metadata checks.',
)
