import { commit, remember } from './edits.js'
import { dialog, para, button, content, rule, modal, say } from './controls.js'
import { loading } from './ui/loading.js'
import { makeCard } from './photo-actions.js'
import { maxExtent, grow, fresh, sample } from './village.js'
import { openScene } from './preferences.js'
import { openSound } from './audio/panel.js'
import { streetSettings } from './street-panel.js'
import { randomVillage } from './random-village.js'
import { reset } from './selection.js'
import { saveVillage, listVillages, readVillage, deleteVillage } from './saves.js'
import { session, snapshot, save } from './edit-session.js'
import { showVillage } from './history.js'
import { undo, redo } from './toolbar.js'

function openMenu() {
  dialog('Hollywick')
  para(session.saveError || 'Your current village autosaves in this browser.', 'small')
  button(content, 'Music', 'Music & sound', openSound, true)
  button(content, 'Save', 'Save village', () => openSave(), true)
  button(content, 'House', 'Load village', openSaves, true)
  para('New village', 'h3')
  button(content, 'WandSparkles', 'Random village', () => replaceVillage('random'), true)
  button(content, 'Snowflake', 'Start empty village', () => replaceVillage('empty'), true)
  button(content, 'RotateCcw', 'Restore starter village', () => replaceVillage('starter'), true)
  rule(content)
  button(
    content,
    'CircleHelp',
    'How to play',
    () => {
      dialog('How to play')
      para(
        'Pick a piece, then tap the snow to place it. Tap Buildings, Decor or People again to search that collection. Buildings come with villagers when Generate village details is on. Villagers near roads and paths walk to nearby destinations and stop to chat. Select a villager to pause them. Choose Stay here to keep them in place or Walk to let them roam again. Select a building or decoration. Drag the green handle to move it, or tap the handle and then tap a new spot. Drag around the gold circle or slide the red handle left or right to rotate freely. Release to keep the new layout. Drag Size to resize a decoration or tree. Tap Style to cycle through tree and snowdrift shapes.',
      )
      para('Drag with one finger to paint a path, road, cobblestones, footprints or a stream. For a round road or path, choose Circle and drag from the center to the edge. Tap Circle again to draw freehand. Tap or drag a bridge or pond into place. Use two fingers to pan and zoom.')
      para('Choose Fence and drag on the snow to draw a run. Start near an existing post to extend it. Tap to place a single panel.')
      para('Select a building and tap the light bulb to choose candlelight, a fireplace, steady light or no light. Each building remembers its own setting.')
      para(
        'Buildings share a main street, cobbled lanes and narrow walks. Both gatehouses and bridges connect on two sides. Rotate them to change the approach. A bridge guides water under its deck. A Watermill adds a stream under its wheel. Skate Hire adds a rink if there’s room. The snow base grows and shrinks around your village. Place buildings, trees or decorations just past the rim to extend it. Choose “Expand the snow base” to keep extra room until you select “Fit snow to village.” Drag a road, path or fence past the edge to extend it too. Start or finish a stream near existing water to join it. A highlighted ring shows the connection. Cross a stream with a path to build a bridge. Add a second building to attract skaters to a new pond if there’s room.',
      )
      para(
        'Drag the snow sideways to turn the village or up and down to tilt. Use the hand to pan. Pinch or scroll to zoom.',
      )
      para('Shake your phone to stir up snow. If your browser needs permission, open Weather and choose Enable shake detection. You can also choose Shake the globe on any device.')
      para('Use R to turn a piece, Esc to cancel, and Ctrl or ⌘ with Z to undo.')
    },
    true,
  )
  button(content, 'Card', 'Make a Christmas card', makeCard, true)
  button(content, 'SunSnow', 'Scene settings', openScene, true)
  button(content, 'Route', 'Streets & paths', streetSettings, true)
  if ((session.state.extent || 10) < maxExtent)
    button(
      content,
      'Maximize',
      'Expand the snow base',
      () => {
        modal.close()
        reset()
        commit(() => grow(session.state))
      },
      true,
    )
  if (session.state.minExtent)
    button(content, 'Scan', 'Fit snow to village', () => {
      modal.close()
      reset()
      commit(() => { delete session.state.minExtent })
    }, true)
  rule(content)
  let label = document.createElement('label')
  label.textContent = 'Generate village details'
  let toggle = document.createElement('input')
  toggle.type = 'checkbox'
  toggle.checked = session.state.auto
  toggle.onchange = () => {
    reset()
    commit(() => (session.state.auto = toggle.checked))
  }
  label.append(toggle)
  content.append(label)
  para(
    'Add streets, footpaths, pines, street lamps, ice, bridges and villagers as you build. Turning this off hides automatic details.',
    'small',
  )
}
function storageError(message) {
  const error = content.querySelector('[role=alert]') || document.createElement('p')
  error.setAttribute('role', 'alert')
  error.textContent = message
  content.append(error)
  error.scrollIntoView({ block: 'nearest' })
}
function openSave(after, suggested = session.villageName) {
  dialog('Save village')
  const form = document.createElement('form')
  form.id = 'save-form'
  const label = document.createElement('label')
  label.htmlFor = 'village-name'
  label.textContent = 'Village name'
  const field = document.createElement('input')
  field.id = label.htmlFor
  field.maxLength = 48
  field.placeholder = 'Hollywick'
  field.value = suggested
  field.required = true
  field.autocomplete = 'off'
  form.append(label, field)
  content.append(form)
  para('Named saves stay in this browser on this device. Autosave won’t change them.', 'small')
  const submit = button(content, 'Save', after ? 'Save and continue' : 'Save', null, true)
  submit.className = 'primary'
  submit.setAttribute('form', form.id)
  submit.type = 'submit'
  field.oninput = () => field.setCustomValidity('')
  form.onsubmit = e => {
    e.preventDefault()
    const name = field.value.trim()
    if (!name) {
      field.setCustomValidity('Enter a village name.')
      field.reportValidity()
      return
    }
    function store(replace) {
      try {
        if (!saveVillage(name, snapshot(), replace)) {
          dialog('Replace saved village?')
          para('Replace “' + name + '” with the current village? The previous save will be lost.')
          button(content, 'Save', 'Replace save', () => store(true), true).className = 'primary'
          button(content, 'Undo2', 'Choose another name', () => openSave(after, name), true)
          return
        }
      } catch {
        storageError('Couldn’t save this village. Check browser storage and free space.')
        return
      }
      session.villageName = name
      save()
      modal.close()
      if (after) after()
      else if (!session.saveError) say('Saved “' + name + '”')
    }
    store(false)
  }
  field.focus()
  field.select()
}
function openSaves() {
  dialog('Load village')
  let saves
  try {
    saves = listVillages()
  } catch {
    storageError('Can’t access saved villages. Enable site storage in this browser.')
    return
  }
  if (!saves.length) {
    para('No named villages saved in this browser yet.')
    button(content, 'Save', 'Save village', () => openSave(), true).className = 'primary'
    return
  }
  para('Choose a village saved in this browser.', 'small')
  const dates = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  for (const { name, date, count, damaged } of saves) {
    const row = document.createElement('div')
    row.className = 'saved-village'
    content.append(row)
    const load = button(row, 'House', 'Load ' + name, () => {
      try {
        replaceVillage('load', readVillage(name))
      } catch {
        storageError('Couldn’t open this save. Your current village hasn’t changed.')
      }
    })
    const title = document.createElement('span')
    title.textContent = name
    const info = document.createElement('small')
    info.textContent = damaged ? 'Unreadable save' : dates.format(date) + ' · ' + count + (count === 1 ? ' piece' : ' pieces')
    title.append(info)
    load.append(title)
    load.disabled = !!damaged
    button(row, 'Trash2', 'Delete ' + name, () => {
      dialog('Delete saved village?')
      para('Delete “' + name + '” from this browser? Your current village will stay open.')
      button(content, 'Trash2', 'Delete save', () => {
        try {
          deleteVillage(name)
          if (session.villageName === name) session.villageName = ''
          openSaves()
        } catch {
          storageError('Couldn’t delete this save. Check browser storage.')
        }
      }, true).className = 'primary'
      button(content, 'Undo2', 'Cancel', openSaves, true)
    })
  }
}
function replaceVillage(mode, saved) {
  const { title, action, progress, create } = {
    load: { title: 'Load village?', action: 'Load village', progress: 'Opening village' },
    empty: { title: 'Start empty village?', action: 'Start empty', progress: 'Laying fresh snow', create: fresh },
    starter: { title: 'Restore starter village?', action: 'Restore village', progress: 'Restoring Hollywick', create: sample },
    random: { title: 'Generate a random village?', action: 'Generate village', progress: 'Building a village', create: randomVillage },
  }[mode]
  dialog(title)
  if (saved) para('Open “' + saved.name + '” with its saved scene and camera view?')
  if (mode === 'empty') para('Begin on a bare snow base. Add your first piece when you’re ready.')
  if (mode === 'random') para('Start with a new mix of buildings, streets and decorations. You can move or change any piece.')
  para('This replaces your autosave. Named saves stay intact. You can undo the switch until you reload.', 'small')
  async function proceed() {
    modal.close()
    const previous = snapshot()
    const job = loading(progress)
    try {
      await job.step(20)
      showVillage(saved || { state: create(), weather: session.weather, scene: session.look })
      await job.step(80)
      remember(previous)
      undo.disabled = false
      redo.disabled = true
      save()
      await job.finish()
      if (!session.saveError && saved) say('Loaded “' + saved.name + '”')
    } catch (error) {
      console.error(error)
      showVillage(previous)
      say('Couldn’t open that village. Your previous village is still here.')
    } finally {
      job.close()
    }
  }
  button(content, saved ? 'House' : 'Check', action,
    proceed, true).className = 'primary'
  button(content, 'Save', 'Save current village first', () => openSave(proceed), true)
  button(content, 'Undo2', 'Cancel', saved ? openSaves : () => modal.close(), true)
}

export { replaceVillage, openMenu }
