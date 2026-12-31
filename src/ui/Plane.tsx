import { memo, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useReducer, useRef, useState, type PointerEvent as RPE, type ReactNode, type Ref } from 'react'
import { draftCase, draftItem } from '../art/draft'
import { ACCENT, blend, floorOf } from '../art/frame'
import { styleOf } from '../art/looks'
import { shapeOf } from '../art/models'
import type { Goal, Item, Spot } from '../art/world'
import { WALLS } from '../data/shelves'
import { fitShelf, paired, reach, tierY } from '../engine/fit'
import { clamp } from '../engine/orbit'
import { BAY, Frame, SHELF, TIER, type Plan } from '../engine/plan'
import { play } from './audio'
import { Cat } from '../engine/cat'
import { CatNook } from './CatNook'
import { Mochi2, type Figure } from './Mochi2'
import { ViewSwitch } from './Views'
import './plane.css'

/** Tủ vẽ 2D. Cùng tọa độ, cùng cỡ ô và cùng cách trả lời như cảnh 3D, nên bộ kéo thả không cần biết đang ở chế độ nào. */
export interface Board {
  /** Vùng nhận kéo thả. */
  el: () => Element | null
  press: (id: number | null) => void
  grab: (id: number, model: string, x: number, y: number, lift: number) => void
  drag: (x: number, y: number, out: boolean) => void
  aimed: () => Goal | null
  release: (bagAt?: { x: number; y: number }) => void
  inspect: (id: number, model: string, name: string, bagAt?: () => { x: number; y: number }) => void
  info: () => { bay: number; all: boolean; back: boolean }
  next: (dir: number) => boolean
  bay: (b: number) => void
  /** Đưa một tầng của khoang đang xem vào khung, khi tủ cao hơn khung. */
  tier: (t: number) => void
  overview: () => void
  scale: () => number
  locate: (i: number) => { x: number; y: number } | null
  spotOf: (id: number) => { x: number; y: number } | null
  party: () => void
  cheer: () => void
}
interface Props {
  api: Ref<Board>
  plan: Plan; items: Item[]; epoch: string
  held: number | null; hint: number | null; wait: number[]
  calm: boolean; still?: boolean
  /** Khoang đang xem lúc vừa chuyển từ chế độ khác sang. */
  at: { bay: number; all: boolean }
  /** Diễn cảnh mở tủ. Chỉ khi vừa vào màn, không phải lúc đổi chế độ. */
  open: boolean
  bagAt: (model: string) => { x: number; y: number }
  snap?: (id: number, model: string, to: { x: number; y: number; back: boolean }) => Spot | null
  onItem: (e: RPE, id: number) => boolean
  onTap: (h: { t: 'cell'; i: number } | { t: 'tu'; x: number; y: number; back: boolean } | null) => void
  onCancel: () => void
  onSolo?: (v: boolean) => void
  onView: (v: { bay: number; all: boolean }) => void
  tools?: ReactNode
}
interface Pose { x: number; y: number; s: number; r: number; tilt: number; squash: number; up: number }
type Move = 'still' | 'lift' | 'hold' | 'drag' | 'drop' | 'arc' | 'home' | 'bag'
interface Thing { id: number; model: string; cell: number; spot: Spot | null; now: Pose; from: Pose; to: Pose; move: Move; t0: number; ms: number; arc: number; side: number; vx: number; burst: boolean }
const Art = memo(({ model, r }: { model: string; r: number }) => <g dangerouslySetInnerHTML={{ __html: draftItem(model, r) }} />)
const Case = memo(({ plan, back }: { plan: Plan; back: boolean }) => <g dangerouslySetInnerHTML={{ __html: draftCase(plan, back) }} />)
const ease = (t: number) => 1 - (1 - t) ** 3
const rest = (s: Spot): Pose => ({ x: s.x, y: s.y, s: s.s, r: s.r, tilt: 0, squash: 0, up: 0 })
const lifted = (s: Spot): Pose => ({ ...rest(s), y: s.y + 0.16, s: s.s * 1.07, up: 1 })
/** Chỗ Mochi ngồi, theo tâm tủ. */
const MAT = { x: 1.35, drop: 0.62 }
/** Khung nhìn đã nhớ của từng tủ khi chơi 2D. */
const memo2 = new Map<string, { x: number; y: number; span: number; fitted: boolean }>()
const far = (plan: Plan, back: boolean, s: Spot) => plan.loose && s.z < -0.4 !== back

