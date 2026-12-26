// Run with node scripts/benchmark-layout.mjs. This measures CPU time for the
// layout algorithm, excluding WebGL rendering, worker messaging and storage.
import { generate, sample, previewLayout, fresh, spot } from '../dist/village.js'

const large = { ...fresh(), extent: 24 }
for (let x = -14; x <= 14; x += 7) {
  for (const z of [-14, -6, 6, 14]) {
    large.pieces.push(spot('h' + x + '-' + z, 'b0', x, z, z > 0 ? Math.PI : 0))
  }
}
for (const z of [-11, -3, 3, 11]) {
  large.lines.push({key: 'r' + z, id: 'road', points: [{x: -18, z}, {x: 18, z}]})
}
for (const x of [-10, 1, 10]) {
  const points = Array.from({length: 241}, (_, i) => ({
    x: x + .3 * Math.sin(i / 12), z: i / 6 - 20,
  }))
  large.lines.push({key: 's' + x, id: 'river', points})
}
for (const [name, state] of [['starter', sample()], ['20 buildings', large]]) {
  generate(state)
  for (const live of [false, true]) {
    const times = []
    for (let i = 0; i < 24; i++) {
      const piece = { ...state.pieces[0], x: state.pieces[0].x + i * .025 }
      const start = performance.now()
      if (live) previewLayout(state, piece, true)
      else generate(state)
      if (i >= 4) times.push(performance.now() - start)
    }
    times.sort((a, b) => a - b)
    const median = (times[9] + times[10]) / 2
    console.log(name, live ? 'live preview' : 'full layout', median.toFixed(2), 'ms median')
  }
}
