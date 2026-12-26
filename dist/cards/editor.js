import { attachHandles } from './handles.js'
import { designs } from './designs.js'
import { downloadCard } from './png.js'
import { loadFont } from './fonts.js'
import { loading } from '../ui/loading.js'
import { placement, compose } from './art.js'
import { wordingPanel } from './wording.js'

const labels = ['Greeting', 'Message', 'Signature']
const photos = []
const words = new Map()
const styles = new Map()
const layouts = new Map()
function layoutFor(index) {
  if (!layouts.has(index)) layouts.set(index, { text: [], photo: [] })
  return layouts.get(index)
}
const orientation = (d) => (d.width > d.height ? 'Landscape' : 'Portrait')
const dimensions = (d) => d.width / 100 + ' × ' + d.height / 100 + ' in'
const pixels = (n) => (n * 3).toLocaleString('en-US')
const lastDesign = new Map()
let selected = 0,
  filter = 0
function create(tag, parent, text, props = {}) {
  const el = document.createElement(tag)
  if (text) el.textContent = text
  Object.assign(el, props)
  parent.append(el)
  return el
}

async function decode(file) {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const max = Math.max(img.naturalWidth, img.naturalHeight)
    if (!max) throw Error('Invalid image')
    if (max <= 3072) return img
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round((img.naturalWidth * 3072) / max))
    canvas.height = Math.max(1, Math.round((img.naturalHeight * 3072) / max))
    const ctx = canvas.getContext('2d')
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    return canvas
  } finally {
    URL.revokeObjectURL(url)
  }
}

// Prioritize only the selected template. The rest can load while browsing.
export async function prepareFonts(progress) {
  const names = new Set(
    designs[selected].lines.map((field, i) => styles.get(selected + '-' + i)?.font || field.font),
  )
  let loaded = 0,
    timer
  const ready = Promise.allSettled(
    [...names].map((name) => loadFont(name).then(() => progress(++loaded / names.size))),
  )
  await Promise.race([
    ready,
    new Promise((resolve) => {
      timer = setTimeout(resolve, 1800)
    }),
  ])
  clearTimeout(timer)
}

