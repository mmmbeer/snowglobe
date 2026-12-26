import { designs } from './designs.js'
import { fonts, loadFont } from './fonts.js'

function wordingPanel({ draft, create, panel, selected, styles, draw, handles, labels, words, status, layoutFor, changeTab, tab }) {
  draft().lines.forEach((line, i) => {
    const box = create('div', panel, null, { className: 'word-field' })
    const key = selected + '-' + i
    const update = (patch) => {
      styles.set(key, { ...styles.get(key), ...patch })
      draw()
    }
    box.onfocusin = () => handles.select({ kind: 'text', i })
    const label = create('label', box, labels[i])
    const field = create('input', label, null, {
      type: 'text',
      value: line.text,
      maxLength: 120,
      placeholder: 'Leave blank to hide',
    })
    field.oninput = () => {
      words.set(i, field.value)
      draw()
    }
    const row = create('div', box, null, { className: 'type-row' })
    const select = create('select', row)
    select.setAttribute('aria-label', labels[i] + ' font')
    for (const name of fonts) {
      const item = create('option', select, name, { value: name, selected: line.font === name })
      item.style.fontFamily = '"' + name + '", serif'
    }
    select.onchange = () => {
      update({ font: select.value })
      loadFont(select.value).then(draw, () => status('This font could not load. Choose another.'))
    }
    const size = create('input', row, null, {
      type: 'range',
      min: 8,
      max: Math.max(120, Math.ceil(line.size), Math.round(designs[selected].lines[i].size * 2)),
      value: line.size,
    })
    size.setAttribute('aria-label', labels[i] + ' size')
    size.oninput = () => {
      const entry = layoutFor(selected).text
      entry[i] = {
        ...entry[i],
        size: Number(size.value),
        width: draft().width - 10,
        height: draft().height - 10,
        resized: true,
      }
      draw()
    }
    const color = create('input', row, null, {
      type: 'color',
      value: line.color,
      title: labels[i] + ' color',
    })
    color.setAttribute('aria-label', color.title)
    color.oninput = () => update({ color: color.value })
  })
  create('button', panel, 'Restore template wording', {
    className: 'text-action',
    onclick: () => {
      words.clear()
      layoutFor(selected).text = []
      handles.clear()
      labels.forEach((_, i) => styles.delete(selected + '-' + i))
      changeTab(tab)
      draw()
    },
  })
  create(
    'small',
    panel,
    'Your words carry over when you switch designs. Each design keeps its own fonts and colors.',
  )
}

export { wordingPanel }
