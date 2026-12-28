import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from 'react'
import { flushSync } from 'react-dom'
import type { Action } from '../../shared/protocol'
import { createCabinet, type Cabinet } from '../art/Cabinet3D'
import { CosmeticIcon } from '../art/Cosmetic'
import { useThumbs } from '../art/thumbs'
import { COSMETIC } from '../data/cosmetics'
import { BAY_NAMES, CAP, copyOf, modelOf, remaining, type Board } from '../engine/studio'
import { play } from './audio'

/** Món đang cầm: from là ô trên kệ, null nếu còn trong giỏ. */
export interface Held { id: number; from: number | null }
/** Món đang cầm còn đó không? Bản sao bị bạn khác lấy thì đổi sang bản cùng mẫu. */
export function stillHeld(h: Held | null, level: number, board: Board, seat = 0): Held | null {
  if (!h) return null
  if (h.from !== null) return board[h.from] === h.id ? h : null
  if (!board.includes(h.id)) return h
  const id = copyOf(level, modelOf(level, h.id), board, seat)
  return id === undefined ? null : { id, from: null }
}
export interface StageApi {
  locate: (i: number) => { x: number; y: number } | null
  bay: (b: number) => void
  stats: () => ReturnType<Cabinet['stats']> | null
}
interface Props {
  api: Ref<StageApi>
  level: number; board: Board; chapter: number; seat?: number
  /** Đổi khi nạp lại bàn, để không diễn hoạt lại từ đầu. */
  epoch: string
  held: Held | null; onHeld: (h: Held | null) => void
  /** Thực hiện lệnh; trả về false nếu bị từ chối. */
  onAct: (a: Action) => boolean
  onPet: () => void
  locked?: boolean
  hint: number | null; wait?: number[]; pets: number
  calm: boolean; light?: boolean
  flat: boolean; onFlat: (v: boolean) => void
  onReady?: () => void
  children?: ReactNode; line: ReactNode; empty?: ReactNode; foot?: ReactNode
}
export const Thumb = ({ model, size = 0.77 }: { model: string; size?: number }) => {
  const pics = useThumbs(), src = pics?.get(model)
  return src ? <img className="thumb" src={src} alt="" draggable={false} style={{ width: 84 * size, height: 84 * size }} /> : <CosmeticIcon model={model} size={size} />
}
const LIFT = 46, HOLD = 400

