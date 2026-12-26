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
const { generate, sample, fresh, spot, valid, grow } = await import('../dist/village.js')
const { items, plans, building, model, palette } = await import('../dist/models.js')
assert.equal(plans.length, 90)
for (const id in items) {
  const m = model(id)
  assert(m.children.length, id)
  for (let mesh of m.children)
    if (mesh.isMesh) {
      mesh.geometry.computeBoundingSphere()
      assert(Number.isFinite(mesh.geometry.boundingSphere.radius), id)
    }
  if (building(id)) {
    const recolor = model(id, true, { wall: 0x123456, roof: 0x223344, trim: 0xbbddaa, accent: 0x442211 })
    assert(recolor.children.length < m.children.length)
    assert.equal(palette(id, { wall: 0x143e6a }).wall, 0x143e6a)
  }
}
let v = sample(),
  scene = generate(v)
assert(scene.pieces.some((x) => x.id === 'bridge'))
assert(scene.walkers.some((x) => x.ice))
assert.deepEqual(generate(v), scene)
let a = fresh()
a.pieces.push(spot('x', 'b1', -2.73, -1), spot('y', 'b3', 2.25, -1))
let b = generate(a)
assert(b.pieces.some((o) => o.id === 'lamp'))
assert(b.pieces.some((o) => items[o.id].group === 'Trees'))
assert(b.pieces.some((o) => o.id === 'pond'))
assert(b.lines.length && b.walkers.length)
assert(!valid(spot('new', 'b0', 2.3, -1), a.pieces, []))
a.lines.push(
  {
    key: 'stream',
    id: 'river',
    points: [
      { x: -1, z: 2 },
      { x: -1, z: 8 },
    ],
  },
  {
    key: 'road',
    id: 'road',
    points: [
      { x: -6, z: 5 },
      { x: 5, z: 5 },
    ],
  },
)
b = generate(a)
assert(b.pieces.some((o) => o.id === 'pond'))
let bridge = b.pieces.find((o) => o.id === 'bridge')
assert(bridge)
a.hidden.push(bridge.key)
assert(!generate(a).pieces.some((o) => o.key === bridge.key))
const edge = spot('edge', 'b6', 9.4, 0)
assert(valid(edge, a.pieces, []))
assert(grow(a, edge))
const { snowReach } = await import('../dist/village.js')
assert.equal(generate(a).extent, snowReach(edge))
a.auto = false
assert.equal(generate(a).pieces.length, a.pieces.length)
console.log('Passed geometry, paint, lighting, generation, collision, crossing, erasure and growth checks.')
assert.equal(new Set(plans.map((p) => p[0])).size, plans.length)
const { dist, sampleLine } = await import('../dist/village.js')
const layout = fresh()
const p = spot('mill', 'b37', -4, -3),
  q = spot('tower', 'b36', 4, -3)
