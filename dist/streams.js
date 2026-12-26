// Stream geometry is derived from saved strokes. Never mutate a saved stroke
// or make a hand-drawn channel dependent on a generated mill race.
import { spaced, smoothLine } from './streets.js'
const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const copy = (p) => ({ x: p.x, z: p.z })
const width = (l) => l.width || 1.24
const same = (a, b) => gap(a, b) < 0.0001

function project(p, a, b) {
  const x = b.x - a.x, z = b.z - a.z
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * x + (p.z - a.z) * z) / (x*x + z*z || 1)))
  return { x: a.x + t*x, z: a.z + t*z }
}

// Prioritize a nearby exposed endpoint over the bank of a channel. Otherwise
// connect to its exact centreline (including anywhere along a tributary).
export function streamSnap(p, lines, ponds = [], reach = 0.82) {
  let end = null, side = null
  function consider(best, point, limit, kind, key) {
    const distance = gap(p, point)
    return distance <= limit && (!best || distance < best.distance)
      ? { point: copy(point), distance, kind, key } : best
  }
  for (const l of lines) {
    if (l.id !== 'river' || !l.points.length) continue
    for (const q of [l.points[0], l.points.at(-1)])
      end = consider(end, q, reach, 'endpoint', l.key)
    for (let i = 1; i < l.points.length; i++)
      side = consider(side, project(p, l.points[i-1], l.points[i]), reach * 0.83, 'tributary', l.key)
  }
  for (const o of ponds) {
    const c = Math.cos(o.a || 0), s = Math.sin(o.a || 0)
    const dx = p.x-o.x, dz = p.z-o.z, x = dx*c-dz*s, z = dx*s+dz*c
    const r = (o.id === 'pond' ? 1.92 : 1.15) * (o.s || 1)
    const length = Math.hypot(x, z/0.8)
    // Extend just inside the irregular pond shore so the two water fills overlap.
    const inset = Math.max(0.1, r - 0.20)
    if (length < r + reach && length > 0.001) {
      const k = Math.min(1, inset/length)
      const q = { x: o.x+x*k*c+z*k*s, z: o.z+z*k*c-x*k*s }
      side = consider(side, q, reach, 'pond', o.key)
    } else if (length <= 0.001) side = consider(side, p, reach, 'pond', o.key)
  }
  return end && (!side || end.distance <= side.distance + 0.25) ? end : side
}

export function streamStroke(raw, start, finish) {
  const points = raw.map(copy)
  if (!points.length) return points
  if (start) points[0] = copy(start.point)
  if (finish) points[points.length-1] = copy(finish.point)
  const clean = points.filter((p,i) => !i || !same(p, points[i-1]))
  if (clean.length < 3) return clean
  return smoothLine({ id: 'path', points: clean }).points
}

// Build renderable chains without losing the original stroke keys. Branches
// and different-width channels remain separate arms of the same water fill.
export function streamChains(lines) {
  const chains = lines.filter(l => l.id === 'river' && l.points.length > 1)
    .map(l => ({ ...l, points: l.points.map(copy), keys: [l.key] }))
  const endpoints = chains.flatMap(l => [l.points[0], l.points.at(-1)])
  function degree(p) { return endpoints.filter(q => same(p,q)).length }
  for (let i = 0; i < chains.length; i++) {
    let changed = true
    while (changed) {
      changed = false
      const a = chains[i]
      for (let j = i+1; j < chains.length; j++) {
        const b = chains[j]
        if (width(a) !== width(b)) continue
        let left = a.points, right = b.points
        if (same(left[0], right[0]) || same(left[0], right.at(-1))) left = [...left].reverse()
        if (same(left.at(-1), right.at(-1))) right = [...right].reverse()
        const node = left.at(-1)
        if (!same(node, right[0]) || degree(node) !== 2) continue
        // Round the join locally; preserve the rest of both original paths.
        const p = spaced(left, 0.14), q = spaced(right, 0.14)
        const points = [...p, ...q.slice(1)], seam = p.length-1
        const rounded = points.map((v,k) => {
          if (Math.abs(k-seam)>4 || k===0 || k===points.length-1) return v
          const u = points[k-1], w = points[k+1]
          return { x: (u.x+2*v.x+w.x)/4, z: (u.z+2*v.z+w.z)/4 }
        })
        chains[i] = { ...a, points: rounded, keys: [...a.keys,...b.keys] }
        chains.splice(j,1)
        changed = true
        break
      }
    }
  }
  return chains
}

