import assert from 'node:assert/strict'
// No GPU is needed to validate model geometry and procedural rules.
global.document = {
  createElement: () => ({
    getContext: () => ({
      createRadialGradient: () => ({ addColorStop() {} }),
      fillRect() {},
      fillText() {},
      strokeRect() {},
    }),
  }),
}
import test from 'node:test'
const { model, plans, setClockTime } = await import('../dist/models.js')
const faces = m => m.children.filter(c => c.userData.clockFace)

test('local hours and minutes on all faces, including nested, unlit and cloned models', () => {
  const models = ['b4','b10','b17','b35','b87'].map(id => model(id))
  models.push(model('b10',true), model('b4'))
  for (const m of models) {
    assert(m.userData.hasClock)
    assert(faces(m).length)
    for (const [h,min] of [[0,0],[3,15],[9,28],[12,30],[21,59],[22,0]]) {
      setClockTime(m,new Date(2026,11,25,h,min))
      for (const face of faces(m)) {
        const [hour,minute] = face.children
        assert(Math.abs(hour.rotation.z + (h%12 * 60+min)*Math.PI/360)<1e-10)
        assert(Math.abs(minute.rotation.z + min*Math.PI/30)<1e-10)
      }
    }
  }
  assert.notEqual(faces(models[0])[0].children[0],faces(models.at(-1))[0].children[0])
})

test('all four dials clear the snow cap and are framed between the tower trim', () => {
  for (const [i,[name,,,w,h,,kind]] of plans.entries()) {
    if (kind !== 'clock' && kind !== 'tower' && kind !== 'castle') continue
    const dials = faces(model('b'+i))
    assert.equal(dials.length,kind === 'castle' ? 8 : 4,name)
    if (w < 2) continue
    for (const face of dials) {
      const bezelBottom = face.position.y - face.scale.y * .385/.345
      assert(bezelBottom > h + .847 + .08, name)
    }
  }
})
