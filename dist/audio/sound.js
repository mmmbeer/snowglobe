import { clips } from './clips.js'
import { channels } from './config.js'
import { placement } from './layers.js'

export { placement }

const key = 'hollywick.audio.v1'
export function villageAudio(enabled = channels) {
  const levels = { music: 14, effects: 36 }
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    for (const ch in levels) {
      if (Number.isInteger(saved?.[ch]) && saved[ch] >= 0 && saved[ch] <= 100) levels[ch] = saved[ch]
    }
  } catch {}
  let ctx, song, lastPlay = -Infinity
  const buses = {}, buffers = {}, retryAt = {}
  let starting = false, resuming = false, changed = false
  function load(ch) {
    if (buffers[ch]) return buffers[ch]
    if (performance.now() < retryAt[ch]) return null
    const file = ch === 'music' ? 'winter' : 'pieces'
    buffers[ch] = fetch(new URL('./' + file + '.mp3', import.meta.url))
      .then(response => {
        if (!response.ok) throw Error('Unable to load ' + file)
        return response.arrayBuffer()
      })
      .then(data => ctx.decodeAudioData(data))
      .catch(() => {
        delete buffers[ch]
        retryAt[ch] = performance.now() + 15000
        return null
      })
    return buffers[ch]
  }
  function volume(ch, fade = .03) {
    const param = buses[ch].gain
    param.setTargetAtTime(levels[ch] / 100, ctx.currentTime, fade)
  }
  async function startMusic() {
    starting = true
    const buffer = await load('music')
    starting = false
    if (!buffer || song || !levels.music || document.hidden) return
    song = ctx.createBufferSource()
    song.buffer = buffer
    // The opening repeats every 12 seconds. Loop inside the sustained notes,
    // clear of the encoder padding and the bass entrance at 24 seconds.
    song.loop = true
    song.loopStart = 10.78
    song.loopEnd = 22.78
    song.connect(buses.music)
    buses.music.gain.value = 0
    song.start()
    volume('music', .85)
  }
  function unlock() {
    const music = enabled.music && levels.music
    const effects = enabled.effects && levels.effects
    if (document.hidden || (!music && !effects)) return
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)()
      } catch { return }
      for (const ch in levels) {
        buses[ch] = ctx.createGain()
        buses[ch].gain.value = levels[ch] / 100
        buses[ch].connect(ctx.destination)
      }
    }
    if (ctx.state !== 'running' && !resuming) {
      resuming = true
      ctx.resume().catch(() => {}).finally(() => { resuming = false })
    }
    if (effects && !buffers.effects) load('effects')
    if (music && !song && !starting) startMusic()
  }
  for (const event of ['pointerdown', 'pointerup', 'keydown', 'click']) {
    document.addEventListener(event, unlock, { capture: true, passive: true })
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) persist()
    if (!ctx) return
    if (document.hidden) ctx.suspend().catch(() => {})
    else unlock()
  })
  function persist() {
    if (!changed) return
    try {
      localStorage.setItem(key, JSON.stringify(levels))
      changed = false
    } catch {}
  }
  function set(ch, value, save = true) {
    if (levels[ch] === value) return
    levels[ch] = value
    changed = true
    if (save) persist()
    unlock()
    if (ctx) volume(ch)
  }
  async function play(id, plan) {
    if (!enabled.effects || !ctx || !levels.effects || document.hidden) return
    const layers = placement(id, plan)
    if (!layers.length) return
    const requested = performance.now()
    const buffer = await load('effects')
    if (!buffer || !levels.effects || document.hidden || ctx.state !== 'running' ||
        performance.now() - requested > 400 || ctx.currentTime - lastPlay < .065) return
    lastPlay = ctx.currentTime
    const variation = .97 + Math.random() * .06
    for (const [clip, level, delay = 0, rate = 1] of layers) {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.playbackRate.value = rate * variation
      const gain = ctx.createGain()
      gain.gain.value = level
      source.connect(gain).connect(buses.effects)
      source.start(lastPlay + delay, ...clips[clip])
    }
  }
  return { levels, set, play, persist }
}
