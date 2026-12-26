// All dimensions use the joint's local frame. Accessories are cast into
// the same skinned mesh as the figure and use the village pigments.
const gold = 0xe7a538, ink = 0x213344, cream = 0xffedc6, red = 0xc52a2c,
  white = 0xf7fbff, wood = 0x77412e, green = 0x0b533d, silver = 0x94a8b1

export function headwear({ hat, coat, scarf }, { tube, ball, box, soft }) {
  const brim = (color, radius = .192) => tube(color, 0, .151, 0, radius, .027)
  const band = color => tube(color, 0, .176, 0, .151, .044)
  const badge = () => ball(gold, 0, .214, .15, .035, .044, .012)
  switch (hat) {
    case 'mirror':
      ball(ink, 0, .161, -.035, .143, .106, .138)
      band(ink)
      for (const [z,r,c] of [[.155,.073,silver],[.166,.056,white],[.18,.018,ink]])
        ball(c, .023, .206, z, r, r, .017)
      break
    case 'toque':
      tube(white, 0, .213, 0, .149, .142, 1.07)
      for (let i = -1; i <= 1; i++) ball(white, .104*i, .303-.033*Math.abs(i), 0, .099, .099, .159)
      band(cream)
      break
    case 'nurse':
      ball(wood, 0, .153, -.034, .151, .124, .149)
      tube(white, 0, .213, 0, .153, .104, 1.17)
      box(coat, 0, .216, .171, .072, .024, .014)
      box(coat, 0, .216, .171, .024, .072, .014)
      break
    case 'bonnet':
      ball(coat, 0, .117, -.047, .161, .181, .145)
      ball(scarf, 0, .183, .02, .175, .065, .154)
      ball(coat, 0, .215, 0, .149, .084, .142)
      for (const s of [-1,1]) ball(scarf, .149, .18+.029*s, .094, .042, .039, .027)
      ball(gold, .161, .18, .114, .021)
      break
    case 'point':
      tube(coat, 0, .283, 0, .173, .277, .035, 12, -.19)
      band(scarf)
      ball(gold, .027, .42, 0, .046)
      break
    case 'top':
      brim(ink)
      tube(ink, 0, .26, 0, .139, .216, 1.1)
      band(scarf)
      break
    case 'brim':
      brim(coat, .218)
      tube(coat, 0, .207, 0, .152, .117, .82)
      band(scarf)
      break
    case 'shako':
      tube(ink, 0, .264, 0, .158, .23, 1.04)
      band(gold)
      ball(red, .108, .386, .064, .043, .084, .043)
      badge()
      break
    case 'helmet':
    case 'bobby': {
      const c = hat === 'helmet' ? red : coat
      brim(c)
      ball(c, 0, .164, 0, .158, .166, .158)
      ball(gold, 0, .322, 0, .033, .031, hat === 'helmet' ? .128 : .033)
      badge()
      break
    }
    default:
      soft(ink, 0, .144, .124, .231, .026, .154)
      ball(coat, 0, .217, -.022, .177, .096, .169)
      band(hat === 'uniform' ? ink : scarf)
      if (hat === 'uniform') badge()
  }
}

const carried = new Set(['loaf','bear','book','flask','letters','mug','sack','basket','fish','flowers','gift','score'])
export const carrying = role => carried.has(role?.prop)

