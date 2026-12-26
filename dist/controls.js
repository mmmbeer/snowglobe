import icons from './vendor/icons.js'
import { emblem } from './ui/emblems.js'

const $ = (sel) => document.querySelector(sel),
  view = $('#view'),
  ctx = $('#context'),
  cards = $('#cards'),
  modal = $('#modal'),
  content = $('#modalbody')
icons.CirclePath = '<circle cx="12" cy="12" r="9" stroke-dasharray="4 3"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><path d="M12 12l6.4-6.4"/>'
icons.Candle = '<path d="M9 11h6v9H9zM6 21h12M12 11V9m0 0c-5-1-1-5 1-7-1 3 4 5-1 7Z"/>'
icons.Hearth = '<path d="M3 21V6h18v15h-4v-7a5 5 0 0 0-10 0v7H3ZM2 3h20M12 21c-4 0-3-4 0-8 0 3 3 3 3 6 0 1-1 2-3 2Z"/>'
icons.Music = '<path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="16" rx="3" ry="2.5"/>'
icons.TurnBoth = '<path d="M2 12c0 6 20 6 20 0M3 18l-1-6 6 1m8 0 6-1-1 6M3 8c3-4 15-4 18 0"/>'
icons.Card = '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 7 9 6 9-6M3 18l6-6m12 6-6-6"/>'
const icon = (name) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  icons[name] +
  '</svg>'
const edits = $('#edit'),
  camera = $('#camera'),
  settings = $('#settings')
function button(parent, name, label, fn, show = false, id = '') {
  let b = document.createElement('button')
  b.title = label
  b.setAttribute('aria-label', label)
  if (id) b.id = id
  b.innerHTML = (name ? icon(name) : emblem(label)) + (show ? '<span>' + label + '</span>' : '')
  if (parent === edits || parent === camera) {
    // Keep the hit target and the brass links still while the face pivots.
    b.innerHTML = '<span class="tool-face">' + b.innerHTML + '</span>'
    b.addEventListener('click', () => {
      const face = b.firstElementChild
      if (!face?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      face.getAnimations().filter(a => a.id === 'rebound').forEach(a => a.cancel())
      face.animate([-19, 9, -4, 1.7, 0].map(angle => ({
        transform: 'perspective(165px) rotateX(' + angle + 'deg)', easing:'ease-in-out',
      })), {id:'rebound',duration:570})
    })
  }
  b.onclick = fn
  parent.append(b)
  return b
}
function rule(parent) {
  parent.append(document.createElement('hr'))
}
let msgTimer
function say(s) {
  clearTimeout(msgTimer)
  $('#message').textContent = s
  msgTimer = setTimeout(() => ($('#message').textContent = ''), 2500)
}
function dialog(title) {
  content.innerHTML = '<h2><span id="dialog-title">' + title + '</span></h2>'
  modal.scrollTop = 0
  button(content.firstChild, 'X', 'Close', () => modal.close())
  if (!modal.open) modal.showModal()
}
modal.onclick = e => {
  if (e.target !== modal) return
  const r = modal.getBoundingClientRect()
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) modal.close()
}
function para(text, tag = 'p') {
  let p = document.createElement(tag)
  p.textContent = text
  content.append(p)
}
function pressed(b, active) {
  if (b.getAttribute?.('aria-pressed') === String(active)) return
  b.classList.toggle('active', active)
  b.setAttribute('aria-pressed', active)
}

export { $, say, button, edits, rule, camera, settings, icon, dialog, content, modal, para, ctx, view, pressed, cards }