// Connect old nearby ends on a derived layout only. This also makes a
// mill's race meet manual water or a pond precisely without altering saves.
export function connectStreamEnds(lines, ponds, reach = 0.38) {
  const order = new Map(lines.map((l, i) => [l.key, i]))
  return lines.map((l, i) => {
    if (l.id !== 'river' || l.points.length < 2) return l
    const others = lines.filter(q => q !== l && q.id === 'river')
    const points = l.points.slice()
    const start = streamSnap(points[0], others, ponds, reach)
    const end = streamSnap(points.at(-1), others, ponds, reach)
    // Extend, rather than move, an old saved endpoint. Simultaneous near-end
    // connections use the same segment between both originals.
    const shouldExtend = (snap, p) => {
      if (!snap || same(snap.point,p)) return false
      // For two nearby ends choose the earlier endpoint as the shared node.
      if (snap.kind !== 'endpoint' || order.get(snap.key) < i) return true
      const other = others.find(q => q.key === snap.key)
      const reverse = streamSnap(snap.point, [l], [], reach)
      return !other || reverse?.kind !== 'endpoint' || !same(reverse.point,p)
    }
    if (shouldExtend(start, points[0])) points.unshift(start.point)
    if (shouldExtend(end, points.at(-1))) points.push(end.point)
    return { ...l, points }
  })
}

// A network is a connected component of stream chains and ponds. Use a spatial
// hash of centreline samples to include crossings, tributaries and width changes.
export function streamNetworks(lines, ponds) {
  const chains = streamChains(lines), size = chains.length + ponds.length
  const parents = Array.from({length: size}, (_,i) => i)
  function root(i) {
    while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i] }
    return i
  }
  function join(a,b) { a=root(a); b=root(b); if(a!==b) parents[b]=a }
  const cells = new Map(), cell = 1
  const key = (x,z) => x+':'+z
  for (let i=0; i<chains.length; i++) {
    const l=chains[i], r=width(l)/2
    for (const p of spaced(l.points,0.2)) {
      const x=Math.floor(p.x/cell), z=Math.floor(p.z/cell)
      for (let dx=-2;dx<=2;dx++) for(let dz=-2;dz<=2;dz++)
        for (const q of cells.get(key(x+dx,z+dz)) || [])
          if (root(i)!==root(q.i) && gap(p,q)<r+q.r-0.04) join(i,q.i)
      const k=key(x,z)
      if(!cells.has(k)) cells.set(k,[])
      cells.get(k).push({...p,i,r})
      for(let j=0;j<ponds.length;j++) {
        const o=ponds[j], c=Math.cos(o.a||0), s=Math.sin(o.a||0)
        const dx=p.x-o.x,dz=p.z-o.z
        const d=Math.hypot(dx*c-dz*s,(dx*s+dz*c)/0.8)
        if(d < (o.id==='pond'?1.92:1.15)*(o.s||1)+r*0.8) join(i,chains.length+j)
      }
    }
  }
  const groups = new Map()
  for(let i=0;i<size;i++) {
    const k=root(i)
    if(!groups.has(k)) groups.set(k,{chains:[],ponds:[]})
    if(i<chains.length) groups.get(k).chains.push(chains[i])
    else groups.get(k).ponds.push(ponds[i-chains.length])
  }
  return [...groups.values()]
}
