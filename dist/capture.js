import * as T from './vendor/three.module.min.js'
import { aurora, zoom, skyTime, W, H } from './camera.js'
import { auroraLayer } from './aurora.js'
import { canvas } from './models.js'
import { drawSky } from './atmosphere.js'
import { drawSnow, drawSmoke } from './weather.js'
import { ring, front, snapRing, fenceDraft } from './scene-selection.js'
import { setRim, terrain } from './terrain.js'
import { syncClocks, render, view, skyLayer, auroraCanvas, fx, cam, refresh, liveScene, renderer, selection, world, animation } from './render-stage.js'

export function photo() {
  setRim(terrain.restingRim)
  syncClocks()
  render()
  const c = canvas(view.width, view.height)
  c.drawImage(skyLayer.canvas, 0, 0)
  if (aurora) c.drawImage(auroraCanvas, 0, 0, view.width, view.height/2)
  c.drawImage(view, 0, 0)
  c.drawImage(fx, 0, 0, view.width, view.height)
  return c.canvas
}

// Freeze the walkers and weather for a consistent preview and print. Use a copy
// of the lens so card framing never changes the player's camera.
export function cardScene() {
  setRim(terrain.restingRim)
  const lens = cam.clone()
  const t = refresh.last * .001
  const span = 2 * terrain.restingRim + 10
  const scale = 500 / (1.48 * terrain.restingRim) * zoom
  // Project the board center onto the same right/up axes as the app camera.
  const origin = new T.Vector3().applyMatrix4(lens.matrixWorldInverse)
  const centerX = origin.x
  const centerY = -origin.y
  // Only keep one full-resolution sky and snowfall. Repaint for the new
  // aspect ratio when the gallery switches orientation.
  const sky = canvas(1), snow = canvas(1)
  const skyPhase = skyTime
  function prepareLayers(w, h) {
    if (sky.canvas.width === w && sky.canvas.height === h) return
    for (const g of [sky, snow]) {
      g.canvas.width = w
      g.canvas.height = h
    }
    const glow = document.createElement('canvas')
    const lights = aurora && auroraLayer(glow, w, h, liveScene.look.time)
    drawSky(sky, liveScene.look, lights?.terrain)
    if (lights) {
      lights.draw(skyPhase)
      sky.drawImage(glow, 0, 0, w, h/2)
    }
    snow.scale(2, 2)
    drawSnow(t, snow, w/2, h/2)
  }

  // Split along the long axis. Both orientations fit a 2048px framebuffer
  // without downscaling. Reassemble smoke against the complete projection.
  function capture(g, w, h, x, y, pixels) {
    syncClocks()
    const ratio = renderer.getPixelRatio()
    const helpers = [ring, front, selection.ghost, selection.dragLine, snapRing, fenceDraft].filter(Boolean)
    const visible = helpers.map(o => o.visible)
    helpers.forEach(o => o.visible = false)
    const tw = w > 2048 ? w / 2 : w
    const th = h > 2048 ? h / 2 : h
    function project(left, top, width, height) {
      lens.left = (left - x) / pixels
      lens.right = (left + width - x) / pixels
      lens.top = (y - top) / pixels
      lens.bottom = (y - top - height) / pixels
      lens.updateProjectionMatrix()
    }
    try {
      renderer.setDrawingBufferSize(tw, th, 1)
      if (view.width !== tw || view.height !== th || renderer.getContext().isContextLost()) throw Error('Framebuffer unavailable')
      for (let top = 0; top < h; top += th) {
        for (let left = 0; left < w; left += tw) {
          project(left, top, tw, th)
          renderer.render(world, lens)
          renderer.autoClear = false
          renderer.render(animation, lens)
          renderer.autoClear = true
          g.drawImage(view, left, top)
        }
      }
      project(0, 0, w, h)
      drawSmoke(t, g, lens, w, h, pixels)
    } finally {
      helpers.forEach((o,i) => o.visible = visible[i])
      renderer.autoClear = true
      renderer.setDrawingBufferSize(W, H, ratio)
      render()
    }
  }
  // Cache the entire base once so dragging and scrolling designs only use 2D.
  const tile = canvas(1400)
  const px = 1400/span
  capture(tile, 1400, 1400, 700-centerX*px, 700+(2-centerY)*px, px)
  refresh.cardOpen = true
  return {
    draw(g, {x,y,zoom}, print, width, height) {
      prepareLayers(width*3, height*3)
      const size = zoom * scale
      g.drawImage(sky.canvas, 0, 0, width, height)
      if (print) {
        g.save()
        g.resetTransform()
        capture(g, width*3, height*3, x*3, y*3, size*3)
        g.restore()
      } else {
        g.drawImage(tile.canvas, x+(centerX-span/2)*size, y+(centerY-2-span/2)*size, span*size, span*size)
      }
      g.drawImage(snow.canvas, 0, 0, width, height)
    },
    close() {
      refresh.cardOpen = false
      for (const g of [tile, sky, snow]) g.canvas.width = 0
    }
  }
}
