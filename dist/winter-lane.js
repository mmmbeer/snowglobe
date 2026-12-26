import { Shape, ExtrudeGeometry, TorusGeometry } from './vendor/three.module.min.js'

export { winterLane } from './catalog.js'

const { PI, sin, cos } = Math
const snow = 0xf7fbff, gold = 0xe7a538, wood = 0x77412e, ink = 0x213344,
  berry = 0xc52a2c, fir = 0x0b533d, stone = 0x847069
const sides = [-1, 1]

// Two watchtowers flank an open, vaulted carriage arch.
export function northGate([, , , w, h, d, style], {
  shape, casting, cylinder, nested, box, soft, ball, tube, line, window, gable, wreath, clock,
  turret, wall, roof, trim, accent,
}) {
  const fort = style === 'fort'
  const z = d / 2, x = w / 2 - (fort ? 0 : .54), radius = .72, spring = 1.05
  const profile = new Shape()
  profile.moveTo(-x, 0)
  profile.lineTo(-radius, 0)
  profile.lineTo(-radius, spring)
  profile.absarc(0, spring, radius, PI, 0, true)
  profile.lineTo(x, 0)
  profile.lineTo(x, h)
  profile.lineTo(-x, h)
  profile.closePath()
  shape(new ExtrudeGeometry(profile, { depth: d, bevelEnabled: false }), wall, 0, 0, -z, 1, 1, 1)
  // The ground carries the actual road or footpath through the vault.
  if (fort) {
    soft(roof, 0, h + .08, 0, w + .09, .2, d + .06)
    soft(snow, 0, h + .19, 0, w, .09, d)
    for (const side of sides) {
      turret(side * (x - .193), z - .137, h + .539, .41)
      for (const end of sides) {
        if (end < 0) nested(0, 0, 0, PI, 1, () => window(side * 1.19, 1.25, z, .21, .55, trim, true))
        for (let i = 0; i < 5; i++) {
          const a = i * .37
          soft(trim, a * side, h + .316, end * z, .237, .37, .24)
          soft(snow, a * side, h + .502, end * z, .273, .095, .263)
        }
      }
      nested(side * x, 0, 0, side * PI / 2, 1, () => {
        for (const u of [-.48,.36]) window(u, 1.104, 0, .291, .65, trim, true)
        for (let i = -2; i <= 2; i++) {
          soft(trim, i * .388, h + .316, 0, .238, .37, .24)
          soft(snow, i * .388, h + .502, 0, .274, .095, .263)
        }
      })
    }
  } else gable(2.38, h, d, .76, wall, roof)
  for (const side of sides) {
    nested(0, 0, 0, side === 1 ? 0 : PI, 1, () => {
      for (let i = -6; i <= 6; i++) {
        const a = i * PI / 13
        soft(i === 0 ? gold : trim, .807 * sin(a), spring + .807 * cos(a), z,
          .185, i === 0 ? .29 : .18, .19, -a)
      }
      for (const s of sides) {
        for (let i = 0; i < 5; i++) soft(trim, s * .81, .105 + i * .21, z, .18, .202, .19)
        if (!fort) line(wood, s * .3, h, z + .052, s * .78, h + .23, z + .052, .042)
      }
      box(trim, 0, h - .046, z, 2.19, .1, .15)
      if (fort) {
        box(accent, 0, h + .057, z + .134, .475, .397, .086)
        wreath(0, h + .05, z + .205, .156)
      } else if (side === 1) clock(h + .06, z + .12, .265)
      else wreath(0, h + .06, z + .13, .233)
    })
    if (fort) continue
    nested(side * x, 0, 0, 0, 1, () => {
      shape(casting, wall, 0, 1.46, 0, 1.08, 2.92, d + .25)
      for (const y of [.18, 1.58, 2.81, 2.97])
        soft(y === 1.58 ? accent : trim, 0, y, 0, 1.17, .134, d + .34)
      for (let i = 0; i < 4; i++)
        nested(0, 0, 0, PI * .5 * i, 1, () => {
          const depth = i % 2 ? .54 : z + .125
          window(0, 2.12, depth, .3, .54, trim, true)
          if (i % 2 === 0) {
            window(0, .94, depth, .23, .48, trim, true)
            wreath(0, 1.56, depth + .11, .15)
          }
        })
      for (const s of sides) for (const f of sides)
        for (let i = 0; i < 10; i++)
          box(i % 2 ? 'highlight' : trim, s * .477, .35 + i * .26, f * (z + .08), .18, .18, .15)
      for (const [c, y, r] of [[roof, 3.51, 1], [snow, 3.68, .91]])
        shape(cylinder(.025, 4), c, 0, y, 0, .99 * r, 1.16 * r, 1.57 * r, 0, 0, PI / 4)
      ball(gold, 0, 4.25, 0, .09)
      line(gold, 0, 4.2, 0, 0, 4.68, 0, .023)
      soft(accent, .201, 4.51, 0, .41, .204, .05, -.12)
      ball(gold, 0, 4.69, 0, .045)
    })
  }
}