export function openCards(scene, icon) {
  const dialog = create('dialog', document.body, null, { id: 'stationery' })
  dialog.setAttribute('aria-labelledby', 'card-heading')
  dialog.innerHTML = `
    <div class="card-top"><h2 id="card-heading">Christmas cards</h2>
    <button aria-label="Close card editor">${icon('X')}</button></div>
    <div class="proof">
      <div class="paper">
        <div class="card-surface">
          <canvas width="800" height="1120" aria-label="Card preview. Drag photos to pan and pinch to zoom. Use the handles to move, rotate or resize frames."></canvas>
          <div class="card-selection" hidden></div>
        </div>
      </div>
      <div class="framing"><label>Village zoom<input type="range" min="0.09" max="3.5" step=".01"></label>
      <button title="Reset to village view" aria-label="Reset to village view">${icon('RefreshCcw')}</button></div>
      <div class="object-tools" hidden></div>
      <small></small>
    </div>
    <div class="station">
      <div class="card-tabs"></div>
      <div class="card-panel"></div>
    </div>
    <div class="card-finish">
      <div class="card-note" role="status"></div>
      <button class="save-card">${icon('Download')} Save PNG</button>
    </div>`
  const find = (s) => dialog.querySelector(s)
  const preview = find('canvas'),
    panel = find('.card-panel'),
    tabs = find('.card-tabs')
  const note = find('.card-note'),
    save = find('.save-card'),
    zoom = find('.framing input')
  const views = new Map()
  let tab = 'Designs',
    renderId,
    thumbId,
    working = false,
    importing = false,
    missingFonts = false
  const draft = (index = selected) => {
    const d = designs[index]
    if (!views.has(index)) views.set(index, { ...d.view })
    return {
      ...d,
      view: views.get(index),
      photos: d.photos.map((slot, i) => ({ ...slot, ...layoutFor(index).photo[i] })),
      lines: d.lines.map((line, i) => ({
        ...line,
        ...styles.get(index + '-' + i),
        ...layoutFor(index).text[i],
        text: words.get(i) ?? line.text,
      })),
    }
  }
  let buttonState = 'save'
  function status(msg = '', d = draft()) {
    const empty = d.photos.some((s, i) => !photos[i])
    const mode = working ? 'working' : empty ? 'empty' : 'save'
    if (save.disabled !== (working || importing)) save.disabled = working || importing
    if (buttonState !== mode) {
      if (mode === 'empty') save.textContent = 'Add photos'
      else save.innerHTML = icon('Download') + (working ? ' Preparing…' : ' Save PNG')
      buttonState = mode
    }
    const message =
      msg ||
      (empty
        ? 'Fill the photo frames to export.'
        : d.photos.some((s, i) => placement(s, photos[i]).ratio * 3 > 1.02)
          ? 'A cropped photo may print soft. Try a larger original.'
          : missingFonts
            ? 'Some fonts could not load. Choose another or retry.'
            : dimensions(d) + ' · 300 dpi · ' + pixels(d.width) + ' × ' + pixels(d.height) + ' px')
    if (note.textContent !== message) note.textContent = message
  }
  function draw() {
    if (renderId != null) return
    renderId = requestAnimationFrame(() => {
      renderId = null
      if (!dialog.open) return
      const design = draft()
      const fit = compose(preview, scene, design, photos)
      handles.sync(fit, design)
      const thumb = panel.querySelector('.miniatures button[aria-pressed="true"] canvas')
      if (thumb) thumb.getContext('2d').drawImage(preview, 0, 0, thumb.width, thumb.height)
      if (!working && !importing)
        status(fit.some((f) => f && f.size < 11) ? 'Small text may be hard to read in print.' : '', design)
    })
  }
  function changeTab(next) {
    tab = next
    cancelAnimationFrame(thumbId)
    for (const b of tabs.children) b.setAttribute('aria-pressed', b.textContent === tab)
    panel.replaceChildren()
    panel.scrollTop = 0
    if (tab === 'Designs') gallery()
    if (tab === 'Wording') wordingPanel({ draft, create, panel, selected, styles, draw, handles, labels, words, status, layoutFor, changeTab, tab })
    if (tab === 'Photos') photoPanel()
  }
  for (const name of ['Designs', 'Wording', 'Photos'])
    create('button', tabs, name, { onclick: () => { if (tab !== name) changeTab(name) } })
  function choose(i) {
    handles.clear()
    selected = i
    const d = designs[i]
    lastDesign.set(orientation(d), i)
    dialog.dataset.orientation = orientation(d)
    if (preview.width !== d.width * 1.6) {
      preview.width = d.width * 1.6
      preview.height = d.height * 1.6
    }
    zoom.value = draft().view.zoom
    draw()
    panel.querySelector('.miniatures button[aria-pressed="true"]')?.setAttribute('aria-pressed', false)
    panel.querySelector('.miniatures button[data-index="' + i + '"]')?.setAttribute('aria-pressed', true)
  }
  function gallery() {
    const current = orientation(designs[selected])
    const bar = create('div', panel, null, { className: 'card-filters' })
    const formats = create('div', bar, null, { className: 'orientations' })
    formats.setAttribute('role', 'group')
    formats.setAttribute('aria-label', 'Card orientation')
    const matches = (d) => !filter || d.photos.length === filter - 1
    for (const mode of ['Portrait', 'Landscape']) {
      const b = create('button', formats, mode, {
        onclick: () => {
          if (current === mode) return
          const previous = lastDesign.get(mode)
          const index =
            previous !== undefined && matches(designs[previous])
              ? previous
              : designs.findIndex((d) => orientation(d) === mode && matches(d))
          choose(index)
          changeTab(tab)
        },
      })
      b.setAttribute('aria-pressed', mode === current)
    }
    const collection = designs.filter((d) => orientation(d) === current)
    const row = create('div', bar, null, { className: 'filters' })
    for (let [i, label] of ['All ' + collection.length, 'Village', '1 photo', '2 photos'].entries()) {
      const b = create('button', row, label, {
        onclick: () => {
          if (filter === i) return
          filter = i
          changeTab(tab)
        },
      })
      b.setAttribute('aria-pressed', i === filter)
    }
    const grid = create('div', panel, null, { className: 'miniatures' })
    for (let [i, d] of designs.entries()) {
      if (orientation(d) !== current || !matches(d)) continue
      const b = create('button', grid, null, { onclick: () => choose(i) })
      b.dataset.index = i
      b.setAttribute('aria-pressed', i === selected)
      const c = create('canvas', b, null, { width: d.width * 0.48, height: d.height * 0.48 })
      c.setAttribute('aria-hidden', 'true')
      create('span', b, d.name)
    }
    paintThumbs(grid)
  }
  async function paintThumbs(grid) {
    // Draw each miniature once, after its gallery fonts are ready. A filter
    // or orientation change can replace the grid while the fonts load.
    const buttons = [...grid.children]
    const names = new Set(draft().lines.map(line => line.font))
    for (const b of buttons) {
      for (const line of draft(Number(b.dataset.index)).lines) names.add(line.font)
    }
    const results = await Promise.allSettled([...names].map(loadFont))
    if (!dialog.open || !grid.isConnected) return
    missingFonts = results.some(r => r.status === 'rejected')
    draw()
    function batch() {
      const start = performance.now()
      while (buttons.length) {
        const b = buttons.shift()
        compose(b.firstChild, scene, draft(Number(b.dataset.index)), photos)
        if (performance.now() - start > 8) break
      }
      if (buttons.length) thumbId = requestAnimationFrame(batch)
    }
    thumbId = requestAnimationFrame(batch)
  }
  function upload(i) {
    if (importing || working) return
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = 'image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif'
    input.onchange = async () => {
      if (!input.files[0] || !dialog.open) return
      importing = true
      status('Opening photo…')
      const job = loading('Opening your photo')
      let msg
      try {
        job.update(22)
        const image = await decode(input.files[0])
        await job.step(86)
        if (!dialog.open) return
        photos[i] = { image, x: 0, y: 0, zoom: 1 }
        handles.select({ kind: 'photo', i })
        changeTab('Photos')
        draw()
        await job.finish()
      } catch {
        msg = 'This image could not open. Try a JPEG or PNG.'
      } finally {
        job.close()
        importing = false
        status(msg)
      }
    }
    input.click()
  }
  function photoPanel() {
    const d = draft()
    if (!d.photos.length) {
      create('p', panel, 'Choose a design with space for one or two photos.')
      for (let i of [1, 2])
        create('button', panel, i === 1 ? 'Browse one-photo designs' : 'Browse two-photo designs', {
          className: 'photo-action',
          onclick: () => {
            if (filter === i) return
          filter = i + 1
            changeTab('Designs')
          },
        })
    }
    d.photos.forEach((slot, i) => {
      const box = create('div', panel, null, { className: 'photo-box' })
      const frameButton = create('button', box, 'Photo ' + (i + 1), {
        className: 'frame-select',
        onclick: () => {
          handles.select({ kind: 'photo', i })
          preview.focus({ preventScroll: true })
        },
      })
      frameButton.title = 'Select photo frame ' + (i + 1)
      const photo = photos[i]
      create('button', box, photo ? 'Replace' : 'Choose photo', {
        className: 'photo-action',
        onclick: () => upload(i),
      })
      if (!photo) return
      create('button', box, 'Remove', {
        className: 'text-action',
        onclick: () => {
          photos[i] = null
          handles.refresh()
          changeTab(tab)
          draw()
        },
      })
      const label = create('label', box, 'Zoom')
      const z = create('input', label, null, { type: 'range', min: 1, max: 4, step: 0.01, value: photo.zoom })
      z.setAttribute('aria-label', 'Photo ' + (i + 1) + ' zoom')
      z.oninput = () => {
        photo.zoom = Number(z.value)
        handles.select({ kind: 'photo', i })
        draw()
      }
    })
    if (d.photos.some((_, i) => photos[i]))
      create('small', panel, 'Drag a photo to pan. Pinch to zoom. Use the handles to move or rotate the frame.')
    create('small', panel, 'Photos stay on this device until you remove them or reload Hollywick.')
    if (photos.some(Boolean))
      create('button', panel, 'Clear all photos', {
        className: 'text-action',
        onclick: () => {
          photos.length = 0
          handles.refresh()
          changeTab(tab)
          draw()
        },
      })
  }
  zoom.oninput = () => {
    draft().view.zoom = Number(zoom.value)
    draw()
  }
  find('.framing button').onclick = () => {
    views.delete(selected)
    choose(selected)
  }
  function syncSize(i) {
    const slider = panel.querySelector('[aria-label="' + labels[i] + ' size"]')
    if (!slider) return
    const size = draft().lines[i].size
    slider.max = Math.max(120, Math.ceil(size), Math.round(designs[selected].lines[i].size * 2))
    slider.value = size
  }
  const handles = attachHandles({
    dialog,
    preview,
    draft,
    photos,
    labels,
    draw,
    upload,
    icon,
    locked: () => working || importing,
    edit(i) {
      changeTab('Wording')
      const input = panel.querySelectorAll('.word-field input[type=text]')[i]
      input.focus({ preventScroll: true })
      input.select()
      input.scrollIntoView({ block: 'nearest' })
    },
    change({ kind, i }, box, resizing) {
      const fields = layoutFor(selected)[kind]
      const patch = { x: box.x, y: box.y }
      if (kind === 'photo') {
        patch.w = box.w
        patch.h = box.h
        patch.angle = box.angle
      } else if (resizing) {
        Object.assign(patch, {
          size: box.size,
          width: designs[selected].width - 10,
          height: designs[selected].height - 10,
          resized: true,
        })
      }
      fields[i] = { ...fields[i], ...patch }
      if (kind === 'text' && resizing) syncSize(i)
      draw()
    },
    reset({ kind, i }) {
      delete layoutFor(selected)[kind][i]
      if (kind === 'text') syncSize(i)
      draw()
    },
  })
  save.onclick = async () => {
    const d = draft()
    if (d.photos.some((_, i) => !photos[i])) {
      changeTab('Photos')
      return
    }
    working = true
    status('Rendering at 300 dpi…')
    const job = loading('Rendering your card')
    const target = document.createElement('canvas')
    let msg
    try {
      job.update(16)
      await Promise.all(d.lines.filter((l) => l.text.trim()).map((l) => loadFont(l.font)))
      if (!dialog.open) return
      await job.step(37)
      target.width = d.width * 3
      target.height = d.height * 3
      compose(target, scene, d, photos, true)
      await job.step(77)
      await downloadCard(target, d.name)
      await job.finish()
      msg = 'PNG ready · ' + dimensions(d) + ' at 300 dpi'
    } catch {
      msg = 'Could not save this card. Check your connection and try again.'
    } finally {
      job.close()
      target.width = 0
      working = false
      status(msg)
    }
  }
  find('.card-top button').onclick = () => dialog.close()
  dialog.onclose = () => {
    cancelAnimationFrame(thumbId)
    cancelAnimationFrame(renderId)
    scene.close()
    dialog.remove()
  }
  choose(selected)
  dialog.showModal()
  changeTab(tab)
}
