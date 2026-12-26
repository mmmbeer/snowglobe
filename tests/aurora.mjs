import assert from 'node:assert/strict'
import { auroraLayer } from '../dist/aurora.js'
import { drawSky } from '../dist/atmosphere.js'
import { selectScheme, schemes } from '../dist/colors.js'

let frames = 0, pixels
function canvas() {
  const ctx = {
    canvas: { getContext: () => ctx },
    createImageData(width, height) {
      return { width, height, data: new Uint8ClampedArray(width*height*4) }
    },
    putImageData(image) {
      frames++
      pixels = image.data.slice()
    },
    scale() {}, drawImage() {}, clearRect() {}, save() {}, restore() {}, transform() {},
    beginPath() {}, lineTo() {}, closePath() {}, fill() { this.polygons++ }, polygons: 0,
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() {}, translate() {}, arc() {},
  }
  return ctx.canvas
}
global.document = { createElement: canvas }
function difference(a, b) {
  let intensity = 0, color = 0
  for (let i=0; i<a.length; i+=4) {
    intensity += Math.abs(a[i+3] - b[i+3])
    if (Math.min(a[i+3], b[i+3]) > 45)
      color += Math.abs(a[i+1] - b[i+1]) + Math.abs(a[i+2] - b[i+2])
  }
  return { intensity, color }
}
for (const [width, height] of [[390,844], [1920,1080], [3840,2160]]) {
  for (const scheme of [schemes[0], schemes[7]]) {
    selectScheme(scheme)
    const output = canvas()
    const layer = auroraLayer(output, width, height, 'Night')
    assert(output.width <= 960 && output.height <= 400)
    for (const background of ['Open','Peaks','Pines','Hills']) {
      const sky = canvas()
      Object.assign(sky, { width, height })
      const before = layer.terrain.polygons
      drawSky(sky.getContext(), { sky:'Aurora', time:'Night', background }, layer.terrain)
      assert.equal(layer.terrain.polygons > before, background !== 'Open')
    }
    layer.draw(0)
    const initial = pixels
    assert(initial.length <= 576*200*4)
    const count = frames
    layer.draw(16)
    assert.equal(frames, count)
    layer.draw(60)
    const close = difference(initial, pixels)
    layer.draw(12000)
    const later = difference(initial, pixels)
    assert(close.intensity > 0 && close.intensity < later.intensity * .1)
    assert(later.color > close.color * 5)
    const repeat = auroraLayer(canvas(), width, height, 'Night')
    repeat.draw(0)
    assert.deepEqual(initial, pixels)
  }
}
console.log('Aurora motion, gradual color shifts, terrain masking, resolution bounds and frame pacing passed.')