layout.pieces = [p, q]
let shared = generate(layout)
const streetLine = (s) => s.lines.find((l) => l.auto && l.id === 'road')
const walks = (s) => s.lines.filter((l) => l.auto && l.id === 'path')
assert(streetLine(shared))
assert.equal(walks(shared).length, 2)
for (const walk of walks(shared)) {
  assert(sampleLine(streetLine(shared)).some((t) => dist(t, walk.points.at(-1)) < 0.25))
}
const roadPoints = sampleLine(streetLine(shared))
const mid = roadPoints[Math.floor(roadPoints.length / 2)]
const obstacle = spot('manual-tree', 'tree', mid.x, mid.z)
layout.pieces.push(obstacle)
let reroute = generate(layout)
assert(sampleLine(streetLine(reroute)).every((t) => dist(t, obstacle) > 0.91))
layout.pieces.pop()
layout.lines = [
  {
    id: 'river',
    key: 'river',
    points: [
      { x: 0, z: -9.7 },
      { x: 0, z: 9.7 },
    ],
  },
]
assert(generate(layout).pieces.some((o) => o.auto && o.id === 'bridge'))
layout.lines = [
  {
    id: 'road',
    key: 'manual',
    points: [
      { x: -6, z: 0.2 },
      { x: 6, z: 0.2 },
    ],
  },
]
let manual = structuredClone(layout.lines)
let connected = generate(layout)
assert.equal(walks(connected).length, 2)
assert.deepEqual(layout.lines, manual)
q.a = Math.PI / 2
assert(walks(generate(layout)).some((l) => l.key === 'towerway' && l.points[0].x > q.x + 1))
layout.auto = false
assert.deepEqual(generate(layout).lines, manual)
console.log(
  'Verified automatic road and walk intersections, obstacle routing, bridge creation, rotated doors and preservation of manual streets.',
)
let junction = fresh()
const cross = (key, x, z, X, Z, id = 'path') => ({
  key,
  id,
  points: [
    { x, z },
    { x: X, z: Z },
  ],
})
junction.lines = [cross('h', -6, 0, 6, 0), cross('v', 0, -6, 0, 6)]
let joined = generate(junction)
assert.equal(joined.squares.length, 1)
assert(Math.hypot(joined.squares[0].x, joined.squares[0].z) < 0.18)
for (let id of ['ring', 'square', 'star', 'frost']) {
  junction.crossings = id
  assert.equal(generate(junction).squares[0].pattern, id)
}
junction.crossings = 'plain'
assert.equal(generate(junction).squares.length, 0)
junction.crossings = 'mixed'
junction.lines[1] = cross('t', 0, -6, 0, 0, 'road')
assert.equal(generate(junction).squares.length, 1)
junction.lines[1] = cross('parallel', -6, 0.2, 6, 0.2)
assert.equal(generate(junction).squares.length, 0)
const { smoothLine } = await import('../dist/streets.js')
const l = {
  id: 'road',
  points: [
    { x: -4, z: 0 },
    { x: 0, z: 0 },
    { x: 0, z: 4 },
  ],
}
const curve = smoothLine(l)
assert.deepEqual(curve.points[0], l.points[0])
assert.deepEqual(curve.points.at(-1), l.points.at(-1))
assert(curve.points.every((p) => Math.hypot(p.x, p.z) > 0.14))
let hamlet = fresh()
hamlet.pieces = [spot('a', 'b36', -3, -2), spot('b', 'b37', 3, -1), spot('c', 'b63', 0, -4.8)]
let lamps = generate(hamlet).pieces.filter((o) => o.id === 'lamp')
assert(lamps.length > 0 && lamps.length <= 2)
for (let l of lamps) assert(lamps.every((q) => q === l || dist(l, q) >= 5.5))
hamlet.pieces.push(spot('manual', 'lamp', 2, 4))
hamlet.lamps = 'none'
assert.deepEqual(
  generate(hamlet)
    .pieces.filter((o) => o.id === 'lamp')
    .map((o) => o.key),
  ['manual'],
)
console.log('Passed round junctions, T junctions, parallel paths, corner rounding and lamp spacing checks.')