// Keep reliefs in the porcelain batch so they inherit the village pigments
// and switch off with the rest of the building's lights.
export function fittings(plan, {
  shape, nested, box, soft, ball, tube, line, window, gable, wreath, clock, sign, wheel, glow,
  wall, roof, trim, accent,
}) {
  const [, , , w, h, d, , , motif] = plan
  const X = w / 2, Z = d / 2, bay = (X + .28) * .51
  function plaque(text, y, width, depth = .26) {
    soft(wood, 0, y, Z + depth - .049, width + .072, .347, .097)
    if (depth < .5) for (const s of sides)
      box(wood, s * width * .33, y, Z + depth / 2, .072, .109, depth)
    sign(text, y, Z + depth + .004, width, accent)
    soft(snow, 0, y + .18, Z + depth - .044, width + .12, .065, .145)
  }
  function gallery(width, base, color) {
    soft(wood, 0, base, Z + .317, width, .108, .65)
    for (const s of sides) {
      tube(color, s * (width / 2 - .075), base / 2, Z + .537, .063, base)
      for (const y of [.16, base - .108]) tube(gold, s * (width / 2 - .075), y, Z + .537, .088, .103)
      box(color, s * (width / 2 - .046), base + .39, Z + .31, .065, .066, .622)
    }
    for (let i = -7; i <= 7; i++) {
      const x = (width - .098) * i / 14
      box(color, x, base + .192, Z + .591, .047, .392, .055)
      ball(i % 2 ? berry : -1, x, base + .27 + .075 * cos(i * .91), Z + .642, .047)
    }
    soft(color, 0, base + .39, Z + .59, width, .075, .093)
    soft(snow, 0, base + .437, Z + .59, width + .02, .065, .11)
  }
  function lantern(x, y, z) {
    box(ink, x, y + .361, (z + Z) / 2, .06, .065, z - Z + .106)
    tube(gold, x, y + .242, z, .023, .21)
    tube(-2, x, y, z, .132, .267, 1.28, 6)
    for (const s of sides) line(ink, x + s * .104, y - .149, z + .063, x + s * .137, y + .139, z + .082, .016)
    tube(ink, x, y + .184, z, .205, .137, .16, 6)
    tube(ink, x, y - .169, z, .081, .074, 1.92, 6)
    ball(gold, x, y - .218, z, .042)
    glow(x, y, z + .16, .86)
  }
  function disc(color, x, y, z, r) {
    tube(color, x, y, z, r, .054, 1, 24, 0, PI / 2)
  }
  function cask(x, z) {
    tube(wood, x, .192, z, .201, .304, 1.17)
    tube(wood, x, .482, z, .235, .29, .86)
    for (const y of [.118, .336, .564]) tube(ink, x, y, z, y === .336 ? .243 : .222, .052)
    ball(snow, x, .625, z, .21, .051, .21)
  }
  function flask(color, x, y, z, scale) {
    nested(x, y, z, 0, scale, () => {
      ball(color, 0, 0, 0, .135, .144, .116)
      tube(color, 0, .152, 0, .054, .18)
      tube(gold, 0, .238, 0, .072, .047)
      tube(wood, 0, .284, 0, .047, .061)
      ball(-2, -.049, .043, .104, .025)
    })
  }
  switch (motif) {
    case 'slate':
      plaque('SCHOOL', 1.4, 1.38)
      for (const s of sides) {
        const x = s * .925
        soft(wood, x, .372, Z + .382, .653, .535, .081)
        box(fir, x, .389, Z + .429, .578, .437, .021)
        nested(x, .39, Z + .446, 0, .804, () => sign(s < 0 ? 'ABC' : '123', 0, 0, .684, fir))
        for (const f of sides) box(wood, x + f * .23, .16, Z + .368, .051, .302, .091)
        soft(snow, x, .649, Z + .389, .707, .084, .119)
      }
      break
    case 'nursery':
      gallery(w, 1.29, trim)
      plaque('ORPHANAGE', 1.501, 1.65, .703)
      // A pair of rocking horses on the gallery railing.
      for (const s of sides) nested(1.238 * s, 1.404, Z + .705, 0, 1, () => {
        for (let i = -3; i <= 3; i++)
          box(gold, i * .08, .015 * i * i, 0, .11, .052, .072, i * .3)
        for (const f of sides) box(wood, f * .13, .109, 0, .052, .186, .055, -.19 * f)
        ball(accent, 0, .214, 0, .206, .089, .07)
        soft(wood, s * .16, .287, 0, .108, .224, .107, -.38 * s)
        soft(wood, s * .221, .377, 0, .203, .109, .11, -.25 * s)
        ball(gold, s * .198, .392, .061, .021)
      })
      break
    case 'cleaver':
      // Crossed cleavers on an end-grain block, and links hanging in the windows.
      tube(wood, bay, .292, Z + .398, .26, .54, .948)
      for (const y of [.134, .463]) tube(ink, bay, y, Z + .398, .263, .047)
      tube(0xc58c67, bay, .575, Z + .398, .269, .069)
      for (const s of sides) {
        box(0x94a8b1, bay + s * .066, .716, Z + .398 + s * .05, .242, .192, .043, .67 * s)
        line(ink, bay + s * .104, .78, Z + .398 + s * .05, bay + s * .288, .941, Z + .398 + s * .05, .041)
        for (let j = -2; j <= 2; j++)
          ball(berry, bay * s + j * .108, .744 + j * j * .035, Z + .176, .047, .111, .051)
      }
      break
    case 'oven': {
      const x = -bay, z = Z + .363
      soft(stone, x, .214, z, .745, .434, .533)
      ball(wall, x, .399, z, .381, .398, .271)
      disc(ink, x, .407, z + .251, .234)
      disc(-3, x, .411, z + .28, .19)
      for (let i = -5; i <= 5; i++) {
        const a = PI * i / 10
        soft(trim, x + sin(a) * .272, .416 + cos(a) * .272, z + .254, .074, .122, .086, -a)
      }
      soft(stone, x, .337, z + .255, .733, .143, .177)
      glow(x, .454, z + .34, .93)
      soft(wood, bay, .308, z, .752, .392, .395)
      for (let i = -1; i <= 1; i++) {
        const a = bay + i * .201
        ball(0xffbc53, a, .574, z, .112, .113, .256)
        for (let j = -1; j <= 1; j++) box(trim, a, .677, z + j * .088, .117, .019, .023, 0, 0, .363)
      }
      break
    }
    case 'tankard':
      plaque('HOLLY TAVERN', 1.367, 1.781)
      for (const s of sides) cask(bay * s, Z + .404)
      nested(0, h + .427, Z + .224, 0, 1, () => {
        disc(accent, 0, 0, 0, .336)
        shape(new TorusGeometry(.111, .032, 6, 14), gold, .14, 0, .055, 1, 1, 1)
        soft(gold, -.035, -.029, .077, .27, .342, .098)
        for (let i = -1; i <= 1; i++) {
          box(wood, -.036 + i * .066, -.031, .129, .021, .241, .017)
          ball(trim, -.037 + i * .097, .141, .084, .087, .067, .071)
        }
      })
      break
    case 'lanterns':
      gallery(w, 1.302, accent)
      plaque('LANTERN INN', 1.507, 1.72, .709)
      for (const s of sides) lantern(s * 1.22, 1.958, Z + .595)
      break
    case 'portico':
      for (const s of sides) {
        for (const x of [.56, 1.38]) {
          tube(trim, x * s, 1.245, Z + .453, .091, 2.366, .79)
          for (const y of [.163, 2.353]) tube(gold, x * s, y, Z + .453, .133, .147)
        }
        soft(stone, s * .965, .093, Z + .328, 1.13, .18, .587)
      }
      soft(trim, 0, 2.457, Z + .223, w, .174, .71)
      nested(0, 2.49, Z + .126, 0, 1, () => {
        gable(2.19, 0, .931, .769, wall, roof)
        disc(gold, 0, .27, .527, .243)
        disc(accent, 0, .27, .563, .203)
        for (let i = -1; i <= 1; i++) {
          box(gold, .078 * i, .263, .605, .055, i ? .15 : .197, .025, -.237 * i)
          ball(gold, .098 * i, i ? .345 : .371, .612, .033)
        }
        box(gold, 0, .191, .607, .237, .046, .028)
      })
      plaque('MAYOR', 1.352, 1.013)
      break
    case 'retort': {
      const y = h + 1.43
      tube(roof, 0, y - .166, 0, .239, .484, .53)
      ball(gold, 0, y + .103, 0, .138)
      for (const a of [-.76, .76])
        shape(new TorusGeometry(.437, .024, 6, 32), gold, 0, y + .103, 0, 1, 1, 1, a, .96)
      line(gold, 0, y + .103, 0, .316, y + .403, 0, .021)
      ball(-2, .316, y + .403, 0, .073)
      for (const s of sides) {
        soft(wood, s * bay, .432, Z + .243, .551, .085, .261)
        for (let i = -1; i <= 1; i++)
          flask([fir, 0x34aab3, berry][i + 1], s * bay + i * .17, .562, Z + .291, i ? .56 : .78)
      }
      break
    }
    case 'surgery':
      plaque('DOCTOR', 1.373, 1.221)
      for (const s of sides) {
        disc(accent, s * bay, .735, Z + .176, .21)
        for (const a of [0, PI / 2]) box(trim, s * bay, .735, Z + .214, .297, .093, .035, a)
      }
      soft(wood, bay, .271, Z + .427, .508, .318, .258)
      shape(new TorusGeometry(.089, .022, 5, 12), wood, bay, .454, Z + .427, 1, 1, 1)
      for (const s of sides) box(gold, bay + s * .147, .317, Z + .561, .046, .151, .027)
      break
    case 'scales': {
      plaque('TAX OFFICE', 1.36, 1.323)
      const y = h + .693, z = Z + .414
      disc(accent, 0, y, z, .451)
      line(gold, 0, y - .26, z + .057, 0, y + .336, z + .057, .031)
      box(gold, 0, y + .178, z + .059, .691, .047, .046)
      box(gold, 0, y - .26, z + .059, .267, .056, .047)
      for (const s of sides) {
        const x = s * .253
        for (const f of sides)
          line(trim, x, y + .177, z + .067, x + f * .123, y - .105, z + .067, .013)
        tube(gold, x, y - .148, z + .064, .039, .091, 3.55)
      }
      break
    }
    case 'nest':
      // Snowy birdhouse on a post beside the door.
      nested(.635, 0, Z + .408, 0, 1, () => {
        tube(wood, 0, .43, 0, .041, .86)
        soft(accent, 0, .925, 0, .306, .374, .248)
        for (const s of sides) {
          soft(roof, s * .104, 1.175, 0, .319, .052, .366, -.621 * s)
          soft(snow, s * .104, 1.213, 0, .319, .051, .384, -.621 * s)
        }
        disc(ink, 0, .973, .126, .061)
        line(gold, 0, .845, .124, 0, .845, .238, .02)
      })
      break
    case 'bay':
      nested(-bay, 0, Z - .062, 0, 1, () => {
        for (let j = -1; j <= 1; j++)
          nested(0, 0, 0, j * .806, 1, () => {
            box(wall, 0, .607, .335, .386, 1.188, .254)
            window(0, .72, .463, .235, .569, trim)
          })
        tube(roof, 0, 1.302, 0, .59, .323, .201, 8)
        tube(snow, 0, 1.381, 0, .559, .287, .168, 8)
      })
      lantern(.463, 1.138, Z + .357)
      break
    case 'hearth':
      gallery(w - .076, 1.247, wood)
      wreath(0, 1.564, Z + .694, .196)
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 4 - i; j++) {
          const x = bay + (j - (3 - i) / 2) * .182
          tube(wood, x, .146 + i * .156, Z + .391, .096, .427, 1, 9, 0, PI / 2)
          disc(0xc58c67, x, .146 + i * .156, Z + .592, .072)
        }
      break
    case 'twins':
      for (const s of sides) {
        nested(s * 1.009, 0, Z - .113, 0, 1, () => {
          soft(wall, 0, h / 2, 0, 1.13, h, 1.016)
          gable(1.13, h, 1.016, .912, wall, roof)
          for (let y of [.72, 1.882]) {
            window(0, y, .513, .517, .602, trim, y > 1)
            for (const f of sides) box(accent, f * .416, y, .565, .147, .683, .084)
          }
          wreath(0, h + .254, .563, .159)
          soft(trim, 0, 1.321, 0, 1.176, .105, 1.093)
        })
      }
      break
    case 'pendulum':
      for (const s of sides) {
        const x = bay * s
        soft(wood, x, .573, Z + .359, .378, .989, .256)
        soft(accent, x, .426, Z + .492, .297, .537, .04)
        line(gold, x, .709, Z + .522, x + s * .061, .301, Z + .522, .017)
        disc(gold, x + s * .061, .302, Z + .532, .076)
        nested(x, 0, Z + .497, 0, 1, () => clock(.862, 0, .159))
      }
      break
    case 'brushes':
      for (let i = 0; i < 2; i++) {
        const x = .445 + .312 * i, y = h + 1.549 - i * .374
        tube(wall, x, y - .673, -.216, .154, 1.346, .871)
        for (const offset of [0, -.254]) tube(trim, x, y + offset, -.216, .176, .083)
        tube(ink, x, y + .048, -.216, .112, .017)
      }
      for (const s of sides) {
        const x = s * (X - .192)
        line(wood, x - .195 * s, .063, Z + .408, x, 1.473, Z + .273, .037)
        for (let i = 0; i < 9; i++)
          box(ink, x, 1.473, Z + .273, .419, .053, .086, PI * i / 9)
        ball(gold, x, 1.473, Z + .334, .065)
      }
      plaque('SWEEP', 1.372, .95)
      break
    case 'spokes':
      for (const s of sides) {
        const r = s < 0 ? .432 : .347
        wheel(bay * s, r + .089, Z + .351, r, false)
        shape(new TorusGeometry(r + .047, .022, 5, 28), ink, bay * s, r + .089, Z + .351, 1, 1, 1)
      }
      plaque('WHEELWRIGHT', 1.377, 1.934)
      break
  }
}
