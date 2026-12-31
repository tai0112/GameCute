import { memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPE, type ReactNode, type Ref } from 'react'
import { flushSync } from 'react-dom'
import type { Action } from '../../shared/protocol'
import { world } from '../art/lazy'
import type { Goal, Item, Show, World } from '../art/world'
import { useThumbs } from '../art/thumbs'
import { COSMETIC } from '../data/cosmetics'
import type { Plan } from '../engine/plan'
import { BAY_NAMES, copyOf, modelOf, remaining, type Board } from '../engine/studio'
import { play } from './audio'
import { Basket, type Browse } from './Basket'
import { Plane, type Board as Flat } from './Plane'
import { Scene, type Pin, type SceneApi } from './Scene'
import { GridTool, Layered, useLayers } from './Views'
import { draftItem } from '../art/draft'
import { shapeOf } from '../art/models'
import { failed, useView } from './view'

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
  /** Khoang mà bảng mẫu đang nói tới. */
  at: () => number
  stats: () => ReturnType<World['stats']> | null
  /** Mừng hoàn thành, và phản ứng nhỏ của Mochi. */
  party: () => void; cheer: () => void
}
export type Target = Goal | 'bag'
/** Những gì bảng mẫu cần biết để bám theo tủ. */
export interface SampleView { bays: { from: number; n: number; lines: number[]; full: number }[]; bay: number; all: boolean; tier: number; go: (bay: number) => void; /** Đưa một tầng của khoang đang xem vào khung. */ see: (tier: number) => void }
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
  /** Lưới riêng cho tủ đặt tự do. */
  grid?: ReactNode
  onReady?: () => void
  pins?: Pin[]
  children?: ReactNode; line: ReactNode; empty?: ReactNode; foot?: ReactNode; shelfTop?: ReactNode
  /** Khoang đã kiểm tra đúng trọn vẹn. */
  ok?: number[]
  /** Bảng mẫu ghim cạnh tủ. */
  sample?: (v: SampleView) => ReactNode
}
export const Thumb = ({ model, size = 0.77 }: { model: string; size?: number }) => {
  const pics = useThumbs(), src = pics?.get(model)
  return src ? <img className="thumb" src={src} alt="" draggable={false} style={{ width: 84 * size, height: 84 * size }} /> : <DraftIcon model={model} size={84 * size} />
}
/** Hình vẽ 2D của một món, cùng khung với ảnh chụp mô hình. */
export const DraftIcon = memo(({ model, size }: { model: string; size: number }) => {
  if (!COSMETIC.has(model) && !model.startsWith('st:')) return null
  const s = shapeOf(model), k = Math.max(s.h, s.w) * 1.12
  return <svg className="thumb" viewBox={`${-k / 2} ${-(s.h + k) / 2} ${k} ${k}`} style={{ width: size, height: size }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: draftItem(model) }} />
})
/** Món nổi trên ngón tay bao nhiêu, giữ mép bao lâu thì sang khoang, và đi bao xa thì coi là kéo. */
const LIFT = 46, EDGE = 400, START = 7