/** Tủ 3D, lưới dự phòng và giỏ, dùng chung một bộ điều khiển kéo thả. Không biết gì về bản lưu hay mạng. */
export function Stage(p: Props) {
  const { flat, level, board } = p
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), basket = useRef<HTMLElement>(null), ghost = useRef<HTMLDivElement>(null)
  const room = useRef<Cabinet | null>(null), live = useRef(p), stop = useRef(() => {}), dragged = useRef(false)
  const [view, setView] = useState({ bay: 0, zoom: 1, all: false }), [angle, turn] = useState(0)
  const [bare, setBare] = useState(false), [tools, showTools] = useState(false), [size, setSize] = useState<'thu' | 'vua' | 'mo'>('vua')
  const [carried, carry] = useState<string | null>(null)
  const [fromBag, setFromBag] = useState(false)
  live.current = p

  const inside = (el: Element | null, x: number, y: number) => { const r = el?.getBoundingClientRect(); return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom }
  const bagAt = useCallback((model: string) => {
    const f = basket.current, r = (f?.querySelector(`[data-model="${model}"]`) ?? f)?.getBoundingClientRect(), o = f?.getBoundingClientRect()
    if (!r || !o) return { x: innerWidth / 2, y: innerHeight }
    return { x: Math.min(o.right - 20, Math.max(o.left + 20, r.x + r.width / 2)), y: Math.min(o.bottom - 20, Math.max(o.top + 20, r.y + r.height / 2)) }
  }, [])

  useLayoutEffect(() => {
    if (flat) { live.current.onReady?.(); return }
    let timer = 0
    const el = canvas.current!
    try {
      room.current = createCabinet(el, {
        onDraw: () => live.current.onReady?.(), onView: setView,
        // Chờ trình duyệt khôi phục WebGL; quá ba giây thì chuyển sang lưới, vẫn ở nguyên trong ván.
        onLost: () => { clearTimeout(timer); timer = window.setTimeout(() => live.current.onFlat(true), 3000) },
      })
    } catch { live.current.onFlat(true); return }
    const back = () => clearTimeout(timer), wheel = (e: WheelEvent) => { e.preventDefault(); const r = el.getBoundingClientRect(); room.current?.zoomBy(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top) }
    el.addEventListener('webglcontextrestored', back); el.addEventListener('wheel', wheel, { passive: false })
    // Kiểm thử tự động và công cụ đo cần biết vị trí ô và chuyển động trên khung vẽ.
    Object.assign(el, { locate: (i: number) => room.current?.locate(i), stats: () => room.current?.stats(), peek: (id: number) => room.current?.peek(id) })
    return () => { clearTimeout(timer); el.removeEventListener('webglcontextrestored', back); el.removeEventListener('wheel', wheel); room.current?.dispose(); room.current = null }
  }, [flat])
  useLayoutEffect(() => { room.current?.setup(level, board.length, p.chapter); turn(0) }, [level, board.length, p.chapter, flat])
  useLayoutEffect(() => {
    room.current?.refresh({ board, epoch: p.epoch, held: p.held?.from != null ? p.held.id : null, hint: p.hint, wait: p.wait ?? [], angle, calm: p.calm, light: !!p.light, bare, pets: p.pets, bagAt })
  })
  useEffect(() => () => stop.current(), [])

  const locate = useCallback((i: number) => {
    if (room.current) return room.current.locate(i)
    const b = box.current, c = b?.querySelector(`[data-i="${i}"]`)
    if (!b || !c) return null
    const o = b.getBoundingClientRect(), r = c.getBoundingClientRect()
    return { x: r.x - o.x + r.width / 2, y: r.y - o.y + r.height / 2 }
  }, [])
  const goBay = useCallback((b: number) => { if (room.current) room.current.bay(b); else { setView((v) => ({ ...v, bay: b })); box.current?.querySelector(`[data-bay="${b}"]`)?.scrollIntoView({ block: 'start' }) } }, [])
  useImperativeHandle(p.api, () => ({ locate, bay: goBay, stats: () => room.current?.stats() ?? null }), [locate, goBay])

  /** Đưa món vào ô hoặc về giỏ. Một đường duy nhất cho kéo và chạm. */
  function send(h: Held, to: number | 'bag'): boolean {
    const { board, onAct } = live.current
    if (to === 'bag') return h.from !== null && onAct({ kind: 'store', item: h.id, from: h.from })
    if (to === h.from) return false
    const other = board[to]
    return onAct(h.from === null ? { kind: 'place', item: h.id, to, other } : { kind: 'move', item: h.id, from: h.from, to, other })
  }
  function tapCell(i: number) {
    const { held, board, locked, onHeld, onPet } = live.current
    if (i === -1) { onPet(); return }
    if (locked) return
    if (held) { if (held.from === i) { onHeld(null); play('tap') } else if (send(held, i)) onHeld(null); return }
    if (board[i] !== null) { onHeld({ id: board[i]!, from: i }); play('lift') }
  }
  function tapGood(id: number) {
    const { held, level, locked, onHeld } = live.current
    if (locked) return
    const same = held?.from === null && modelOf(level, held.id) === modelOf(level, id)
    onHeld(same ? null : { id, from: null }); play('lift')
  }
  const flatCell = (x: number, y: number) => { const at = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-i]'); return at && box.current?.contains(at) ? Number(at.dataset.i) : null }

  /** Nghe trên window vì nút trong giỏ có thể biến mất giữa chừng khi bạn khác lấy mất món. */
  function follow(e: ReactPointerEvent, h: Held, scroll: 'x' | 'y' | null, tap: () => void) {
    stop.current(); dragged.current = false
    const id = e.pointerId, x0 = e.clientX, y0 = e.clientY, mouse = e.pointerType === 'mouse', lift = mouse ? 0 : LIFT
    let on = false, edge = 0, side = 0, over: Element | null = null
    const mark = (el: Element | null) => { if (el === over) return; over?.removeAttribute('data-over'); el?.setAttribute('data-over', ''); over = el }
    const move = (m: PointerEvent) => {
      if (m.pointerId !== id) return
      const x = m.clientX, y = m.clientY
      if (!on) {
        const dx = Math.abs(x - x0), dy = Math.abs(y - y0)
        // Trong giỏ, vuốt dọc theo chiều cuộn là để cuộn giỏ.
        if ((mouse || !scroll ? Math.max(dx, dy) : scroll === 'x' ? dy : dx) < 8) return
        on = dragged.current = true
        live.current.onHeld(null); carry(modelOf(live.current.level, h.id)); setFromBag(h.from === null); play('lift')
        room.current?.grab(h.id, x, y, lift)
        const px = Math.min(132, Math.max(64, 1.35 * (room.current?.scale() ?? 60)))
        ghost.current?.style.setProperty('--s', `${px}px`)
      }
      const c = canvas.current, out = !c || !inside(c, x, y - lift)
      room.current?.drag(x, y, out)
      if (!c) { const i = flatCell(x, y - lift); mark(i === null ? null : box.current!.querySelector(`[data-i="${i}"]`)) }
      if (ghost.current) { ghost.current.hidden = !out; ghost.current.style.transform = `translate3d(${x}px,${y - lift}px,0)` }
      // Giữ món sát mép để sang khoang bên cạnh.
      const r = c?.getBoundingClientRect(), w = room.current?.where(), near = r && !out && w && !w.all ? (x < r.left + 30 ? -1 : x > r.right - 30 ? 1 : 0) : 0
      if (near !== side) {
        side = near; clearTimeout(edge)
        // Khoang đầu sau 400 ms; giữ tiếp thì các khoang sau chậm hơn để kịp thả.
        const go = () => { if (room.current?.turn(near)) { play('tap'); edge = window.setTimeout(go, 950) } }
        if (near) edge = window.setTimeout(go, HOLD)
      }
    }
    const end = (drop: PointerEvent | null) => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel)
      removeEventListener('resize', lost); removeEventListener('blur', lost); removeEventListener('keydown', key)
      clearTimeout(edge); stop.current = () => {}
      const i = !on || !drop ? null : canvas.current ? (room.current?.aimed() ?? null) : flatCell(drop.clientX, drop.clientY - lift)
      mark(null)
      if (ghost.current) ghost.current.hidden = true
      if (!on) { if (drop) flushSync(tap); room.current?.press(null); return }
      carry(null)
      let ok = false
      const h2 = stillHeld(h, live.current.level, live.current.board, live.current.seat)
      // Áp dụng ngay để món trượt tiếp từ đúng điểm thả.
      if (h2 && drop && !live.current.locked) flushSync(() => { ok = i !== null ? send(h2, i) : inside(basket.current, drop.clientX, drop.clientY) && send(h2, 'bag') })
      room.current?.release(bagAt(modelOf(live.current.level, h.id)))
      if (!ok) play('back')
    }
    const up = (m: PointerEvent) => { if (m.pointerId === id) end(m) }, cancel = (m: PointerEvent) => { if (m.pointerId === id) end(null) }
    // Xoay máy, chuyển ứng dụng hoặc bấm Esc giữa lúc kéo thì trả món về chỗ cũ.
    const lost = () => end(null), key = (k: KeyboardEvent) => { if (k.key === 'Escape') end(null) }
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel)
    addEventListener('resize', lost); addEventListener('blur', lost); addEventListener('keydown', key)
    stop.current = lost
  }

  const fingers = useRef(new Map<number, { x: number; y: number }>()), lastTap = useRef({ t: 0, x: 0, y: 0 })
  function down(e: ReactPointerEvent<HTMLCanvasElement>) {
    if (e.button || !room.current) return
    const el = e.currentTarget, r = el.getBoundingClientRect(), at = { x: e.clientX - r.left, y: e.clientY - r.top }, f = fingers.current
    f.set(e.pointerId, at)
    if (f.size === 2) { stop.current(); pinch(r); return }
    if (f.size > 2) return
    const i = room.current.pick(at.x, at.y), item = i !== null && i >= 0 ? live.current.board[i] : null
    const forget = (m: PointerEvent) => { f.delete(m.pointerId); if (!f.size) { removeEventListener('pointerup', forget); removeEventListener('pointercancel', forget) } }
    addEventListener('pointerup', forget); addEventListener('pointercancel', forget)
    if (item !== null && !live.current.locked) { room.current.press(item); follow(e, { id: item, from: i! }, null, () => tapCell(i!)); return }
    pan(e, i, r)
  }
  /** Kéo nền để dời khung nhìn, vuốt nhanh để sang khoang, chạm hai lần để phóng. */
  function pan(e: ReactPointerEvent, i: number | null, r: DOMRect) {
    stop.current()
    const id = e.pointerId, x0 = e.clientX, y0 = e.clientY
    let x = x0, y = y0, on = false, v = 0, t = performance.now()
    const move = (m: PointerEvent) => {
      if (m.pointerId !== id) return
      if (!on && Math.hypot(m.clientX - x0, m.clientY - y0) < 8) return
      on = true
      const now = performance.now(), dx = m.clientX - x
      room.current?.pan(dx, m.clientY - y)
      v = v * 0.6 + (dx / Math.max(1, now - t)) * 0.4; x = m.clientX; y = m.clientY; t = now
    }
    const end = (m: PointerEvent | null) => {
      if (m && m.pointerId !== id) return
      removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end)
      stop.current = () => {}
      if (on) { room.current?.settle(performance.now() - t > 120 ? 0 : -v); return }
      if (!m || m.type !== 'pointerup') return
      const l = lastTap.current, now = performance.now(), twice = !live.current.held && now - l.t < 320 && Math.hypot(m.clientX - l.x, m.clientY - l.y) < 30
      lastTap.current = { t: twice ? 0 : now, x: m.clientX, y: m.clientY }
      if (twice && i !== -1) { const z = view2.current; if (z.zoom > 1.05 && !z.all) room.current?.fit(); else room.current?.zoomBy(1.8, m.clientX - r.left, m.clientY - r.top) } else if (i !== null) tapCell(i)
    }
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end)
    stop.current = () => end(null)
  }
  const view2 = useRef(view)
  view2.current = view
  function pinch(r: DOMRect) {
    const f = fingers.current, read = () => { const [a, b] = [...f.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) } }
    let old = read()
    const move = (m: PointerEvent) => {
      if (!f.has(m.pointerId)) return
      f.set(m.pointerId, { x: m.clientX - r.left, y: m.clientY - r.top })
      if (f.size < 2) return
      const now = read()
      room.current?.pan(now.x - old.x, now.y - old.y); room.current?.zoomBy(now.d / old.d, now.x, now.y); old = now
    }
    const end = () => { if (f.size > 1) return; removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); room.current?.settle(0); stop.current = () => {} }
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end)
    stop.current = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end) }
  }

  const bays = Array.from({ length: Math.ceil(board.length / CAP) }, (_, k) => board.slice(k * CAP, k * CAP + CAP))
  const goods = new Map<string, { id: number; n: number }>()
  for (const id of remaining(level, board)) { const m = modelOf(level, id), g = goods.get(m); goods.set(m, { id: g?.id ?? copyOf(level, m, board, p.seat) ?? id, n: (g?.n ?? 0) + 1 }) }
  const heldModel = p.held ? modelOf(level, p.held.id) : null
  return (
    <>
      <div className="studioStage" ref={box} data-bare={bare || undefined}>
        {p.children}
        {flat ? (
          <div className="flat">
            {bays.map((list, k) => (
              <div key={k} data-bay={k} className="flatBay">
                {bays.length > 1 && <h3>Khoang {BAY_NAMES[k]} · {list.filter((x) => x !== null).length}/{list.length}</h3>}
                {list.map((item, j) => {
                  const i = k * CAP + j, model = item === null ? null : modelOf(level, item)
                  return (
                    <button key={i} data-i={i} data-item={item ?? undefined} data-wait={p.wait?.includes(i) || undefined} data-hint={p.hint === i || undefined} aria-label={'Ô ' + (i + 1)} title={model ? COSMETIC.get(model)?.name : undefined} aria-pressed={p.held?.from === i}
                      onPointerDown={(e) => { if (e.button || item === null || p.locked) return; follow(e, { id: item, from: i }, null, () => {}) }} onClick={() => { if (dragged.current) dragged.current = false; else tapCell(i) }}>
                      {model && <Thumb model={model} size={0.55} />}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        ) : (
          <canvas ref={canvas} aria-label="Tủ mỹ phẩm 3D và mèo Mochi" onPointerDown={down}
            onPointerMove={(e) => { const w = e.currentTarget.clientWidth; room.current?.look(Math.round((e.nativeEvent.offsetX / w - 0.5) * 6) / 3) }} />
        )}
        <div className="viewTools">
          <button aria-label="Khung nhìn" aria-expanded={tools} onClick={() => showTools(!tools)}>{tools ? '×' : '⤢'}</button>
          {tools && <>
            {!flat && <>
              <button aria-label="Phóng to" onClick={() => room.current?.zoomBy(1.35)}>+</button>
              <button aria-label="Thu nhỏ" onClick={() => room.current?.zoomBy(1 / 1.35)}>−</button>
              <button onClick={() => room.current?.fit()}>Vừa khung</button>
              {bays.length > 1 && <button aria-pressed={view.all} onClick={() => room.current?.overview()}>Toàn cảnh</button>}
              <button aria-label="Xoay trái" onClick={() => turn(Math.max(-0.42, angle - 0.21))}>⟲</button>
              <button aria-label="Xoay phải" onClick={() => turn(Math.min(0.42, angle + 0.21))}>⟳</button>
            </>}
            <button aria-pressed={bare} onClick={() => setBare(!bare)}>{bare ? 'Thu lại' : 'Toàn màn hình tủ'}</button>
            <button onClick={() => { showTools(false); p.onFlat(!flat) }}>{flat ? 'Xem 3D' : 'Lưới'}</button>
          </>}
        </div>
      </div>
      {bays.length > 1 && (
        <nav className="bays" aria-label="Các khoang">
          {bays.map((list, k) => { const n = list.filter((x) => x !== null).length; return <button key={k} aria-label={`Khoang ${BAY_NAMES[k]}, đã xếp ${n} trên ${list.length}`} aria-pressed={view.bay === k && !view.all} onClick={() => goBay(k)}><b>{BAY_NAMES[k]}</b><small>{n}/{list.length}</small></button> })}
        </nav>
      )}
      {p.line}
      {p.foot ?? (
        <footer ref={basket} data-size={size} data-drop={carried ? true : undefined}>
          <div className="grip">
            <button aria-label={size === 'mo' ? 'Thu giỏ về cỡ thường' : 'Mở rộng giỏ'} className="up" onClick={() => setSize(size === 'mo' ? 'vua' : 'mo')}>{size === 'mo' ? 'Thu' : 'Mở'}</button>
            <button aria-label={size === 'thu' ? 'Hiện giỏ' : 'Thu giỏ'} className="fold" onClick={() => setSize(size === 'thu' ? 'vua' : 'thu')}>{size === 'thu' ? 'Giỏ' : '»'}</button>
          </div>
          <div className="goods3" onClick={(e) => { if (e.target === e.currentTarget && p.held?.from != null && send(p.held, 'bag')) p.onHeld(null) }}>
            {[...goods].map(([m, g]) => (
              <button key={m} data-model={m} aria-label={COSMETIC.get(m)!.name} aria-pressed={p.held?.from === null && m === heldModel} data-gone={(fromBag && carried === m && g.n < 2) || undefined}
                onPointerDown={(e) => { if (!e.isPrimary || e.button || p.locked) return; follow(e, { id: g.id, from: null }, getComputedStyle(e.currentTarget).touchAction === 'pan-y' ? 'y' : 'x', () => {}) }}
                onClick={() => { if (dragged.current) dragged.current = false; else tapGood(g.id) }}>
                <Thumb model={m} />
                {g.n > 1 && level > 0 && <small>×{g.n}</small>}
              </button>
            ))}
            {!goods.size && (p.empty ?? <p>Giỏ đã trống. Bấm Kiểm tra khi bạn thấy ổn nhé.</p>)}
          </div>
        </footer>
      )}
      <div hidden className="floatingItem" ref={ghost}>{carried && <Thumb model={carried} size={1} />}</div>
    </>
  )
}
