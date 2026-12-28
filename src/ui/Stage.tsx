import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type PointerEvent as RPE, type ReactNode, type Ref } from 'react'
import { flushSync } from 'react-dom'
import type { Action } from '../../shared/protocol'
import { world, type Goal, type Item, type Show, type World } from '../art/world'
import { CosmeticIcon } from '../art/Cosmetic'
import { useThumbs } from '../art/thumbs'
import { COSMETIC } from '../data/cosmetics'
import type { Plan } from '../engine/plan'
import { BAY_NAMES, copyOf, modelOf, remaining, type Board } from '../engine/studio'
import { play } from './audio'
import { Scene, type Pin, type SceneApi } from './Scene'

/** Món đang cầm: from là ô trên kệ (tủ tự do luôn là 0), null nếu còn trong giỏ. */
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
  stats: () => ReturnType<World['stats']> | null
}
export type Target = Goal | 'bag'
export interface Good { id: number; model: string; name: string; n?: number; tag?: ReactNode }
interface Props {
  api?: Ref<StageApi>
  plan: Plan; items: Item[]; goods: Good[]
  /** Đổi khi nạp lại bàn, để không diễn hoạt lại từ đầu. */
  epoch: string
  held: Held | null; onHeld: (h: Held | null) => void
  modelOf: (id: number) => string; nameOf: (id: number) => string
  /** Đưa món vào chỗ mới hoặc về giỏ; trả về false nếu bị từ chối. */
  send: (h: Held, to: Target) => boolean
  /** Kiểm tra lại món đang cầm ngay trước khi thả, khi bạn khác có thể vừa lấy mất. */
  again?: (h: Held) => Held | null
  snap?: Show['snap']
  locked?: boolean; still?: boolean
  hint?: number | null; wait?: number[]
  calm: boolean; light?: boolean
  flat: boolean; onFlat: (v: boolean) => void
  /** Lưới riêng cho tủ đặt tự do. */
  grid?: ReactNode
  onReady?: () => void
  pins?: Pin[]
  children?: ReactNode; line: ReactNode; empty?: ReactNode; foot?: ReactNode; shelfTop?: ReactNode
  thumb?: (g: Good) => ReactNode
}
export const Thumb = ({ model, size = 0.77 }: { model: string; size?: number }) => {
  const pics = useThumbs(), src = pics?.get(model)
  return src ? <img className="thumb" src={src} alt="" draggable={false} style={{ width: 84 * size, height: 84 * size }} /> : COSMETIC.has(model) ? <CosmeticIcon model={model} size={size} /> : null
}
const LIFT = 46, EDGE = 400, LONG = 450

