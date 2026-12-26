import test from 'node:test'
import assert from 'node:assert/strict'
import { footways, itinerary } from '../dist/footways.js'
import { outings, advance } from '../dist/outings.js'
import { groups, items } from '../dist/catalog.js'
import { axis } from '../dist/passages.js'
import { randomVillage } from '../dist/random-village.js'
import { fresh, sample, spot, generate, dist } from '../dist/village.js'
import * as clips from '../dist/visits-motion.js'
import { actor, animate } from '../dist/figures.js'

const line=(id,key,a,b)=>({id,key,points:[a,b]})
const point=(x,z)=>({x,z})
const board=(pieces,lines)=>generate({...fresh(),auto:false,pieces,lines})
const seeded=seed=>()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
const steps=(life,n,held)=>{ for (let i=0;i<n;i++) advance(life,.05,held) }

test('rotated doorsteps across the catalogue are accessible',()=>{
  for (const id of groups.Buildings) {
    const layout=generate({...fresh(),pieces:[spot('origin',id,0,0,.41),spot('target','b0',5,0,-.12)]})
    assert(footways(layout).doors.some(d=>d.house.key==='origin'),items[id].name)
  }
})

test('roles prefer appropriate errands to a closer public destination and stop at the door',()=>{
  for (const [id,name] of [['doctor','Hospital'],['mayor','Town Hall'],['baker','Windmill'],
    ['orphanBear','Schoolhouse'],['pupil','Toy Shop'],['postman','Post Office']]) {
    const target=groups.Buildings.find(key=>items[key].name===name)
    const layout=board([spot('person',id,-5,0), spot('goal',target,4,-1.8),spot('other','b2',-2,-2.5)],
      [line('road','lane',point(-6,0),point(6,0))])
    const life=outings(layout,null,seeded(1)), p=life.people.get('person')
    assert.equal(life.net.doors.length,2)
    steps(life,150)
    assert.equal(p.stop?.name,name,id)
    for(let i=0;i<800 && p.status==='walking';i++) advance(life,.05)
    assert.equal(p.status,'visiting')
    assert(dist(p,p.stop.node)<.001)
    steps(life,20)
    assert(Math.cos(p.a)<-.9)
    steps(life,180)
    assert(p.trips>=2)
  }
})

test('crossings connect, gaps and rivers split routes, a bridge restores the crossing',()=>{
  const roads=[line('path','a',point(-6,0),point(6,0)),line('stone','b',point(4,-3),point(4,3)),
    line('road','c',point(-6,4),point(-3,4)),line('track','footprints',point(-5,0),point(-5,4))]
  function route(net) {
    const a=net.join(point(-5,0)), b=net.join(point(4,2))
    assert.equal(net.path(a,net.join(point(-5,4))).length,0)
    return net.path(a,b)
  }
  assert(route(footways(board([],roads))).length>50)
  roads.push(line('river','water',point(0,-7),point(0,7)))
  assert.equal(route(footways(board([],roads))).length,0)
  const net=footways(board([spot('deck','bridge',0,0)],roads))
  assert(route(net).some(p=>Math.hypot(p.x,p.z)<.15))
  for (const id of ['b48','b81','bridge']) {
    const o=spot('cross',id,.72,.13,.61), f=axis(o)
    const net=footways(board([o],[line('road','lane',f.at(-5),f.at(5))]))
    const a=net.join(f.at(-4)), b=net.join(f.at(4))
    const trip=itinerary(net,a,a,b)
    assert(trip.some(p=>Math.abs(f.along(p))<.1))
    assert(trip.every(p=>net.clear(p)))
  }
})

test('encounters pause a pair, turn them toward each other, stagger gestures and resume',()=>{
  const layout=board([spot('a','doctor',-4,0),spot('b','mayor',4,0)],
    [line('road','main',point(-5,0),point(5,0))])
  const life=outings(layout,null,seeded(15))
  const [a,b]=life.people.values()
  let met=false
  for(let i=0;i<2400;i++){
    advance(life,.05)
    if(a.status!=='talking') continue
    met=true
    assert.equal(b.status,'talking')
    assert.notEqual(a.offset,b.offset)
    const distance=a.distance, other=b.distance
    steps(life,40)
    assert.equal(a.distance,distance)
    assert.equal(b.distance,other)
    assert(Math.cos(a.a-b.a)<-.99)
    steps(life,83)
    assert.equal(a.status,'walking')
    assert.equal(b.status,'walking')
    assert(a.distance>distance && b.distance>other)
    break
  }
  assert(met)
})

test('selection, staying, road edits and isolated figures preserve saved placement',()=>{
  const s=sample(), snapshot=structuredClone(s), layout=generate(s)
  const life=outings(layout,null,seeded(4))
  steps(life,180)
  const p=[...life.people.values()].find(p=>p.status==='walking')
  assert(p)
  const here=point(p.x,p.z)
  steps(life,50,p.home.key)
  assert.equal(dist(here,p),0)
  const next=outings(layout,life)
  if(dist(p,p.node)>.65) assert.equal(dist(next.people.get(p.home.key),p),0)
  const pinned={...p.home,stay:true}
  const changed=outings({...layout,pieces:[pinned]},life)
  assert.equal(changed.people.size,0)
  assert.equal(outings({...layout,lines:[]},life).people.size,0)
  assert.deepEqual(s,snapshot)
})

test('walkers stay on traversable ground in varied villages and animation never edits the layout',()=>{
  let visits=0, meetings=0
  for (let i=1;i<=12;i++) {
    const random=seeded(i), scene=generate(randomVillage(random)), saved=structuredClone(scene)
    const life=outings(scene,null,random)
    for (let k=0;k<600;k++) {
      advance(life,.1)
      for (const p of life.people.values()) {
        assert(life.net.clear(p))
        assert(Number.isFinite(p.a))
        if (!p.elapsed && p.status==='visiting') visits++
        if (!p.elapsed && p.status==='talking') meetings++
      }
    }
    assert.deepEqual(scene,saved)
  }
  assert(visits>20 && meetings>20)
})

test('all nine retargeted clips animate independent rigs and keep carried props supported',async()=>{
  globalThis.document={createElement:()=>({getContext:()=>({
    createRadialGradient:()=>({addColorStop(){}}),fillRect(){},
  })})}
  const {model}=await import('../dist/models.js')
  assert.equal(Object.keys(clips).length,9)
  for (const id of ['mayor','baker']) {
    const w=actor(model(id),0)
    for (const clip of Object.values(clips)) {
      const moving=clip===clips.stroll||clip===clips.jog
      const p={x:0,z:0,a:0,clip,blend:moving?1:0,gesture:moving?null:clip,offset:0,delay:10}
      for (let i=0;i<clip.frames.length;i++) {
        p.cycle=i/clip.frames.length
        p.elapsed=p.cycle*clip.duration
        animate(w,p.elapsed,[spot('deck','bridge',0,0)],p)
        assert.equal(w.m.position.y,.454)
        for(const bone of w.rigs[0].mesh.skeleton.bones)
          assert(bone.quaternion.toArray().every(Number.isFinite))
        if(id==='baker') assert.equal(w.rigs[0].bone.arm1.rotation.x,-.65)
      }
    }
  }
})
