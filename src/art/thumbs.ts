import { useSyncExternalStore } from 'react'
import { useView } from '../ui/view'
import { GOODS } from './goods'
import { hasDeep, onDeep, snapShape } from './lazy'
import { SHAPES, STICKER_SHAPES, type Shape } from './models'

/** Ảnh nhỏ chụp từ chính mô hình 3D. Ở chế độ 2D trả về null để nơi gọi dùng tranh vẽ. */
function sheet(shapes: () => Map<string, Shape>) {
  let pics: Map<string, string> | null = null, busy = false
  const subs = new Set<() => void>()
  function run() {
    if (busy || pics || !subs.size || !hasDeep()) return
    busy = true
    const all = shapes(), out = new Map<string, string>(), todo = [...all.keys()]
    // Chia nhỏ theo khung hình để không khựng lúc mở phòng.
    const work = () => {
      try { for (const c of todo.splice(0, 4)) out.set(c, snapShape(all.get(c)!)) } catch { busy = false; return }
      if (todo.length) { requestAnimationFrame(work); return }
      pics = out; busy = false; subs.forEach((f) => f())
    }
    requestAnimationFrame(work)
  }
  onDeep(run)
  const listen = (f: () => void) => { subs.add(f); run(); return () => { subs.delete(f) } }, quiet = () => () => {}
  return () => { const on = useView().solid; return useSyncExternalStore(on ? listen : quiet, () => (on ? pics : null)) }
}
export const useThumbs = sheet(() => new Map<string, Shape>([...SHAPES, ...Object.entries(STICKER_SHAPES).map(([k, s]) => ['st:' + k, s] as const)]))
export const useGoods = sheet(() => GOODS)
