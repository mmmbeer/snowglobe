import * as T from './vendor/three.module.min.js'
import { disposeFigure } from './figures.js'
import { lighting } from './render-stage.js'
import { model, canvas, pond, brush, releaseThumbnail } from './models.js'

const thumbnailRenderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
thumbnailRenderer.setSize(188, 188)
const thumbs = new Map(),
  studio = new T.Scene(),
  lens = new T.OrthographicCamera(-2, 2, 2, -2, 0.01, 60)
lighting(studio)
export function thumbnail(id) {
  if (thumbs.has(id)) return thumbs.get(id)
  let m = model(id, false, {}, 0, true)
  const ctx = canvas(192)
  try {
    studio.add(m)
    let box = new T.Box3().setFromObject(m),
      size = box.getSize(new T.Vector3()),
      center = box.getCenter(new T.Vector3())
    let d = Math.max(size.x * 0.85 + size.z * 0.31, size.y * 0.93 + size.z * 0.31) * 0.555
    lens.position.set(-6, pond(id) || brush(id) ? 15 : 7.2, 16).add(center)
    lens.lookAt(center)
    Object.assign(lens, { left: -d, right: d, top: d, bottom: -d })
    lens.updateProjectionMatrix()
    thumbnailRenderer.render(studio, lens)
    ctx.drawImage(thumbnailRenderer.domElement, 0, 0, 192, 192)
  } finally {
    studio.remove(m)
    disposeFigure(m)
    releaseThumbnail(m)
  }
  let url = ctx.canvas.toDataURL()
  thumbs.set(id, url)
  return url
}

export { thumbs }
