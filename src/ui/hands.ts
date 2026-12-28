import type { Orbit } from '../engine/orbit'

export interface Held { orbit: Orbit; wake: () => void; fit: () => void; front: () => void; zoom: () => number; clamp: () => void }
const HOLD = 9
/**
 * Cử chỉ cho cảnh không có đồ để kéo: một ngón xoay, hai ngón dời và phóng, chạm để chọn.
 * Mỗi lần chạm chỉ ra một hành động; ngón thứ hai, mất tiêu điểm hay xoay máy đều hủy lần chạm dở.
 */
export function hands(el: HTMLCanvasElement, cam: Held, tap: (x: number, y: number) => void) {
  const f = new Map<number, { x: number; y: number }>(), { orbit } = cam
  let one: { id: number; x0: number; y0: number; x: number; y: number; t: number; on: boolean; pan: boolean } | null = null, two: { x: number; y: number; d: number } | null = null, last = { t: 0, x: 0, y: 0 }
  const at = (e: { clientX: number; clientY: number }) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const pair = () => { const [a, b] = [...f.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) } }
  const down = (e: PointerEvent) => {
    if (e.button > 2 || e.button === 1) return
    const p = at(e); delete el.dataset.keys; el.focus({ preventScroll: true }); try { el.setPointerCapture(e.pointerId) } catch { /* Con trỏ vừa nhấc. */ }
    f.set(e.pointerId, p); orbit.let(false)
    if (f.size === 1) one = { id: e.pointerId, x0: p.x, y0: p.y, ...p, t: performance.now(), on: false, pan: e.button === 2 }
    else { one = null; two = f.size === 2 ? pair() : null }
  }
  const move = (e: PointerEvent) => {
    if (!f.has(e.pointerId)) return
    const p = at(e); f.set(e.pointerId, p)
    if (two && f.size === 2) { const n = pair(); orbit.pan(n.x - two.x, n.y - two.y, true); orbit.zoomAt(n.d / two.d, n.x, n.y); two = n; cam.clamp(); cam.wake(); return }
    if (!one || one.id !== e.pointerId) return
    if (!one.on && Math.hypot(p.x - one.x0, p.y - one.y0) >= HOLD) one.on = true
    const now = performance.now()
    if (one.on) { if (one.pan) { orbit.pan(p.x - one.x, p.y - one.y, true); cam.clamp() } else orbit.turn(p.x - one.x, p.y - one.y, now - one.t); cam.wake() }
    one.x = p.x; one.y = p.y; one.t = now
  }
  const up = (e: PointerEvent) => {
    if (!f.delete(e.pointerId)) return
    two = null
    const o = one; one = null
    if (!o || o.id !== e.pointerId) return
    if (o.on) { orbit.let(performance.now() - o.t < 70); cam.wake(); return }
    if (o.pan) return
    const now = performance.now(), twice = now - last.t < 300 && Math.hypot(o.x - last.x, o.y - last.y) < 26
    last = { t: twice ? 0 : now, x: o.x, y: o.y }
    tap(o.x, o.y)
  }
  const off = (e?: Event) => { if (e && 'pointerId' in e) { if (!f.delete((e as PointerEvent).pointerId)) return } else f.clear(); one = null; two = null; orbit.let(false) }
  const wheel = (e: WheelEvent) => { e.preventDefault(); const p = at(e); orbit.zoomAt(Math.exp(-e.deltaY * 0.0016), p.x, p.y); cam.clamp(); cam.wake() }
  const menu = (e: Event) => e.preventDefault(), blur = () => off(), tabbed = (e: KeyboardEvent) => { if (e.key === 'Tab') el.dataset.keys = '' }
  const key = (e: KeyboardEvent) => {
    const q = Math.PI / 12, g = orbit.goal, k = e.key
    if (k === 'ArrowLeft') orbit.fly({ yaw: g.yaw - q }); else if (k === 'ArrowRight') orbit.fly({ yaw: g.yaw + q }); else if (k === 'ArrowUp') orbit.fly({ pitch: g.pitch + q / 2 }); else if (k === 'ArrowDown') orbit.fly({ pitch: g.pitch - q / 2 }); else if (k === '+' || k === '=') orbit.zoomAt(1.25); else if (k === '-') orbit.zoomAt(0.8); else if (k === '0') cam.fit(); else if (k === 'Home') cam.front(); else return
    el.dataset.keys = ''; e.preventDefault(); cam.wake()
  }
  el.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', off); addEventListener('blur', blur); addEventListener('resize', blur)
  el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('contextmenu', menu); el.addEventListener('keydown', key); el.addEventListener('keyup', tabbed)
  return () => {
    el.removeEventListener('pointerdown', down); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', off); removeEventListener('blur', blur); removeEventListener('resize', blur)
    el.removeEventListener('wheel', wheel); el.removeEventListener('contextmenu', menu); el.removeEventListener('keydown', key); el.removeEventListener('keyup', tabbed)
  }
}
