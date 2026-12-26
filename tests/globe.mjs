import test from 'node:test'
import assert from 'node:assert/strict'
import {deviceShake, shakeDetector} from '../dist/globe.js'
import {fitSnow, fresh, grow, spot, previewLayout, generate, snowMargin, snowReach, maxExtent} from '../dist/village.js'
import {snowSwirl} from '../dist/snow-swirl.js'
import {OrthographicCamera,Vector3} from '../dist/vendor/three.module.min.js'
import {buildingReach} from '../dist/footprints.js'

test('the rim follows the rotated, scaled outermost base in both directions', () => {
  const outer = spot('outer','b73',11,0,.45)
  const inner = spot('inner','bench',9.9,0,.7,2)
  const state = {...fresh(),pieces:[outer,inner]}
  const full = fitSnow(state)
  assert.equal(full,buildingReach(outer)+snowMargin)
  const shifted = {...outer,x:10.96}
  const preview = previewLayout(state,shifted,true)
  assert(Math.abs(full - preview.extent - .04) < .002)
  assert.equal(state.extent,full)
  const near = {...outer,x:3}
  const smaller = previewLayout(state,near,true)
  assert.equal(smaller.extent,snowReach(inner))
  state.pieces = [near,inner]
  assert.equal(fitSnow(state),smaller.extent)
  state.pieces.pop()
  assert.equal(fitSnow(state),10)
  assert.equal(generate(state).extent,10)
})
test('hand-drawn bends, stream ends and deliberate extra snow survive unrelated edits', () => {
  const state = fresh()
  state.lines.push({id:'road',points:[{x:1,z:0},{x:0,z:14},{x:8,z:0}]},
    {id:'river',points:[{x:1,z:2},{x:12,z:0}]})
  state.pieces.push(spot('ornament','lamp',19,0))
  assert(fitSnow(state)>19)
  state.pieces.pop()
  assert.equal(fitSnow(state),14.68)
  state.lines.shift()
  assert.equal(fitSnow(state),12.06)
  grow(state)
  state.lines.pop()
  assert.equal(fitSnow(state),14.06)
  delete state.minExtent
  assert.equal(fitSnow(state),10)
})
test('generated companions never recursively enlarge the layout',()=>{
  const state = {...fresh(),pieces:[spot('house','b73',9.5,0,1.2)]}
  const target = fitSnow(state)
  for(let i=0;i<4;i++) {
    const board = generate(state)
    assert.equal(board.extent,target)
    assert.equal(fitSnow(state),target)
  }
  state.pieces = [spot('lamp','lamp',23.7,0)]
  assert.equal(fitSnow(state),maxExtent)
  assert(snowReach(state.pieces[0])>maxExtent)
})

test('shake detection rejects drift, isolated bumps and closely repeated triggers',()=>{
  const calls = []
  const handle = shakeDetector((...args)=>calls.push(args))
  const move = (timeStamp,x) => handle({timeStamp,acceleration:{x,y:0,z:0}})
  for(let i=0;i<50;i++) move(i*16,Math.sin(i)*4)
  move(850,14)
  move(1400,-15)
  move(1410,13)
  assert.equal(calls.length,0)
  move(1500,18)
  move(1620,-18)
  move(1770,18)
  assert.deepEqual(calls,[[1.2,1]])
  move(2500,18)
  move(2600,-27)
  assert.deepEqual(calls[1],[1.45,-1])
})
test('gravity-only sensor accepts shakes and ignores normal tilting',()=>{
  let calls = 0
  const detect = shakeDetector(()=>calls++)
  const gravity = (timeStamp,x,z) => detect({timeStamp,acceleration:{x:null,y:null,z:null},accelerationIncludingGravity:{x,y:0,z}})
  for(let i=0;i<60;i++) gravity(i*16,9.8*Math.sin(i/50),9.8*Math.cos(i/50))
  assert.equal(calls,0)
  gravity(1000,25,4)
  gravity(1090,-10,4)
  assert.equal(calls,1)
})
test('permission is only requested on enable and denial is recoverable', async()=>{
  let granted = false, prompts = 0, listeners = new Set()
  const host = {navigator:{maxTouchPoints:5},DeviceMotionEvent:{
    async requestPermission() {prompts++;return granted?'granted':'denied'}},
    document:{hidden:false, querySelector:()=>null},localStorage:new Map(),
    addEventListener:(key,cb)=>listeners.add(cb),removeEventListener:(key,cb)=>listeners.delete(cb)}
  const sensor=deviceShake(host,()=>{})
  assert.equal(prompts,0)
  assert(!sensor.active)
  assert(!await sensor.toggle())
  assert.equal(listeners.size,0)
  granted=true
  assert(await sensor.toggle())
  assert.equal(listeners.size,1)
  assert(await sensor.toggle())
  assert.equal(listeners.size,0)
  assert.equal(prompts,2)
  delete host.DeviceMotionEvent.requestPermission
  assert(deviceShake(host,()=>{}).active)
  assert.equal(listeners.size,1)
  assert.equal(deviceShake({},()=>{}),null)
})

