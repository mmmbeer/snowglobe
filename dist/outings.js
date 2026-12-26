import { items } from './catalog.js'
import { residents } from './residents.js'
import { dist } from './village.js'
import { footways, itinerary } from './footways.js'
import { stroll, jog, greet, acknowledge, yes, no, look, shift, sigh } from './visits-motion.js'

// A town can be missing any of these places. Prefer a relevant errand,
// then a public meeting place, then a walk within the same street network.
const interests = new Map()
function errands(roles, names) {
  const stops = new Set(names.split('|'))
  for (const id of roles.split(' ')) interests.set(id, stops)
}
errands('doctor nurse', 'Hospital|Doctor’s Office|Apothecary|Orphanage|School|Schoolhouse|Cottage|Hearth Cottage')
errands('mayor clerk', 'Town Hall|Mayor’s House|Guildhall|Royal Bank|Post Office|Tax Collector|Museum|Station|School')
errands('baker miller', 'Windmill|Watermill|Bakery|Bread Maker|Market|Tea Room|Coffee House|Orphanage|Farmhouse|Creamery')
errands('orphanBear orphanScarf pupil yellow', 'Orphanage|School|Schoolhouse|Toy Shop|Doll Shop|Bakery|Candy Shop|Bookshop|Skate Hire')
errands('teacher reader keeper', 'School|Schoolhouse|Orphanage|City Library|Bookshop|Museum|Observatory')
errands('merchant butcher farmer fisher florist green shopper', 'Farmhouse|Barn|Creamery|Fishmonger|Florist|Market|Butcher|Bakery|Gift Shop|Tea Room|Lighthouse')
errands('postman', 'Post Office|Town Hall|Station|Royal Bank|Mayor’s House|School|Cottage|Birch Cottage|Holly Cottage')
errands('elf santa', 'Toy Shop|Workshop|Gift Shop|Doll Shop|Santa’s Inn|Orphanage|Post Office|Gingerbread')
errands('conductor traveler innkeeper', 'Station|Holly Tavern|Lantern Inn|Alpine Inn|Grand Hotel|Brewery|Ski Lodge|Coach House|Post Office')
errands('smith clockmaker sweep', 'Clock Tower|Clockmaker|Forge|Bell Foundry|Glassworks|Wheelwright|Chimney Sweep|Bakery|Workshop|Station')
errands('constable townGuard fireman', 'Fire Hall|Gatehouse|North Gatehouse|Castle|Police House|Town Hall|Royal Bank|Station|Market')
errands('alchemist', 'Apothecary|Alchemist’s|Observatory|Glassworks|City Library|Doctor’s Office')
errands('musician vicar red', 'Chapel|Star Chapel|Cathedral|Music Hall|Opera House|Old Theatre|Carol Hall|School|Town Hall')
errands('blue', 'Skate Hire|Ski Lodge|Ice Palace|Snow Globe|Coffee House')
const publicStops = new Set(['Market','Bakery','Tea Room','Coffee House','Town Hall','Post Office','Chapel','Bookshop','Station'])
const quickFeet = new Set(['orphanBear','orphanScarf','yellow','pupil','elf','postman'])
const greetings = [greet,acknowledge,yes]
const replies = [yes,acknowledge,greet,no]
const waiting = [look,sigh,acknowledge,shift]
const pick = (list, random) => list[Math.floor(random()*list.length)]
const facing = (p,q) => Math.atan2(q.x-p.x,q.z-p.z)
function turn(p,angle,dt) {
  const delta=angle-p.a
  p.a += Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*8)
}

export function outings(board, previous, random=Math.random) {
  const people = board.pieces.filter(o => items[o.id].group==='People' && o.id!=='choir' && !o.stay)
  const life = { people:new Map(), random, time:0, check:0, reserved:new Set() }
  if (!people.length || !board.lines.length) return life
  const net = life.net = footways(board)
  if (!net.nodes.length) return life
  for (const o of people) {
    const prior = previous?.people.get(o.key)
    const keep = prior && prior.home.id===o.id && dist(prior.home,o)<.001 && prior.home.a===o.a
    const continued = keep && net.join(prior,prior.route && prior.distance<2.65 ? 2.65 : .65)
    const direct = continued || net.join(o, 2.65)
    const detour = !direct && o.auto && net.approach(o)
    const node = direct || detour?.node
    if (!node) continue
    const start = continued ? prior : o
    const size = o.s * (residents[o.id]?.scale ?? (o.id==='yellow' ? .76 : o.id==='santa' ? 1.25 : 1))
    const p = { home:o, x:start.x, z:start.z, a:start.a, node, size,
      pace:.93+random()*.18, cycle:0, blend:0, trips:0, cooldown:2+random()*6,
      status:'waiting', delay:continued ? random()*.45 : .4+random()*7, elapsed:0 }
    p.bend = detour?.bend
    p.speedLimit = 1
    if (continued) {
      p.trips=prior.trips
      p.cycle=prior.cycle
      p.pace=prior.pace
      p.cooldown=prior.cooldown
    }
    life.people.set(o.key,p)
  }
  return life
}

