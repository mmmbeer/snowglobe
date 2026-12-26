import { dialog, content, para } from '../controls.js'
import { channels, credits } from './config.js'
import { villageAudio } from './sound.js'

export const sound = villageAudio()
export function openSound() {
  dialog('Music & sound')
  if (!channels.music && !channels.effects) {
    para('This edition has no audio recordings installed.')
    return
  }
  for (const [ch, title] of [['music', 'Background music'], ['effects', 'Placement sounds']]) {
    if (!channels[ch]) continue
    const label = document.createElement('label')
    const slider = document.createElement('input')
    const value = document.createElement('span')
    slider.id = 'volume-' + ch
    slider.type = 'range'
    slider.min = 0
    slider.max = 100
    slider.value = sound.levels[ch]
    label.htmlFor = slider.id
    label.append(title, value)
    value.setAttribute('aria-hidden', 'true')
    function display() {
      value.textContent = slider.value === '0' ? 'Off' : slider.value + '%'
      slider.setAttribute('aria-valuetext', value.textContent)
    }
    slider.oninput = () => {
      sound.set(ch, slider.valueAsNumber, false)
      display()
    }
    slider.onchange = sound.persist
    display()
    content.append(label, slider)
  }
  para('Set a slider to zero to mute it. This browser remembers your volume settings.', 'small')
  for (const credit of credits) para(credit, 'small')
}
