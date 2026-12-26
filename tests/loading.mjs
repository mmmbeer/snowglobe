import assert from 'node:assert/strict'

// Model just the loader's host elements so the lifecycle runs without WebGL.
const parts = new Map()
const trees = []
function element() {
  const node = {
    classList: {
      toggle(name, on) {
        node[name] = on
      },
    },
    style: {
      setProperty(key, value) {
        node.style[key] = value
      },
    },
    setAttribute(key, value) {
      node[key] = String(value)
      if (value === 'pop-tree') trees.push(node)
    },
    append() {},
    querySelector(query) {
      if (!parts.has(query)) parts.set(query, element())
      return parts.get(query)
    },
    showModal() {
      this.open = true
    },
    close() {
      this.open = false
    },
    open: false,
  }
  return node
}
globalThis.document = { ...element(), createElementNS: element }
globalThis.requestAnimationFrame = (cb) => setImmediate(cb)
const { loading, busy } = await import('../dist/ui/loading.js')
const { takePhoto } = await import('../dist/ui/photo.js')
const panel = parts.get('#loading')
const text = parts.get('p')
const bar = parts.get('[role=progressbar]')
const first = loading('Loading', true)
assert.equal(panel.open, true)
const joke = text.textContent
assert.ok(joke)
first.update(50)
assert.equal(trees.filter((t) => t.planted).length, 6)
first.update(12)
assert.equal(bar['aria-valuenow'], '50')
assert.equal(bar.style['--progress'], '50%')
const second = loading('Next', true)
assert.notEqual(text.textContent, joke)
await first.finish()
assert.ok(panel.open && busy())
await second.finish()
assert.equal(bar.style['--progress'], '100%')
assert.equal(trees.filter((t) => t.planted).length, 12)
assert.ok(!panel.open && !busy())

const fast = loading('Fast')
await fast.finish()
assert.ok(!busy() && !panel.open)
const original = document.querySelector
document.querySelector = (q) => (q === '#village-photo' ? null : original(q))
let notice
const logError = console.error
try {
  console.error = () => {}
  // Force the camera encoder to fail after the loader becomes visible.
  await takePhoto(
    () => ({
      toBlob(fn) {
        setTimeout(() => fn(null), 190)
      },
    }),
    null,
    null,
    (msg) => {
      notice = msg
    },
  )
} finally {
  console.error = logError
}
assert.match(notice, /Could not capture/)
assert.ok(!busy() && !panel.open)
console.log(
  'Passed snowy progress, tree placement, random saying changes, interruption, short jobs and camera error recovery.',
)
