import * as T from './vendor/three.module.min.js'
import { dist } from './village.js'
import { reducedMotion, animation, liveScene } from './render-stage.js'
import { sin, hypot, PI } from './models.js'
import { spaced } from './streets.js'

// One draw call for all moving reflections. Sample once per layout and
// let the deck's depth hide each glint as it travels beneath the bridge.
let glints, reaches = []
const ripple = new T.Object3D()
const perBridge = 9
function currents(d, quick, bridges) {
  reaches = []
  if (glints) glints.visible = false
  if (quick || !bridges.length || reducedMotion.matches) return
  const streams = d.streams.map(l => ({ width:l.width || 1.24, points:spaced(l.points,.08) }))
  for (const o of bridges) {
    let nearest = .35, reach
    for (const { points, width } of streams) {
      for (let i=0; i<points.length; i++) {
        const gap = dist(o,points[i])
        if (gap >= nearest) continue
        nearest = gap
        reach = { points, width, i }
      }
    }
    if (!reach) continue
    const { points, width, i } = reach
    reaches.push({ points:points.slice(Math.max(i-36,0), i+37), width })
  }
  const count = perBridge * reaches.length
  if (!count) return
  if (!glints || glints.instanceMatrix.count < count) {
    if (glints) {
      animation.remove(glints)
      glints.geometry.dispose()
      glints.material.dispose()
      glints.dispose()
    }
    glints = new T.InstancedMesh(new T.SphereGeometry(1,8,4),
      new T.MeshBasicMaterial({ color:0xf0fdff, transparent:true, opacity:.46, depthWrite:false }),count)
    glints.frustumCulled = false
    glints.instanceMatrix.setUsage(T.DynamicDrawUsage)
    animation.add(glints)
  }
  glints.count = count
  flow(0)
}
function flow(t) {
  if (!glints || !reaches.length) return
  glints.visible = !reducedMotion.matches
  if (!glints.visible) return
  let index = 0
  for (const { points, width } of reaches) {
    for (let j=0; j<perBridge; j++) {
      const u = (t * .107 + j/perBridge) % 1
      const f = u * (points.length-1), i = Math.floor(f)
      const p = points[i], q = points[i+1]
      const dx = q.x-p.x, dz = q.z-p.z
      const offset = width * .26 * sin(j*2.4) / (hypot(dx,dz) || 1)
      const x = p.x + dx*(f-i) + dz*offset, z = p.z + dz*(f-i) - dx*offset
      const size = Math.max(0,Math.min(sin(PI*u), (liveScene.data.extent-hypot(x,z))*5))
      ripple.position.set(x,.012,z)
      ripple.rotation.y = Math.atan2(dx,dz)
      ripple.scale.set(.022*size,.004,(.065+.023*(j%3))*size)
      ripple.updateMatrix()
      glints.setMatrixAt(index++,ripple.matrix)
    }
  }
  glints.instanceMatrix.needsUpdate = true
}

export { currents, flow, reaches }
