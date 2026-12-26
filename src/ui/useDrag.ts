import { useCallback, useEffect, useRef, useState, type PointerEvent as RPE } from 'react'

export interface Point { x: number; y: number }
export interface Drag<T> { payload: T; /** Điểm neo của món trên màn hình. */ at: Point; pointer: Point }
interface Handlers<T> { onLift?: (p: T) => void; onDrop: (d: Drag<T>) => void; onTap: (p: T) => void; onCancel?: () => void }

/**
 * Kéo thả bằng Pointer Events cho cả chuột và cảm ứng.
 * Trên cảm ứng, món nổi cao hơn ngón tay `LIFT` px để không bị che.
 */
const LIFT = 46
export function useDrag<T>(handlers: Handlers<T>) {
  const [drag, setDrag] = useState<Drag<T> | null>(null)
  const h = useRef(handlers)
  h.current = handlers
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])

  /** grab: khoảng cách từ con trỏ tới điểm neo khi dùng chuột. */
  const start = useCallback((e: RPE, payload: T, grab: Point = { x: 0, y: 20 }) => {
    if (e.button !== 0 || stop.current) return
    const id = e.pointerId, from = { x: e.clientX, y: e.clientY }
    const touch = e.pointerType !== 'mouse'
    const state = (x: number, y: number): Drag<T> => ({ payload, pointer: { x, y }, at: touch ? { x, y: y - LIFT } : { x: x + grab.x, y: y + grab.y } })
    let moving = false
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== id) return
      if (!moving) {
        if (Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 7) return
        moving = true
        h.current.onLift?.(payload)
      }
      setDrag(state(ev.clientX, ev.clientY))
    }
    const end = (drop: PointerEvent | null) => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel)
      removeEventListener('keydown', key); removeEventListener('blur', lost)
      stop.current = null
      setDrag(null)
      if (drop) { if (moving) h.current.onDrop(state(drop.clientX, drop.clientY)); else h.current.onTap(payload) }
      else if (moving) h.current.onCancel?.()
    }
    const up = (ev: PointerEvent) => { if (ev.pointerId === id) end(ev) }
    const cancel = (ev: PointerEvent) => { if (ev.pointerId === id) end(null) }
    const key = (ev: KeyboardEvent) => { if (ev.key === 'Escape') end(null) }
    const lost = () => end(null)
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel)
    addEventListener('keydown', key); addEventListener('blur', lost)
    stop.current = () => end(null)
  }, [])
  return { drag, start }
}

/** Đổi điểm trên màn hình sang tọa độ của SVG. */
export function toSvg(svg: SVGSVGElement | null, p: Point): Point & { scale: number } {
  const m = svg?.getScreenCTM()
  if (!m) return { x: -999, y: -999, scale: 1 }
  const q = new DOMPoint(p.x, p.y).matrixTransform(m.inverse())
  return { x: q.x, y: q.y, scale: m.a }
}
export const inside = (el: Element | null, p: Point) => {
  const r = el?.getBoundingClientRect()
  return !!r && p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom
}
export const onKey = (fn: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn() } }