export function Plane(p: Props) {
  const host = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), stage = useRef<SVGGElement>(null), layer = useRef<SVGGElement>(null), mark = useRef<SVGRectElement>(null), foot = useRef<SVGEllipseElement>(null), party = useRef<HTMLDivElement>(null)
  const live = useRef(p); live.current = p
  const [, bump] = useReducer((n: number) => n + 1, 0), [back, setBack] = useState(false), [open, setOpen] = useState(false), [bare, setBare] = useState(false), [opening] = useState(p.open), [near, setNear] = useState(false), [look, setLook] = useState<{ id: number; model: string; name: string; back: boolean; big: number; bagAt?: () => { x: number; y: number } } | null>(null)
  const f = useMemo(() => new Frame(p.plan), [p.plan]), bottom = floorOf(f)
  const me = useRef({ W: 1, H: 1, x: 0, y: 0, span: 10, bay: p.at.bay, all: p.at.all, fitted: true, /** Tầng đang được đưa vào khung khi tủ cao hơn khung. */ tier: 0, things: new Map<number, Thing>(), epoch: '', key: '', hand: null as Thing | null, handAt: { x: 0, y: 0, lift: 0, out: false }, press: null as number | null, raf: 0, fly: null as null | { x: number; y: number; span: number; t0: number; from: { x: number; y: number; span: number } }, back: false }).current
  me.back = back

  // Mochi ngồi trên thảm trước tủ, nhìn theo món vừa đặt. Chỉ thở và chớp mắt nên vẽ thưa cho nhẹ máy.
  const cat = useRef<Cat>(null as never), fig = useRef<Figure>(null)
  if (!cat.current) { const c = new Cat({ spots: { tham: { x: MAT.x, z: 0, y: 0, lie: false } }, hub: { x: MAT.x, z: 0 }, bounds: { x0: MAT.x, x1: MAT.x, z0: 0, z1: 0 }, posts: [] }); c.put(c.world.spots.tham, 0); c.still = true; cat.current = c }
  useEffect(() => { const c = cat.current, run = () => { if (document.hidden || !fig.current) return; c.tick(0.08); c.events.length = 0; fig.current.draw(c, live.current.calm); fig.current.root()?.setAttribute('transform', `translate(0 ${(-c.y).toFixed(3)})`) }; run(); const t = setInterval(run, p.calm ? 400 : 80); return () => clearInterval(t) }, [p.calm])

  // ───── Khung nhìn
  const flip = () => (me.back ? -1 : 1), k = () => me.H / me.span
  const toPx = (x: number, y: number) => ({ x: me.W / 2 + (x * flip() - me.x) * k(), y: me.H / 2 - (y - me.y) * k() })
  const toUnit = (px: number, py: number) => ({ x: ((px - me.W / 2) / k() + me.x) * flip(), y: me.y - (py - me.H / 2) / k() })
  const local = (e: { clientX: number; clientY: number }) => { const r = svg.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  const paint = () => { stage.current?.setAttribute('transform', `translate(${(me.W / 2 - me.x * k()).toFixed(2)} ${(me.H / 2 + me.y * k()).toFixed(2)}) scale(${k().toFixed(4)})`) }
  const fit = () => { const g = fitShelf(f, bottom, me.W, me.H, me.bay, me.all); return me.back ? { ...g, x: -g.x } : g }
  const tell = () => live.current.onView({ bay: me.bay, all: me.all })
  function clampView() { const w = f.width / 2 + 0.4; me.x = clamp(me.x, -w, w); me.y = clamp(me.y, bottom - 0.5, f.top + 1.2); const t = fit().span; me.span = clamp(me.span, Math.min(t, t / 2.5), Math.max(t * 1.6, (f.width + 0.8) / (me.W / me.H))) }
  function go(to: { x: number; y: number; span: number }, snap = live.current.calm) {
    if (snap) { me.fly = null; Object.assign(me, to); paint(); return }
    me.fly = { ...to, t0: performance.now(), from: { x: me.x, y: me.y, span: me.span } }; wake()
  }
  const refit = (snap?: boolean) => { me.fitted = true; me.tier = 0; go(fit(), snap); tell() }
  const bayHere = () => { if (!me.all) { const b = clamp(f.bayAt(me.x * flip()), 0, f.bays - 1); if (b !== me.bay) { me.bay = b; tell() } } }
  const goBay = (b: number) => { me.all = false; me.bay = clamp(b, 0, f.bays - 1); if (me.fitted) refit(); else { go({ x: f.bayX(me.bay) * flip(), y: me.y, span: me.span }); tell() } }
  function pan(dx: number, dy: number) { me.fly = null; me.x -= dx / k(); me.y += dy / k(); me.fitted = false; clampView(); bayHere(); paint() }
  function zoom(by: number, px = me.W / 2, py = me.H / 2) {
    const a = { x: (px - me.W / 2) / k() + me.x, y: me.y - (py - me.H / 2) / k() }
    if (me.all) { me.all = false; tell() }
    me.fly = null; me.span /= by; clampView()
    me.x = a.x - (px - me.W / 2) / k(); me.y = a.y + (py - me.H / 2) / k(); me.fitted = false; clampView(); bayHere(); paint()
  }
  /** Buông tay sau khi vuốt ngang: trôi về khoang gần nhất để không dừng lưng chừng. */
  function settle(vx: number) {
    const g = fit()
    if (f.bays < 2 || me.all || Math.abs(me.span / g.span - 1) > 0.12) return
    const two = paired(f, me.W, me.H), at = f.bayAt((me.x - vx * 0.18 / k()) * flip())
    me.bay = clamp(two ? at - (at % 2) : at, 0, f.bays - 1)
    // Vuốt dọc để xem tầng dưới thì ở lại đó, không bị kéo về trên cùng.
    const to = fit(), [low, high] = reach(to); me.fitted = true; go({ ...to, y: clamp(me.y, low, high) }); me.tier = low < high ? Math.round(((high - clamp(me.y, low, high)) / (high - low)) * (f.rows - 1)) : 0; tell()
  }

  // ───── Món đồ
  const place = (x: Item): Spot => { if (x.at) return x.at; const c = f.slots[x.cell], s = shapeOf(x.model); return { x: c.x, y: c.y, z: 0, s: Math.min(1, (c.w * 0.98) / Math.max(s.w, 0.6)), r: 0 } }
  const fromPage = (x: number, y: number, s: number): Pose => { const r = svg.current!.getBoundingClientRect(), q = toUnit(x - r.left, y - r.top); return { x: q.x, y: q.y - 0.4, s, r: 0, tilt: 0, squash: 0, up: 0 } }
  function send(t: Thing, move: Move, to: Pose, ms: number, arc = 0, side = 0) { t.from = { ...t.now }; t.to = to; t.move = move; t.t0 = performance.now(); t.ms = ms; t.arc = arc; t.side = side; front(t); wake() }
  const spawn = (id: number, model: string, cell: number, at: Pose): Thing => { const t: Thing = { id, model, cell, spot: null, now: { ...at }, from: { ...at }, to: { ...at }, move: 'still', t0: 0, ms: 0, arc: 0, side: 0, vx: 0, burst: false }; me.things.set(id, t); return t }
  const node = (id: number) => layer.current?.querySelector<SVGGElement>(`[data-id="${id}"]`) ?? null
  /** Món đang chuyển động luôn nằm trên các món đứng yên. */
  const front = (t: Thing) => { const g = node(t.id); if (g && g !== layer.current!.lastElementChild) layer.current!.appendChild(g) }
  function show(t: Thing) {
    const g = node(t.id), n = t.now
    if (!g) return
    const way = flip(), gone = (t === me.hand && me.handAt.out) || (t.spot && t.move === 'still' && far(live.current.plan, me.back, t.spot))
    g.style.display = gone ? 'none' : ''
    g.setAttribute('transform', `translate(${(n.x * way).toFixed(3)} ${(-n.y).toFixed(3)})`)
    g.children[1].setAttribute('transform', `rotate(${((-n.tilt * 180) / Math.PI).toFixed(2)}) scale(${(n.s * (1 + n.squash * 0.6)).toFixed(4)} ${(n.s * (1 - n.squash)).toFixed(4)})`)
    g.classList.toggle('up', n.up > 0.3)
    // Bóng nằm lại trên mặt khay ngay dưới món.
    const sh = g.children[0] as SVGEllipseElement, tier = f.tierAt(n.x, n.y, 0.25), gap = tier && !(t.spot && t.spot.z > 0.5) && !me.back ? Math.max(0, n.y - f.floor(tier.tier)) : -1
    sh.style.display = gap < 0 || gap > TIER ? 'none' : ''
    if (gap >= 0) { sh.setAttribute('cy', (gap - 0.015).toFixed(3)); sh.setAttribute('rx', (shapeOf(t.model).w * n.s * (0.54 + gap * 0.12)).toFixed(3)); sh.setAttribute('opacity', (0.3 - Math.min(0.18, gap * 0.14)).toFixed(2)) }
  }
  function step(t: Thing, now: number, calm: boolean, dt: number): boolean {
    const n = t.now
    if (t.move === 'still') return false
    if (t.move === 'drag') {
      const q = toUnit(me.handAt.x, me.handAt.y - me.handAt.lift), vx = q.x - n.x
      t.vx += (vx * 16 / dt - t.vx) * (1 - Math.exp(-dt / 48)); n.x = q.x; n.y = q.y - (me.handAt.lift ? 0 : shapeOf(t.model).h * n.s * 0.5)
      n.tilt = calm ? 0 : clamp(-t.vx * 0.9 * flip(), -0.12, 0.12); n.s += (Math.min(1, 1.1 / shapeOf(t.model).w) * 1.08 - n.s) * (1 - Math.exp(-dt / 38)); n.up = 1; n.squash = 0
      return Math.abs(t.vx) > 0.002
    }
    const u = Math.min(1, (now - t.t0) / t.ms), e = ease(u), hop = calm ? 0 : Math.sin(Math.PI * u) * t.arc, mix = (i: 'x' | 'y' | 's' | 'up') => t.from[i] + (t.to[i] - t.from[i]) * e
    n.x = mix('x') + (calm ? 0 : t.side * Math.sin(Math.PI * u) * 0.35); n.y = mix('y') + hop; n.s = mix('s'); n.up = mix('up'); n.r = t.to.r; n.tilt = t.from.tilt * (1 - e) + (calm ? 0 : Math.sin(Math.PI * u) * t.side * 0.14); n.squash = 0
    if (u < 1) return true
    if (t.move === 'bag') { me.things.delete(t.id); bump(); return false }
    if (t.move === 'lift') { t.move = 'hold'; return false }
    if (t.move === 'hold') return false
    if (t.burst) { t.burst = false; if (!calm) sparkle(t.to.x, t.to.y + shapeOf(t.model).h * 0.5); cat.current.watch([t.to.x, t.to.y - bottom + 0.4, 0.4]) }
    const b = (now - t.t0 - t.ms) / 130
    if (b < 1 && !calm) { n.squash = Math.sin(Math.PI * b) * 0.1; return true }
    t.move = 'still'; t.now = rest(t.spot!)
    return false
  }
  function sparkle(x: number, y: number, n = 6, hearts = false) {
    const box = party.current, q = toPx(x, y)
    if (!box) return
    for (let i = 0; i < n; i++) {
      const el = document.createElement('i'), a = (i / n) * Math.PI * 2 + 0.4, d = hearts ? 60 + Math.random() * 130 : 34
      el.textContent = hearts && i % 2 ? '♥' : '✦'; el.style.cssText = `left:${q.x}px;top:${q.y}px;color:${['#ffb52e', '#ff6f97', '#b9a5f2'][i % 3]}`
      box.append(el)
      const run = el.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d - (hearts ? 50 : 6)}px)) scale(1.15)`, opacity: 1, offset: 0.6 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d * 1.15}px), calc(-50% + ${Math.sin(a) * d + 8}px)) scale(.4)`, opacity: 0 }], { duration: hearts ? 1300 : 480, easing: 'ease-out' })
      run.onfinish = run.oncancel = () => el.remove()
    }
  }
  /** Chỗ sẽ nằm nếu thả lúc này. */
  function target(): { spot: Spot; goal: Goal } | null {
    const h = me.hand, a = me.handAt, y = a.y - a.lift
    if (!h || a.out || a.x < 0 || y < 0 || a.x > me.W || y > me.H) return null
    const { plan, snap } = live.current
    if (plan.loose) {
      const sticker = h.model.startsWith('st:')
      if (me.back && !sticker) return null
      const goal = { x: h.now.x, y: h.now.y, back: me.back }, spot = snap?.(h.id, h.model, goal)
      return spot ? { spot, goal } : null
    }
    const i = me.back ? null : f.cellAt(h.now.x, h.now.y, 0.5)
    return i === null ? null : { goal: i, spot: place({ id: 0, model: h.model, cell: i }) }
  }
  function aimMark() {
    const o = target(), m = mark.current, e = foot.current
    if (!m || !e) return
    m.style.display = e.style.display = o ? '' : 'none'
    if (!o) return
    // Khung chỗ đặt trung tính theo cỡ món, giống nhau dù đúng hay sai mẫu.
    const s = shapeOf(me.hand!.model), w = Math.max(0.62, s.w * o.spot.s * 1.2), h = s.h * o.spot.s * 1.08
    m.setAttribute('x', String(o.spot.x * flip() - w / 2)); m.setAttribute('y', String(-o.spot.y - h)); m.setAttribute('width', String(w)); m.setAttribute('height', String(h))
    e.setAttribute('cx', String(o.spot.x * flip())); e.setAttribute('cy', String(-o.spot.y)); e.setAttribute('rx', String(w * 0.6))
  }
  const previousFrame = useRef(0)
  function tick(t: number) {
    const dt = clamp(t - previousFrame.current || 16, 5, 48), now = performance.now()
    previousFrame.current = t
    me.raf = 0
    let run = false
    if (me.fly) { const a = me.fly, u = Math.min(1, (performance.now() - a.t0) / 320), e = ease(u); me.x = a.from.x + (a.x - a.from.x) * e; me.y = a.from.y + (a.y - a.from.y) * e; me.span = a.from.span + (a.span - a.from.span) * e; paint(); if (u < 1) run = true; else me.fly = null }
    for (const x of me.things.values()) if (x.move !== 'still') { if (step(x, now, live.current.calm, dt)) run = true; show(x) }
    if (me.hand) aimMark()
    if (run) wake()
  }
  const wake = () => { if (!me.raf) me.raf = requestAnimationFrame(tick) }

  // Bộ đo và bánh xe chuột gắn một lần, nên luôn gọi bản mới nhất của các hàm này sau khi đổi tủ.
  const spotAt = (i: number) => { const c = f.slots[i]; return c ? toPx(c.x, c.y + 0.55) : null }
  const fresh = useRef({ f, fit, clampView, zoom, show, spotAt, toPx }); fresh.current = { f, fit, clampView, zoom, show, spotAt, toPx }
  // Đo khung trước khi vẽ lần đầu để không nhảy cỡ.
  useLayoutEffect(() => {
    const el = host.current!, size = (first: boolean) => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h || (!first && w === me.W && h === me.H)) return; me.W = w; me.H = h; if (me.fitted) { const g = fresh.current.fit(); go(me.tier && !me.all ? { ...g, y: tierY(fresh.current.f, g, me.tier) } : g, true) } else { fresh.current.clampView(); paint() } }
    const old = memo2.get(p.plan.key)
    size(true)
    // Trở lại đúng khung cũ nếu vẫn đang xem khoang ấy.
    if (old && !old.fitted && !me.all && clamp(f.bayAt(old.x), 0, f.bays - 1) === me.bay) { Object.assign(me, old); clampView(); paint() }
    const ro = new ResizeObserver(() => { size(false); for (const t of me.things.values()) fresh.current.show(t) }); ro.observe(el)
    const wheel = (e: WheelEvent) => { e.preventDefault(); const q = local(e); fresh.current.zoom(Math.exp(-e.deltaY * 0.0016), q.x, q.y) }, menu = (e: Event) => e.preventDefault()
    svg.current!.addEventListener('wheel', wheel, { passive: false }); svg.current!.addEventListener('contextmenu', menu)
    const surface = svg.current!
    Object.assign(surface, { plane: { peek: (id: number) => { const t = me.things.get(id); return t && { cell: t.cell, move: t.move, ...t.now } }, things: () => me.things.size, locate: (i: number) => fresh.current.spotAt(i), project: (x: number, y: number) => fresh.current.toPx(x, y), view: () => ({ x: me.x, y: me.y, span: me.span }) } })
    return () => { ro.disconnect(); surface.removeEventListener('wheel', wheel); surface.removeEventListener('contextmenu', menu); cancelAnimationFrame(me.raf); me.raf = 0; stop.current(); memo2.set(live.current.plan.key, { x: me.x, y: me.y, span: me.span, fitted: me.fitted }) }
  }, [])
  // Đổi sang tủ khác trong cùng màn hình.
  useLayoutEffect(() => { if (me.key && me.key !== p.plan.key) { me.bay = 0; me.all = false; me.things.clear(); me.epoch = ''; setBack(false); refit(true) } me.key = p.plan.key }, [p.plan.key])
  useLayoutEffect(() => { if (me.fitted) go(fit(), true); for (const t of me.things.values()) show(t) }, [back])
  // Đối chiếu danh sách món với những gì đang hiện, rồi diễn phần thay đổi.
  useLayoutEffect(() => {
    const fresh = me.epoch !== p.epoch, at = new Map(p.items.map((x) => [x.id, x])), moved: Thing[] = []
    me.epoch = p.epoch
    if (fresh) for (const id of [...me.things.keys()]) if (!at.has(id) && me.things.get(id) !== me.hand) me.things.delete(id)
    for (const [id, x] of at) {
      const t = me.things.get(id), s = place(x)
      if (!t) { const n = spawn(id, x.model, x.cell, rest(s)); n.spot = s; if (!fresh) { const b = p.bagAt(x.model); n.now = fromPage(b.x, b.y, 0.7); n.burst = true; send(n, 'arc', rest(s), 260, 0.35) } show(n); continue }
      const same = !!t.spot && t.cell === x.cell && t.model === x.model && Math.abs(t.spot.x - s.x) + Math.abs(t.spot.y - s.y) + Math.abs(t.spot.z - s.z) + Math.abs(t.spot.s - s.s) + Math.abs(t.spot.r - s.r) < 1e-6
      t.cell = x.cell; t.model = x.model; t.spot = s
      if (fresh && t !== me.hand) { t.now = rest(s); t.move = 'still' } else if (!same) moved.push(t)
      show(t)
    }
    for (const t of moved) {
      if (t === me.hand || t.move === 'drag') { me.hand = null; t.burst = true; send(t, 'drop', rest(t.spot!), 165, 0.095) }
      // Hai món đổi chỗ đi hai cung khác nhau.
      else { const long = Math.hypot(t.spot!.x - t.now.x, t.spot!.y - t.now.y) > 0.6; t.burst = true; send(t, 'arc', rest(t.spot!), long ? 290 : 150, !long ? 0 : moved.length > 1 && t !== moved[0] ? 0.22 : 0.5, long && moved.length > 1 ? (t === moved[0] ? -1 : 1) : 0) }
    }
    for (const t of [...me.things.values()]) {
      if (at.has(t.id) || t.move === 'bag') continue
      t.cell = -1; t.spot = null
      if (t === me.hand) continue
      const b = p.bagAt(t.model)
      send(t, 'bag', fromPage(b.x, b.y, 0.35), 210, 0.25)
    }
    for (const t of me.things.values()) {
      if (t === me.hand || !t.spot) continue
      if (t.id === p.held || t.id === me.press) { if (t.move !== 'lift' && t.move !== 'hold') send(t, 'lift', lifted(t.spot), 120) } else if (t.move === 'lift' || t.move === 'hold') send(t, 'home', rest(t.spot), 180)
    }
    for (const t of me.things.values()) show(t)
  })
  useImperativeHandle(p.api, (): Board => ({
    el: () => svg.current,
    press(id) {
      const old = me.press === null ? undefined : me.things.get(me.press), t = id === null ? undefined : me.things.get(id)
      me.press = id
      if (t?.spot && t.move !== 'lift' && t.move !== 'hold' && t !== me.hand) send(t, 'lift', lifted(t.spot), 110)
      if (old?.spot && old !== t && old !== me.hand && old.id !== live.current.held && (old.move === 'lift' || old.move === 'hold')) send(old, 'home', rest(old.spot), 170)
    },
    grab(id, model, x, y, lift) {
      const r = svg.current!.getBoundingClientRect()
      me.handAt = { x: x - r.left, y: y - r.top, lift, out: false }; me.press = null
      const has = me.things.get(id)
      me.hand = has ?? spawn(id, model, -1, fromPage(x, y, 0.8)); me.hand.move = 'drag'; me.hand.vx = 0; me.hand.now.r = me.back ? Math.PI : 0
      if (!has) bump(); front(me.hand); wake()
    },
    drag(x, y, out) { const r = svg.current!.getBoundingClientRect(); me.handAt.x = x - r.left; me.handAt.y = y - r.top; me.handAt.out = out; wake() },
    aimed() { if (me.hand) step(me.hand, performance.now(), live.current.calm, 16); return target()?.goal ?? null },
    release(bagAt) {
      const t = me.hand
      me.hand = null; if (mark.current) mark.current.style.display = foot.current!.style.display = 'none'
      if (!t || t.move !== 'drag') return
      if (t.spot) { t.burst = false; send(t, 'home', rest(t.spot), 200, 0.1) } else if (bagAt) send(t, 'bag', fromPage(bagAt.x, bagAt.y, 0.35), 200); else { me.things.delete(t.id); bump() }
    },
    inspect(id, model, name, bagAt) { play('lift'); setLook({ id, model, name, back: false, big: 1, bagAt }) },
    info: () => ({ bay: me.bay, all: me.all, back: me.back }),
    next(dir) { const way = me.back ? -dir : dir, b = paired(f, me.W, me.H) && me.fitted ? me.bay - (me.bay % 2) + way * 2 : me.bay + way; if (b < 0 || b >= f.bays) return false; goBay(b); return true },
    bay: goBay, tier(t) { if (me.all) return; me.tier = t; const g = me.fitted ? fit() : { x: me.x, y: fit().y, span: me.span }; go({ ...g, y: tierY(f, g, t) }) }, overview() { me.all = !me.all; refit() }, scale: k,
    locate: spotAt,
    spotOf: (id) => { const t = me.things.get(id); return t ? toPx(t.now.x, t.now.y + (shapeOf(t.model).h * t.now.s) / 2) : null },
    cheer() { cat.current.cheer(); sparkle(MAT.x, bottom + 1.6, 2, true) },
    party() { cat.current.party(); if (!live.current.calm) sparkle(f.bayX(me.bay), f.top * 0.6, 26, true) },
  }))
  useEffect(() => { live.current.onSolo?.(near || !!look) }, [near, look])
  useEffect(() => { if (!look && !near) return; const e = (v: KeyboardEvent) => { if (v.key === 'Escape' && !document.querySelector('dialog[open]')) { setLook(null); setNear(false) } }; addEventListener('keydown', e); return () => removeEventListener('keydown', e) }, [look, near])

  // ───── Cử chỉ trên nền
  const stop = useRef(() => {}), fingers = useRef(new Map<number, { x: number; y: number }>()), last = useRef({ t: 0, x: 0, y: 0 })
  function hit(px: number, py: number): { t: 'item'; id: number } | Parameters<Props['onTap']>[0] {
    const q = toUnit(px, py), { plan } = live.current
    let best: Thing | null = null
    for (const t of me.things.values()) {
      if (t === me.hand || !t.spot || far(plan, me.back, t.spot)) continue
      const n = t.move === 'lift' || t.move === 'hold' ? t.now : t.spot, s = shapeOf(t.model), w = Math.max(0.26, (s.w * n.s) / 2)
      if (Math.abs(q.x - n.x) <= w && q.y >= n.y - 0.04 && q.y <= n.y + Math.max(0.42, s.h * n.s) && (!best || (best.spot!.z <= t.spot.z))) best = t
    }
    if (best) return { t: 'item', id: best.id }
    if (plan.loose) return Math.abs(q.x) < f.width / 2 && q.y > -SHELF && q.y < f.top + 0.5 ? { t: 'tu', x: q.x, y: q.y, back: me.back } : null
    const i = f.cellAt(q.x, q.y, 0.12)
    if (i === null) return null
    const x = [...me.things.values()].find((t) => t.cell === i && t !== me.hand)
    return x ? { t: 'item', id: x.id } : { t: 'cell', i }
  }
  function down(e: RPE) {
    if (e.button) return
    const el = svg.current!, at = local(e), g = fingers.current
    try { el.setPointerCapture(e.pointerId) } catch { /* Con trỏ vừa nhấc. */ }
    if (!g.size) { const drop = (m: PointerEvent) => { g.delete(m.pointerId); if (!g.size) off() }, clear = () => { g.clear(); off() }, off = () => { removeEventListener('pointerup', drop); removeEventListener('pointercancel', drop); removeEventListener('blur', clear) }; addEventListener('pointerup', drop); addEventListener('pointercancel', drop); addEventListener('blur', clear) }
    g.set(e.pointerId, at)
    if (g.size === 2) { stop.current(); p.onCancel(); pinch(); return }
    if (g.size > 2) return
    me.fly = null
    const h = hit(at.x, at.y), u = toUnit(at.x, at.y), pet = !me.back && h?.t !== 'item' && !!fig.current?.feel(cat.current, u.x - MAT.x, -u.y + bottom - MAT.drop, false)
    if (h?.t === 'item' && live.current.onItem(e, h.id)) return
    stop.current()
    const id = e.pointerId, x0 = e.clientX, y0 = e.clientY
    let x = x0, y = y0, t = performance.now(), on = false, vx = 0
    const mv = (m: PointerEvent) => {
      if (m.pointerId !== id) return
      if (!on && Math.hypot(m.clientX - x0, m.clientY - y0) < 8) return
      on = true; const now = performance.now(); vx = vx * 0.5 + ((m.clientX - x) / Math.max(6, now - t)) * 500; pan(m.clientX - x, m.clientY - y); x = m.clientX; y = m.clientY; t = now
    }
    const end = (m: PointerEvent | null) => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', no); removeEventListener('blur', off); stop.current = () => {}
      if (on) { settle(performance.now() - t > 90 ? 0 : vx); return }
      if (!m) return
      if (pet) { if (live.current.still) cat.current.cheer(); else setNear(true); return }
      const l = last.current, now = performance.now(), twice = now - l.t < 320 && Math.hypot(m.clientX - l.x, m.clientY - l.y) < 30
      last.current = { t: twice ? 0 : now, x: m.clientX, y: m.clientY }
      if (twice && live.current.held === null && !live.current.plan.loose) { if (me.span < fit().span * 0.95) refit(); else zoom(1.8, at.x, at.y); return }
      live.current.onTap(h?.t === 'item' ? null : h)
    }
    const up = (m: PointerEvent) => { if (m.pointerId === id) end(m) }, no = (m: PointerEvent) => { if (m.pointerId === id) end(null) }, off = () => end(null)
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', no); addEventListener('blur', off); stop.current = off
  }
  function pinch() {
    const g = fingers.current, read = () => { const [a, b] = [...g.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) } }
    let old = read()
    const mv = (m: PointerEvent) => { if (!g.has(m.pointerId)) return; g.set(m.pointerId, local(m)); if (g.size < 2) return; const now = read(); pan(now.x - old.x, now.y - old.y); zoom(now.d / old.d, now.x, now.y); old = now }
    const off = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); removeEventListener('blur', off); stop.current = () => {} }, end = () => { if (g.size < 2) off() }
    addEventListener('pointermove', mv); addEventListener('pointerup', end); addEventListener('pointercancel', end); addEventListener('blur', off); stop.current = off
  }

  const seen = new Map(p.items.map((x) => [x.id, x.model])), all: { id: number; model: string }[] = [...p.items]
  for (const t of me.things.values()) if (!seen.has(t.id)) all.push(t)
  const style = styleOf(p.plan), wallpaper = p.plan.wall ? WALLS[p.plan.wall] : undefined
  const tint = p.plan.accent !== undefined ? ACCENT[p.plan.accent % ACCENT.length] : wallpaper?.bg ?? '#fff1ea'
  const customWall = p.plan.loose && wallpaper
  const bg = customWall ? customWall.bg : blend(tint, '#ffffff', 0.3), dot = customWall ? customWall.dot : tint
  const id = 'n' + p.plan.key.replace(/\W/g, '')
  return (
    <div className="scene2" ref={host} data-bare={bare || undefined} data-near={near || undefined} data-look={look ? true : undefined} style={{ background: bg }}>
      <svg ref={svg} className="plane" role="application" tabIndex={0} aria-label="Tủ mỹ phẩm vẽ 2D. Kéo nền để xem khoang khác, chụm hai ngón hoặc phím cộng trừ để phóng, số 0 để vừa khung."
        onPointerDown={down} onKeyDown={(e) => { const s = 60; if (e.key === '+' || e.key === '=') zoom(1.25); else if (e.key === '-') zoom(0.8); else if (e.key === '0') { me.all = false; refit() } else if (e.key === 'ArrowLeft') pan(s, 0); else if (e.key === 'ArrowRight') pan(-s, 0); else if (e.key === 'ArrowUp') pan(0, s); else if (e.key === 'ArrowDown') pan(0, -s); else return; e.preventDefault() }}>
        <defs><pattern id={id} width="1.6" height="1.6" patternUnits="userSpaceOnUse"><path d={(style?.wall === 'star' || p.plan.wall === 'tim') ? 'M.4 .28l.05.1.11.01-.08.08.02.11-.1-.05-.1.05.02-.11-.08-.08.11-.01z' : style?.wall === 'heart' || p.plan.wall === 'dau' ? 'M.4 .56c-.2-.13-.16-.26-.08-.26.05 0 .08.05.08.05s.03-.05.08-.05c.08 0 .12.13-.08.26z' : 'M.32 .4a.08.08 0 1 0 .16 0a.08.08 0 1 0-.16 0'} fill={dot} /><circle cx="1.2" cy="1.2" r=".06" fill={dot} /></pattern></defs>
        <g ref={stage}>
          <rect x="-90" y="-60" width="180" height={60 - bottom} fill={`url(#${id})`} />
          <rect x="-90" y={-bottom - 0.5} width="180" height="80" fill={blend('#f3d3b4', '#ffffff', 0.35)} /><rect x="-90" y={-bottom - 0.62} width="180" height=".22" fill="#fffaf2" stroke="#6B3F58" strokeWidth=".025" />
          <ellipse cx="0" cy={-bottom + 0.45} rx={f.width / 2 + 1.6} ry=".78" fill={blend(style?.trim ?? '#ffc6d6', '#ffffff', 0.45)} stroke="#6B3F58" strokeWidth=".025" />
          <Case plan={p.plan} back={back} />
          {!back && <g transform={`translate(${MAT.x} ${-bottom + MAT.drop})`} className="mat2"><ellipse cx=".3" rx="1.2" ry=".12" fill="#6b3f58" opacity=".2" /><Mochi2 api={fig} /></g>}
          {!back && p.plan.labels?.map((l) => <text key={`${l.tier}:${l.from}`} className="lip2" x={((l.from + l.to + 1) / 2 / l.of - 0.5) * 6} y={-f.floor(l.tier) + SHELF / 2 + 0.06} textAnchor="middle" fontSize={Math.min(0.3, (((l.to - l.from + 1) / l.of) * 6) / (l.text.length * 0.55))} textLength={undefined}>{l.text}</text>)}
          {p.hint !== null && f.slots[p.hint] && !back && <rect className="glow2" x={f.slots[p.hint].x - f.slots[p.hint].w / 2 + 0.04} y={-f.slots[p.hint].y - 1.46} width={f.slots[p.hint].w - 0.08} height="1.44" rx=".12" />}
          {!back && p.wait.map((i) => f.slots[i] && <ellipse key={i} className="wait2" cx={f.slots[i].x} cy={-f.slots[i].y - 0.02} rx={f.slots[i].w * 0.46} ry=".13" />)}
          <rect ref={mark} className="aim2" rx=".12" style={{ display: 'none' }} /><ellipse ref={foot} className="aim2" ry=".12" style={{ display: 'none' }} />
          <g ref={layer}>{all.map((x) => <g key={x.id} data-id={x.id} data-model={x.model} className="thing2"><ellipse ry=".09" fill="#8a4a5e" opacity=".3" /><g><Art model={x.model} r={me.things.get(x.id)?.spot?.r ?? p.items.find((q) => q.id === x.id)?.at?.r ?? 0} /></g></g>)}</g>
          {opening && !p.calm && <Doors f={f} style={style} />}
        </g>
      </svg>
      <div className="party2" ref={party} aria-hidden="true" />
      {!look && !near && <div className="viewTools">
        {!p.still && !open && <button aria-label="Tới chỗ Mochi" onClick={() => setNear(true)}>🐱</button>}
        {p.plan.loose && <button aria-pressed={back} onClick={() => { p.onCancel(); setBack(!back); play('tap') }}>{back ? 'Mặt trước' : 'Lật'}</button>}
        <button aria-label="Khung nhìn" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '×' : '⤢'}</button>
        {open && <><button aria-label="Phóng to" onClick={() => zoom(1.35)}>+</button><button aria-label="Thu nhỏ" onClick={() => zoom(1 / 1.35)}>−</button><button onClick={() => { me.all = false; refit() }}>Vừa khung</button>
          {f.bays > 1 && <button onClick={() => { me.all = !me.all; refit(); bump() }} aria-pressed={me.all}>Toàn cảnh</button>}
          <button aria-pressed={bare} onClick={() => setBare(!bare)}>{bare ? 'Thu lại' : 'Toàn màn hình tủ'}</button>{p.tools}</>}
        {bare && <ViewSwitch />}
      </div>}
      {near && <CatNook calm={p.calm} onClose={() => setNear(false)} />}
      {look && <section className="look2" aria-label={`Đang soi ${look.name}`} onClick={(e) => { if (e.target === e.currentTarget) setLook(null) }} onWheel={(e) => setLook({ ...look, big: clamp(look.big * Math.exp(-e.deltaY * 0.0016), 1, 2.4) })}>
        <svg viewBox="-1 -1.75 2 1.95" style={{ transform: `scale(${look.big})` }} aria-hidden="true"><ellipse ry=".07" cy=".02" rx={shapeOf(look.model).w * 0.56} fill="#8a4a5e" opacity=".22" /><Art model={look.model} r={look.back ? Math.PI : 0} /></svg>
        <div className="lookBar"><p><b>{look.name}</b><small>{look.back ? 'Mặt sau có nhãn giấy' : 'Mặt trước'}</small></p><div><button aria-label="Phóng to món" onClick={() => setLook({ ...look, big: look.big > 1.9 ? 1 : look.big + 0.5 })}>{look.big > 1.9 ? '−' : '+'}</button><button aria-pressed={look.back} onClick={() => setLook({ ...look, back: !look.back })}>Lật</button><button className="leave" onClick={() => { setLook(null); play('back') }}>Đặt lại</button></div></div>
      </section>}
    </div>
  )
}
/** Cảnh mở tủ một lần khi vào màn, đúng kiểu mở của từng nơi. Không chặn thao tác. */
function Doors({ f, style }: { f: Frame; style: ReturnType<typeof styleOf> }) {
  const [on, set] = useState(true)
  useEffect(() => { const t = setTimeout(() => set(false), 700); return () => clearTimeout(t) }, [])
  if (!on || !style) return null
  const h = f.top - 0.06, w = BAY - 0.3, box = (x: number, wide: number, c: string, fill = style.trim) => <rect x={x} y={-h} width={wide} height={h} rx=".08" fill={fill} stroke="#6B3F58" strokeWidth=".03" className={c} />
  return <g className="doors2">{Array.from({ length: f.bays }, (_, b) => { const x = f.bayX(b) - w / 2; return <g key={b}>{style.open === 'canh' || style.open === 'rem' ? <>{box(x, w / 2, 'd-l', style.open === 'rem' ? style.trim : style.body)}{box(x + w / 2, w / 2, 'd-r', style.open === 'rem' ? style.trim : style.body)}</> : box(x, w, style.open === 'keo' ? 'd-down' : 'd-up', style.body)}</g> })}</g>
}
