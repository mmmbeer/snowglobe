// Each layer has a recording, a relative level, a delay and a playback rate.
const ornaments = {
  xmas: [['green', .6], ['shine', .45, .12], ['toy', .22, .26]],
  porchTree: [['green', .5], ['shine', .38, .1]],
  guard: [['wood', .8], ['metal', .24, .08]],
  deer: [['snow', .43], ['shine', .32, .09, .86]],
  garland: [['green', .55], ['shine', .25, .08]],
  lantern: [['metal', .28], ['fire', .64, .06]],
  pole: [['wood', .7], ['snow', .38]],
  wreath: [['green', .55], ['fabric', .3, .06]],
  bells: [['shine', .46], ['toy', .45, .04], ['toy', .27, .2, 1.26]],
  flowers: [['green', .45, 0, 1.24]],
  logs: [['wood', .84, 0, .9], ['wood', .53, .09]],
  fire: [['wood', .46], ['fire', 1, .04]],
  engine: [['metal', .3], ['bell', .38, .07], ['bell', .24, .23]],
  mint: [['ice', .34, 0, 1.1]],
  flake: [['ice', .38], ['shine', .33, .06]],
  fort: [['snow', .54, 0, .85]],
  birdhouse: [['wood', .66, 0, 1.24]],
  skis: [['wood', .52], ['snow', .4, .04, 1.2]],
  bear: [['fabric', .66]],
  candles: [['fire', .86]],
  stars: [['shine', .5], ['toy', .24, .08, 1.34]],
  lamp: [['metal', .3], ['bell', .22, .09, 1.3]],
  snowman: [['snow', .48]],
  gifts: [['fabric', .53], ['shine', .34, .08]],
  bench: [['wood', .84]],
  sled: [['snow', .39], ['shine', .43, .06, .9]],
  cane: [['ice', .35], ['snow', .31]],
  mail: [['metal', .46, 0, .77]],
  arch: [['wood', .64], ['green', .36, .06]],
  fence: [['wood', .65, 0, 1.08]],
  drift: [['snow', .43, 0, 1.15]],
}

export function placement(id, plan) {
  if (!plan) return ornaments[id] || []
  const [name, , , width, height, , style] = plan
  const large = width >= 3 || height >= 3
  const layers = [[large ? 'large' : 'build', .9, 0, large ? .96 : 1]]
  if (['spire', 'belfry', 'clock'].includes(style) || ['Clock Tower', 'Clockmaker'].includes(name)) {
    layers.push(['toy', .42, .17, .68])
  } else if (name === 'Watermill') {
    layers.push(['water', 1, .12])
  } else if (name === 'Forge') {
    layers.push(['anvil', .5, .12])
  } else if (['Toy Shop', 'Doll Shop', 'Music Hall', 'Opera House', 'Old Theatre'].includes(name)) {
    layers.push(['toy', .43, .16])
  } else if (['Glassworks', 'Ice Palace', 'Jeweller', 'Snow Globe', 'Alchemist’s'].includes(name)) {
    layers.push(['shine', .43, .12])
  } else if (['castle', 'fort', 'steps', 'arch'].includes(style)) {
    layers.push(['stone', .64, .11, .84])
  } else {
    layers.push(['hammer', .4, .09, .86], ['hammer', .28, .2, 1.04])
    if (style === 'logs' || style === 'timber') layers.push(['wood', .53, .14])
  }
  return layers
}