/** Tủ 3D, lưới dự phòng và giỏ, dùng chung một bộ điều khiển kéo thả. Không biết gì về luật, bản lưu hay mạng. */
export function Stage(p: Props) {
  const { flat, plan } = p
  const box = useRef<HTMLDivElement>(null), basket = useRef<HTMLElement>(null), ghost = useRef<HTMLDivElement>(null), scene = useRef<SceneApi>(null)
  const live = useRef(p), stop = useRef(() => {}), dragged = useRef(false)
  const [bay, setBay] = useState(0), [all, setAll] = useState(false), [size, setSize] = useState<'thu' | 'vua' | 'mo'>('vua'), [carried, carry] = useState<string | null>(null), [fromBag, setFromBag] = useState(false)
  live.current = p
  const canvas = () => box.current?.querySelector<HTMLCanvasElement>('.scene3 canvas') ?? null, room = () => (canvas() ? world() : null)

  const inside = (el: Element | null, x: number, y: number) => { const r = el?.getBoundingClientRect(); return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom }
  const bagAt = useCallback((model: string) => {
    const f = basket.current, r = (f?.querySelector(`[data-model="${model}"]`) ?? f)?.getBoundingClientRect(), o = f?.getBoundingClientRect()
    if (!r || !o) return { x: innerWidth / 2, y: innerHeight }
    return { x: Math.min(o.right - 20, Math.max(o.left + 20, r.x + r.width / 2)), y: Math.min(o.bottom - 20, Math.max(o.top + 20, r.y + r.height / 2)) }
  }, [])
  useEffect(() => { if (flat) live.current.onReady?.() }, [flat])
  useEffect(() => () => stop.current(), [])
  // Khoang đang xem do máy quay quyết định; đọc lại mỗi khi máy quay báo đổi.
  useEffect(() => { if (flat || plan.lines.length < 2) return; const t = setInterval(() => { const w = room()?.info(); if (w) { setBay(w.bay); setAll(w.all) } }, 200); return () => clearInterval(t) }, [flat, plan])

  const locate = useCallback((i: number) => {
    const r = room()
    if (r) return r.locate(i)
    const b = box.current, c = b?.querySelector(`[data-i="${i}"]`)
    if (!b || !c) return null
    const o = b.getBoundingClientRect(), q = c.getBoundingClientRect()
    return { x: q.x - o.x + q.width / 2, y: q.y - o.y + q.height / 2 }
  }, [])
  const goBay = useCallback((b: number) => { setBay(b); setAll(false); const r = room(); if (r) r.bay(b); else box.current?.querySelector(`[data-bay="${b}"]`)?.scrollIntoView({ block: 'start' }) }, [])
  useImperativeHandle(p.api, () => ({ locate, bay: goBay, stats: () => room()?.stats() ?? null }), [locate, goBay])

  const at = useMemo(() => new Map(p.items.map((x) => [x.cell, x])), [p.items])
  function tapItem(id: number) {
    const { held, items, locked, onHeld, send } = live.current, x = items.find((q) => q.id === id)
    if (locked || !x) return
    if (held && held.id === id) { onHeld(null); play('tap'); return }
    if (held && !plan.loose) { if (send(held, x.cell)) onHeld(null); return }
    onHeld({ id, from: x.cell }); play('lift')
  }
  function tapPlace(to: Goal) {
    const { held, locked, onHeld, send } = live.current
    if (!locked && held && to !== held.from && send(held, to)) onHeld(null)
  }
  function tapGood(g: Good) {
    const { held, locked, onHeld } = live.current
    if (locked) return
    const same = held?.from === null && live.current.modelOf(held.id) === g.model
    onHeld(same ? null : { id: g.id, from: null }); play('lift')
  }
  const flatCell = (x: number, y: number) => { const e = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-i]'); return e && box.current?.contains(e) ? Number(e.dataset.i) : null }

  /** Nghe trên window vì nút trong giỏ có thể biến mất giữa chừng khi bạn khác lấy mất món. */
  function follow(e: RPE, h: Held, scroll: 'x' | 'y' | null, tap: () => void) {
    stop.current(); dragged.current = false
    const id = e.pointerId, x0 = e.clientX, y0 = e.clientY, mouse = e.pointerType === 'mouse', lift = mouse ? 0 : LIFT, model = live.current.modelOf(h.id)
    let on = false, look = false, edge = 0, side = 0, over: Element | null = null, lx = x0, ly = y0
    // Giữ yên một lúc là để soi món đó, không phải để kéo.
    const long = window.setTimeout(() => { if (on || !room()) return; look = dragged.current = true; room()!.press(null); live.current.onHeld(null); scene.current?.inspect(h.id, model, live.current.nameOf(h.id), { x: x0, y: y0 }, () => bagAt(model)) }, LONG)
    const mark = (el: Element | null) => { if (el === over) return; over?.removeAttribute('data-over'); el?.setAttribute('data-over', ''); over = el }
    const move = (m: PointerEvent) => {
      if (m.pointerId !== id) return
      const x = m.clientX, y = m.clientY
      if (look) { room()?.spin(x - lx, y - ly); lx = x; ly = y; return }
      if (!on) {
        const dx = Math.abs(x - x0), dy = Math.abs(y - y0)
        // Trong giỏ, vuốt dọc theo chiều cuộn là để cuộn giỏ.
        if (Math.max(dx, dy) >= 8) clearTimeout(long)
        if ((mouse || !scroll ? Math.max(dx, dy) : scroll === 'x' ? dy : dx) < 8) return
        if (live.current.locked) return
        on = dragged.current = true
        live.current.onHeld(null); carry(model); setFromBag(h.from === null); play('lift')
        const r = room()
        r?.grab(h.id, model, x, y, lift)
        ghost.current?.style.setProperty('--s', `${Math.min(132, Math.max(64, 1.35 * (r?.scale() ?? 60)))}px`)
      }
      const r = room(), c = canvas(), out = !c || !inside(c, x, y - lift)
      r?.drag(x, y, out)
      if (!c) { const i = flatCell(x, y - lift); mark(i === null ? null : box.current!.querySelector(`[data-i="${i}"]`)) }
      if (ghost.current) { ghost.current.hidden = !out; ghost.current.style.transform = `translate3d(${x}px,${y - lift}px,0)` }
      // Giữ món sát mép để sang khoang bên cạnh.
      const q = c?.getBoundingClientRect(), near = q && !out && plan.lines.length > 1 && !r!.info().all ? (x < q.left + 30 ? -1 : x > q.right - 30 ? 1 : 0) : 0
      if (near !== side) {
        side = near; clearTimeout(edge)
        // Khoang đầu sau 400 ms; giữ tiếp thì các khoang sau chậm hơn để kịp thả.
        const go = () => { if (room()?.next(near)) { play('tap'); edge = window.setTimeout(go, 950) } }
        if (near) edge = window.setTimeout(go, EDGE)
      }
    }
    let ended = false
    const end = (drop: PointerEvent | null) => {
      if (ended) return
      ended = true
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel)
      removeEventListener('resize', lost); removeEventListener('blur', lost); removeEventListener('keydown', key); removeEventListener('pointerdown', second, true)
      clearTimeout(edge); clearTimeout(long); stop.current = () => {}
      if (look) return
      const r = room(), to: Goal | null = !on || !drop ? null : r ? r.aimed() : flatCell(drop.clientX, drop.clientY - lift)
      mark(null)
      if (ghost.current) ghost.current.hidden = true
      if (!on) { if (drop) flushSync(tap); r?.press(null); return }
      carry(null)
      let ok = false
      const v = live.current, h2 = v.again ? v.again(h) : h
      // Áp dụng ngay để món trượt tiếp từ đúng điểm thả.
      if (h2 && drop && !v.locked) flushSync(() => { ok = to !== null ? to !== h2.from && v.send(h2, to) : inside(basket.current, drop.clientX, drop.clientY) && h2.from !== null && v.send(h2, 'bag') })
      room()?.release(bagAt(model))
      if (!ok) play('back')
    }
    const up = (m: PointerEvent) => { if (m.pointerId === id) end(m) }, cancel = (m: PointerEvent) => { if (m.pointerId === id) end(null) }
    // Ngón thứ hai, xoay máy, chuyển ứng dụng hoặc bấm Esc giữa lúc kéo thì trả món về chỗ cũ.
    const lost = () => end(null), second = (m: PointerEvent) => { if (m.pointerId !== id) end(null) }, key = (k: KeyboardEvent) => { if (k.key === 'Escape') end(null) }
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel)
    addEventListener('resize', lost); addEventListener('blur', lost); addEventListener('keydown', key); addEventListener('pointerdown', second, true)
    stop.current = lost
  }

  let start = 0
  const bays = plan.lines.map((l) => { const n = l.reduce((a, b) => a + b, 0), from = start; start += n; return { from, n, lines: l, full: p.items.filter((x) => x.cell >= from && x.cell < from + n).length } })
  const heldModel = p.held ? p.modelOf(p.held.id) : null
  const flatButton = <button onClick={() => p.onFlat(!flat)}>{flat ? 'Xem 3D' : 'Lưới'}</button>
  return (
    <>
      <div className="studioStage" ref={box}>
        {flat ? <>
          {p.children}
          {p.grid ?? <div className="flat">
            {bays.map((b, k) => {
              let i = b.from
              return (
                <div key={k} data-bay={k} className="flatBay">
                  {bays.length > 1 && <h3>Khoang {BAY_NAMES[k]} · {b.full}/{b.n}</h3>}
                  {b.lines.map((n, t) => (
                    <div key={t} className="flatRow" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
                      {p.plan.labels?.filter((l) => l.tier === t).map((l) => <h4 key={l.from} style={{ gridColumn: `${l.from + 1} / ${l.to + 2}` }}>{l.text}</h4>)}
                      {Array.from({ length: n }, () => i++).map((c) => {
                        const x = at.get(c)
                        return (
                          <button key={c} data-i={c} data-item={x?.id} data-wait={p.wait?.includes(c) || undefined} data-hint={p.hint === c || undefined} aria-label={'Ô ' + (c + 1)} title={x ? p.nameOf(x.id) : undefined} aria-pressed={!!x && p.held?.id === x.id}
                            onPointerDown={(e) => { if (e.button || !x || p.locked) return; follow(e, { id: x.id, from: c }, null, () => {}) }} onClick={() => { if (dragged.current) dragged.current = false; else if (x) tapItem(x.id); else tapPlace(c) }}>
                            {x && <Thumb model={x.model} size={0.55} />}
                          </button>
                        )
                      })}
                    </div>
                  ))}
                </div>
              )
            })}
          </div>}
          <div className="viewTools">{flatButton}</div>
        </> : (
          <Scene api={scene} base="tu" label="Tủ mỹ phẩm 3D và mèo Mochi. Phím mũi tên để xoay, cộng và trừ để phóng, số 0 để vừa khung." calm={p.calm} pins={p.pins} tools={flatButton}
            show={{ plan, items: p.items, epoch: p.epoch, held: p.held?.from != null ? p.held.id : null, hint: p.hint ?? null, wait: p.wait ?? [], light: !!p.light, still: !!p.still, bagAt, snap: p.snap }}
            onReady={p.onReady} onFail={() => p.onFlat(true)} onCancel={() => stop.current()}
            onItem={(e, id) => { const x = live.current.items.find((q) => q.id === id); if (!x) return false; if (!p.locked) world().press(id); follow(e, { id, from: x.cell }, null, () => tapItem(id)); return true }}
            onTap={(h) => { if (h?.t === 'cell') tapPlace(h.i); else if (h?.t === 'tu') tapPlace({ x: h.x, y: h.y, back: false }) }}>
            {p.children}
          </Scene>
        )}
      </div>
      {bays.length > 1 && (
        <nav className="bays" aria-label="Các khoang">
          {bays.map((b, k) => <button key={k} aria-label={`Khoang ${BAY_NAMES[k]}, đã xếp ${b.full} trên ${b.n}`} aria-pressed={bay === k && !all} onClick={() => goBay(k)}><b>{BAY_NAMES[k]}</b><small>{b.full}/{b.n}</small></button>)}
        </nav>
      )}
      {p.line}
      {p.foot ?? (
        <footer ref={basket} data-size={size} data-drop={carried ? true : undefined} aria-label="Giỏ đồ">
          <div className="grip">
            <button aria-label={size === 'mo' ? 'Thu giỏ về cỡ thường' : 'Mở rộng giỏ'} className="up" onClick={() => setSize(size === 'mo' ? 'vua' : 'mo')}>{size === 'mo' ? 'Thu' : 'Mở'}</button>
            <button aria-label={size === 'thu' ? 'Hiện giỏ' : 'Thu giỏ'} className="fold" onClick={() => setSize(size === 'thu' ? 'vua' : 'thu')}>{size === 'thu' ? 'Giỏ' : '»'}</button>
          </div>
          <div className="bagbody">
            {p.shelfTop}
            <div className="goods3" onClick={(e) => { if (e.target === e.currentTarget && p.held?.from != null && p.send(p.held, 'bag')) p.onHeld(null) }}>
              {p.goods.map((g) => (
                <button key={g.model} data-model={g.model} aria-label={g.name} aria-pressed={p.held?.from === null && g.model === heldModel} data-gone={(fromBag && carried === g.model && g.n === 1) || undefined}
                  onPointerDown={(e) => { if (!e.isPrimary || e.button || p.locked) return; follow(e, { id: g.id, from: null }, getComputedStyle(e.currentTarget).touchAction === 'pan-y' ? 'y' : 'x', () => {}) }}
                  onContextMenu={(e) => e.preventDefault()} onClick={() => { if (dragged.current) dragged.current = false; else tapGood(g) }}>
                  <Thumb model={g.model} />
                  {(g.n ?? 0) > 1 && <small>×{g.n}</small>}{g.tag}
                </button>
              ))}
              {!p.goods.length && (p.empty ?? <p>Giỏ đã trống. Bấm Kiểm tra khi bạn thấy ổn nhé.</p>)}
            </div>
          </div>
        </footer>
      )}
      <div hidden className="floatingItem" ref={ghost}>{carried && <Thumb model={carried} size={1} />}</div>
    </>
  )
}

