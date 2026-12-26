import { items, building, gatehouse, pond } from './catalog.js'
import { dist, door, nearby, onPond, radius } from './village.js'
import { clearance, obstacle } from './footprints.js'
import { axis } from './passages.js'
import { spaced } from './streets.js'

// Sample only committed roads. A short on-foot connection to the nearest
// lane is allowed from a doorstep or placement, never between components.
export function footways(board) {
  const nodes = [], cells = new Map(), doors = []
  const houses = board.pieces.filter(o => building(o.id))
  const decks = board.pieces.filter(o => o.id === 'bridge').map(o => axis(o))
  const ice = board.pieces.filter(o => pond(o.id))
  const wet = nearby(board.water.map(p => ({ ...p, r: p.bank ?? .62 })), true)
  const solids = board.pieces.filter(o => building(o.id) || items[o.id].group === 'Trees' || obstacle(o))
  const blocked = nearby(solids.map(o => ({
    x: o.x, z: o.z, r: radius(o) * 1.6 + .5, gap: clearance(o),
    gate: gatehouse(o.id) && axis(o),
  })), true, (p, q) => !(q.gate && Math.abs(q.gate.across(p)) < .4*q.gate.o.s) && q.gap(p) < .13)
  function clear(p) {
    if (Math.hypot(p.x,p.z) > board.extent - .16 || blocked(p,0)) return false
    if (!wet(p,.035) && !ice.some(o => onPond(p,o,.08))) return true
    return decks.some(d => Math.abs(d.across(p)) < .36*d.o.s && Math.abs(d.along(p)) < d.half+.06)
  }
  function open(a,b) {
    const n = Math.ceil(dist(a,b)/.105)
    for (let i=1;i<n;i++) {
      if (!clear({x:a.x+(b.x-a.x)*i/n, z:a.z+(b.z-a.z)*i/n})) return false
    }
    return true
  }
  function around(p,r,fn) {
    for (let x=Math.floor(p.x-r);x<=p.x+r;x++)
      for (let z=Math.floor(p.z-r);z<=p.z+r;z++) {
        const bucket = cells.get(x*128+z)
        if (bucket) for (const q of bucket) fn(q)
      }
  }
  function link(a,b) {
    a.edges.push(b)
    b.edges.push(a)
  }
  for (const l of board.lines) {
    if (!['road','path','stone'].includes(l.id)) continue
    const points = spaced(l.points,.15)
    const width = l.width/2 || items[l.id].r
    let last
    for (const [i,p] of points.entries()) {
      if (!clear(p)) { last = null; continue }
      const n = { x:p.x, z:p.z, edges:[], lane:l.key, i, width, index:nodes.length }
      if (last && open(last,n)) link(last,n)
      // Junctions, including the seam of a circular road and T-shaped
      // joins whose end lands just short of the other lane's center.
      const end = i===0 || i===points.length-1
      around(n,.55,q => {
        if (q.lane===n.lane && i-q.i<6) return
        const reach = end || q.end ? Math.min(.55,Math.max(q.width,width)) : .2
        if (dist(n,q) <= reach && open(n,q)) link(n,q)
      })
      n.end = end
      nodes.push(n)
      const key = Math.floor(p.x)*128 + Math.floor(p.z)
      if (!cells.has(key)) cells.set(key,[])
      cells.get(key).push(n)
      last = n
    }
  }
  for (const n of nodes) {
    if (n.area) continue
    const area = { nodes:[n], doors:[] }
    n.area = area
    for (const p of area.nodes) for (const q of p.edges) {
      if (q.area) continue
      q.area = area
      area.nodes.push(q)
    }
  }
  function join(p,limit=2.55) {
    if (!clear(p)) return
    let best, distance = limit
    around(p,limit,q => {
      const d = dist(q,p)
      if (q.area.nodes.length >= 5 && d < distance && open(p,q)) {
        best = q
        distance = d
      }
    })
    return best
  }
  // A shrub or a projecting porch may block a straight walk from an
  // automatically placed figure. Try one clear bend around the obstacle.
  function approach(p) {
    if (!clear(p)) return
    let result, best=4.75
    for (const r of [.78,1.55,2.35]) for (let i=0;i<12;i++) {
      const bend={x:p.x+Math.cos(i*Math.PI/6)*r,z:p.z+Math.sin(i*Math.PI/6)*r}
      if (!clear(bend) || !open(p,bend)) continue
      const node=join(bend,Math.min(2.55,best-r))
      if (node) {
        result={ node,bend }
        best=r+dist(bend,node)
      }
    }
    return result
  }
  for (const house of houses) {
    const step = door(house)
    // The door marker can be inside the steps. Stop on the last safe
    // sample and face the entrance, including on rotated shop fronts.
    let best, distance = 1.1
    around(step,1.1,q => {
      const d = dist(q,step)
      if (q.area.nodes.length < 5 || d>=distance) return
      const front = (q.x-step.x)*Math.sin(house.a)+(q.z-step.z)*Math.cos(house.a)
      if (front < -.15 || !open(q, { x:step.x+.36*Math.sin(house.a), z:step.z+.36*Math.cos(house.a) })) return
      best=q
      distance=d
    })
    if (best) {
      const stop = { node:best, house, name:items[house.id].name }
      best.area.doors.push(stop)
      doors.push(stop)
    }
  }
  // Uniform sampling permits a breadth-first search. Reuse scratch space
  // and search only when somebody sets off, never on animation frames in transit.
  const prior = new Int32Array(nodes.length), queue = new Int32Array(nodes.length)
  function path(a,b) {
    if (!a || !b || a.area!==b.area) return []
    prior.fill(-1)
    let start=0, end=1
    queue[0]=a.index
    prior[a.index]=a.index
    while (start<end && prior[b.index]<0) {
      const n=nodes[queue[start++]]
      for (const q of n.edges) if (prior[q.index]<0) {
        prior[q.index]=n.index
        queue[end++]=q.index
      }
    }
    const result=[b]
    while (result.at(-1)!==a) result.push(nodes[prior[result.at(-1).index]])
    return result.reverse()
  }
  return { nodes, doors, join, approach, path, clear, open }
}

// Keep to one side when passing. Narrow or obstructed approaches taper
// back to the center. Check the offset as well as the underlying lane.
export function itinerary(net, start, from, to, bend) {
  const line = net.path(from,to)
  const route = [{x:start.x,z:start.z,d:0}]
  function push(p) {
    const last=route.at(-1), gap=dist(last,p)
    if (gap>.0001) route.push({x:p.x,z:p.z,d:last.d+gap})
  }
  if (bend) push(bend)
  for (const [i,p] of line.entries()) {
    const a=line[Math.max(0,i-2)], b=line[Math.min(line.length-1,i+2)]
    const offset=Math.min(.204,p.width*.62,i*.046,(line.length-1-i)*.046)
    if (offset) {
      const s=offset/(dist(a,b)||1)
      const q={x:p.x+(b.z-a.z)*s,z:p.z-(b.x-a.x)*s}
      if (net.clear(q) && net.open(route.at(-1),q) && net.open(q,line[i+1])) {
        push(q)
        continue
      }
    }
    push(p)
  }
  return route
}