export function costume({ prop, scarf }, { ball, box, tube, line, soft }) {
  const z = .207
  switch (prop) {
    case 'chain':
    case 'watch':
      for (const s of [-1,1])
        line(gold, s*.105, .181, .101, 0, .055, .165, .015)
      ball(gold, 0, .031, .176, .052, .055, .013)
      if (prop === 'watch') {
        ball(white, 0, .031, .187, .04, .04, .008)
        line(ink, 0, .058, .197, 0, .031, .197, .005)
        line(ink, 0, .031, .197, .022, .022, .197, .005)
      } else ball(red, 0, .031, .187, .023)
      break
    case 'medical':
      for (const s of [-1,1]) {
        line(ink, s*.096, .19, .11, s*.072, .063, .14, .012)
        line(ink, s*.072, .063, .14, 0, .019, .172, .012)
      }
      ball(silver, 0, .007, .174, .034, .034, .012)
      break
    case 'belt':
      tube(ink, 0, .025, 0, .159, .049, .97)
      box(gold, 0, .025, .163, .071, .055, .017)
      break
    case 'leather':
    case 'apron': {
      const c = prop === 'leather' ? wood : white
      tube(c, 0, -.012, 0, .171, .107, .87)
      soft(c, 0, .091, .144, .168, .144, .027, 0, -.18)
      box(scarf, 0, .025, .16, .173, .02,.018)
      break
    }
    case 'patch':
      soft(scarf, .06, .055, .139, .088, .251, .054)
      box(0xc58c67, -.071, .006, .137, .069, .061, .029, .26)
      break
    case 'loaf':
      ball(0xcd7534, 0, .078, z, .158, .077, .075)
      for (const x of [-.073,0,.073])
        line(0xffdc85, x-.019, .113, .265, x+.012, .147, .235, .012)
      break
    case 'bear':
      ball(wood, 0, .045, z, .077,.088,.056)
      ball(0xc58c67, 0, .144, z, .079)
      for (const s of [-1,1]) {
        ball(wood, s*.065, .197, z, .036)
        ball(ink, s*.027, .154, .279, .01)
        ball(wood, s*.061, -.009, z, .036)
      }
      ball(cream, 0, .12,.28,.034,.026,.018)
      ball(ink, 0,.133,.297,.012)
      break
    case 'book':
    case 'score':
    case 'letters':
      soft(prop === 'letters' ? white : 0x7e2e36, 0, .075,z,.218,.152,.052)
      if (prop === 'letters') {
        for (const s of [-1,1]) line(wood, s*.103,.144,.237, 0,.067,.237,.005)
        ball(red,0,.069,.238,.02,.02,.01)
      } else {
        box(cream,0,.148,z,.202,.016,.041)
        box(gold,0,.096,.234,.124,.019,.009)
        box(gold,0,.06,.234,.08,.009,.009)
      }
      break
    case 'basket':
    case 'flowers':
      tube(wood, 0,.044,z,.085,.098,1.34,10)
      tube(0xc58c67,0,.089,z,.118,.023)
      for (const i of [-1,0,1]) {
        const y = prop === 'flowers' ? .171-.034*Math.abs(i) : .124
        ball(i ? red : gold, i*.066, y,z,.05)
        if (prop === 'flowers') ball(white,i*.066,y,z+.044,.018)
      }
      break
    case 'mug':
      tube(0xb86a22,0,.071,z,.089,.14)
      tube(white,0,.144,z,.092,.033)
      for (const s of [-1,1]) tube(gold,0,.07+s*.047,z,.094,.018)
      break
    case 'flask':
      ball(0x34aab3, 0,.055,z,.089)
      tube(0x60bae6, 0,.151,z,.035,.092)
      tube(gold,0,.195,z,.046,.024)
      ball(white, .037,.09,.272,.013)
      break
    case 'sack':
      ball(0xd8b47d, 0,.061,z,.118,.112,.087)
      tube(cream,0,.162,z,.038,.053,1.7)
      tube(wood,0,.145,z,.05,.019)
      break
    case 'fish':
      ball(0x56849a, -.017,.071,z,.134,.061,.043)
      tube(0x56849a,.114,.071,z,.066,.089,.13,5,Math.PI/2)
      ball(ink,-.097,.085,z+.032,.012)
      break
    case 'gift':
      soft(red,0,.074,z,.202,.157,.137)
      box(gold,0,.074,z,.035,.166,.141)
      box(gold,0,.098,z,.206,.033,.142)
      for (const s of [-1,1]) ball(gold,.032*s,.166,z,.044,.025,.023)
      break
    case 'brush':
      line(wood,-.134,-.055,-.115,.225,.431,-.159,.016)
      for (let i=0;i<4;i++) tube(ink,.195+i*.021,.392+i*.028,-.159,.084,.022,1,10,-.64)
      break
  }
}

export function bag(prop, { box, soft }) {
  const medical = prop === 'medical'
  const c = medical ? ink : wood
  soft(c, .037,-.112,0,.107,.154,.216)
  box(gold,.037,-.042,0,.11,.018,.205)
  if (medical) {
    box(white,.093,-.112,0,.01,.084,.028)
    box(white,.093,-.112,0,.01,.028,.084)
  }
}
