import * as T from './vendor/three.module.min.js'
import { cream, wood, PI, white, gold, sin, cos, red, canvas, texture, signs, dark, hourHand, handMaterial, minuteHand, casting } from './casting.js'
import { pigment, hex, classic, scheme } from './colors.js'

function houseParts({ soft, box, windowGlow, tube, line, shape, ball, group, slots, off, nested, wreath, getFrame }) {
  function window(x, y, z, w, h, trim = cream, arched = false) {
    soft(trim, x, y, z, w + 0.117, h + 0.12, 0.077)
    box(wood, x, y, z + 0.042, w + 0.044, h + 0.043, 0.024)
    windowGlow(x, y, z + 0.14, Math.min(1.68, Math.max(w, h) * 2.37), w)
    box(-4, x, y, z + 0.063, w, h, 0.02)
    if (arched) {
      tube(trim, x, y + h / 2, z, w * 0.5 + 0.057, 0.09, 1, 16, 0, PI / 2)
      tube(-4, x, y + h / 2, z + 0.06, w * 0.5, 0.036, 1, 16, 0, PI / 2)
    }
    box(wood, x, y, z + 0.081, 0.032, h, 0.026)
    box(wood, x, y + 0.022, z + 0.085, w, 0.035, 0.02)
    soft(white, x, y - h / 2 - 0.06, z + 0.066, w + 0.19, 0.083, 0.19)
    if (h > 0.37) {
      if (!arched) {
        soft(trim, x, y + h * 0.5 + 0.074, z + 0.063, w + 0.18, 0.08, 0.15)
        box(gold, x, y + h * 0.5 + 0.035, z + 0.137, w + 0.129, 0.017, 0.022)
      } else {
        for (let i = -1; i <= 1; i++)
          line(
            wood,
            x,
            y + h / 2,
            z + 0.095,
            x + sin(i * 0.88) * w * 0.48,
            y + h / 2 + cos(i * 0.88) * w * 0.48,
            z + 0.095,
            0.014,
          )
        soft(gold, x, y + h / 2 + w / 2 + 0.035, z + 0.061, 0.091, 0.119, 0.069)
      }
      if (h > 0.85) box(wood, x, y - 0.264, z + 0.087, w, 0.031, 0.025)
      if (w > 0.49) for (let s of [-1, 1]) box(wood, x + s * w * 0.31, y, z + 0.082, 0.022, h, 0.026)
    }
  }
  function gable(w, h, d, rise, c, t) {
    let P = new T.Shape()
    P.moveTo(-w / 2, 0)
    P.lineTo(0, rise)
    P.lineTo(w / 2, 0)
    P.closePath()
    let geo = new T.ExtrudeGeometry(P, { depth: d, bevelEnabled: false })
    shape(geo, c, 0, h - 0.02, -d / 2, 1, 1, 1)
    let angle = Math.atan2(rise, w * 0.5)
    for (let s of [-1, 1]) {
      let x = s * (w * 0.25 + 0.052),
        y = h + rise * 0.5 - 0.052 * Math.tan(angle)
      soft(t, x, y, 0, (w * 0.5 + 0.2) / cos(angle), 0.195, d + 0.35, -s * angle)
      soft(white, x, y + 0.163, 0, (w * 0.5 + 0.165) / cos(angle), 0.18, d + 0.347, -s * angle)
      if (w > 1) {
        let edge = d / 2 + 0.18
        soft(t, x, y - 0.027, edge, (w * 0.5 + 0.212) / cos(angle), 0.21, 0.106, -s * angle)
        box(gold, x, y + 0.014, edge + 0.054, (w * 0.5 + 0.18) / cos(angle), 0.028, 0.018, -s * angle)
        for (let j = 0; j <= 9; j++) {
          let u = j / 9
          ball(
            white,
            x * 2 * u,
            h + rise + 0.133 - (rise + 0.11) * u,
            edge,
            0.112,
            0.067 + 0.037 * cos(j * 3.6),
            0.092,
          )
        }
      }
      for (let j = 0; j < 7; j++)
        ball(white, x * 2, h + 0.038 + sin(j * 4) * 0.026, (j / 6 - 0.5) * (d + 0.26), 0.118, 0.102, 0.17)
      for (let j = 1; j < 7; j++)
        ball(
          j % 3 ? -1 : red,
          (2 * x * j) / 7,
          h + rise - ((rise + 0.1) * j) / 7 - 0.12,
          d / 2 + 0.185,
          0.047,
        )
    }
    soft(white, 0, h + rise + 0.154, 0, 0.27, 0.185, d + 0.44)
  }
  function sign(text, y, z, w, bg) {
    let ctx = canvas(512, 112)
    const map = texture(ctx)
    signs.set(map, { draw(colors) {
      const background = typeof bg === 'number' ? pigment(bg) : colors[bg]
      ctx.fillStyle = hex(background)
      ctx.fillRect(0, 0, 512, 112)
      ctx.strokeStyle = classic ? '#ffc86a' : scheme.gold
      ctx.lineWidth = 6
      ctx.strokeRect(6, 6, 500, 100)
      const bright = new T.Color(background)
      ctx.fillStyle = bright.r * .21 + bright.g * .72 + bright.b * .07 > .21
        ? scheme.ink : classic ? '#fff4cd' : scheme.cream
      ctx.font = 'bold 80px Georgia,serif'
      ctx.textAlign = 'center'
      ctx.fillText(text, 256, 82, 474)
    } })
    const label = new T.Mesh(new T.PlaneGeometry(w, 0.29), new T.MeshBasicMaterial({ map }))
    label.applyMatrix4(getFrame().clone().multiply(new T.Matrix4().makeTranslation(0, y, z)))
    group.add(label)
  }
  function door(z, c, y = 0.05) {
    const { trim: cream } = slots
    soft(cream, 0, y + 0.48, z, 0.68, 0.99, 0.135)
    soft(c, 0, y + 0.45, z + 0.057, 0.54, 0.9, 0.091)
    windowGlow(0, y + 0.65, z + 0.164, 0.94, .31)
    box(-4, 0, y + 0.649, z + 0.115, 0.31, 0.26, 0.022)
    box(wood, 0, y + 0.65, z + 0.132, 0.034, 0.26, 0.026)
    for (let s of [-1, 1]) {
      soft(c, s * 0.112, y + 0.243, z + 0.112, 0.175, 0.31, 0.042)
      box(gold, s * 0.293, y + 0.43, z + 0.079, 0.018, 0.772, 0.017)
    }
    box(gold, 0, y + 0.437, z + 0.125, 0.18, 0.035, 0.023)
    ball(gold, 0.19, y + 0.39, z + 0.128, 0.038)
    soft(0x91827a, 0, 0.082, z + 0.2, 0.84, 0.16, 0.42)
    soft(white, 0, 0.055, z + 0.42, 1, 0.11, 0.26)
  }
  function clock(y, z, r) {
    tube(gold, 0, y, z, r + 0.04, 0.08, 1, 24, 0, PI / 2)
    tube(off ? cream : -2, 0, y, z + 0.052, r, 0.042, 1, 24, 0, PI / 2)
    for (let i = 0; i < 12; i++)
      ball(dark, r * 0.82 * sin((i * PI) / 6), y + r * 0.82 * cos((i * PI) / 6), z + 0.081, 0.021)
    const face = new T.Group()
    face.userData.clockFace = true
    face.position.set(0, y, z + .091)
    face.scale.setScalar(r)
    face.applyMatrix4(getFrame())
    face.add(new T.Mesh(hourHand, handMaterial), new T.Mesh(minuteHand, handMaterial))
    group.add(face)
    group.userData.hasClock = true
    ball(gold, 0, y, z + .099 + r * .075, r * .092)
  }
  function spire(h, c, t, church) {
    let { trim: cream, accent: red } = slots
    let w = church ? 1.02 : 1.1
    shape(casting, c, 0, h / 2, 0, w, h, w)
    for (let y of [h, h - 0.94]) box(cream, 0, y, 0, w + 0.15, 0.13, w + 0.15)
    for (let i = 0; i < 4; i++)
      nested(0, 0, 0, (i * PI) / 2, 1, () => {
        if (church) {
          window(0, h - 0.53, w / 2, 0.35, 0.45, wood, true)
        } else clock(h - 0.47, w / 2, 0.345)
      })
    tube(t, 0, h + 0.21, 0, 1.01, 0.37, 0.69, 4, 0, 0, PI / 4)
    tube(white, 0, h + 0.29, 0, 0.97, 0.26, 0.69, 4, 0, 0, PI / 4)
    let height = church ? 1.56 : 0.84
    tube(t, 0, h + 0.39 + height / 2, 0, 0.67, height, 0.025, 8)
    for (let i = 0; i < 4; i++)
      line(gold, 0.61 * sin((i * PI) / 2), h + 0.39, 0.61 * cos((i * PI) / 2), 0, h + 0.39 + height, 0, 0.023)
    let top = h + 0.39 + height
    ball(gold, 0, top, 0, 0.12)
    if (church) {
      box(gold, 0, top + 0.26, 0, 0.059, 0.61, 0.065)
      box(gold, 0, top + 0.31, 0, 0.4, 0.069, 0.069)
      door(w / 2, red)
      wreath(0, 1.5, w / 2 + 0.04, 0.23)
    }
  }
  return { window, gable, sign, door, clock, spire }
}

export { houseParts }