function depart(life,p) {
  const { random, net, reserved } = life
  const { doors, nodes } = p.node.area
  const id = p.home.id
  let best = -Infinity, stop
  // Every third trip tries the resident's own door. Reserve an entrance
  // for one visit at a time so figures don't stack up in a doorway.
  for (const d of doors) {
    if (reserved.has(d.node) || dist(p,d.node)<.85) continue
    const home = p.home.auto && p.home.key.startsWith(d.house.key+':resident:')
    const rank = home ? (p.trips%3===2 ? 5 : 0) :
      interests.get(id)?.has(d.name) ? 4 : publicStops.has(d.name) ? 2 : -1
    if (rank<0 || (home && !p.trips)) continue
    const score = rank + random() - Math.min(.6,dist(p,d.node)*.035) - (p.last===d ? 1.2 : 0)
    if (score>best) { best=score; stop=d }
  }
  let goal = stop?.node
  if (!goal) {
    let far = 0
    for (let i=0;i<14;i++) {
      const n = pick(nodes,random), d = dist(p,n)
      if (d>far && !reserved.has(n)) { goal=n; far=d }
      if (far>3) break
    }
  }
  if (!goal) { p.delay=1; return }
  const route = itinerary(net,p,p.node,goal,p.bend)
  if (route.length<2) { p.delay=1; return }
  p.bend=null
  reserved.add(goal)
  p.goal=goal
  p.stop=stop
  p.route=route
  p.index=1
  p.distance=0
  p.total=route.at(-1).d
  p.clip=quickFeet.has(id) && p.total>3 && random()<.4 ? jog : stroll
  p.stride=(p.clip===jog ? .88 : .54)*p.size
  p.speed=p.stride*p.pace/p.clip.duration
  p.status='walking'
  p.elapsed=0
  p.trips++
}

function pause(p,status,delay,angle,gesture,offset=0) {
  p.status=status
  p.delay=delay
  p.elapsed=0
  p.face=angle
  p.gesture=gesture
  p.offset=offset
}
function move(p,dt,life) {
  const route=p.route
  const step=Math.min(p.total-p.distance,p.speed*p.speedLimit*dt)
  p.distance+=step
  p.cycle+=step/p.stride
  while (p.index<route.length-1 && route[p.index].d<p.distance) p.index++
  const a=route[p.index-1], b=route[p.index]
  const t=(p.distance-a.d)/(b.d-a.d)
  p.x=a.x+(b.x-a.x)*t
  p.z=a.z+(b.z-a.z)*t
  turn(p,facing(a,route[Math.min(p.index+1,route.length-1)]),dt)
  if (p.distance<p.total) return
  p.node=p.goal
  const house=p.stop?.house
  p.last=p.stop
  p.route=null
  pause(p,house?'visiting':'resting',house ? 4+life.random()*5 : 1.6+life.random()*3,
    house ? facing(p,house) : p.a, pick(waiting,life.random))
}

// Scan nearby cells a few times a second. Both parties stop on the same
// tick, exchange gestures in sequence, then resume at their old distances.
function yieldTo(p,q,d,held) {
  if (p.status!=='walking' || p.home.key===held || d>.77 || !d) return
  const dx=q.x-p.x, dz=q.z-p.z
  const x=Math.sin(p.a), z=Math.cos(p.a)
  if (dx*x+dz*z<d*.54 || Math.abs(dx*z-dz*x)>.3) return
  const waiting=q.status!=='walking' || q.home.key===held
  // Followers fall into step. Oncoming figures keep to opposite sides.
  if (!waiting && Math.cos(p.a-q.a)<.2) return
  p.speedLimit=Math.min(p.speedLimit,Math.max(0,(d-.42)/.31))
}
function meet(life, held) {
  const cells=new Map()
  for (const p of life.people.values()) {
    p.speedLimit=1
    if (p.status==='waiting') continue
    const x=Math.floor(p.x/1.25), z=Math.floor(p.z/1.25)
    let other
    for (let i=x-1;i<=x+1;i++) for (let j=z-1;j<=z+1;j++) {
      const bucket=cells.get(i*128+j)
      if (!bucket) continue
      for (const q of bucket) {
        const d=dist(p,q)
        yieldTo(p,q,d,held)
        yieldTo(q,p,d,held)
        if (other || d<.72 || d>1.17 || p.status!=='walking' || q.status!=='walking' ||
            p.cooldown>0 || q.cooldown>0 || p.home.key===held || q.home.key===held ||
            p.total-p.distance<.35 || q.total-q.distance<.35 || !life.net.open(p,q)) continue
        // Ignore people walking away from one another.
        const toward=(q.x-p.x)*(Math.sin(p.a)-Math.sin(q.a))+(q.z-p.z)*(Math.cos(p.a)-Math.cos(q.a))
        if (toward<.16 || life.random()>.32) continue
        other=q
      }
    }
    if (other) {
      const length=4.6+life.random()*1.4
      pause(p,'talking',length,facing(p,other),pick(greetings,life.random),.25)
      pause(other,'talking',length,facing(other,p),pick(replies,life.random),1.28)
      for (const friend of [p,other]) friend.cooldown=length+13+life.random()*15
    }
    const key=x*128+z
    if (!cells.has(key)) cells.set(key,[])
    cells.get(key).push(p)
  }
}
export function advance(life,dt,held) {
  if (!life?.people.size || !dt) return
  life.time+=dt
  for (const p of life.people.values()) {
    const selected=p.home.key===held
    const weight=p.status==='walking' && !selected ? Math.min(1,p.speedLimit*2.5) : 0
    p.blend+=Math.max(-dt*5,Math.min(dt*4,weight-p.blend))
    if (selected) continue
    p.cooldown-=dt
    p.elapsed+=dt
    if (p.status==='walking') move(p,dt,life)
    else {
      if (p.face!=null) turn(p,p.face,dt)
      p.delay-=dt
      if (p.delay>0) continue
      p.gesture=null
      if (p.status==='talking') p.status='walking'
      else {
        life.reserved.delete(p.goal)
        p.goal=null
        depart(life,p)
      }
    }
  }
  if (life.time>=life.check) {
    life.check=life.time+.18
    meet(life,held)
  }
}
