import { getSave } from './store'

let ctx: AudioContext | null = null
let timer = 0
let step = 0
function note(freq: number, at: number, len: number, vol: number, type: OscillatorType = 'sine') {
  if (!ctx) return
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.value = freq
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, at + len)
  o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + len + 0.02)
}
const SOUNDS = {
  lift: [[520, 0, 0.08]], place: [[880, 0, 0.07], [1320, 0.045, 0.1]], back: [[392, 0, 0.1], [330, 0.08, 0.12]],
  tap: [[700, 0, 0.06]], win: [[523, 0, 0.2], [659, 0.11, 0.2], [784, 0.22, 0.2], [1047, 0.33, 0.45]],
  sing: [[523, 0, 0.16], [659, 0.18, 0.16], [784, 0.36, 0.2], [880, 0.58, 0.16], [784, 0.76, 0.18], [1047, 0.96, 0.34]],
  dance: [[523, 0, 0.1], [784, 0.12, 0.1], [659, 0.24, 0.1], [1047, 0.36, 0.14], [784, 0.52, 0.1], [1047, 0.64, 0.22]],
  clap: [[960, 0, 0.045], [1180, 0.015, 0.035], [960, 0.22, 0.045], [1180, 0.235, 0.035], [960, 0.44, 0.045], [1180, 0.455, 0.035], [1040, 0.66, 0.06]],
  meow: [[680, 0, 0.09], [860, 0.07, 0.14], [740, 0.19, 0.16]],
}
export function play(name: keyof typeof SOUNDS) {
  if (!ctx || !getSave().settings.sfx) return
  for (const [f, d, l] of SOUNDS[name]) note(f, ctx.currentTime + d, l, 0.13, 'triangle')
}
const TUNE = [523, 0, 659, 784, 0, 659, 587, 0, 440, 0, 523, 659, 0, 587, 523, 0, 392, 0, 523, 587, 0, 659, 587, 0, 523, 0, 440, 392, 0, 440, 523, 0]
const BASS = [262, 220, 175, 196]
function tick() {
  if (!ctx) return
  const f = TUNE[step % TUNE.length]
  if (f) note(f, ctx.currentTime + 0.03, 0.55, 0.028)
  if (step % 8 === 0) note(BASS[(step / 8) % 4], ctx.currentTime + 0.03, 1.6, 0.03)
  step++
}
let motor: { o: OscillatorNode; m: OscillatorNode; g: GainNode } | null = null
/** Tiếng rừ của Mochi, to dần theo mức hưởng ứng 0 đến 1; 0 là tắt hẳn. */
export function purr(level: number) {
  if (!ctx || !getSave().settings.sfx || document.hidden) level = 0
  if (level < 0.03) { if (motor && ctx) { const m = motor; motor = null; m.g.gain.setTargetAtTime(0, ctx.currentTime, 0.08); m.o.stop(ctx.currentTime + 0.5); m.m.stop(ctx.currentTime + 0.5) } return }
  if (!motor) {
    const c = ctx!, o = c.createOscillator(), m = c.createOscillator(), depth = c.createGain(), beat = c.createGain(), g = c.createGain(), f = c.createBiquadFilter()
    o.type = 'sawtooth'; o.frequency.value = 48; m.frequency.value = 23; depth.gain.value = 0.5; beat.gain.value = 0.5; f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0
    m.connect(depth).connect(beat.gain); o.connect(f).connect(beat).connect(g).connect(c.destination); o.start(); m.start(); motor = { o, m, g }
  }
  motor.g.gain.setTargetAtTime(level * 0.2, ctx!.currentTime, 0.1)
}
/** Bật hoặc tắt nhạc theo cài đặt; nhạc nghỉ và tạm dừng AudioContext khi trang bị ẩn để tiết kiệm pin. */
export function syncMusic() {
  clearInterval(timer); timer = 0
  if (document.hidden) {
    purr(0)
    if (ctx?.state === 'running') void ctx.suspend()
    return
  }
  if (ctx?.state === 'suspended') void ctx.resume()
  if (ctx && getSave().settings.music) timer = window.setInterval(tick, 330)
}
export function initAudio() {
  // Trình duyệt chỉ cho phát tiếng sau thao tác đầu tiên của người chơi.
  const wake = () => {
    if (!ctx) { try { ctx = new AudioContext() } catch { return } syncMusic() }
    if (ctx.state !== 'running') void ctx.resume()
  }
  addEventListener('pointerup', wake); addEventListener('keydown', wake)
  document.addEventListener('visibilitychange', syncMusic)
}
