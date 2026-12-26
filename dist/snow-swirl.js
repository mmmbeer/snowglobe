import * as T from './vendor/three.module.min.js'
import { building, plans } from './catalog.js'

const { cos, sin, abs, max, min, sqrt, exp, floor } = Math
const floorY = .014

// Only nearby walls influence the wind. Use the same rotated base dimensions
// as the layout, with a little clearance at the eaves. The actual meshes
// provide pixel-accurate occlusion, including rooflines, trees and people.
function walls(pieces) {
  const cells = new Map()
  for (const piece of pieces) {
    if (!building(piece.id)) continue
    const {x, z, a, s} = piece
    const [, , , width, height, depth] = plans[+piece.id.slice(1)]
    const w = width*s/2 + .14, d = depth*s/2 + .14
    const wall = {x,z,w,d,c:cos(a),t:sin(a),top:(height+.7)*s}
    const reach = Math.hypot(w,d)
    for (let i=floor((x-reach)/3); i<=floor((x+reach)/3); i++)
      for (let j=floor((z-reach)/3); j<=floor((z+reach)/3); j++) {
        const key = i + 64*j
        if (!cells.has(key)) cells.set(key,[])
        cells.get(key).push(wall)
      }
  }
  return cells
}

function driftAroundWalls(cells, xyz, k, dt) {
  let x=xyz[k], y=xyz[k+1], z=xyz[k+2]
  const near = cells.get(floor(x/3) + 64*floor(z/3))
  if (!near) return
  for (const b of near) {
    if (y > b.top) continue
    const dx=x-b.x, dz=z-b.z
    const u=dx*b.c-dz*b.t, v=dx*b.t+dz*b.c
    const across=b.w-abs(u), along=b.d-abs(v)
    if (across<=0 || along<=0) continue
    // Slide along the nearest face. A flake arriving from above drifts
    // off the roof instead of jumping the full width of the building.
    const limit = dt * 12
    if (across < along) {
      const move = (u<0 ? -1 : 1)*min(across,limit)
      x+=move*b.c
      z-=move*b.t
    } else {
      const move = (v<0 ? -1 : 1)*min(along,limit)
      x+=move*b.t
      z+=move*b.c
    }
  }
  xyz[k]=x
  xyz[k+2]=z
}

