// Each row supplies the same pigments, from bright enamel to dark outlines.
// Keep the original castings' paint available when switching back to Classic.
export const schemes = [
  ['Classic',    'c52a2c 0b533d e7a538 396496 ffedc6 77412e 213344 90d0eb ff992e'],
  ['Cranberry',  'a21542 214f46 edb15a 7b3454 ffe3ce 682638 3c1d35 b6ccdf ff8551'],
  ['Evergreen',  '278169 123e37 d8b268 557b63 f5ecd1 674932 132f32 97d9ca ffb044'],
  ['Nordic',     '2369ab 184663 e1ae59 609cbc f7fbff 516079 152e51 83d5f8 ffb85b'],
  ['Peppermint', 'e92a42 248f81 f19281 70bbac fff7ed 8d3647 492539 96e7df ff9062'],
  ['Gingerbread','af512e 70402b f2b04b cf7738 fff0ce 653524 40281f b5dadd ff9827'],
  ['Sugarplum',  '914eae 553c77 e79db4 876bc4 fbe9ff 644364 322243 b1bafa ff9a80'],
  ['Glacier',    '449dbf 205c75 b4e7ec 6c91c8 edfdff 485f82 1b3258 71cef2 aaefff'],
  ['Rose gold',  'cb6777 854956 e7ad7c e19790 fff1df 79473d 4b303b bfcfe3 ff9e65'],
  ['Midnight',   '394883 172b50 f7c568 285a87 fff1ca 423956 121a37 84afde ffc14c'],
  ['Copper',     'c15e39 176363 e89c58 398c8c f9e1bd 6d3c2a 20373a 81caca ff892b'],
  ['Silver',     '778298 3e505d d1d9e6 98a6b8 fcfcff 545565 202838 b1cde3 e4f2ff'],
].map(([name, row]) => {
  const [red, fir, gold, blue, cream, wood, ink, ice, glow] = row.split(' ').map(c => '#' + c)
  return { name, red, fir, gold, blue, cream, wood, ink, ice, glow }
})

export function mix(a, b, f) {
  const channel = (c, i) => parseInt(c.slice(i, i + 2), 16)
  return '#' + [1, 3, 5].map(i =>
    Math.round(channel(a, i) * (1 - f) + channel(b, i) * f).toString(16).padStart(2, '0')
  ).join('')
}
export const number = hex => parseInt(hex.slice(1), 16)
export const hex = c => '#' + c.toString(16).padStart(6, '0')
export let scheme = schemes[0]
export let classic = true
const pigments = new Map(), pavingCache = new Map()

export function selectScheme(next) {
  scheme = next
  classic = next === schemes[0]
  pigments.clear()
  pavingCache.clear()
  if (classic) return
  const { red, fir, gold, blue, cream, wood, ink, ice, glow } = next
  function use(color, ...sources) {
    for (const source of sources) pigments.set(source, number(color))
  }
  use(red, 0xc52a2c, 0xe64128, 0xb64d2c)
  use(fir, 0x0b533d)
  use(blue, 0x25509a, 0x2968b5, 0x3959a7, 0x526aa1)
  use(gold, 0xe7a538, 0xffbc53)
  use(cream, 0xffedc6)
  use(ink, 0x213344)
  use(wood, 0x77412e)
  use(mix(wood, ink, .45), 0x594633, 0x63212d)
  use(mix(wood, red, .36), 0xa45836)
  use(mix(fir, blue, .23), 0x115644, 0x1b6f4b)
  use(mix(fir, ink, .13), 0x0d593c)
  use(mix(fir, blue, .65), 0x236578)
  use(mix(fir, cream, .21), 0x168369)
  use(mix(ink, ice, .24), 0x384760)
  use(mix(ice, ink, .48), 0x8094b3, 0x56849a, 0x438987)
  use(ice, 0x60bae6, 0x56bdff, 0x34aab3)
  use(mix(ice, '#ffffff', .91), 0xf7fbff)
  use(mix(ink, cream, .46), 0x968575, 0x847069, 0x91827a, 0x94a8b1)
  use(mix(wood, cream, .53), 0xc58c67)
  use(mix(wood, cream, .78), 0xc2b6ac)
  use(glow, 0xffa62d)
  use(mix(glow, cream, .55), 0xffdf85)
  use(mix(glow, '#ffffff', .8), 0xfffbd0)
}
export const pigment = c => pigments.get(c) ?? c

// Retain the original mix of light, bright and dark facades across the collection.
export function facade(original, paint) {
  if (classic) {
    const { byScheme, ...custom } = paint
    return { ...original, ...custom }
  }
  const { red, fir, gold, blue, cream, wood, ink, name } = scheme
  const channels = c => [c >> 16, (c >> 8) & 255, c & 255]
  function family(c) {
    const [r, g, b] = channels(c)
    if (b >= r && b >= g) return blue
    if (g >= r) return fir
    if (g > b * 1.48 && g > r * .52) return gold
    if (r < 160 && g > b) return wood
    return red
  }
  const light = Math.max(...channels(original.wall))
  let wall = family(original.wall)
  if (light > 226) wall = mix(wall, cream, light > 248 ? .87 : .34)
  else if (light < 156) wall = mix(wall, ink, .12 + (156 - light) / 430)
  else if (light < 190) wall = mix(wall, ink, .09)
  else if (light > 210) wall = mix(wall, cream, .15)
  const roof = mix(family(original.roof), ink, .32)
  const accent = mix(family(original.accent) === family(original.wall) ? blue : family(original.accent), ink, .25)
  return {
    wall: number(wall), roof: number(roof), trim: number(cream), accent: number(accent),
    ...paint.byScheme?.[name],
  }
}
export function painted(previous = {}, colors) {
  if (classic) return { ...colors, byScheme: previous.byScheme }
  return { ...previous, byScheme: { ...previous.byScheme, [scheme.name]: { ...colors } } }
}

// Neutral paving takes on the wood and trim tones while retaining its pattern.
export function pavingColor(color) {
  if (classic) return color
  if (pavingCache.has(color)) return pavingCache.get(color)
  const { wood, cream, fir, red, gold, ink, ice } = scheme
  const tint = ({
    '#3b637b': fir, '#d9edf6': ice, '#fff8e3': cream, '#784334': red,
    '#ffdf91': gold, '#ffda88': gold, '#dba75e': gold, '#934c3d': red,
    '#796656': ink, '#77655d': wood, '#b47c61': mix(red, wood, .4),
  })[color] || mix(wood, cream, Math.max(0, (parseInt(color.slice(1, 3), 16) - 100) / 160))
  pavingCache.set(color, tint)
  return tint
}
