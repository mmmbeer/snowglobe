import { schemes, scheme, classic, mix } from './colors.js'

export const times = {
  Dawn: { sky: ['#675b96','#ffbea0','#706584'], sun: '#ffcb93', ambient: '#dbd9ff', pos: [-14,7,-3], key: 1.85, hemi: 1.36, fill: 1.2, glow: .76 },
  Day: { sky: ['#5084ae','#d7f4ff','#5084a6'], sun: '#ffefe0', ambient: '#f1f7ff', pos: [-4,16,5], key: 1.74, hemi: 1.39, fill: .94, glow: .36 },
  Sunset: { sky: ['#623d76','#ff9b68','#763c58'], sun: '#ffad74', ambient: '#e3cbff', pos: [14,7,2], key: 2.14, hemi: 1.22, fill: 1.17, glow: .86 },
  Dusk: { sky: ['#07162c','#43678e','#07162c'], sun: '#ffdbb7', ambient: '#b7cdff', pos: [-7,13,4], key: 1.61, hemi: 1.04, fill: 1.45, glow: 1 },
  Night: { sky: ['#03071b','#1c3260','#030919'], sun: '#a7c4ff', ambient: '#91aaff', pos: [8,10,5], key: 1.12, hemi: .87, fill: 1.16, glow: 1.2 },
}
export const options = {
  time: Object.keys(times),
  sky: ['Clear', 'Stars', 'Clouds', 'Aurora'],
  background: ['Open', 'Hills', 'Peaks', 'Pines'],
  scheme: schemes.map(s => s.name),
}
export function preferences(saved = {}) {
  const defaults = { time: saved.day ? 'Day' : 'Dusk', sky: saved.day ? 'Clear' : 'Stars', background: 'Open', scheme: 'Classic' }
  for (const [key, values] of Object.entries(options)) {
    const value = saved.scene?.[key]
    if (values.includes(value)) defaults[key] = value
  }
  return defaults
}