const NONE: number[] = []
/** Tủ 3D hoặc 2D, lưới trợ năng và giỏ, dùng chung một bộ điều khiển kéo thả. Không biết gì về luật, bản lưu hay mạng. */
export function Stage(p: Props) {
  const { plan } = p, { pic } = useView(), l = useLayers(p.calm, true), flat = l.top === 'luoi', topRef = useRef(l.top), plane = useRef<Flat>(null), begun = useRef(false), solid = useRef<{ bay: number; all: boolean } | null>(null)
  topRef.current = l.top
  const box = useRef<HTMLDivElement>(null), basket = useRef<HTMLElement>(null), ghost = useRef<HTMLDivElement>(null), landing = useRef<HTMLDivElement>(null), scene = useRef<SceneApi>(null)
  const live = useRef(p), stop = useRef(() => {}), dragged = useRef(false)
  const [bay, setBay] = useState(0), [all, setAll] = useState(false), [focus, setFocus] = useState({ bay: 0, tier: 0 }), [note, setNote] = useState(''), [carried, carry] = useState<string | null>(null), [fromBag, setFromBag] = useState(false), [solo, setSolo] = useState(false)
  const [flying, setFlying] = useState<{ model: string; from: { x: number; y: number }; to: { x: number; y: number } } | null>(null)
  useLayoutEffect(() => {
    if (!flying || !landing.current) return
    const el = landing.current, { from, to } = flying
    const mx = (from.x + to.x) / 2, my = Math.min(from.y, to.y) - 34
    const anim = el.animate([
      { transform: `translate3d(${from.x}px,${from.y}px,0) scale(1)`, opacity: 1 },
      { transform: `translate3d(${mx}px,${my}px,0) scale(0.84)`, opacity: 0.96, offset: 0.45 },
      { transform: `translate3d(${to.x}px,${to.y}px,0) scale(0.42)`, opacity: 0.12 },
    ], { duration: 240, easing: 'cubic-bezier(.22,.82,.26,1)', fill: 'forwards' })
    const done = () => setFlying((cur) => (cur === flying ? null : cur))
    anim.onfinish = anim.oncancel = done
    const card = basket.current?.querySelector<HTMLElement>(`[data-model="${flying.model}"]`)
    card?.animate([{ transform: 'scale(0.88)' }, { transform: 'scale(1.07)', offset: 0.65 }, { transform: 'scale(1)' }], { duration: 260, delay: 110, easing: 'ease-out' })
    return () => anim.cancel()
  }, [flying])
  live.current = p
  // Mẫu theo khoang vừa xem hoặc vừa chạm; đang cầm món trên tay thì đứng yên để không nhảy dòng.
  const lastBay = useRef(0)
  useEffect(() => { if (carried || all || lastBay.current === bay) return; lastBay.current = bay; setFocus((f) => (f.bay === bay ? f : { bay, tier: 0 })) }, [bay, all, carried])
  useEffect(() => { lastBay.current = 0; setFocus({ bay: 0, tier: 0 }) }, [p.epoch])
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(''), 1800); return () => clearTimeout(t) }, [note])
  /** Gửi lệnh rồi cho bảng mẫu theo tầng vừa thao tác. */
  const send = (h: Held, to: Target) => {
    const ok = live.current.send(h, to)
    if (ok && typeof to === 'number') { let i = to; plan.lines.some((l, b) => l.some((n, t) => { if (i < n) { setFocus({ bay: b, tier: t }); return true } i -= n; return false })) }
    return ok
  }
  // Bộ kéo thả nói chuyện với cảnh đang ở trên cùng: 3D, tranh 2D, hoặc không có gì khi xem lưới.
  const canvas = (): Element | null => (topRef.current === '3d' ? box.current?.querySelector('.scene3 canvas') ?? null : topRef.current === '2d' ? plane.current?.el() ?? null : null), room = () => (!canvas() ? null : topRef.current === '3d' ? world() : plane.current)

  const inside = (el: Element | null, x: number, y: number) => { const r = el?.getBoundingClientRect(); return !!r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom }
  const bagAt = useCallback((model: string) => {
    const f = basket.current, r = (f?.querySelector(`[data-model="${model}"]`) ?? f)?.getBoundingClientRect(), o = f?.getBoundingClientRect()
    if (!r || !o) return { x: innerWidth / 2, y: innerHeight }
    return { x: Math.min(o.right - 20, Math.max(o.left + 20, r.x + r.width / 2)), y: Math.min(o.bottom - 20, Math.max(o.top + 20, r.y + r.height / 2)) }
  }, [])
  // Đổi chế độ giữa lúc kéo: trả món về chỗ cũ trước, không gửi lệnh nào. Món đã chạm chọn thì vẫn giữ.
  useLayoutEffect(() => { stop.current(); setSolo(false) }, [pic, l.top])
  useEffect(() => { if (l.top !== '3d') { begun.current = true; live.current.onReady?.() } }, [l.top])
  useEffect(() => () => stop.current(), [])
  const onView = useCallback((v: { bay: number; all: boolean }) => { setBay(v.bay); setAll(v.all) }, [])

  const locate = useCallback((i: number) => {
    const r = room()
    if (r) return r.locate(i)
    const b = box.current, c = b?.querySelector(`[data-i="${i}"]`)
    if (!b || !c) return null
    const o = b.getBoundingClientRect(), q = c.getBoundingClientRect()
    return { x: q.x - o.x + q.width / 2, y: q.y - o.y + q.height / 2 }
  }, [])
  const goBay = useCallback((b: number) => { setBay(b); setAll(false); const r = room(); if (r) r.bay(b); else box.current?.querySelector(`[data-bay="${b}"]`)?.scrollIntoView({ block: 'start' }) }, [])
  // Khoang mà 3D đang xem lúc rời đi, để biết ở 2D có đổi khoang hay không.
  useEffect(() => { if (l.top === '3d') solid.current = { bay, all } }, [l.top, bay, all])
  useImperativeHandle(p.api, () => ({ locate, bay: goBay, at: () => focus.bay, stats: () => (topRef.current === '3d' && canvas() ? world().stats() : null), party: () => room()?.party(), cheer: () => { if (topRef.current === '3d' && canvas()) world().cheer() } }), [locate, goBay, focus.bay])

  const at = useMemo(() => new Map(p.items.map((x) => [x.cell, x])), [p.items])
  function tapItem(id: number) {
    const { held, items, locked, onHeld } = live.current, x = items.find((q) => q.id === id)
    if (locked || !x) return
    if (held && held.id === id) { onHeld(null); play('tap'); return }
    if (held && !plan.loose) { if (send(held, x.cell)) onHeld(null); return }
    onHeld({ id, from: x.cell }); play('lift')
  }
  function tapPlace(to: Goal) {
    const { held, locked, onHeld } = live.current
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
  function follow(e: RPE, h: Held, tap: () => void, browse?: Browse) {
    stop.current(); dragged.current = false
    const id = e.pointerId, x0 = e.clientX, y0 = e.clientY, mouse = e.pointerType === 'mouse', lift = mouse ? 0 : LIFT, model = live.current.modelOf(h.id)
    let paging = false, on = false, edge = 0, side = 0, over: Element | null = null
    const mark = (el: Element | null) => { if (el === over) return; over?.removeAttribute('data-over'); el?.setAttribute('data-over', ''); over = el }
    const bounds = browse ? basket.current?.getBoundingClientRect() : null
    const horizontalInBasket = (x: number, y: number) =>
      !!browse && !!bounds && y >= bounds.top - 12 && y <= bounds.bottom + 12 && x >= bounds.left && x <= bounds.right && Math.abs(x - x0) > Math.abs(y - y0) * 1.15
    const move = (m: PointerEvent) => {
      if (m.pointerId !== id) return
      const x = m.clientX, y = m.clientY
      if (!on) {
        // Khi đã khóa hướng vuốt ngang trong giỏ thì giữ nguyên cho tới khi nhấc tay để lướt mượt.
        if (paging) { browse?.slide(x - x0); return }
        if (Math.hypot(x - x0, y - y0) < START) return
        if (live.current.locked) return
        if (horizontalInBasket(x, y)) {
          paging = true
          try { basket.current?.setPointerCapture(id) } catch { /* Con trỏ vừa nhấc. */ }
          browse?.slide(x - x0)
          return
        }
        on = dragged.current = true
        // Nút trong giỏ có thể đổi giữa chừng; giao con trỏ cho cả giỏ để không mất dấu ngón tay.
        if (h.from === null) try { basket.current?.setPointerCapture(id) } catch { /* Con trỏ vừa nhấc. */ }
        setNote(''); live.current.onHeld(null); carry(model); setFromBag(h.from === null); play('lift')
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
      removeEventListener('resize', lost); removeEventListener('blur', lost); removeEventListener('keydown', key); removeEventListener('pointerdown', second, true); document.removeEventListener('visibilitychange', lost)
      clearTimeout(edge); stop.current = () => {}
      // Tính đích theo đúng điểm nhấc tay, không theo lần di chuyển trước đó.
      if (drop && (on || paging)) move(drop); clearTimeout(edge)
      const r = room(), to: Goal | null = !on || !drop ? null : r ? r.aimed() : flatCell(drop.clientX, drop.clientY - lift)
      mark(null)
      if (ghost.current) ghost.current.hidden = true
      if (!on) {
        if (drop && paging) {
          const dx = drop.clientX - x0
          browse?.release(dx, drop.timeStamp - e.timeStamp)
        } else if (paging) browse?.cancel()
        else if (drop && Math.hypot(drop.clientX - x0, drop.clientY - y0) < START) flushSync(tap)
        r?.press(null)
        return
      }
      carry(null)
      let ok = false
      const v = live.current, h2 = v.again ? v.again(h) : h
      // Áp dụng ngay để món trượt tiếp từ đúng điểm thả.
      if (h2 && drop && !v.locked) flushSync(() => { ok = to !== null ? to !== h2.from && send(h2, to) : inside(basket.current, drop.clientX, drop.clientY) && h2.from !== null && v.send(h2, 'bag') })
      const bagTarget = bagAt(model)
      room()?.release(bagTarget)
      if (ok) {
        if (to === null && drop && !v.calm) setFlying({ model, from: { x: drop.clientX, y: drop.clientY - lift }, to: bagTarget })
        return
      }
      play('back')
      const c = canvas()
      // Thả trong khung tủ mà không trúng ô thì nói ngắn vì sao món quay về.
      if (h2 && drop && to === null && r && c && inside(c, drop.clientX, drop.clientY - lift)) setNote(r.info().back ? (topRef.current === '3d' ? 'Xoay về mặt trước rồi thả nhé.' : 'Lật về mặt trước rồi thả nhé.') : 'Thả món lên một chỗ trên kệ nhé.')
    }
    const up = (m: PointerEvent) => { if (m.pointerId === id) end(m) }, cancel = (m: PointerEvent) => { if (m.pointerId === id) end(null) }
    // Ngón thứ hai, xoay máy, chuyển ứng dụng hoặc bấm Esc giữa lúc kéo thì trả món về chỗ cũ.
    const lost = () => end(null), second = (m: PointerEvent) => { if (m.pointerId !== id) end(null) }, key = (k: KeyboardEvent) => { if (k.key === 'Escape') end(null) }
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel)
    addEventListener('resize', lost); addEventListener('blur', lost); addEventListener('keydown', key); addEventListener('pointerdown', second, true); document.addEventListener('visibilitychange', lost)
    stop.current = lost
  }

  let start = 0
  const bays = plan.lines.map((l) => { const n = l.reduce((a, b) => a + b, 0), from = start; start += n; return { from, n, lines: l, full: p.items.filter((x) => x.cell >= from && x.cell < from + n).length } })
  // Khoang kế tiếp chưa xong: ưu tiên khoang còn ô trống, đi vòng từ khoang đang xem.
  const ahead = bays.map((_, k) => (bay + 1 + k) % bays.length).filter((k) => !p.ok?.includes(k)), todo = ahead.find((k) => k !== bay && bays[k].full < bays[k].n) ?? ahead.find((k) => k !== bay)
  const heldModel = p.held ? p.modelOf(p.held.id) : null
  const down = (e: RPE, id: number) => { const x = live.current.items.find((q) => q.id === id); if (!x) return false; if (!p.locked) room()?.press(id); follow(e, { id, from: x.cell }, () => tapItem(id)); return true }
  return (
    <>
      {p.sample?.({ bays, bay: Math.min(focus.bay, bays.length - 1), all: all && !flat, tier: focus.tier, go: (b) => { setFocus({ bay: b, tier: 0 }); goBay(b) }, see: (t) => room()?.tier(t) })}
      <div className="studioStage" ref={box} data-carry={carried ? true : undefined}>
        <Layered l={l} draw={(pic) => pic === 'luoi' ? <>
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
                            onPointerDown={(e) => { if (e.button || !x || p.locked) return; follow(e, { id: x.id, from: c }, () => tapItem(x.id)) }} onClick={(e) => { if (x) { if (!e.detail) tapItem(x.id) } else if (dragged.current) dragged.current = false; else tapPlace(c) }}>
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
          <div className="viewTools"><GridTool /></div>
        </> : pic === '2d' ? (
          <Plane api={plane} plan={plan} items={p.items} epoch={p.epoch} held={p.held?.from != null ? p.held.id : null} hint={p.hint ?? null} wait={p.wait ?? NONE} calm={p.calm} still={p.still} at={{ bay, all }} open={!begun.current} bagAt={bagAt} snap={p.snap}
            onItem={down} onCancel={() => stop.current()} onView={onView} onSolo={setSolo} tools={<GridTool />}
            onTap={(h) => { if (h?.t === 'cell') tapPlace(h.i); else if (h?.t === 'tu') tapPlace({ x: h.x, y: h.y, back: h.back }) }} />
        ) : (
          <Scene api={scene} base="tu" label="Tủ mỹ phẩm 3D và mèo Mochi. Phím mũi tên để xoay, cộng và trừ để phóng, số 0 để vừa khung." calm={p.calm} pins={p.pins} tools={<GridTool />} onSolo={setSolo} onView={onView}
            // Chỉ đưa máy quay sang khoang khác khi người chơi đã đổi khoang lúc ở 2D.
            resume={!begun.current ? undefined : solid.current && solid.current.bay === bay && solid.current.all === all ? null : { bay, all }}
            show={{ plan, items: p.items, epoch: p.epoch, held: p.held?.from != null ? p.held.id : null, hint: p.hint ?? null, wait: p.wait ?? NONE, light: !!p.light, still: !!p.still, bagAt, snap: p.snap }}
            onReady={() => { begun.current = true; l.ready(); live.current.onReady?.() }} onFail={failed} onCancel={() => stop.current()} onItem={down}
            onTap={(h) => { if (h?.t === 'cell') tapPlace(h.i); else if (h?.t === 'tu') tapPlace({ x: h.x, y: h.y, back: false }) }} />
        )} />
        {!solo && p.children}
        {note && <p className="dropNote" role="status">{note}</p>}
      </div>
      {bays.length > 1 && (
        <nav className="bays" aria-label="Các khoang">
          {bays.map((b, k) => <button key={k} aria-label={`Khoang ${BAY_NAMES[k]}, đã xếp ${b.full} trên ${b.n}`} aria-pressed={bay === k && !all} onClick={() => goBay(k)}><b>{BAY_NAMES[k]}</b><small>{p.ok?.includes(k) ? '✓ xong' : `${b.full}/${b.n}`}</small></button>)}
          {bays.length > 3 && !p.locked && todo !== undefined && <button className="todo" aria-label={`Tới khoang chưa xong: ${BAY_NAMES[todo]}`} onClick={() => { goBay(todo); const b = bays[todo]; let i = b.from; const t = b.lines.findIndex((n) => { const lack = Array.from({ length: n }, (_, k) => i + k).some((c) => !at.has(c)); i += n; return lack }); if (t > 0) { setFocus({ bay: todo, tier: t }); room()?.tier(t) } }}><b>Chưa xong</b><small>{BAY_NAMES[todo]} ›</small></button>}
        </nav>
      )}
      {p.line}
      {p.foot ?? (
        <Basket calm={p.calm} box={basket} goods={p.goods} heldModel={p.held?.from === null ? heldModel : null} gone={fromBag ? carried : null} drop={!!carried} locked={p.locked} fresh={p.epoch} top={p.shelfTop} empty={p.empty} thumb={(m) => <Thumb model={m} />}
          onDown={(e, g, flip) => follow(e, { id: g.id, from: null }, () => { const now = live.current.goods.find((x) => x.model === g.model); if (now) tapGood(now) }, flip)}
          // Chạm đã xử lý lúc nhấc tay: giữ lâu rồi nhả thì điện thoại không phát click. Ở đây chỉ còn bàn phím và trình đọc màn hình.
          onTap={(e, g) => { if (!e.detail) tapGood(g) }}
          onBlank={() => { if (p.held?.from != null && p.send(p.held, 'bag')) p.onHeld(null) }}
          onLook={p.held && !flat ? () => { const h = p.held!, m = p.modelOf(h.id), r = canvas()?.getBoundingClientRect(), q = room()?.spotOf(h.id), from = h.from !== null && q && r ? { x: q.x + r.x, y: q.y + r.y } : bagAt(m); p.onHeld(null); if (topRef.current === '3d') scene.current?.inspect(h.id, m, p.nameOf(h.id), from, () => bagAt(m)); else plane.current?.inspect(h.id, m, p.nameOf(h.id), () => bagAt(m)) } : undefined} />
      )}
      <div hidden className="floatingItem" ref={ghost}>{carried && <Thumb model={carried} size={1} />}</div>
      {flying && <div className="floatingItem" ref={landing}><Thumb model={flying.model} size={1} /></div>}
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
