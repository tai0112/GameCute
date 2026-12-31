import * as T from 'three'
import { makeKit, Pace, type Kit } from './three'

/** Một bộ vẽ WebGL cho cả game. Màn hình nào cần 3D thì mượn khung vẽ, nên đổi cảnh không tạo lại ngữ cảnh. */
export interface Gl { canvas: HTMLCanvasElement; renderer: T.WebGLRenderer; kit: Kit; pace: Pace; onScale: Set<() => void> }
let one: Gl | null = null
export function gl(): Gl {
  if (one) return one
  const canvas = document.createElement('canvas'), renderer = new T.WebGLRenderer({ canvas, antialias: true })
  renderer.toneMapping = T.NoToneMapping; renderer.outputColorSpace = T.LinearSRGBColorSpace
  const onScale = new Set<() => void>(), pace = new Pace(() => { renderer.setPixelRatio(pace.dpr); onScale.forEach((f) => f()) })
  renderer.setPixelRatio(pace.dpr)
  // Nền trong suốt của khung vẽ khi mới mượn sẽ chớp đen, nên tô sẵn màu kem.
  canvas.style.background = '#fff1ea'
  return (one = { canvas, renderer, kit: makeKit(), pace, onScale })
}
export const hasGl = () => !!one
/** Bỏ ngữ cảnh đã mất để lần sau tạo lại từ đầu. */
export function dropGl() { if (!one) return; const o = one; one = null; for (const t of targets.values()) t.dispose(); targets.clear(); rawPool.clear(); o.kit.dispose(); o.renderer.dispose(); o.renderer.forceContextLoss(); o.canvas.remove() }

export interface Scene3D { resize: (w: number, h: number) => void; draw: (t: number) => boolean; ready?: () => boolean }
/**
 * Gắn khung vẽ vào một phần tử và chạy vòng vẽ. `draw` trả về true khi cần khung tiếp theo.
 * Luôn chỉ có một cảnh hoạt động: cảnh gắn sau lấy khung vẽ của cảnh trước.
 */
let holder: { stop: () => void } | null = null
export function mount(host: HTMLElement, scene: Scene3D, on: { draw?: () => void; lost?: () => void; back?: () => void } = {}) {
  holder?.stop()
  const g = gl(), c = g.canvas
  let frame = 0, last = 0, lost = false, drawn = false, live = true
  const request = () => { if (live && !frame && !document.hidden && !lost) frame = requestAnimationFrame(tick) }
  function tick(t: number) {
    frame = 0
    if (!live || lost) return
    if (last) g.pace.add(t - last)
    last = t
    const more = scene.draw(t)
    if (!drawn && (scene.ready?.() ?? true)) { drawn = true; on.draw?.() }
    if (more) request(); else last = 0
  }
  const size = () => {
    const w = host.clientWidth, h = host.clientHeight
    if (!w || !h || !live) return
    g.renderer.setSize(w, h, false); scene.resize(w, h)
    // Vẽ ngay để đổi cỡ không chớp trắng.
    if (!lost) { cancelAnimationFrame(frame); frame = 0; tick(performance.now()) }
  }
  const wake = () => { last = 0; if (document.hidden) { cancelAnimationFrame(frame); frame = 0 } else request() }
  const gone = (e: Event) => { e.preventDefault(); lost = true; on.lost?.() }, back = () => { lost = false; on.back?.(); request() }
  const ro = new ResizeObserver(size)
  host.prepend(c); ro.observe(host)
  document.addEventListener('visibilitychange', wake); c.addEventListener('webglcontextlost', gone); c.addEventListener('webglcontextrestored', back); g.onScale.add(request)
  const me = {
    stop() {
      if (!live) return
      live = false; cancelAnimationFrame(frame); ro.disconnect(); g.onScale.delete(request)
      document.removeEventListener('visibilitychange', wake); c.removeEventListener('webglcontextlost', gone); c.removeEventListener('webglcontextrestored', back)
      if (c.parentElement === host) c.remove()
      if (holder === me) holder = null
      if (lost) dropGl()
    },
  }
  holder = me
  size()
  return { canvas: c, request, stop: me.stop }
}

/** Chụp một cảnh ra ảnh, không đụng tới khung đang hiển thị. Chỉ đọc điểm ảnh đúng lúc chụp. */
const targets = new Map<string, T.WebGLRenderTarget>()
const rawPool = new Map<string, Uint8Array>()
export function shoot(scene: T.Scene, camera: T.OrthographicCamera, w: number, h: number, background: string | null): HTMLCanvasElement {
  const { renderer } = gl(), key = `${w}x${h}`, small = w <= 400
  const target = targets.get(key) ?? new T.WebGLRenderTarget(w, h, { samples: 4 }), old = scene.background
  // Ảnh nhỏ chụp hàng loạt nên giữ lại khung chụp và bộ đệm điểm ảnh; ảnh lớn thì trả ngay.
  if (small) targets.set(key, target)
  scene.background = null
  const alpha = renderer.getClearAlpha()
  renderer.setClearAlpha(0); renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera)
  const raw = small ? (rawPool.get(key) ?? new Uint8Array(w * h * 4)) : new Uint8Array(w * h * 4)
  if (small) rawPool.set(key, raw)
  renderer.readRenderTargetPixels(target, 0, 0, w, h, raw)
  renderer.setRenderTarget(null); renderer.setClearAlpha(alpha); scene.background = old; if (!small) target.dispose()
  const out = document.createElement('canvas'); out.width = w; out.height = h
  const x = out.getContext('2d')!, img = x.createImageData(w, h), dst = img.data, row = w * 4
  for (let r = 0; r < h; r++) {
    let s = (h - 1 - r) * row, d = r * row
    for (let i = 0; i < w; i++, s += 4, d += 4) {
      const a = raw[s + 3]
      if (!a) continue
      const inv = 255 / a
      dst[d] = Math.min(255, raw[s] * inv)
      dst[d + 1] = Math.min(255, raw[s + 1] * inv)
      dst[d + 2] = Math.min(255, raw[s + 2] * inv)
      dst[d + 3] = a
    }
  }
  x.putImageData(img, 0, 0)
  if (background) { x.globalCompositeOperation = 'destination-over'; x.fillStyle = background; x.fillRect(0, 0, w, h) }
  return out
}