// Reuse one point cloud. A second shake adds lift at the flakes' current
// positions instead of replacing the flurry or allocating another emitter.
export function snowSwirl(capacity=2000, random=Math.random) {
  const xyz = new Float32Array(capacity*3)
  const alpha = new Float32Array(capacity)
  const diameter = new Float32Array(capacity)
  const seeds = Array.from({length:capacity}, (_,i)=>{
    const mass=random()
    diameter[i]=.031 + .074*mass*mass
    return {mass, phase:random()*Math.PI*2, spin:1.8+random()*2.3,
      delay:random()*.38, lift:random(), start:0, height:0, fall:0, landed:0}
  })
  const geometry=new T.BufferGeometry()
  const position=new T.BufferAttribute(xyz,3).setUsage(T.DynamicDrawUsage)
  const opacity=new T.BufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('position',position)
  geometry.setAttribute('diameter',new T.BufferAttribute(diameter,1))
  geometry.setAttribute('opacity',opacity)
  const material=new T.ShaderMaterial({
    depthTest:true, depthWrite:false, transparent:true,
    uniforms:{pixels:{value:1}, ratio:{value:1}},
    vertexShader:`
      uniform float pixels, ratio;
      attribute float diameter, opacity;
      varying float intensity;
      void main(){
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        gl_PointSize = clamp(diameter * pixels, 1.65 * ratio, 12. * ratio);
        intensity = opacity;
      }`,
    fragmentShader:`
      varying float intensity;
      void main(){
        vec2 p = gl_PointCoord * 2. - 1.;
        float r = dot(p,p);
        if (r >= 1. || intensity <= 0.) discard;
        vec3 ice = mix(vec3(1.),vec3(.68,.84,1.),r);
        gl_FragColor = vec4(ice, intensity * (1.-smoothstep(.16,1.,r)));
        #include <colorspace_fragment>
      }`,
  })
  const points = new T.Points(geometry,material)
  points.visible=false
  points.frustumCulled=false
  points.renderOrder=4
  const size=new T.Vector2()
  points.onBeforeRender=(renderer,scene,camera)=>{
    const height=renderer.getDrawingBufferSize(size).y
    material.uniforms.pixels.value = height * camera.projectionMatrix.elements[5] * .5
    material.uniforms.ratio.value = renderer.getPixelRatio()
  }

  let previous=0, turn=0, calm=false, obstacles, layout, cover=0
  function kick(t,radius,pieces,power=1,direction=1,reduced=false) {
    const again=points.visible && calm===reduced
    previous=t
    calm=reduced
    turn=calm ? 0 : direction*power
    obstacles=walls(pieces)
    layout=pieces
    const count=calm ? Math.floor(capacity*.24) : capacity
    geometry.setDrawRange(0,count)
    for (let i=0;i<count;i++) {
      const f=seeds[i], k=3*i
      const airborne=again && alpha[i]>0 && xyz[k+1]>floorY+.001
      if (!airborne) {
        const angle=random()*Math.PI*2, r=sqrt(random())*(radius-.22)
        xyz[k]=r*cos(angle)
        xyz[k+1]=floorY
        xyz[k+2]=r*sin(angle)
        driftAroundWalls(obstacles,xyz,k,1)
        alpha[i]=0
      }
      f.start=t+(airborne ? 0 : f.delay)
      f.y0=xyz[k+1]
      f.landed=-1
      const lift=calm ? .12+.26*f.lift : (2.1+5.4*f.lift)*sqrt(power)
      f.height=min(lift,max(0,9-f.y0))
      f.fall=calm ? .28 : .91+.69*f.mass
    }
    points.visible=true
  }

  function update(t,radius,pieces) {
    if (!points.visible) return false
    if (layout!==pieces) { obstacles=walls(pieces); layout=pieces }
    const dt=min(.1,max(0,t-previous))
    previous=t
    const edge=radius-.09
    let alive=false, flying=0
    for (let i=0;i<geometry.drawRange.count;i++) {
      const f=seeds[i], k=3*i, age=t-f.start
      if (age>=0 && f.landed<0) {
        // Initial upward impulse with linear drag and gravity. Heavy flakes
        // have a higher terminal speed. No vertical wrap or mid-air fade.
        const y=f.y0+f.height*(1-exp(-2.7*age))-f.fall*age
        const x=xyz[k], z=xyz[k+2]
        const flight=min(1,max(0,(y-floorY)*3))
        const wind=turn*exp(-.71*age)
        const phase=f.phase+age*(2.1+f.mass)
        const theta=dt*flight*wind*f.spin/(1+.004*(x*x+z*z))
        const wobble=calm ? 0 : dt*flight*(.34+abs(wind)*1.5)
        const c=cos(theta), s=sin(theta)
        xyz[k]=c*x-s*z+wobble*cos(phase+z*.48)
        xyz[k+1]=max(floorY,y)
        xyz[k+2]=s*x+c*z+wobble*sin(phase*1.13+x*.46)
        if (!calm) driftAroundWalls(obstacles,xyz,k,dt)
        if (y<=floorY && age>0) f.landed=t
        else flying++
      }
      const r2=xyz[k]*xyz[k]+xyz[k+2]*xyz[k+2]
      if (r2>edge*edge) {
        const scale=edge/sqrt(r2)
        xyz[k]*=scale
        xyz[k+2]*=scale
      }
      if (age<0) { alive=true; continue }
      const fade=f.landed<0 ? 1 : max(0,1-(t-f.landed)/(.6+.7*f.mass))
      if (fade>0) alive=true
      const rise=f.y0>floorY+.001 ? 1 : min(1,age*7)
      alpha[i]=fade*rise*(calm ? .42 : .94)*(.64+.36*f.mass)
    }
    // Crossfade the ambient overlay out as real flakes lift, then restore
    // the chosen weather as they land. Repeated kicks preserve continuity.
    const target = calm ? 0 : min(1, flying*1.85/capacity)
    cover = alive ? cover + (target-cover)*(1-exp(-dt*10)) : 0
    points.visible=alive
    if (alive) {
      position.needsUpdate=true
      opacity.needsUpdate=true
    } else {
      layout=obstacles=null
    }
    // Redraw once on the last frame to remove the last few flakes.
    return true
  }
  function clear() {
    points.visible=false
    layout=obstacles=null
    cover=0
    alpha.fill(0)
  }
  return {points,kick,update,clear,get ambient() { return 1-cover }}
}