function generator() {
  let n=123456
  return () => (n=n*16807%2147483647)/2147483647
}
const empty = []
test('the shake lifts a 3D cloud, passes through foreground and background, then lands before fading',()=>{
  const snow=snowSwirl(500,generator())
  const {geometry,material}=snow.points
  assert(snow.points.isPoints && material.depthTest && !material.depthWrite)
  assert(!snow.points.visible)
  snow.kick(0,10,empty)
  const pos=geometry.attributes.position, opacity=geometry.attributes.opacity
  const start=pos.array.slice()
  const crossed=new Set()
  let landed=0, highest=0, partial=false
  for(let frame=1; frame<=360; frame++) {
    const t=frame/30
    snow.update(t,10,empty)
    if(frame===30) assert(snow.ambient < .01)
    landed=0
    for(let i=0;i<500;i++) {
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i)
      assert(Math.hypot(x,z)<10 && y>=0 && y<9.01)
      highest=Math.max(highest,y)
      if(y>.2 && z*start[3*i+2]<-1) crossed.add(i)
      if(y<.016 && opacity.getX(i)>0 && t>1) landed++
      if(y>.02) assert(opacity.getX(i)>0)
    }
    if (landed>0 && landed<500 && t>2) partial=true
  }
  assert(partial && crossed.size>300 && highest>5)
  for(let i=0;i<500;i++) {
    assert(pos.getY(i)<.016)
    assert.equal(opacity.getX(i),0)
  }
  assert(!snow.points.visible)
  assert.equal(snow.ambient,1)
  assert(!snow.update(13,10,empty))
})

test('camera rotation reverses the depth ordering in front of and behind a house',()=>{
  const snow=snowSwirl(64,generator()), house=spot('h','b73',0,0)
  const pieces=[house]
  snow.kick(0,10,pieces)
  for(let i=1;i<=30;i++) snow.update(i/30,10,pieces)
  const camera=new OrthographicCamera(-10,10,10,-10,.1,100)
  const pos=snow.points.geometry.attributes.position
  const front=new Vector3().fromBufferAttribute(pos,0), rear=new Vector3().fromBufferAttribute(pos,1)
  for(let i=2;i<64;i++){
    if(pos.getZ(i)>front.z) front.fromBufferAttribute(pos,i)
    if(pos.getZ(i)<rear.z) rear.fromBufferAttribute(pos,i)
  }
  const depth=p=>p.clone().project(camera).z
  const origin=new Vector3(0,1,0)
  for(const sign of [1,-1]) {
    camera.position.set(0,1,sign*35)
    camera.lookAt(origin)
    camera.updateMatrixWorld()
    assert(sign*(depth(front)-depth(origin))<0)
    assert(sign*(depth(rear)-depth(origin))>0)
  }
})

test('walls deflect snow and a shrinking base contains every flake',()=>{
  const swirls=[snowSwirl(640,generator()),snowSwirl(640,generator())]
  const pieces=[spot('h','b73',4,0,.6)]
  const layouts=[empty,pieces]
  swirls.forEach((s,i)=>s.kick(0,14,layouts[i]))
  for(let frame=1;frame<=75;frame++) {
    const radius=14-4*frame/75
    swirls.forEach((s,i)=>s.update(frame/30,radius,layouts[i]))
    const pos=swirls[1].points.geometry.attributes.position
    for(let i=0;i<640;i++) assert(Math.hypot(pos.getX(i),pos.getZ(i))<radius)
  }
  const [a,b]=swirls.map(s=>s.points.geometry.attributes.position.array)
  assert(a.filter((v,i)=>Math.abs(v-b[i])>.02).length>80)
})

test('repeat shakes retain airborne positions, reuse the point buffer and respect reduced motion',()=>{
  const snow=snowSwirl(250,generator())
  const pos=snow.points.geometry.attributes.position
  snow.kick(0,10,empty)
  for(let i=1;i<=30;i++) snow.update(i/30,10,empty)
  const before=pos.array.slice()
  snow.kick(1,10,empty,1.3,-1)
  assert.deepEqual(pos.array,before)
  for(let i=0;i<10;i++){
    snow.kick(i+2,10,empty,1.45,-1)
    snow.update(i+2.5,10,empty)
  }
  assert.equal(snow.points.geometry.attributes.position,pos)
  assert.equal(snow.points.geometry.drawRange.count,250)
  snow.clear()
  snow.kick(13,10,empty,1.45,1,true)
  const origin=pos.array.slice()
  for(let i=1;i<31;i++)snow.update(13+i/30,10,empty)
  assert.equal(snow.ambient,1)
  assert(snow.points.geometry.drawRange.count<100)
  for(let i=0;i<snow.points.geometry.drawRange.count;i++){
    assert(pos.getY(i)<.45)
    assert.equal(origin[3*i],pos.getX(i))
    assert.equal(origin[3*i+2],pos.getZ(i))
  }
  snow.clear()
  assert(!snow.points.visible)
})