// The backdrop is drawn once per change, shared by the screen and PNG export.
export function drawSky(g, { time, sky, background }, terrain) {
  const W = g.canvas.width, H = g.canvas.height
  let seed = 172
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647
  const { sin, PI } = Math
  const { ink, blue, ice, fir } = scheme
  const [top, horizon, bottom] = times[time].sky.map((c,i) =>
    classic ? c : mix(c, i === 1 ? (time === 'Day' ? ice : blue) : ink, i === 1 ? .32 : .28))
  const light = time === 'Day', night = time === 'Night' || time === 'Dusk'
  const gradient = g.createLinearGradient(0, 0, 0, H)
  gradient.addColorStop(0, top)
  gradient.addColorStop(.44, horizon)
  gradient.addColorStop(1, bottom)
  g.fillStyle = gradient
  g.fillRect(0, 0, W, H)
  function haze(x, y, rx, ry, color) {
    g.save()
    g.translate(x, y)
    g.scale(rx, ry)
    const glow = g.createRadialGradient(0, 0, 0, 0, 0, 1)
    glow.addColorStop(0, color)
    glow.addColorStop(1, color.slice(0,7) + '00')
    g.fillStyle = glow
    g.fillRect(-1,-1,2,2)
    g.restore()
  }
  // The board fills the width in portrait. Lift the distant landscape above it.
  const portrait = Math.min(1, Math.max(0, (H / W - 1) * 1.4))
  if (time === 'Dawn' || time === 'Sunset') {
    const x = W * (time === 'Dawn' ? .175 : .825), sunY = H*(.29 - portrait*.11)
    haze(x, sunY, W*.45, H*.35, '#ffba75c9')
    haze(x, sunY, H*.14, H*.14, '#fff6c4ee')
    g.fillStyle = '#fff5c9'
    g.beginPath()
    g.arc(x,sunY,H*.031,0,PI*2)
    g.fill()
  }
  if (sky === 'Stars' || sky === 'Aurora') {
    g.save()
    g.fillStyle = '#ffffff'
    const unit = Math.max(1, Math.min(W,H)/800)
    for (let i = 0; i < 360; i++) {
      const x = rand()*W, y = rand()*H, size = (.36 + 1.24*rand()**4)*unit
      g.globalAlpha = (.35 + .65*rand()) * (night ? 1 : .77)
      g.beginPath()
      g.arc(x,y,size,0,PI*2)
      g.fill()
      if (i%18 === 0) {
        g.fillRect(x-size*3, y-size*.35, size*6, size*.7)
        g.fillRect(x-size*.35, y-size*4, size*.7, size*8)
        haze(x,y,size*8,size*8,'#ffffff6a')
      }
    }
    g.restore()
  }
  if (sky === 'Clouds') {
    const cloud = mix(horizon, '#ffffff', night ? .37 : light ? .95 : .58)
    for (let i=0; i<13; i++) {
      const x=rand()*W, y=(.04+rand()*.39)*H
      for (let j=0; j<11; j++) {
        const t=j/10-.5
        haze(x+t*W*.28,y-H*(.5-Math.abs(t))*rand()*.1,W*.082,H*(.024+rand()*.047),cloud+'64')
      }
    }
  }
  const layers = terrain ? [g, terrain] : [g]
  function polygon(points, color) {
    for (const ctx of layers) {
      ctx.beginPath()
      for (const [x,y] of points) ctx.lineTo(x,y)
      ctx.closePath()
      ctx.fillStyle=color
      ctx.fill()
    }
  }
  if (background === 'Peaks') {
    const snow = mix(horizon, '#ffffff', night ? .39 : .64)
    for (let layer=0; layer<2; layer++) {
      const base = H*(.61+.06*layer-portrait*.105), width = Math.min(W*.53,H*.42)
      for (let x=-width*.45; x<W+width; x+=width*.63) {
        const h=H*(.254+rand()*.123), y=base-h
        const rock=mix(horizon,ink,.33+layer*.24)
        const peak = [x,y], saddle = [x+width*.26,y+h*.35]
        const ridge = [x-width*.04,y+h*.32], edge = [x-width*.25,y+h*.32]
        polygon([[x-width*.92,base],[x-width*.36,y+h*.5],edge,peak,saddle,[x+width*.96,base]],rock)
        polygon([peak,saddle,[x+width*.96,base],[x+width*.19,base],ridge],mix(rock,ink,.26))
        polygon([peak,[x+width*.17,y+h*.229],[x+width*.07,y+h*.171],ridge,
          [x-width*.08,y+h*.2],[x-width*.19,y+h*.243]],snow)
        polygon([peak,[x+width*.17,y+h*.229],[x+width*.07,y+h*.171],ridge],
          mix(snow,rock,.31))
      }
    }
  }
  if (background !== 'Open') {
    for (let i=0; i<3; i++) {
      const y = x => H*((background === 'Peaks' ? .51-portrait*.105 : .405-portrait*(background === 'Pines' ? .119 : .17)) + i*.089
        + .045*sin(6*x/W+i*2) + .044*sin(11*x/W+1-i))
      const land = mix(horizon, night ? ink : blue, .26+i*.24)
      const forest = mix(land, night ? ink : fir, .26+i*.21)
      const ridge = Array.from({length:161},(_,j)=>[W*j/160,y(W*j/160)])
      polygon([...ridge,[W,H],[0,H]], background === 'Pines' ? forest : land)
      if (background === 'Pines') {
        for(let x=0; x<W+H*.04; x+=H*(.008+rand()*.025)) {
          const h=H*(.052+rand()*.096)*(1+i*.24), base=y(x)+.012*H
          for (let j=0;j<4;j++) {
            const r=h*(.069+j*.04), b=base-h*(.64-j*.215)
            polygon([[x-r,b],[x,b-h*.37],[x+r,b]],forest)
          }
        }
      }
    }
  }
  const vignette=g.createLinearGradient(0,H*.45,0,H)
  vignette.addColorStop(0,bottom+'00')
  vignette.addColorStop(1,bottom+'ef')
  g.fillStyle=vignette
  g.fillRect(0,H*.45,W,H*.55)
  haze(W*.5,H*.65,W*.51,H*.31,ink+'99')
}
