import { W, H, unit } from './camera.js'
import { abs, sin, PI } from './models.js'
import { animation, refresh, liveScene, reducedMotion, air, cam } from './render-stage.js'
import { snowSwirl } from './snow-swirl.js'
import { terrain } from './terrain.js'

// The animation pass inherits the cached village depth from the blit.
const swirl = snowSwirl(innerWidth < 720 ? 1250 : 2150)
animation.add(swirl.points)
export function shakeSnow(power, direction) {
  if (refresh.cardOpen || !liveScene.data) return
  swirl.kick(performance.now() * .001, terrain.rim, liveScene.data.pieces, power, direction, reducedMotion.matches)
  refresh.overlayChanged = true
}
let density = 1, hasWeather = false
export function weather(n) {
  density = n
}
const flakes = Array.from({ length: 1100 }, () => [
  Math.random(),
  Math.random(),
  Math.random(),
  Math.random(),
])
function atmosphere(t) {
  const active = density || liveScene.smoke.length
  if (!active && !hasWeather) return
  hasWeather = !!active
  air.clearRect(0, 0, W, H)
  drawSmoke(t, air, cam, W, H, unit)
  drawSnow(t, air, W, H)
}
function drawSmoke(t, air, cam, W, H, unit) {
  for (let [i, pos] of liveScene.smoke.entries()) {
    let q = pos.clone().project(cam)
    if (abs(q.x) > 1 || abs(q.y) > 1) continue
    let x = (q.x + 1) * 0.5 * W,
      y = (1 - q.y) * 0.5 * H
    for (let j = 0; j < 9; j++) {
      let f = (t * 0.26 + i * 0.15 + j / 9) % 1,
        r = unit * (0.07 + f * 0.29)
      let X = x + unit * (f * 0.59 + sin(i + f * 8 + t) * f * 0.19),
        Y = y - f * unit * 1.53
      air.globalAlpha = 0.24 * (1 - f)
      let vapor = air.createRadialGradient(X, Y, 0, X, Y, r * 1.38)
      vapor.addColorStop(0, '#f2f8ff')
      vapor.addColorStop(1, '#d7edff00')
      air.fillStyle = vapor
      air.fillRect(X - r * 1.4, Y - r * 1.4, 2.8 * r, 2.8 * r)
    }
  }
  air.globalAlpha = 1
}
function drawSnow(t, air, W, H) {
  const ambient = swirl.ambient
  if (ambient < .01) return
  air.fillStyle = 'white'
  for (let i = 0; i < Math.min(flakes.length, W * H * 0.000335 * density); i++) {
    let [u, v, w, b] = flakes[i],
      r = 0.51 + 1.58 * w ** 3
    let x = ((u * (W + 100) + t * 7 + sin(t * 0.89 + b * 54) * 18) % (W + 100)) - 50,
      y = ((v * H + t * (14 + 32 * w)) % (H + 10)) - 5
    air.globalAlpha = ambient * (0.32 + b * 0.57) * (liveScene.look.time === 'Day' ? 0.91 : 1)
    air.beginPath()
    air.arc(x, y, r, 0, PI * 2)
    air.fill()
  }
  air.globalAlpha = 1
}

export { swirl, drawSnow, drawSmoke, atmosphere }