/** Nối bàn Studio (mã bản sao theo ô) với sân khấu chung. Dùng cho chơi một mình lẫn chơi mạng. */
export function useBoard(level: number, board: Board, onAct: (a: Action) => boolean, seat = 0) {
  const items = useMemo(() => board.flatMap((id, cell): Item[] => (id === null ? [] : [{ id, model: modelOf(level, id), cell }])), [level, board])
  const goods = useMemo(() => {
    const list = new Map<string, Good>()
    for (const id of remaining(level, board)) { const model = modelOf(level, id), g = list.get(model); if (g) g.n!++; else list.set(model, { id: copyOf(level, model, board, seat) ?? id, model, name: COSMETIC.get(model)!.name, n: 1 }) }
    // Tự do không giới hạn bản sao nên không ghi số lượng.
    return [...list.values()].map((g) => (level ? g : { ...g, n: undefined }))
  }, [level, board, seat])
  return {
    items, goods, modelOf: (id: number) => modelOf(level, id), nameOf: (id: number) => COSMETIC.get(modelOf(level, id))!.name,
    again: (h: Held) => stillHeld(h, level, board, seat),
    send(h: Held, to: Target): boolean {
      if (to === 'bag') return h.from !== null && onAct({ kind: 'store', item: h.id, from: h.from })
      if (typeof to !== 'number' || to === h.from) return false
      const other = board[to]
      return onAct(h.from === null ? { kind: 'place', item: h.id, to, other } : { kind: 'move', item: h.id, from: h.from, to, other })
    },
  }
}
