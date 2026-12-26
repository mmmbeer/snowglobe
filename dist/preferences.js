import * as scene from './scene.js'
import { button, settings, icon, dialog, content, modal, rule } from './controls.js'
import { deviceShake } from './globe.js'
import { options, times, preferences } from './atmosphere.js'
import { refreshThumbnails } from './thumbnail-queue.js'
import { schemes } from './colors.js'
import { session, save } from './edit-session.js'

const weatherBtn = button(settings, 'Snowflake', 'Light snow', openWeather, true, 'weather')
const sceneBtn = button(settings, 'Moon', 'Scene settings', openScene, false, 'appearance')
sceneBtn.setAttribute('aria-haspopup', 'dialog')
const shake = deviceShake(window, (power, direction) => scene.shakeSnow(power, direction))
const weatherNames = ['Clear', 'Light snow', 'Snowfall', 'Snowstorm']
let shownWeather, shownTime, shownScheme
function applySettings(replacing = false) {
  scene.setAppearance(session.look, replacing)
  if (shownWeather !== session.weather) {
    scene.weather([0, 1, 2.2, 4.1][session.weather])
    weatherBtn.innerHTML = icon(['Cloud', 'Snowflake', 'CloudSnow', 'Wind'][session.weather]) +
      '<span>' + weatherNames[session.weather] + '</span>' + icon('ChevronDown')
    weatherBtn.title = 'Weather · ' + weatherNames[session.weather]
    weatherBtn.setAttribute('aria-label', weatherBtn.title)
    shownWeather = session.weather
  }
  if (shownTime !== session.look.time || shownScheme !== session.look.scheme) {
    sceneBtn.title = 'Scene settings · ' + session.look.time + ' · ' + session.look.scheme
    if (shownTime !== session.look.time) sceneBtn.innerHTML = icon(['Dusk', 'Night'].includes(session.look.time) ? 'Moon' : 'Sun')
    shownTime = session.look.time
    shownScheme = session.look.scheme
  }
}
function openScene() {
  dialog('Scene settings')
  const panel = document.createElement('div')
  panel.id = 'scene-options'
  content.append(panel)
  const titles = { time: 'Time of day', sky: 'Sky', background: 'Background', scheme: 'Color scheme' }
  function updateChoices() {
    for (const b of panel.querySelectorAll('[data-choice]')) {
      const active = String(session.look[b.dataset.choice] === b.value)
      if (b.getAttribute('aria-pressed') !== active) b.setAttribute('aria-pressed', active)
    }
  }
  function choose(next) {
    if (Object.keys(options).every(key => next[key] === session.look[key])) return
    const recolor = next.scheme !== session.look.scheme
    session.look = next
    applySettings()
    updateChoices()
    save()
    if (recolor) refreshThumbnails()
  }
  for (const [key, values] of Object.entries(options)) {
    const grid = document.createElement('div')
    const heading = document.createElement('h3')
    heading.id = 'scene-' + key
    heading.textContent = titles[key]
    grid.setAttribute('role', 'group')
    grid.setAttribute('aria-labelledby', heading.id)
    grid.className = 'choices ' + key
    panel.append(heading, grid)
    for (const [i, value] of values.entries()) {
      const b = document.createElement('button')
      b.dataset.choice = key
      b.value = value
      b.textContent = value
      b.onclick = () => { if (session.look[key] !== value) choose({ ...session.look, [key]: value }) }
      if (key === 'scheme') {
        const { red, fir, gold, blue, cream } = schemes[i]
        const swatch = document.createElement('span')
        swatch.className = 'swatch'
        for (const color of [red, fir, gold, blue, cream]) {
          const chip = document.createElement('i')
          chip.style.background = color
          swatch.append(chip)
        }
        b.prepend(swatch)
      } else if (key === 'time') {
        const sample = document.createElement('i')
        const [top, horizon] = times[value].sky
        sample.style.background = 'linear-gradient(' + top + ',' + horizon + ')'
        b.prepend(sample)
      }
      grid.append(b)
    }
  }
  const footer = document.createElement('div')
  footer.className = 'scene-actions row'
  panel.append(footer)
  button(footer, 'RotateCcw', 'Reset scene settings', () => choose(preferences()), true)
  button(footer, 'Check', 'Done', () => modal.close(), true).className = 'primary'
  updateChoices()
  modal.scrollTop = 0
}
function openWeather() {
  dialog('Weather')
  weatherNames.forEach((n, i) => {
    let b = button(
      content,
      ['Cloud', 'Snowflake', 'CloudSnow', 'Wind'][i],
      n,
      () => {
        if (session.weather === i) return modal.close()
        session.weather = i
        applySettings()
        save()
        modal.close()
      },
      true,
    )
    if (i === session.weather) b.className = 'selected'
  })
  rule(content)
  button(content, 'Wind', 'Shake the globe', () => {
    modal.close()
    scene.shakeSnow()
  }, true)
  if (shake) {
    const title = () => shake.active ? 'Disable shake detection' : 'Enable shake detection'
    const toggle = button(content, 'Snowflake', title(), async () => {
      toggle.disabled = true
      const allowed = await shake.toggle()
      toggle.disabled = false
      if (!allowed) {
        note.textContent = 'Motion access is off. Allow motion in your browser or tap Shake the globe.'
        return
      }
      toggle.title = title()
      toggle.setAttribute('aria-label', title())
      toggle.querySelector('span').textContent = title()
      note.textContent = help()
    }, true)
    const help = () => shake.active ? 'Shake your device to stir up a flurry.' : 'Use device motion to stir up a flurry.'
    const note = document.createElement('p')
    note.setAttribute('role','status')
    note.textContent = help()
    content.append(note)
  }
}
export { applySettings, openScene }
