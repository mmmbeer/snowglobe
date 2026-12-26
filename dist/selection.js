import * as scene from './scene.js'
import { $, say, ctx, view, pressed, button } from './controls.js'
import { acceptable, layoutHandles } from './handles.js'
import { buildingLights, paints } from './paint-panel.js'
import { canPlace, hover, dragToPlace, editable } from './drop.js'
import { clearPreview, commit, preview, changeAppearance } from './edits.js'
import { endDrag, toolbox, nextStyle, change, tiles, pointers, remove } from './edit-session.js'
import { items, PI, scalable, building, variations, variantOf, brush } from './models.js'
import { lightNames, lightType } from './interiors.js'
import { lights } from './decor.js'
import { rimPlacement } from './village.js'
import { selectBtn, handBtn, eraseBtn } from './toolbar.js'

function reset(mode = 'select', next = null) {
  clearPreview()
  endDrag()
  toolbox.tool = mode
  toolbox.chosen = toolbox.moving = null
  toolbox.selected = next
  toolbox.circleMode = false
  toolbox.angle = 0
  toolbox.size = 1
  $('#message').textContent = ''
  scene.linePreview()
  if (mode !== 'build') context()
}
function choose(id) {
  if (toolbox.chosen === id && !toolbox.moving) {
    reset()
    return
  }
  reset('build')
  toolbox.chosen = id
  toolbox.style = nextStyle.get(id) || 0
  context()
}
function turn(dir) {
  if (toolbox.selected) {
    let o = toolbox.selected
    if (items[o.id].group === 'People' && o.id !== 'choir')
      o = { ...o, ...scene.personPosition(o), stay:true }
    const a = o.a + (dir * PI) / 8
    const next = rimPlacement({ ...o, a })
    if (scalable(o.id) && !canPlace(next)) return say('Move the piece before turning it')
    if ((building(o.id) || o.id === 'bridge') && !acceptable(next, o)) return say('Leave room for the entrance and nearby pieces')
    commit(() => {
      toolbox.selected = change(o, next)
    })
    context()
  } else {
    toolbox.angle += (PI / 8) * dir
    if (toolbox.cursor) hover(toolbox.cursor)
  }
}
function moveByTap() {
  if (!toolbox.selected || toolbox.selected.points) return
  toolbox.moving = toolbox.selected
  toolbox.chosen = toolbox.moving.id
  toolbox.size = toolbox.moving.s
  toolbox.angle = toolbox.moving.a
  toolbox.selected = null
  toolbox.tool = 'build'
  context()
}
function ornamentControls(id) {
  const row = document.createElement('div')
  row.className = 'ornament-controls'
  const count = variations(id)
  if (count > 1) {
    const index = toolbox.selected ? variantOf(toolbox.selected) : toolbox.style
    const changeStyle = document.createElement('button')
    changeStyle.textContent = 'Style ' + (index+1) + '/' + count
    changeStyle.title = 'Next ' + items[id].name + ' variation'
    changeStyle.onclick = () => {
      if (toolbox.selected) {
        let variant = index
        do {
          variant = (variant+1) % count
        } while (variant !== index && !canPlace({ ...toolbox.selected, variant }))
        if (variant === index) return say('Leave more room for a different shape')
        commit(() => {
          toolbox.selected = change(toolbox.selected,{ variant })
        })
      } else toolbox.style = (toolbox.style+1) % count
      context()
      if (toolbox.chosen && toolbox.cursor) hover(toolbox.cursor)
    }
    row.append(changeStyle)
  }
  const range = document.createElement('input')
  const label = document.createElement('label')
  const value = document.createElement('output')
  const original = toolbox.selected
  range.type = 'range'
  range.min = 25
  range.max = 250
  range.step = 1
  range.value = Math.round((original?.s ?? toolbox.size) * 100)
  range.setAttribute('aria-label', 'Decoration size')
  function showSize() {
    value.value = range.value + '%'
    range.setAttribute('aria-valuetext', value.value)
  }
  showSize()
  label.append('Size',range,value)
  row.append(label)
  ctx.append(row)
  range.oninput = () => {
    showSize()
    const s = range.valueAsNumber / 100
    if (!original) {
      toolbox.size = s
      if (toolbox.cursor) hover(toolbox.cursor)
      return
    }
    const o = { ...original, s }
    const ok = canPlace(o)
    row.classList.toggle('blocked', !ok)
    if (ok) preview(o)
    else clearPreview()
    scene.mark(o,ok,true)
    layoutHandles(o,ok)
  }
  function cancelSize() {
    clearPreview()
    scene.mark(original)
    layoutHandles(original)
    range.value = Math.round(original.s*100)
    row.classList.remove('blocked')
    showSize()
  }
  if (original) {
    range.onpointercancel = cancelSize
    range.onpointerup = () => {
      if (range.valueAsNumber === Math.round(original.s*100)) cancelSize()
    }
    range.onchange = () => {
      const s = range.valueAsNumber/100
      if (s === original.s) return cancelSize()
      if (!canPlace({ ...original,s })) {
        cancelSize()
        return say('Leave more room to resize this piece')
      }
      const keyboard = range.matches(':focus-visible')
      commit(() => {
        toolbox.selected = change(original,{ s })
      })
      context()
      if (keyboard) ctx.querySelector('input')?.focus({ preventScroll:true })
    }
  }
}
let previousTile
function context() {
  layoutHandles(null)
  ctx.replaceChildren()
  scene.mark(toolbox.selected)
  view.classList.toggle('build', !!toolbox.chosen || toolbox.tool === 'erase')
  pressed(selectBtn, toolbox.tool === 'select')
  pressed(handBtn, toolbox.tool === 'pan')
  pressed(eraseBtn, toolbox.tool === 'erase')
  const activeTile = tiles.get(toolbox.chosen)
  if (previousTile !== activeTile) {
    if (previousTile) pressed(previousTile, false)
    if (activeTile) pressed(activeTile, true)
    previousTile = activeTile
  }
  if (!toolbox.chosen && !toolbox.selected && toolbox.tool !== 'erase') return
  let id = toolbox.chosen || toolbox.selected?.id
  let text = document.createElement('span')
  text.textContent =
    toolbox.tool === 'erase'
      ? 'Tap to remove'
      : toolbox.chosen
        ? id === 'fence' && !toolbox.moving
          ? 'Tap or drag to place fence'
          : brush(id)
            ? (id === 'river' ? 'Drag to draw or join a stream' : 'Drag to draw • ' + items[id].name)
            : dragToPlace(id)
              ? 'Tap or drag to ' + (toolbox.moving ? 'move ' : 'place ') + items[id].name
              : (toolbox.moving ? 'Move ' : 'Place ') + items[id].name
        : items[id].name
  ctx.append(text)
  if (toolbox.chosen && brush(toolbox.chosen) && toolbox.chosen !== 'river') {
    const toggle = button(ctx, 'CirclePath', 'Circle', () => {
      if (pointers.size) return
      toolbox.circleMode = !toolbox.circleMode
      scene.linePreview()
      scene.mark(null)
      updateShape()
    }, true, 'circle-path')
    function updateShape() {
      pressed(toggle, toolbox.circleMode)
      text.textContent = toolbox.circleMode ? 'Drag from center to edge' : 'Drag to draw • ' + items[id].name
    }
    updateShape()
  }
  if (id && !brush(id) && !editable(toolbox.selected) && !editable(toolbox.moving)) {
    button(ctx, 'RotateCcw', 'Rotate left', () => turn(-1))
    button(ctx, 'RotateCw', 'Rotate right', () => turn(1))
  }
  if (toolbox.selected) {
    let o = toolbox.selected
    if (!o.points) {
      if (!editable(o)) button(ctx, 'Move', 'Move', moveByTap)
      if (items[id].group === 'People' && id !== 'choir') {
        button(ctx, o.stay ? 'Footprints' : 'MapPin', o.stay ? 'Walk' : 'Stay here', () => {
          const patch = o.stay ? { stay:false } : { ...scene.personPosition(o), stay:true }
          commit(() => { toolbox.selected = change(o,patch) })
          if (o.stay) reset()
          else context()
        }, true).className = 'label'
      }
      if (building(id)) {
        const light = button(ctx, o.off ? 'LightbulbOff' : 'Lightbulb', 'Lighting',
          () => buildingLights(o, context), true, 'building-lights')
        light.className = 'label'
        light.title = 'Lighting · ' + lightNames[lightType(o, items[id])]
        light.setAttribute('aria-haspopup', 'dialog')
      } else if (lights(id))
        button(
          ctx,
          o.off ? 'LightbulbOff' : 'Lightbulb',
          o.off ? 'Turn lights on' : 'Turn lights off',
          () => {
            // Promoting generated lights can change nearby automatic placements.
            if (!o.auto) return changeAppearance([o], () => ({ off: !o.off }), context)
            commit(() => (toolbox.selected = change(o, { off: !o.off })))
            context()
          },
        )
      if (building(id)) button(ctx, 'SwatchBook', 'Paint', () => paints(o, context), true).className = 'label'
    }
    button(ctx, 'Trash2', 'Remove', () => {
      commit(() => remove(o))
      reset()
    })
  }
  if (scalable(id) && !toolbox.moving) ornamentControls(id)
  button(ctx, 'X', 'Done', () => reset(), false, 'finish')
  layoutHandles(toolbox.selected)
}

export { reset, context, moveByTap, turn, choose }
