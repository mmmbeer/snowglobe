import assert from 'node:assert/strict'
import { test } from 'node:test'
import { designs } from '../dist/cards/designs.js'
import { attachHandles } from '../dist/cards/handles.js'
import { placement } from '../dist/cards/art.js'
import { clamp, extents, slotPoint } from '../dist/cards/layout.js'

// Exercise the actual pointer handlers with a half-scale preview.
function element() {
  return {
    style: {}, dataset: {}, children: [], classList: { toggle() {} },
    append(child) { this.children.push(child) },
    replaceChildren() { this.children.length = 0 },
    contains(target) { return target === this },
    closest() { return this.dataset.hx == null ? null : this },
    setAttribute() {}, focus() {}, addEventListener() {}, setPointerCapture() {},
  }
}
globalThis.document = { createElement: element }
globalThis.ResizeObserver = class { observe() {} }

for (const template of designs.filter(d => d.photos.length)) {
  test(template.name + ' photo pan, pinch, frame movement, rotation and resizing', () => {
    const card = structuredClone(template)
    const photos = card.photos.map(() => ({ image: { width: 1200, height: 900 }, zoom: 2, x: 0, y: 0 }))
    const outline = element()
    const surface = { ...element(), querySelector: () => outline }
    const preview = {
      ...element(), parentElement: surface, clientHeight: card.height / 2,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: card.width / 2, height: card.height / 2 }),
    }
    const controls = element(), slider = element()
    const dialog = { ...element(), querySelector(selector) {
      if (selector === '.object-tools') return controls
      if (selector.includes(' zoom')) return slider
      return element()
    } }
    const handles = attachHandles({
      dialog, preview, photos,
      draft: () => card, locked: () => false, draw() {}, icon: () => '',
      change({ kind, i }, box) {
        assert.equal(kind, 'photo')
        card.photos[i] = box
      },
    })
    const [moveHandle, , , , corner] = outline.children
    for (const pointerType of ['touch', 'mouse']) {
      for (const [i, slot] of template.photos.entries()) {
        handles.clear()
        card.photos = structuredClone(template.photos)
        for (const photo of photos) photo.x = photo.y = 0
        function drag(target, x, y) {
          const start = { pointerId: 1, pointerType, button: 0, target,
            clientX: slot.x / 2, clientY: slot.y / 2, preventDefault() {} }
          const end = { ...start, target: surface, clientX: start.clientX + x, clientY: start.clientY + y }
          surface.onpointerdown(start)
          surface.onpointermove(end)
          surface.onpointerup(end)
        }
        drag(preview, 8, -6)
        assert.deepEqual(card.photos, template.photos)
        const range = placement(slot, photos[i])
        const delta = slotPoint(slot, slot.x + 16, slot.y - 12)
        assert.equal(photos[i].x, delta.x / range.dx)
        assert.equal(photos[i].y, delta.y / range.dy)
        if (photos.length > 1) assert.equal(photos[1 - i].x, 0)
        assert.equal(moveHandle.hidden, false)
        const crop = structuredClone(photos)
        drag(moveHandle, 5, 7)
        assert.equal(card.photos[i].x, slot.x + 10)
        assert.equal(card.photos[i].y, slot.y + 14)
        drag(corner, 4, 4)
        assert.ok(card.photos[i].w > slot.w)
        assert.deepEqual(photos, crop)
        drag(preview, -1000, 1000)
        assert.equal(photos[i].x, -1)
        assert.equal(photos[i].y, 1)
      }
    }

    const rotateHandle = outline.children.at(-1)
    const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' != ' + b)
    for (const [i, slot] of template.photos.entries()) {
      for (const liftFirst of [true, false]) {
        handles.clear()
        card.photos = structuredClone(template.photos)
        const photo = photos[i]
        Object.assign(photo, { x: 0.15, y: -0.2, zoom: 1.5 })
        const other = structuredClone(photos[1 - i])
        const point = (pointerId, x, y, target = preview) => ({
          pointerId, target, button: 0, pointerType: 'touch', preventDefault() {},
          clientX: (slot.x + x) / 2, clientY: (slot.y + y) / 2,
        })
        function imagePoint(x, y) {
          const pos = slotPoint(slot, slot.x + x, slot.y + y)
          const { dx, dy, ratio } = placement(slot, photo)
          return [(pos.x - photo.x * dx) / ratio, (pos.y - photo.y * dy) / ratio]
        }
        // The midpoint moves from (10, 5) to (14, 8) while the span doubles.
        const anchor = imagePoint(10, 5)
        surface.onpointerdown(point(5, -10, 5))
        surface.onpointerdown(point(7, 30, 5))
        const first = point(5, -26, 8, surface)
        const second = point(7, 54, 8, surface)
        surface.onpointermove(first)
        surface.onpointermove(second)
        surface.onpointerdown(point(9, 65, 65))
        surface.onpointerup(point(9, 65, 65, surface))
        near(photo.zoom, 3)
        near(slider.value, 3)
        near(controls.children[0].children[0].value, 3)
        imagePoint(14, 8).forEach((v, n) => near(v, anchor[n]))
        const released = liftFirst ? first : second
        const kept = liftFirst ? second : first
        surface.onpointerup(released)
        surface.onlostpointercapture(released)
        const before = structuredClone(photo)
        surface.onpointermove(kept)
        assert.deepEqual(photo, before)
        surface.onpointerup({ ...kept, clientX: kept.clientX + 5 })
        imagePoint(24, 8).forEach((v, n) => near(v, anchor[n]))
        assert.deepEqual(card.photos, template.photos)
        assert.deepEqual(photos[1 - i], other)

        // A second finger near a resize target must not resize the frame.
        surface.onpointerdown(point(1, -20, 0))
        surface.onpointerdown(point(2, 20, 0, corner))
        surface.onpointermove(point(2, 160, 0, surface))
        near(photo.zoom, 4)
        surface.onpointermove(point(2, -16, 0, surface))
        near(photo.zoom, 1)
        assert.ok(Math.abs(photo.x) <= 1 && Math.abs(photo.y) <= 1)
        surface.onpointercancel(point(1, 0, 0, surface))
        surface.onpointercancel(point(2, 0, 0, surface))
        assert.deepEqual(card.photos, template.photos)

        const crop = structuredClone(photo)
        assert.equal(rotateHandle.hidden, false)
        const turn = liftFirst ? 0.29 : -0.29
        surface.onpointerdown(point(3, 0, -80, rotateHandle))
        surface.onpointerup(point(3, 80 * Math.sin(turn), -80 * Math.cos(turn), surface))
        const rotated = card.photos[i]
        near(rotated.angle, slot.angle + turn)
        const bounds = extents(rotated)
        near(rotated.x, clamp(slot.x, bounds.x, card.width - bounds.x))
        near(rotated.y, clamp(slot.y, bounds.y, card.height - bounds.y))
        near(rotated.w, slot.w)
        near(rotated.h, slot.h)
        for (const scale of [0.38, 0.5, 0.85]) {
          preview.clientHeight = scale * card.height
          handles.sync()
          const offset = value => Number(value.split(' + ')[1].split('px')[0])
          const c = Math.cos(rotated.angle), s = Math.sin(rotated.angle)
          for (const grip of [moveHandle, rotateHandle]) {
            const u = offset(grip.style.left), v = offset(grip.style.top)
            const x = rotated.x * scale + c * u - s * v
            const y = rotated.y * scale + s * u + c * v
            assert.ok(x >= 20 && x <= scale * card.width - 20)
            assert.ok(y >= 20 && y <= scale * card.height - 20)
          }
        }
        preview.clientHeight = card.height / 2
        assert.deepEqual(photo, crop)
        assert.deepEqual(photos[1 - i], other)
      }
    }
  })
}
