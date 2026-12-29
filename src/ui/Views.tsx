import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { failed, pick, setGrid, useView, type View } from './view'
import { play } from './audio'
import { go } from './store'
import './views.css'

type Pic = View['pic']
/** Thời gian mờ chéo giữa hai cảnh, mili giây. */
const FADE = 150
export interface Layers {
  /** Cảnh đang nhận thao tác. */
  top: Pic
  /** Cảnh cũ đang mờ đi, và cảnh 3D đang dựng ở phía dưới. */
  trail: Pic | null; next: Pic | null
  /** 3D báo đã vẽ xong khung đầu. */
  ready: () => void
}
/**
 * Đổi cảnh mà không để trống màn hình: giữ cảnh cũ tới khi cảnh mới vẽ xong, rồi mờ chéo và gỡ cảnh cũ.
 * Bấm liên tiếp thì chỉ lựa chọn cuối cùng có hiệu lực.
 */
export function useLayers(calm: boolean, grid = false): Layers {
  const { pic } = useView(), goal: Pic = pic === 'luoi' && !grid ? '2d' : pic
  const [st, set] = useState<{ top: Pic; trail: Pic | null; next: Pic | null }>({ top: goal, trail: null, next: null }), drawn = useRef(false), want = useRef(goal), now = useRef(st)
  want.current = goal; now.current = st
  const swap = (to: Pic) => set((s) => (s.top === to ? { ...s, next: null } : { top: to, trail: calm ? null : s.top, next: null }))
  if (st.top !== '3d' && st.trail !== '3d' && st.next !== '3d') drawn.current = false
  useLayoutEffect(() => {
    if (goal === now.current.top) set((s) => (s.next ? { ...s, next: null } : s))
    else if (goal === '3d' && !drawn.current) set((s) => ({ ...s, next: '3d' }))
    else swap(goal)
  }, [goal])
  useEffect(() => { if (!st.trail) return; const t = setTimeout(() => set((s) => ({ ...s, trail: null })), FADE); return () => clearTimeout(t) }, [st.trail, st.top])
  return { ...st, ready: () => { if (drawn.current) return; drawn.current = true; if (want.current === '3d' && now.current.top !== '3d') swap('3d') } }
}
/** Các lớp cảnh chồng lên nhau. Mỗi cảnh giữ nguyên thành phần của nó suốt lúc đổi. */
export function Layered({ l, draw }: { l: Layers; draw: (p: Pic, top: boolean) => ReactNode }) {
  const at = (p: Pic) => (l.top === p ? 'top' : l.trail === p ? 'trail' : l.next === p ? 'next' : null)
  return <>{(['3d', '2d', 'luoi'] as Pic[]).map((p) => { const k = at(p); return k && <div key={p} className={`layer${p === 'luoi' ? ' flow' : ''}`} data-pic={p} data-at={k} inert={k !== 'top'}>{draw(p, k === 'top')}</div> })}</>
}
/** Cảnh đơn không cần nhiều hơn hai chế độ: phòng, thay đồ, chọn màn. */
export function Views({ calm, solid, plane }: { calm: boolean; solid: (ready: () => void, fail: () => void) => ReactNode; plane: () => ReactNode }) {
  const l = useLayers(calm)
  return <Layered l={l} draw={(p) => (p === '3d' ? solid(l.ready, failed) : plane())} />
}

/** Nút 2D | 3D ở thanh trên. Lựa chọn áp dụng cho cả game và được nhớ trên máy này. */
export function ViewSwitch() {
  const v = useView(), [told, tell] = useState(false), broken = v.fault && v.want === '3d', shown = v.pic === '3d' ? '3d' : '2d'
  useEffect(() => { if (!broken) { tell(false); return } tell(true); const t = setTimeout(() => tell(false), 7000); return () => clearTimeout(t) }, [broken])
  const choose = (k: '2d' | '3d') => { play('tap'); pick(k) }
  return (
    <div className="view23" role="group" aria-label="Kiểu hình ảnh">
      <button type="button" aria-pressed={!v.grid && shown === '2d'} onClick={() => choose('2d')}>2D</button>
      <button type="button" aria-pressed={!v.grid && shown === '3d'} aria-label={broken ? 'Thử lại 3D' : '3D'} data-broken={broken || undefined} onClick={() => choose('3d')}>3D{broken && <i aria-hidden="true">↻</i>}</button>
      {told && <p role="status">Cảnh 3D đang tạm nghỉ, mình chơi tiếp bằng 2D nhé.<button type="button" onClick={() => choose('3d')}>Thử lại 3D</button></p>}
    </div>
  )
}
/** Hai lối vào cùng một phòng: chọn sẵn kiểu hình rồi mở. Màn đang chơi, sao và quà dùng chung. */
export const enterStudio = (k: '2d' | '3d') => { pick(k); go('studio') }
/** Lưới là chế độ trợ năng, tách khỏi lựa chọn 2D và 3D. */
export function GridTool() {
  const v = useView(), [open, set] = useState(false)
  return <>
    <button aria-expanded={open} onClick={() => set(!open)}>Trợ năng</button>
    {open && <button aria-pressed={v.grid} onClick={() => setGrid(!v.grid)}>Lưới</button>}
  </>
}
