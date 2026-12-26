import { changeAppearance } from './edits.js'
import { classic, scheme, number, hex, painted } from './colors.js'
import { dialog, button, content, modal, ctx, para, rule } from './controls.js'
import { items, palette, building } from './models.js'
import { lightType, lightNames } from './interiors.js'
import { session } from './edit-session.js'

function buildingLights(o, refreshSelection) {
  const item = items[o.id]
  const current = lightType(o, item)
  const symbols = { candle: 'Candle', fire: 'Hearth', steady: 'Lightbulb', off: 'LightbulbOff' }
  dialog(item.name + ' lighting')
  for (const [type, name] of Object.entries(lightNames)) {
    const choice = button(content, symbols[type], name, () => {
      modal.close()
      if (current === type) return
      // Lighting changes leave the road network and generated pieces intact.
      changeAppearance([o], () => type === 'off' ? { off: true } : { off: false, lighting: type }, refreshSelection)
      ctx.querySelector('#building-lights')?.focus({ preventScroll: true })
    }, true)
    if (type === item.lighting) {
      const tag = document.createElement('small')
      tag.textContent = 'Default'
      choice.append(tag)
    }
    if (type === current) {
      choice.className = 'selected'
      choice.setAttribute('aria-current', 'true')
    }
  }
}
function paints(o, refreshSelection) {
  dialog('Paint ' + items[o.id].name)
  let colors = palette(o.id, o.paint),
    fields = {},
    row = document.createElement('div')
  row.className = 'paints'
  content.append(row)
  let presets = [
    ['Original', Object.values(palette(o.id))],
    ['Holly', [0xa82e32, 0x354655, 0xffe8bf, 0x175544]],
    ['Juniper', [0x32685c, 0x693d36, 0xffdfb5, 0x982b30]],
    ['Honey', [0xe2ac5d, 0x6f2c29, 0xffedc9, 0x484e35]],
    ['Frost', [0x547792, 0x243849, 0xf7f3dc, 0x8c2736]],
  ]
  if (!classic) {
    const { red, fir, gold, blue, cream, wood, ink } = scheme
    presets = [presets[0],
      ['Berry', [red, ink, cream, fir].map(number)],
      ['Pine', [fir, wood, cream, red].map(number)],
      ['Gilt', [gold, ink, cream, wood].map(number)],
      ['Frost', [blue, ink, cream, red].map(number)],
    ]
    para('Custom paint is saved for the ' + scheme.name + ' scheme.', 'small')
  }
  for (let [name, values] of presets) {
    let b = document.createElement('button')
    b.title = name
    b.setAttribute('aria-label', name)
    b.innerHTML = values.map((v) => '<i style="background:' + hex(v) + '"></i>').join('')
    b.onclick = () =>
      Object.keys(colors).forEach((k, i) => {
        colors[k] = values[i]
        fields[k].value = hex(values[i])
      })
    row.append(b)
  }
  for (let k in colors) {
    let label = document.createElement('label')
    label.textContent = { wall: 'Walls', trim: 'Trim', accent: 'Doors & details', roof: 'Roof' }[k]
    let input = (fields[k] = document.createElement('input'))
    input.type = 'color'
    input.value = hex(colors[k])
    input.oninput = () => (colors[k] = parseInt(input.value.slice(1), 16))
    label.append(input)
    content.append(label)
  }
  rule(content)
  function apply(all) {
    modal.close()
    const targets = (all ? session.state.pieces.filter(p => building(p.id)) : [o]).filter(p => {
      const current = palette(p.id, p.paint)
      return Object.keys(colors).some(k => current[k] !== colors[k])
    })
    if (targets.length) changeAppearance(targets, p => ({ paint: painted(p.paint, colors) }), refreshSelection)
  }
  button(content, 'Check', 'Paint this building', () => apply(false), true).className = 'primary'
  button(content, 'HousePlus', 'Paint all buildings', () => apply(true), true)
}

export { buildingLights, paints }
