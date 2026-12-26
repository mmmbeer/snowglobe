import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import * as T from 'three'
import fs from 'node:fs'
for (let clip of ['walk', 'idle']) {
  let a = fs.readFileSync(process.argv[2] + '/' + clip + '.fbx')
  let obj = new FBXLoader().parse(a.buffer.slice(a.byteOffset, a.byteOffset + a.byteLength), '')
  let anim = obj.animations[0],
    m = new T.AnimationMixer(obj)
  // Input is the pair of motion-only Mixamo FBXs (walk.fbx, idle.fbx).
  // Convert Y-up, +Z-facing poses to our short, rigid porcelain segments.
  // Sample in world space so the reference rig's pre-rotations cancel.
  m.clipAction(anim).play()
  const pt = (n) => obj.getObjectByName('mixamorig' + n).getWorldPosition(new T.Vector3())
  const pitch = (v) => Math.atan2(-v.z, -v.y)
  const yaw = (n) => {
    let v = pt('Left' + n).sub(pt('Right' + n))
    return Math.atan2(-v.z, v.x)
  }
  let keys = [],
    count = clip === 'walk' ? 35 : 120
  for (let i = 0; i < count; i++) {
    m.setTime((anim.duration * i) / count)
    let hips = pt('Hips'),
      lean = pt('Neck').sub(hips),
      head = pt('Head').sub(pt('Neck'))
    let pose = [
      hips.x / 100,
      yaw('UpLeg'),
      yaw('Arm'),
      Math.atan2(lean.z, lean.y),
      -Math.atan2(lean.x, lean.y),
      Math.atan2(head.z, head.y),
    ]
    for (let side of ['Left', 'Right']) {
      let limb = (n) => pt(side + n)
      let thigh = limb('Leg').sub(limb('UpLeg')),
        shin = limb('Foot').sub(limb('Leg')),
        toe = limb('ToeBase').sub(limb('Foot'))
      let arm = limb('ForeArm').sub(limb('Arm')),
        wrist = limb('Hand').sub(limb('ForeArm'))
      pose.push(
        pitch(thigh),
        pitch(shin) - pitch(thigh),
        Math.atan2(-toe.y, toe.z) - 0.61,
        Math.atan2(thigh.x, -thigh.y),
        pitch(arm),
        pitch(wrist) - pitch(arm),
        Math.atan2(arm.x, -arm.y),
      )
    }
    keys.push(pose.map((x) => Math.round(x * 1000)))
  }
  console.log(
    'export const ' +
      clip +
      ' = {duration:' +
      anim.duration.toFixed(5) +
      ', frames:[\n' +
      keys.map((k) => JSON.stringify(k)).join(',\n') +
      '\n]}',
  )
}
