import { bases } from './decor.js'
import { choose, reset } from './selection.js'
import { dialog, content, modal, cards, $, pressed, icon, button } from './controls.js'
import { items, groups, latestBuildings, plans } from './models.js'
import { residents } from './residents.js'
import { streetSettings } from './street-panel.js'
import { thumbnailQueue, observer } from './thumbnail-queue.js'
import { toolbox, tiles } from './edit-session.js'

function pieceButton(id) {
  const b = document.createElement('button')
  b.className = 'piece'
  b.title = items[id].name
  const image = new Image()
  image.alt = ''
  image.dataset.id = id
  const label = document.createElement('span')
  label.textContent = b.title
  b.append(image, label)
  return b
}
function browse(category) {
  const decor = category === 'Decor', people = category === 'People'
  const list = groups[category]
  const isNew = (id, i) => people ? Object.hasOwn(residents, id) : decor ? bases.has(id) : latestBuildings.has(plans[i])
  const count = list.filter(isNew).length
  dialog(people ? 'Villagers' : decor ? 'Decorations' : 'Building collection')
  const search = document.createElement('input')
  search.type = 'search'
  search.placeholder = people ? 'Find a villager' : decor ? 'Find a decoration' : 'Find a building'
  search.setAttribute('aria-label', search.placeholder)
  const filters = document.createElement('div'),
    grid = document.createElement('div')
  filters.id = 'filters'
  grid.id = 'collection'
  content.append(search, filters, grid)
  let filter = 0
  const thumbs = thumbnailQueue(grid)
  const normalize = value => value.toLowerCase().replace(/[’']/g, '').trim()
  const entries = list.map((id, i) => {
    const b = pieceButton(id)
    b.onclick = () => {
      modal.close()
      if (toolbox.group !== category) show(category)
      if (toolbox.chosen !== id || toolbox.moving) choose(id)
      tiles.get(id).scrollIntoView({ block: 'nearest', inline: 'center' })
    }
    grid.append(b)
    thumbs.observe(b)
    return { b, name: normalize(items[id].name), latest: isNew(id, i) }
  })
  const none = document.createElement('span')
  none.textContent = people ? 'No villagers found.' : decor ? 'No decorations found.' : 'No buildings found.'
  grid.append(none)
  function render() {
    const query = normalize(search.value)
    let found = false
    for (const { b, name, latest } of entries) {
      const hidden = !name.includes(query) || (filter === 1 && !latest) || (filter === 2 && latest)
      if (b.hidden !== hidden) b.hidden = hidden
      if (!hidden) found = true
    }
    none.hidden = found
    grid.scrollTop = 0
    for (let [i, b] of Array.from(filters.children).entries()) b.classList.toggle('selected', filter === i)
  }
  search.oninput = render
  for (let [i, name] of ['All ' + list.length, 'New ' + count, (decor ? 'Original ' : 'Earlier ') + (list.length - count)].entries()) {
    let b = document.createElement('button')
    b.textContent = name
    b.onclick = () => {
      filter = i
      render()
    }
    filters.append(b)
  }
  modal.onclose = () => {
    thumbs.disconnect()
    modal.onclose = null
    grid.remove()
  }
  render()
}
function page() {
  const left = cards.scrollLeft, end = cards.scrollWidth - cards.clientWidth - 2
  const prev = $('#prev'), next = $('#next')
  if (prev.disabled !== (left < 2)) prev.disabled = left < 2
  if (next.disabled !== (left > end)) next.disabled = left > end
}
function show(g, observe = true) {
  reset()
  if (g === toolbox.group && tiles.size) {
    cards.scrollLeft = 0
    return
  }
  toolbox.group = g
  for (let b of $('#tabs').children) pressed(b, b.title === g)
  tiles.clear()
  cards.replaceChildren()
  cards.scrollLeft = 0
  observer.disconnect()
  if (toolbox.group === 'Paths') {
    const crossingBtn = document.createElement('button')
    crossingBtn.className = 'piece settings-tile'
    crossingBtn.title = 'Streets & paths'
    crossingBtn.innerHTML = icon('Settings2') + '<span>Crossings</span>'
    crossingBtn.onclick = streetSettings
    cards.append(crossingBtn)
  }
  for (let id of groups[toolbox.group]) {
    let b = pieceButton(id)
    tiles.set(id, b)
    b.dataset.id = id
    pressed(b, false)
    b.onclick = () => choose(id)
    cards.append(b)
    if (observe) observer.observe(b)
  }
  requestAnimationFrame(page)
}
for (const g of Object.keys(groups)) {
  const searchable = ['Buildings', 'Decor', 'People'].includes(g)
  let b = button(
    $('#tabs'),
    null,
    g,
    () => {
      if (searchable && toolbox.group === g) browse(g)
      else show(g)
    },
    true,
  )
  if (searchable) {
    b.innerHTML += icon('ChevronDown')
    b.setAttribute('aria-haspopup', 'dialog')
  }
}
for (let [i, name] of ['prev', 'next'].entries()) {
  let b = $('#' + name)
  b.innerHTML = icon(i ? 'ChevronRight' : 'ChevronLeft')
  b.onclick = () => {
    const step = cards.clientWidth + parseFloat(getComputedStyle(cards).columnGap)
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
    cards.scrollBy({ left: i ? step : -step, behavior: reduceMotion ? 'instant' : 'smooth' })
  }
}
cards.onscroll = page

export { page, show }
