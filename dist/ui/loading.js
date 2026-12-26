// Keep the loader independent of WebGL and the village modules. It can paint
// while the renderer downloads and can also sit over the card editor.
const sayings = [
  'Untangling last year’s lights. Again.',
  'Checking the list a third time. Someone used glitter.',
  'Teaching the reindeer to parallel park.',
  'Asking the snowmen to stop borrowing carrots.',
  'Counting the cookies. There were more a minute ago.',
  'Looking for the bulb that took out the whole street.',
  'Shoveling a runway for the sleigh.',
  'Negotiating marshmallow rations with the elves.',
  'Trying to wrap a bicycle without giving it away.',
  'Convincing the cat to leave the tree.',
  'Putting tiny mittens on even tinier hands.',
  'Moving the mistletoe away from the buffet.',
  'Giving Rudolph a quick nose polish.',
  'Getting the gingerbread houses up to code.',
  'Finding the end of the tape.',
  'Making room for one more tree. Definitely the last one.',
  'Explaining to Santa that the chimney is decorative.',
  'Sending the snowplow back for the driveway.',
]
const panel = document.querySelector('#loading')
const meter = panel.querySelector('[role=progressbar]')
const message = panel.querySelector('p')
const title = panel.querySelector('h2')
const plants = panel.querySelector('.saplings')
const NS = 'http://www.w3.org/2000/svg'
function svg(tag, props, parent) {
  const node = document.createElementNS(NS, tag)
  for (const [key, value] of Object.entries(props)) node.setAttribute(key, value)
  parent.append(node)
  return node
}
// Coordinates place each trunk along one of the two rolling snowbanks.
const spots = [
  [67, 182, 0.63],
  [483, 169, 0.79],
  [186, 159, 0.66],
  [404, 154, 0.49],
  [121, 180, 1.07],
  [557, 186, 0.87],
  [448, 183, 1.08],
  [239, 177, 0.46],
  [167, 194, 0.81],
  [527, 197, 0.52],
  [94, 199, 0.49],
  [390, 191, 0.7],
]
const trees = spots.map(([x, y, size], i) => {
  const holder = svg('g', { transform: 'translate(' + x + ' ' + y + ') scale(' + size + ')' }, plants)
  const tree = svg('g', { class: 'pop-tree' }, holder)
  svg('ellipse', { cx: 5, cy: 0, rx: 34, ry: 5, fill: '#93abc7', opacity: 0.52 }, tree)
  svg('use', { href: '#snowy-fir' }, tree)
  if ([4, 6, 8].includes(i)) svg('use', { href: '#fairy-lights' }, tree)
  return tree
})
const flakes = panel.querySelector('.loader-flakes')
for (let i = 0; i < 62; i++) {
  const flake = svg(
    'circle',
    {
      cx: 18 + Math.random() * 584,
      cy: Math.random() * 205,
      r: 0.7 + Math.random() ** 3 * 2.6,
      opacity: 0.3 + Math.random() * 0.65,
    },
    flakes,
  )
  flake.style.animationDelay = -Math.random() * 6 + 's'
}
let last = -1
function joke() {
  const choice =
    last < 0
      ? Math.floor(Math.random() * sayings.length)
      : (last + 1 + Math.floor(Math.random() * (sayings.length - 1))) % sayings.length
  message.textContent = sayings[choice]
  last = choice
}
panel.oncancel = (e) => e.preventDefault()
const paint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))
let current
export function loading(label, immediate = false) {
  current?.close()
  let progress = 0,
    interval,
    timer,
    closed = false
  function update(amount) {
    if (closed) return
    progress = Math.max(progress, Math.min(100, amount))
    meter.setAttribute('aria-valuenow', progress)
    meter.style.setProperty('--progress', progress + '%')
    panel.querySelector('output').textContent = progress + '%'
    trees.forEach((tree, i) => tree.classList.toggle('planted', i < Math.ceil((progress * trees.length) / 100)))
  }
  function show() {
    if (closed) return
    title.textContent = label
    joke()
    interval = setInterval(joke, 3400)
    panel.showModal()
  }
  function close() {
    if (closed) return
    closed = true
    clearTimeout(timer)
    clearInterval(interval)
    panel.close()
    current = null
  }
  current = {
    update,
    close,
    async step(amount) {
      update(amount)
      if (!closed) await paint()
    },
    async finish() {
      if (panel.open && !closed) {
        update(100)
        await paint()
      }
      close()
    },
  }
  update(4)
  // Never hold up a fast action just to play an animation.
  if (immediate) show()
  else timer = setTimeout(show, 150)
  return current
}
export function busy() {
  return !!current
}
