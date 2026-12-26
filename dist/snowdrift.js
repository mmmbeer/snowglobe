import { drifts } from './catalog.js'
export { drifts }
import * as T from './vendor/three.module.min.js'

// One continuous wind-sculpted surface. The skirt slips just below the snow
// and flattens out as it meets the ground, including at miniature scales.
export function driftGeometry(style) {
  const [w,d,h,peak,lobes,bow] = drifts[style]
  const points = [], faces = [], segments = 40, rings = 16
  function vertex(r, a) {
    const x = r * Math.cos(a), z = r * Math.sin(a)
    const cap = Math.max(0, 1 - r*r)
    const crest = 1 + peak * 2 * x + lobes * Math.cos(8*x + style) + .14 * z
    const y = h * cap ** 1.65 * crest - .006
    points.push(x*w, y, z*d*(.94 + .06*Math.sin(6*x+style)) + bow*(x*x-.45))
  }
  vertex(0,0)
  for (let j=1; j<=rings; j++) {
    for (let i=0; i<segments; i++) {
      vertex(j/rings, i*2*Math.PI/segments)
      const a = 1+(j-1)*segments+i, b = 1+(j-1)*segments+(i+1)%segments
      if (j===1) faces.push(0,b,a)
      else faces.push(a-segments,b,a, a-segments,b-segments,b)
    }
  }
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position',new T.Float32BufferAttribute(points,3))
  mesh.setIndex(faces)
  mesh.computeVertexNormals()
  return mesh
}
