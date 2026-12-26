import { mix, scheme, number } from './colors.js'

const { sin, cos, exp } = Math
const clamp = x => Math.min(1, Math.max(0, x))
function rgb(color, tint) {
  const n = number(mix(color, tint, .21))
  return [n >> 16, (n >> 8) & 255, n & 255]
}

// A narrow luminous hem with long, softly fading rays above it. Tabulate the
// cross section once, so the moving curtains need no per-pixel trigonometry.
const profile = new Float32Array(256)
for (let i = 0; i < profile.length; i++) {
  const h = (i - 30) / 225
  profile[i] = h < 0 ? exp(-h*h*370) : .48*exp(-h*h*72) + .52*(1-h)**2
}

// Each column traces a ray. Wide folds travel separately from the fine
// striations, which follow the folds instead of flickering from frame to frame.
function paintCurtains(image, seconds, portrait, strength, colors) {
  const { data, width, height } = image
  data.fill(0)
  const t = seconds
  for (let layer = 0; layer < 2; layer++) {
    const [a, b, tip] = colors[layer]
    const phase = layer * 3.7
    const drift = .056 * sin(t*.083 + phase) + .019 * cos(t*.139 - phase)
    const lift = .042*sin(t*.117 + phase) + .015*cos(t*.204 + 1.6*phase)
    for (let i = 0; i < width; i++) {
      const x = i / width
      const u = x + drift + .023*sin(11*x - t*.12 + phase) + .011*sin(24*x + t*.19)
      const fold = 7.8*u + t*.093 + phase
      const ripple = 19*u - t*.17 + phase
      const edge = .465 - .096*layer - .075*portrait + lift
        + .084*sin(fold) + .041*cos(ripple) + .013*sin(39*u + .71*cos(ripple) + t*.28)
      const length = .46 + .11*cos(fold + 1.4) + .052*sin(31*u - t*.13)
      const strands = .82 + .083*sin(115*u + 2*sin(ripple)) + .06*sin(269*u + t*.34)
        + .038*cos(461*u - t*.21)
      const light = strength * (layer ? .77 : .54) * strands
        * (.66 + .24*sin(13*u + t*.145 + phase) + .1*cos(29*u - t*.22))
      const shift = .5 + .36*sin(5.7*u - t*.135 + phase) + .14*cos(11*u + t*.103)
      const r = a[0] + (b[0] - a[0])*shift
      const g = a[1] + (b[1] - a[1])*shift
      const b0 = a[2] + (b[2] - a[2])*shift
      const start = Math.max(0, Math.ceil((edge - length)*height))
      const end = Math.min(height, Math.ceil((edge + length*30/225)*height))
      const step = 225 / (height * length)
      for (let y = start; y < end; y++) {
        const h = 30 + (edge*height - y)*step
        const low = Math.min(254, Math.max(0, Math.floor(h)))
        const alpha = light * (profile[low] + (profile[low+1]-profile[low])*(h-low))
        const top = clamp((h-37)/105)
        const p = (y*width + i)*4
        // Accumulate the two translucent curtains in straight-alpha color.
        const total = alpha + data[p+3]/255 * (1-alpha)
        if (total < .002) continue
        const weight = alpha / total
        data[p] += (r + (tip[0]-r)*top - data[p])*weight
        data[p+1] += (g + (tip[1]-g)*top - data[p+1])*weight
        data[p+2] += (b0 + (tip[2]-b0)*top - data[p+2])*weight
        data[p+3] = total*255
      }
    }
  }
}

// Use a bounded, half-height canvas. The village's cached 3D render and static
// sky never need to be invalidated to move the lights.
export function auroraLayer(canvas, width, height, time) {
  const w = Math.min(960, width), h = Math.min(400, Math.ceil(height/2))
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const mask = document.createElement('canvas')
  mask.width = w
  mask.height = h
  const terrain = mask.getContext('2d')
  terrain.scale(w / width, 2*h / height)
  const rays = document.createElement('canvas')
  // Keep the skyline mask sharp. The light itself is diffuse, so interpolate
  // a smaller buffer and overscan both edges to allow the rays to lean.
  const span = w + 2*Math.ceil(.12*w)
  rays.width = Math.min(576, span)
  rays.height = Math.min(200, h)
  const source = rays.getContext('2d')
  const pixels = source.createImageData(rays.width, rays.height)
  const colors = [
    [rgb('#627fff', scheme.blue), rgb('#c17dff', scheme.ice), rgb('#ef95db', scheme.cream)],
    [rgb('#57ff9c', scheme.ice), rgb('#2cebe8', scheme.ice), rgb('#858aff', scheme.blue)],
  ]
  const portrait = clamp((height / width - 1)*1.4)
  const strength = { Day: .53, Dawn: .78, Sunset: .8, Dusk: 1, Night: 1.04 }[time]
  let last = -Infinity
  return {
    terrain,
    draw(ms) {
      if (ms - last < 48) return
      last = ms
      const t = ms / 1000
      paintCurtains(pixels, t, portrait, strength, colors)
      source.putImageData(pixels, 0, 0)
      const lean = (.082 + .018*sin(t*.064)) * w
      ctx.clearRect(0, 0, w, h)
      ctx.save()
      ctx.transform(1, 0, lean/h, 1, (w-span-lean)/2, 0)
      ctx.drawImage(rays, 0, 0, span, h)
      ctx.restore()
      ctx.globalCompositeOperation = 'destination-out'
      ctx.drawImage(mask, 0, 0)
      ctx.globalCompositeOperation = 'source-over'
    },
  }
}
