// Require two opposing impulses. A slow tilt or one bump on a table
// should not set off a snowstorm.
export function shakeDetector(trigger) {
  let gravity, peak, ignoreUntil = 0, last = -Infinity
  const vector = v => v && Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z)
  return event => {
    const now = event.timeStamp
    if (now - last > 700 || now < last) gravity = peak = null
    last = now
    let a = event.acceleration
    if (!vector(a)) {
      const raw = event.accelerationIncludingGravity
      if (!vector(raw)) return
      if (!gravity) gravity = {x:raw.x, y:raw.y, z:raw.z}
      a = {x:raw.x - gravity.x, y:raw.y - gravity.y, z:raw.z - gravity.z}
      gravity.x += a.x * .18
      gravity.y += a.y * .18
      gravity.z += a.z * .18
    }
    if (now < ignoreUntil) return
    const strength = Math.hypot(a.x, a.y, a.z)
    if (strength < 9) return
    if (!peak || now - peak.t > 420) {
      peak = {x:a.x, y:a.y, z:a.z, t:now, strength}
      return
    }
    if (now - peak.t < 42) return
    const dot = peak.x*a.x + peak.y*a.y + peak.z*a.z
    if (dot > -.25 * peak.strength * strength) return
    ignoreUntil = now + 850
    peak = null
    trigger(Math.min(1.45, strength/15), a.x < 0 ? -1 : 1)
  }
}

export function deviceShake(host, trigger) {
  const Motion = host.DeviceMotionEvent
  if (!Motion || !(host.navigator?.maxTouchPoints || 'ontouchstart' in host)) return null
  let listening = false
  const handle = shakeDetector((power, direction) => {
    if (!host.document.hidden && !host.document.querySelector('dialog[open], #stationery')) trigger(power, direction)
  })
  function listen(on) {
    if (listening === on) return
    listening = on
    if (on) host.addEventListener('devicemotion', handle, {passive:true})
    else host.removeEventListener('devicemotion', handle)
  }
  const request = typeof Motion.requestPermission === 'function'
  const key = 'hollywick.shake'
  let enabled = true
  try { enabled = host.localStorage.getItem(key) !== 'off' } catch {}
  if (!request && enabled) listen(true)
  return {
    get active() { return listening },
    async toggle() {
      if (!listening && request) {
        try {
          if (await Motion.requestPermission() !== 'granted') return false
        } catch { return false }
      }
      listen(!listening)
      try { host.localStorage.setItem(key, listening ? 'on' : 'off') } catch {}
      return true
    },
  }
}
