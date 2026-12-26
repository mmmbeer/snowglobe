import { landscape } from './landscape.js'
import { move } from './layout.js'
import { rect, gold, star, local, tau, sprig, holly, dot, pine, red, shape, navy, ivory, path } from './motifs.js'
import { stationery } from './stationery.js'

export { slotPoint } from './layout.js'
export function placement(slot, photo) {
  const { w, h } = slot
  const { image, zoom } = photo
  const ratio = zoom * Math.max(w / image.width, h / image.height)
  const width = image.width * ratio,
    height = image.height * ratio
  return { width, height, dx: (width - w) / 2, dy: (height - h) / 2, ratio }
}
// Frame ornaments belong to their photo, not the fixed background.
function frameTrim(g, slot, art) {
  const { x, y, w, h, angle } = slot
  if (['bauble', 'lockets', 'twins'].includes(art)) {
    const top = y - h / 2
    if (top > 0) rect(g, gold, x - 1, 0, 2, top)
    if (art === 'twins') {
      rect(g, '#b5894d', x - w * 0.11, top - w * 0.21, w * 0.22, w * 0.16)
      if (top > 58) star(g, x, top - 56, Math.min(w * 0.11, 16))
    }
    if (art === 'bauble') rect(g, gold, x - w * 0.1, top - w * 0.12, w * 0.2, w * 0.13)
  }
  local(g, x, y, angle, 1, () => {
    if (art === 'wreath') {
      const r = w / 2 + 19
      for (let i = 0; i < 42; i++) {
        const a = (i * tau) / 42,
          u = r * Math.cos(a),
          v = r * Math.sin(a)
        sprig(g, u, v, a + 1.7, r * 0.0057)
        if (i % 6 === 0) holly(g, u, v, a, r * 0.0055)
      }
    }
    if (art === 'lockets') {
      const r = w / 2 + 17
      dot(g, gold, 0, 0, r, 1.5)
      for (let i = 0; i < 48; i++)
        dot(g, gold, (r - 4) * Math.cos((i * tau) / 48), (r - 4) * Math.sin((i * tau) / 48), 1.6)
    }
    if (art === 'cameo') {
      const r = w / 2 + 30
      dot(g, pine, 0, 0, r)
      dot(g, gold, 0, 0, r - 4, 1.5)
      for (let i = 0; i < 18; i++)
        star(g, (r - 13) * Math.cos((i * tau) / 18), (r - 13) * Math.sin((i * tau) / 18), 5.5)
    }
    if (art === 'twins') {
      dot(g, red, 0, 0, w / 2 + 18)
      dot(g, gold, 0, 0, w / 2 + 18, 2)
    }
    if (art === 'mantel') rect(g, '#b5894d', -w / 2 - 18, -h / 2 - 18, w + 36, h + 36, 5)
    if (art === 'daytrip') shape(g, '#14655d', () => g.ellipse(0, 0, w / 2 + 30, h / 2 + 37, 0, 0, tau))
    if (art === 'film') {
      rect(g, navy, -w / 2 - 16, -h / 2 - 26, w + 32, h + 52)
      for (let u = -w / 2 - 8; u < w / 2 + 3; u += 22)
        for (let v of [-h / 2 - 18, h / 2 + 9]) rect(g, ivory, u, v, 11, 9)
    }
  })
}
function frameAccent(g, slot, art, i) {
  const { x, y, w, h, angle } = slot
  local(g, x, y, angle, 1, () => {
    const scale = Math.min(1, w / 146, h / 100)
    if (art === 'book') rect(g, '#d5b678da', -31 * scale, -h / 2 - 21 * scale, 62 * scale, 23 * scale)
    if (art === 'album') holly(g, w / 2, -h / 2, 2.2, 1.34 * scale)
    if (art === 'parcel') holly(g, -w / 2, -h / 2, 0.82, 1.1 * scale)
    if (art === 'pair' && !i) holly(g, w / 2, -h / 2, 1.46, 0.92 * scale)
  })
}
function photoFrame(g, slot, photo, art) {
  const { x, y, w, h, round, angle } = slot
  local(g, x, y, angle, 1, () => {
    const outline = (pad) => {
      g.beginPath()
      if (round) g.arc(0, 0, w / 2 + pad, 0, tau)
      else g.rect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2)
    }
    if (art !== 'film') {
      outline(9)
      g.fillStyle = ivory
      g.fill()
      if (round) {
        outline(7)
        g.lineWidth = 4
        g.strokeStyle = gold
        g.stroke()
        outline(2)
        g.lineWidth = 1
        g.strokeStyle = '#ac7635'
        g.stroke()
      }
    }
    outline(0)
    g.clip()
    if (photo) {
      const { width, height, dx, dy } = placement(slot, photo)
      g.drawImage(photo.image, -width / 2 + photo.x * dx, -height / 2 + photo.y * dy, width, height)
    } else {
      rect(g, '#dcebea', -w / 2, -h / 2, w, h)
      dot(g, '#fbcb7e', w * 0.19, -h * 0.18, h * 0.106)
      path(g, '#9bbfbb', [
        [-w * 0.6, h * 0.4],
        [-w * 0.13, -h * 0.13],
        [w * 0.1, h * 0.19],
        [w * 0.28, -h * 0.03],
        [w * 0.59, h * 0.33],
        [w * 0.6, h * 0.6],
        [-w * 0.6, h * 0.6],
      ])
      dot(g, pine, 0, 0, 19)
      rect(g, ivory, -9, -1.4, 18, 2.8)
      rect(g, ivory, -1.4, -9, 2.8, 18)
    }
  })
}

// Fit the actual ink, including flourishes that extend beyond advance widths.
// Measuring at a fixed size keeps the same layout at every preview scale.
export function lettering(g, field, card) {
  const { text, font, x, y, width, height, size, color } = field
  if (!text.trim()) return
  g.save()
  g.textAlign = 'left'
  g.textBaseline = 'alphabetic'
  g.font = '100px "' + font + '", serif'
  const m = g.measureText(text)
  const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight
  const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
  if (!(w > 0 && h > 0)) {
    g.restore()
    return
  }
  const scale = Math.min(
    size / 100,
    width / Math.max(1, w, field.resized ? 0 : m.width),
    height / Math.max(1, h),
  )
  const ink = { x, y, w: w * scale, h: h * scale, angle: 0, size: scale * 100 }
  const box = card ? move(ink, 0, 0, card) : ink
  g.translate(box.x, box.y)
  g.scale(scale, scale)
  g.fillStyle = color
  if (parseInt(color.slice(1, 3), 16) > 190) {
    g.shadowColor = '#081932bb'
    g.shadowBlur = g.canvas.width / 160
    g.shadowOffsetY = g.canvas.width / 400
  }
  g.fillText(
    text,
    (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2,
    (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2,
  )
  g.restore()
  return { ...box, width: box.w, height: box.h }
}
export function compose(target, scene, design, photos, print = false) {
  const g = target.getContext('2d')
  g.save()
  try {
    g.setTransform(target.width / design.width, 0, 0, target.height / design.height, 0, 0)
    g.imageSmoothingQuality = 'high'
    scene.draw(g, design.view, print, design.width, design.height)
    if (design.width > design.height) landscape(g, design.art)
    else stationery(g, design.art)
    design.photos.forEach((slot, i) => {
      frameTrim(g, slot, design.art)
      photoFrame(g, slot, photos[i], design.art)
      frameAccent(g, slot, design.art, i)
    })
    return design.lines.map((field) => lettering(g, field, design))
  } finally {
    g.restore()
  }
}