// Verify every figure, including each member of the choir, has an independent rig.
const { actor, animate } = await import('../dist/figures.js')
const { walk, idle } = await import('../dist/motion.js')
assert.equal(walk.frames.length, 35)
assert.equal(idle.frames.length, 120)
for (const id in items) {
  if (items[id].group !== 'People') continue
  const m = model(id),
    w = actor(m, 1),
    other = actor(model(id), 1)
  assert.equal(w.rigs.length, id === 'choir' ? 3 : 1)
  for (const [i, { mesh, bone }] of w.rigs.entries()) {
    assert.equal(mesh.skeleton.bones.length, 15)
    assert.notEqual(bone.hips, other.rigs[i].bone.hips)
    assert.equal(mesh.geometry.attributes.position.count, mesh.geometry.attributes.skinIndex.count)
    animate(w, 0, [])
    const before = bone.head.rotation.x
    animate(w, 3, [])
    assert.notEqual(before, bone.head.rotation.x)
    assert(Math.abs(other.rigs[i].bone.head.rotation.x) < 1e-8)
  }
  const walker = actor(m, 0, {
    route: [
      { x: 0, z: 0 },
      { x: 0, z: 10 },
    ],
  })
  const { bone } = walker.rigs[0]
  let knees = [],
    footprints = []
  for (let j = 0; j < 35; j++) {
    animate(walker, walk.duration * (1 + j / 35), [])
    m.updateMatrixWorld()
    knees.push(bone.knee1.rotation.x)
    assert.equal(m.position.y, 0.004)
    assert(Math.abs(m.rotation.z) < 1e-8)
    if (j >= 10 && j <= 21) {
      const sole = bone.foot1.localToWorld(bone.foot1.position.clone().set(0, -0.048, 0))
      footprints.push(sole.z)
    }
  }
  assert(Math.max(...knees) - Math.min(...knees) > 0.45)
  assert(Math.max(...footprints) - Math.min(...footprints) < 0.035)
}
console.log('Passed independent skeleton, idle, walking, knee flexion and boot contact checks.')
const { paddle, previewLayout, extent } = await import('../dist/village.js')
const millVillage = fresh()
const mill = spot('wheel', 'b37', 0, 0)
millVillage.pieces = [mill]
const waterPlan = generate(millVillage)
assert.equal(waterPlan.manualWater.length, 0)
assert(waterPlan.water.some((p) => dist(p, paddle(mill)) < 0.01))
assert(waterPlan.water.length > 70)
const restored = structuredClone(millVillage)
for (let j = 0; j < 8; j++) {
  const moved = { ...mill, x: 3, z: -2, a: (j * Math.PI) / 4, edited: true }
  const layout = previewLayout(millVillage, moved)
  assert(layout.water.some((p) => dist(p, paddle(moved)) < 0.01))
  assert.equal(layout.lines.filter((l) => l.owner === mill.key).length, 1)
}
assert.equal(previewLayout(millVillage, { ...mill, x: 8.9 }).extent, snowReach({ ...mill, x:8.9 }))
assert.equal((await import('../dist/village.js')).extent, extent)
assert.deepEqual(restored, millVillage)
millVillage.auto = false
assert.equal(generate(millVillage).water.length, 0)
millVillage.auto = true
millVillage.pieces = []
assert.equal(generate(millVillage).water.length, 0)
for (const [id, prop] of [
  ['b8', 'mail'],
  ['b17', 'snowman'],
  ['b26', 'fence'],
  ['b66', 'pond'],
  ['b67', 'choir'],
]) {
  const village = fresh()
  village.pieces = [spot('source', id, 0, 0)]
  const layout = generate(village)
  assert(
    layout.pieces.some((p) => p.auto && p.id === prop),
    id,
  )
  if (id === 'b66') assert.equal(layout.walkers.filter((w) => w.ice).length, 3)
}
console.log('Passed mill rotation, live previews, boundary growth, removal and companion placement checks.')
const block = fresh()
block.pieces = [
  [-4, -4],
  [0, -4],
  [4, -4],
  [-4, 2],
  [0, 2],
  [4, 2],
].map(([x, z], i) => spot('x' + i, 'b0', x, z))
const blockPlan = generate(block)
const widthFor = (role) => blockPlan.lines.find((l) => l.role === role).width
assert(widthFor('main') > widthFor('lane'))
assert(widthFor('lane') > widthFor('alley'))
assert(widthFor('alley') > widthFor('walk'))
assert.equal(blockPlan.lines.filter((l) => l.role === 'walk').length, 6)
for (const data of [blockPlan, waterPlan, generate(sample())]) {
  for (const l of data.lines.filter((l) => l.auto)) {
    for (let i = 1; i < l.points.length - 1; i++) {
      let p = l.points[i],
        q = l.points[i - 1],
        r = l.points[i + 1]
      let d = Math.atan2(p.z - q.z, p.x - q.x) - Math.atan2(r.z - p.z, r.x - p.x)
      assert(Math.acos(Math.cos(d)) < 0.32, l.key + ' has a sharp bend')
    }
  }
}
let original = sample()
const shifted = previewLayout(original, { ...original.pieces[0], a: 0.91, edited: true })
assert(!shifted.lines.some((l) => l.key === 'l5'))
assert(original.lines.some((l) => l.key === 'l5'))
console.log('Passed road hierarchy, alley, curvature and starter walk replacement checks.')
// Repeatable dense layouts. Random orientations expose door conflicts
// and cases where the two farthest gates cannot share a full-width road.
const { pt } = await import('../dist/village.js')
// Preserve the original layouts and exercise the expanded collection with
// the same automatic board growth that runs after placement in the editor.
function denseLayouts(count, expand) {
  let seed = 2366
  function randomLayoutValue() {
    return (seed = (seed * 16807) % 2147483647) / 2147483647
  }
  for (let n = 0; n < 50; n++) {
    let s = fresh()
    for (let j = 0; j < 150 && s.pieces.length < 9; j++) {
      let o = spot(
        'x' + j,
        'b' + Math.floor(randomLayoutValue() * count),
        randomLayoutValue() * 14 - 7,
        randomLayoutValue() * 14 - 7,
        randomLayoutValue() * 6.28,
      )
      if (valid(o, s.pieces, []) && Math.hypot(o.x, o.z) < 7.8) {
        s.pieces.push(o)
        if (expand) grow(s, o)
      }
    }
    const g = generate(s)
    assert(g.lines.some((l) => l.role === 'main'))
    for (let o of s.pieces) {
      const pl = plans[+o.id.slice(1)],
        entry = pt(o, 0, pl[5] / 2 + (pl[6] === 'spire' ? 0.83 : 0.38))
      assert(g.lines.some((l) => l.id !== 'river' && l.points.some((q) => dist(q, entry) < 0.34)))
    }
    for (const l of g.lines) {
      for (let j = 1; j < l.points.length - 1; j++) {
        const p = l.points[j],
          q = l.points[j - 1],
          r = l.points[j + 1]
        const d = Math.atan2(p.z - q.z, p.x - q.x) - Math.atan2(r.z - p.z, r.x - p.x)
        assert(Math.acos(Math.cos(d)) < Math.PI / 10, 'Sharp turn in layout ' + n + ' on ' + l.key)
      }
    }
  }
}
denseLayouts(72, false)
denseLayouts(plans.length, true)
console.log('Passed 100 dense village layouts with rotated door access and curve checks.')
