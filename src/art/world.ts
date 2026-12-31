import * as T from 'three'
import type { Backdrop } from '../engine/save'
import { Cat, type Spot as Place, type Tool, type Touch, type Zone } from '../engine/cat'
import type { Outfit } from '../engine/outfit'
import { clamp, deg, hitBall, hitBox, nearest, Orbit, type Aim, type V3 } from '../engine/orbit'
import { fitShelf, paired as pairedOn, tierY } from '../engine/fit'
import { BACK, BAY, Frame, INSIDE, TIER, type Plan } from '../engine/plan'
import { DOLL_CAPS, flare, makeDoll, REST as DOLL_REST, type DollAct } from './doll'
import { gl, shoot } from './gl'
import { ACCENT, chestOf, drawFrame, floorOf, SKY } from './frame'
import { buildHall, buildSet, drawDoors, drawLining, type Hall } from './hall'
import { CAT_CAPS, makeMochi } from './mochi'
import { GEOS, SHAPES, shapeOf, STICKER_SHAPES, type Geo } from './models'
import { bake, mat } from './rig'
import { Pile, Soft, type Fx } from './three'

/** Thời gian mở tủ, mili giây. */
const OPENING = 620
export interface Spot { x: number; y: number; z: number; s: number; r: number }
export interface Item { id: number; model: string; cell: number; at?: Spot }
export type Mode = 'phong' | 'tu' | 'meo' | 'may'
/** Chỗ sẽ đặt món: ô của tủ, hoặc tọa độ tự do trên mặt trước hay mặt lưng. */
export type Goal = number | { x: number; y: number; back: boolean }
export interface Show {
  plan: Plan
  /** Đổi giá trị nghĩa là nạp lại (mở màn, bản lưu, đồng bộ mạng): đặt thẳng vào chỗ, không diễn hoạt. */
  epoch: string
  items: Item[]
  held: number | null; hint: number | null; wait: number[]
  mode: Mode; outfit: Outfit; pose: number; set: Backdrop | null
  calm: boolean; light: boolean
  /** Chỉ còn chiếc tủ: ẩn phòng, Mây và mèo. */
  bare: boolean
  /** Luôn ngắm trọn cả tủ, dùng cho khung xem trước. */
  whole?: boolean
  /** Trong trận: mèo ngồi yên, chỉ phản ứng nhẹ. */
  still: boolean
  bagAt: (model: string) => { x: number; y: number }
  /** Với tủ đặt tự do: chỗ món sẽ nằm nếu thả ở đây, null nếu không vừa. */
  snap?: (id: number, model: string, to: { x: number; y: number; back: boolean }) => Spot | null
}
export interface ViewInfo { bay: number; all: boolean; zoom: number; back: boolean; turned: boolean }
export type Hit = { t: 'item'; id: number } | { t: 'cell'; i: number } | { t: 'meo'; touch: Touch } | { t: 'bong' } | { t: 'may' } | { t: 'do'; name: string } | { t: 'lung' } | { t: 'tu'; x: number; y: number } | null
interface Pose extends Spot { squash: number; tilt: number; glow: number }
type Move = 'still' | 'lift' | 'hold' | 'drag' | 'drop' | 'arc' | 'home' | 'bag' | 'soi'
interface Thing {
  id: number; model: string; cell: number; spot: Spot | null
  now: Pose; from: Pose; to: Pose; move: Move; t0: number; ms: number
  arc: number; side: number; sweep: number; settled: number; vx: number; burst: boolean
}
const REST = { squash: 0, tilt: 0, glow: 0 }
const ease = (t: number) => 1 - (1 - t) ** 3
/** Giới hạn góc dọc theo cảnh, độ. */
const PITCH: Record<Mode, [number, number]> = { phong: [9, 38], tu: [5, 38], meo: [6, 32], may: [3, 20] }
const FRONT_PITCH = 0.17
export type World = ReturnType<typeof createWorld>
let one: World | null = null
/** Góc nhìn đã nhớ của từng cảnh. Nằm ngoài căn phòng nên vẫn còn khi bộ nhớ đồ họa được trả lại lúc chơi 2D. */
const memo = new Map<string, { aim: Aim; bay: number; all: boolean; fitted: boolean }>()
/** Căn phòng duy nhất của cả game. Mọi màn hình cùng mượn nên đổi cảnh chỉ là chuyển máy quay. */
export const world = () => (one ??= createWorld())
export const dropWorld = () => { one?.dispose(); one = null }

export function createWorld() {
  const { renderer, kit, pace } = gl()
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 160), orbit = new Orbit()
  orbit.reach = 70
  const closet = new T.Group(), M = new T.Matrix4(), M2 = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3()
  scene.add(closet)
  const most: Partial<Record<Geo, number>> = {}
  for (const g of GEOS) most[g] = Math.max(...[...SHAPES.values(), ...Object.values(STICKER_SHAPES)].map((s) => s.parts.filter((p) => p.geo === g).length))
  const cap = (n: number) => Object.fromEntries(GEOS.map((g) => [g, most[g]! * n]))
  let frame!: Frame, bottom = 0, hall: Hall | null = null, body: Pile | null = null, lining: Soft | null = null, still: Pile | null = null, low: Pile | null = null, shade: Soft | null = null, room = 0, set: ReturnType<typeof buildSet> | null = null, setKind: Backdrop | null = null
  const busy = new Pile(kit, scene, { ...cap(14), star: most.star! * 14 + 40 }), touch = new Soft(scene, 60, 2), under = new Soft(scene, 12, 1)
  const living = new Pile(kit, scene, Object.fromEntries(GEOS.map((g) => [g, ((DOLL_CAPS as Record<string, number>)[g] ?? 0) + ((CAT_CAPS as Record<string, number>)[g] ?? 0) + 24])))
  const mochi = makeMochi(), doll = makeDoll()
  let cat = new Cat({ spots: { tham: { x: 0, z: 0, y: 0, lie: false } }, hub: { x: 0, z: 0 }, bounds: { x0: -1, x1: 1, z0: -1, z1: 1 }, posts: [] })
  const things = new Map<number, Thing>(), sparks: { x: number; y: number; z: number; vx: number; vy: number; t: number; tim?: boolean }[] = []
  let view: Show | null = null, dirty = true, worn = '', prev = 0, used = 0, epoch = '', seen = '', planKey = '', drawn = false
  let doors: ReturnType<typeof drawDoors> = null, opened = 0
  let bay = 0, all = false, fitted = true, before: { yaw: number; pitch: number } | null = null, infoNow: ViewInfo = { bay: 0, all: false, zoom: 1, back: false, turned: false }, hasInfo = false
  let hand: Thing | null = null, press: number | null = null, handAt = { x: 0, y: 0, lift: 0, out: false }, over: { spot: Spot; goal: Goal } | null = null, look: Thing | null = null, spin = 0, tip = 0
  let tool: Tool = 'tay', wand: V3 | null = null, comb: V3 | null = null
  const on: { draw?: () => void; view?: (v: ViewInfo) => void; cat?: (e: string) => void; wake: () => void } = { wake: () => {} }
  const wake = () => { used = performance.now(); on.wake() }

  // ───── Tủ và phòng
  function build(plan: Plan) {
    for (const p of new Set([body, still, low])) p?.dispose()
    lining?.dispose(); shade?.dispose(); hall?.dispose(); doors?.dispose()
    frame = new Frame(plan); planKey = plan.key
    const chest = chestOf(frame)
    bottom = floorOf(frame)
    body = bake(kit, closet, (put) => drawFrame(put, frame, chest)); lining = drawLining(closet, frame); doors = drawDoors(kit, closet, frame); opened = 0
    hall = buildHall(kit, scene, frame, bottom)
    closet.visible = !plan.space || plan.space === 'khach'
    still = low = shade = null; room = 0; stock(plan.loose ? 40 : frame.slots.length)
    const old = cat; cat = new Cat(hall.ground); cat.tidy = old.tidy; cat.clean = old.clean; cat.stroke = 0
    cat.put(hall.ground.spots.ghe, 1.15); Object.assign(cat.ball, { x: 1.9, z: 5.9 })
    scene.background = new T.Color(plan.decor?.wall ?? (plan.space === 'ngu' ? '#f1e8ff' : plan.space === 'tam' ? '#dff7f2' : plan.accent !== undefined ? ACCENT[plan.accent % ACCENT.length] : '#fff1ea')).lerp(new T.Color('#ffffff'), 0.35)
    things.clear(); sparks.length = 0; hand = look = null; press = null; over = null; seen = ''; epoch = ''; dirty = true; drawn = false; dollAt.ready = false; dollAct = null; dollManual = false
  }
  /** Đủ chỗ cho n món; chỉ cấp lại khi vượt. */
  function stock(n: number) {
    if (n <= room) return
    room = Math.ceil(n * 1.3)
    for (const p of new Set([still, low])) p?.dispose()
    shade?.dispose()
    const near = frame.plan.loose ? room : Math.min(n, 72)
    still = new Pile(kit, closet, cap(near)); low = near < n ? new Pile(kit, closet, cap(room)) : still
    shade = new Soft(closet, room + 4, 1); dirty = true
  }
  const place = (x: Item): Spot => {
    if (x.at) return x.at
    const c = frame.slots[x.cell], s = shapeOf(x.model)
    return { x: c.x, y: c.y, z: 0, s: Math.min(1, (c.w * 0.98) / Math.max(s.w, 0.6)), r: 0 }
  }

  // ───── Máy quay
  const aspect = () => orbit.W / orbit.H
  const paired = () => pairedOn(frame, orbit.W, orbit.H)
  /** Tầng đang được đưa vào khung khi tủ cao hơn khung. */
  let row = 0
  /** Khung vừa khít cho từng kiểu xem, giữ nguyên góc đang nhìn. */
  function fit(mode: Mode): Aim {
    const a = aspect(), g = orbit.goal, keep = { yaw: g.yaw, pitch: g.pitch }
    if (mode === 'phong') { const b = hall!.box, w = b.x1 - b.x0, d = b.z1 - b.z0, wide = (w * 0.78 + d * 0.62) * (a < 0.8 ? 0.81 : 0.97); return { ...keep, x: (b.x0 + b.x1) / 2, y: bottom + (a < 0.8 ? 1.65 : 3), z: (b.z0 + b.z1) / 2, span: Math.max(wide / a, 14.6) } }
    if (mode === 'meo') {
      const span = Math.max(3.45, 3.15 / a)
      const space = orbit.H < 490 && a > 1 ? 0.025 : Math.min(0.13, 75 / orbit.H)
      return { ...keep, x: cat.x, y: bottom + cat.y + (cat.brushing ? 0.77 : 1.02) - span * space, z: cat.z, span }
    }
    if (mode === 'may') { const p = hall!.doll; return { ...keep, x: p.x, y: bottom + 2.9, z: p.z, span: Math.max(6.9, 4.4 / a) } }
    return { ...keep, z: 0, ...fitShelf(frame, bottom, orbit.W, orbit.H, bay, all || !!view?.whole), ...(view?.whole && !all ? { x: frame.bayX(bay) } : {}) }
  }
  function limits(mode: Mode) { const [a, b] = PITCH[mode]; orbit.low = deg(a); orbit.high = deg(b); const f = fit(mode).span; orbit.near = Math.min(f, f / 2.5); orbit.far = mode === 'tu' ? Math.max(f * 1.6, (frame.width + 0.8) / aspect()) : f * 1.6 }
  function clampAim() {
    const g = orbit.goal, m = view?.mode ?? 'phong', b = hall!.box
    if (m === 'tu') { const w = frame.width / 2 + 0.4; g.x = clamp(g.x, -w, w); g.z = clamp(g.z, -3, 5); g.y = clamp(g.y, bottom - 0.5, frame.top + 1.2) }
    else { g.x = clamp(g.x, b.x0, b.x1); g.z = clamp(g.z, b.z0, b.z1); g.y = clamp(g.y, bottom, bottom + 8) }
  }
  function tell() {
    const n = nearest(0, orbit.goal.yaw), v: ViewInfo = { bay, all, zoom: Math.round((fit(view?.mode ?? 'tu').span / orbit.goal.span) * 100) / 100, back: Math.cos(orbit.goal.yaw) < 0.12, turned: Math.abs(n) > 0.05 || Math.abs(orbit.goal.pitch - front().pitch) > 0.05 }
    if (!hasInfo || v.bay !== infoNow.bay || v.all !== infoNow.all || v.zoom !== infoNow.zoom || v.back !== infoNow.back || v.turned !== infoNow.turned) { hasInfo = true; infoNow = v; on.view?.(v) }
  }
  const go = (a: Partial<Aim>) => { orbit.fly(a); tell(); wake() }
  function refit() { row = 0; limits(view!.mode); go(fit(view!.mode)); fitted = true; tell() }
  const slotKey = (m: Mode, key = planKey) => (m === 'tu' ? 'tu:' + key : m)
  /** Màn dọc còn thừa chiều cao thì nghiêng xuống chút để thấy thảm và Mochi. */
  const front = () => ({ yaw: 0, pitch: frame && !all && fit('tu').span - (frame.top + 1.9) > 2.4 ? 0.3 : FRONT_PITCH })
  function start(mode: Mode): { yaw: number; pitch: number } {
    if (mode === 'phong') return { yaw: 0.62, pitch: 0.5 }
    if (mode === 'tu') return front()
    if (mode === 'may') return { yaw: hall!.doll.yaw, pitch: 0.1 }
    return { yaw: cat.yaw + 0.12, pitch: 0.17 }
  }
  function enter(mode: Mode, first: boolean) {
    const m = mode === 'meo' ? undefined : memo.get(slotKey(mode))
    if (m) { bay = Math.min(frame.bays - 1, m.bay); all = m.all; fitted = m.fitted } else { fitted = true; if (mode === 'tu') { bay = 0; all = false } }
    before = null
    cat.haunts = mode === 'tu' ? ['tham', 'nang'] : null
    if (mode === 'tu') { const s = cat.world.spots.tham; if (view!.still) cat.put(s, 0.3); else if (first) cat.put(s, 0.3); else if (Math.hypot(cat.x - s.x, cat.z - s.z) > 2.5) cat.goTo(s) }
    Object.assign(orbit.goal, m ? m.aim : start(mode)); limits(mode)
    const to = m && !fitted ? { ...m.aim } : { ...fit(mode), yaw: orbit.goal.yaw, pitch: orbit.goal.pitch }
    if (mode === 'meo') { const s = start(mode); Object.assign(to, s) }
    orbit.fly(to); if (first) orbit.snap()
    tell(); wake()
  }
  const keep = (mode: Mode, key: string) => { if (mode !== 'meo') memo.set(slotKey(mode, key), { aim: { ...orbit.goal }, bay, all, fitted }) }

  // ───── Chọn vật theo tia nhìn
  const inMap = (px: number, py: number) => px >= 0 && py >= 0 && px <= orbit.W && py <= orbit.H
  const roomy = () => !!view && !view.bare && view.mode !== 'may' && view.mode !== 'meo'
  const catShown = () => !!view && !view.bare && view.mode !== 'may', dollShown = () => !!view && !view.bare && dollShownInView
  let dollShownInView = true, closetK = 1
  function pick(px: number, py: number): Hit {
    if (!view || !inMap(px, py)) return null
    const { o, d } = orbit.ray(px, py), m = view.mode
    let best = Infinity, hit: Hit = null
    const offer = (t: number | null, h: Hit) => { if (t !== null && t < best) { best = t; hit = h } }
    if (closet.visible && m !== 'may' && m !== 'meo' && closetK > 0.5) {
      const s = frame.solid(o, d, bottom)
      if (s) {
        // Nhìn nghiêng thì tia chạm vách sau hoặc vách ngăn của ô bên cạnh; lấy điểm giữa chiều sâu để đúng ngăn mắt đang ngắm.
        const mid = !s.inside || s.at[2] < -0.35 ? frame.through(o, d, 0, bottom) : null, p = mid ?? s.at, i = (s.inside || mid) && !frame.plan.loose ? frame.cellAt(p[0], p[1], 0.12) : null
        offer(s.t, i !== null ? (() => { const x = [...things.values()].find((q) => q.cell === i && q !== hand); return x ? { t: 'item', id: x.id } : { t: 'cell', i } })() : s.inside ? { t: 'tu', x: s.at[0], y: s.at[1] } : s.at[2] < 0 || Math.abs(s.at[0]) > frame.width / 2 - 0.02 ? { t: 'lung' } : { t: 'tu', x: s.at[0], y: s.at[1] })
      }
      for (const x of things.values()) {
        if (x === hand || !x.spot) continue
        // Món đang bay tới chỗ của nó thì tính theo chỗ sẽ đứng, để không che các ô nó bay ngang qua.
        const n = x.move === 'arc' || x.move === 'drop' || x.move === 'home' ? x.spot : x.now, q = shapeOf(x.model), hw = Math.max(0.24, (q.w * n.s) / 2), hd = Math.max(0.12, (q.d * n.s) / 2), c = Math.abs(Math.cos(n.r)), e = Math.abs(Math.sin(n.r)), w = hw * c + hd * e, z = hd * c + hw * e, t = hitBox(o, d, [n.x - w, n.y - 0.02, n.z - z], [n.x + w, n.y + Math.max(0.4, q.h * n.s), n.z + z])
        offer(t === null ? null : t - 0.01, { t: 'item', id: x.id })
      }
    }
    if (roomy()) for (const p of hall!.props) if (p.k > 0.5) offer(hitBox(o, d, p.lo, p.hi), { t: 'do', name: p.name })
    if (dollShown()) { const p = doll.root.position; for (const [y, r] of [[3.84, 1.02], [2.5, 0.55], [1.5, 0.98], [0.5, 0.5]]) offer(hitBall(o, d, [p.x, p.y + y, p.z], r), { t: 'may' }) }
    if (catShown()) {
      // Mèo nằm lọt trong ghế và ổ nên được ưu tiên hơn hộp bao của chúng.
      const c = mochi.hit(o, d, tool === 'luoc', cat.touching?.zone), b = cat.ball
      if (c && (c.t < best || (hit as Hit)?.t === 'do')) { best = Math.min(best, c.t); hit = { t: 'meo', touch: c.touch } }
      if (!view.still && m !== 'meo') offer(hitBall(o, d, [b.x, b.y + bottom, b.z], 0.42), { t: 'bong' })
    }
    return hit
  }
  /** Điểm trên mặt phẳng song song màn hình, ở phía trước mọi thứ. */
  function ahead(px: number, py: number, dist: number): V3 { const { o, d } = orbit.ray(px, py), k = orbit.reach - dist; return [o[0] + d[0] * k, o[1] + d[1] * k, o[2] + d[2] * k] }
  const facing = () => Math.cos(orbit.now.yaw) * Math.cos(orbit.now.pitch) > 0.3
  function carry(px: number, py: number): V3 {
    if (!facing()) return ahead(px, py, 14)
    const { o, d } = orbit.ray(px, py), k = (1.1 - o[2]) / d[2]
    return [o[0] + d[0] * k, o[1] + d[1] * k, 1.1]
  }
  /** Chỗ nằm ngay dưới món đang cầm, theo đúng điều mắt nhìn thấy. Nhìn từ sau hoặc sát cạnh thì không có. */
  function target(): { spot: Spot; goal: Goal } | null {
    if (!hand || !view || handAt.out || !inMap(handAt.x, handAt.y - handAt.lift)) return null
    const n = hand.now, out = orbit.out(), d: V3 = [-out[0], -out[1], -out[2]], o: V3 = [n.x + out[0] * 60, n.y + out[1] * 60, n.z + out[2] * 60]
    if (frame.plan.loose) {
      const sticker = hand.model.startsWith('st:'), back = sticker && d[2] > 0.1, z = back ? BACK - 0.1 : sticker ? 0.76 : 0
      if (Math.abs(d[2]) < 0.1) return null
      const k = (z - o[2]) / d[2], p = sticker ? ([o[0] + d[0] * k, o[1] + d[1] * k, z] as V3) : frame.through(o, d, 0, bottom)
      if (!p) return null
      const goal = { x: p[0], y: p[1], back }, spot = view.snap?.(hand.id, hand.model, goal)
      return spot ? { spot, goal } : null
    }
    const p = frame.through(o, d, 0, bottom), i = p && frame.cellAt(p[0], p[1], 0.5)
    return i === null ? null : { goal: i, spot: place({ id: 0, model: hand.model, cell: i }) }
  }

  // ───── Chuyển động của món đồ
  const rest = (s: Spot): Pose => ({ ...s, ...REST })
  const lifted = (s: Spot): Pose => ({ ...s, y: s.y + 0.13, z: s.z + (s.z < -0.3 ? -0.2 : 0.32), s: s.s * 1.06, squash: 0, tilt: 0, glow: 0.55 })
  function send(t: Thing, move: Move, to: Pose, ms: number, arc = 0, side = 0) { t.from = { ...t.now }; t.to = to; t.move = move; t.t0 = performance.now(); t.ms = ms; t.arc = arc; t.side = side; dirty = true; wake() }
  const spawn = (id: number, model: string, cell: number, at: Pose): Thing => { const t: Thing = { id, model, cell, spot: null, now: { ...at }, from: { ...at }, to: { ...at }, move: 'still', t0: 0, ms: 0, arc: 0, side: 0, sweep: 0, settled: 0, vx: 0, burst: false }; things.set(id, t); return t }
  /** Điểm trong cảnh ứng với một điểm bất kỳ trên trang, dùng cho giỏ nằm ngoài khung vẽ. */
  function fromPage(x: number, y: number): Pose { const r = renderer.domElement.getBoundingClientRect(), p = ahead(x - r.left, y - r.top, 14); return { ...REST, x: p[0], y: p[1] - 0.4, z: p[2], s: 0.7, r: 0 } }
  const size = (m: string) => Math.min(1, 1.1 / shapeOf(m).w)
  function step(t: Thing, now: number, calm: boolean, dt: number) {
    const n = t.now
    if (t.move === 'drag') {
      const p = carry(handAt.x, handAt.y - handAt.lift), y = p[1] - (handAt.lift ? 0 : shapeOf(t.model).h * n.s * 0.5), vx = p[0] - n.x
      // Bám sát ngón tay; chỉ độ nghiêng mềm theo vận tốc, tối đa 5 độ.
      t.vx += (vx * 16 / dt - t.vx) * (1 - Math.exp(-dt / 48)); n.x = p[0]; n.y = y; n.z = p[2]
      n.tilt = calm ? 0 : clamp(-t.vx * 0.9, -0.087, 0.087); n.s += (size(t.model) * 1.06 - n.s) * (1 - Math.exp(-dt / 42)); n.glow += (0.6 - n.glow) * (1 - Math.exp(-dt / 42)); n.squash = 0
      return true
    }
    if (t.move === 'soi') {
      const o = orbit.out(), a = orbit.goal, q = shapeOf(t.model), s = Math.min((a.span * 0.5) / q.h, (a.span * aspect() * 0.6) / q.w), f = calm ? 1 : 1 - Math.exp(-(now - t.t0) / 260)
      const k = Math.min(1, f + 0.12), to = [orbit.now.x + o[0] * 34, orbit.now.y + o[1] * 34, orbit.now.z + o[2] * 34]
      n.x += (to[0] - n.x) * k; n.y += (to[1] - n.y) * k; n.z += (to[2] - n.z) * k; n.s += (s - n.s) * k; n.glow = 0.2; n.squash = n.tilt = 0
      return true
    }
    if (t.move === 'still') { if (t.sweep && now - t.settled > 520) { t.sweep = 0; dirty = true } else if (t.sweep) t.sweep = Math.min(1, (now - t.settled) / 500); return t.sweep > 0 }
    const k = Math.min(1, (now - t.t0) / t.ms), e = ease(k), hop = calm ? 0 : Math.sin(Math.PI * k) * t.arc, mix = (i: 'x' | 'y' | 'z' | 's' | 'glow') => t.from[i] + (t.to[i] - t.from[i]) * e
    n.x = mix('x') + t.side * Math.sin(Math.PI * k) * (calm ? 0 : 0.35); n.y = mix('y') + hop; n.z = mix('z') + Math.abs(hop) * 0.8; n.s = mix('s'); n.glow = mix('glow'); n.r = t.from.r + (nearest(t.from.r, t.to.r) - t.from.r) * e; n.tilt = t.from.tilt * (1 - e); n.squash = 0
    if (k < 1) return true
    if (t.move === 'bag') { things.delete(t.id); dirty = true; return false }
    if (t.move === 'lift') { t.move = 'hold'; return true }
    if (t.move === 'hold') return true
    // Chạm mặt tầng: lún một nhịp rồi đứng yên.
    const b = (now - t.t0 - t.ms) / 110
    if (!t.settled || t.settled < t.t0) { t.settled = now; t.sweep = calm ? 0 : 0.001; if (t.burst) { if (!calm) sparkle(t); cat.watch([t.to.x, t.to.y - bottom + 0.4, t.to.z]) } t.burst = false }
    if (t.sweep) t.sweep = Math.min(1, (now - t.settled) / 500)
    if (b < 1) { n.squash = calm ? 0 : Math.sin(Math.PI * b) * 0.09; return true }
    t.move = 'still'; t.now = rest(t.spot!); dirty = true
    return t.sweep > 0
  }
  function sparkle(t: Thing) { const a = t.to; for (let i = 0; i < 7; i++) { const d = (i / 7) * Math.PI * 2; sparks.push({ x: a.x + Math.cos(d) * 0.3, y: a.y + 0.45 + Math.sin(d) * 0.25, z: a.z + 0.6, vx: Math.cos(d) * 0.9, vy: 0.8 + Math.sin(d) * 0.7, t: performance.now() }) } if (sparks.length > 36) sparks.splice(0, sparks.length - 36) }
  const local = new Map<string, T.Matrix4[]>()
  const partsOf = (model: string) => { let l = local.get(model); if (!l) local.set(model, (l = shapeOf(model).parts.map((p) => mat(p.at[0], p.at[1], p.at[2], ...p.size, 0, 0, 0).compose(new T.Vector3(...p.at), new T.Quaternion().setFromEuler(new T.Euler(p.rx, 0, p.rz)), new T.Vector3(...p.size)).clone()))); return l }
  const fx: Fx = { glow: 0, sweep: 0, x: 0, y: 0 }
  function put(pile: Pile, t: Thing, detail: boolean) {
    const n = t.now, m = partsOf(t.model), q = shapeOf(t.model)
    if (t.move === 'soi') {
      // Soi: xoay quanh tâm món, theo hướng mắt đang nhìn.
      Q.setFromEuler(E.set(0, orbit.now.yaw, 0)).multiply(Q2.setFromEuler(E.set(tip - orbit.now.pitch * 0 , 0, 0))).multiply(Q2.setFromEuler(E.set(0, spin, 0)))
      M2.compose(P.set(n.x, n.y, n.z), Q, S.set(n.s, n.s, n.s)).multiply(M.makeTranslation(0, -q.h / 2, 0))
    } else M2.compose(P.set(n.x, n.y, n.z), Q.setFromEuler(E.set(0, n.r, n.tilt, 'ZYX')), S.set(n.s * (1 + n.squash * 0.6), n.s * (1 - n.squash), n.s))
    E.order = 'XYZ'
    fx.glow = n.glow; fx.sweep = t.sweep; fx.x = n.x; fx.y = n.y
    q.parts.forEach((p, i) => { if (detail || p.main) pile.add(p.geo, M.multiplyMatrices(M2, m[i]), p.color, p.finish, fx) })
  }
  /** Mặt tầng ngay dưới một điểm. */
  function below(p: Pose): number | null { const b = frame.bayAt(p.x); return b < 0 || b >= frame.bays || p.y < -0.6 || p.z < -0.4 || p.z > 3 ? null : frame.floor(Math.max(0, Math.min(frame.rows - 1, frame.rows - 1 - Math.floor((p.y + 0.25) / TIER)))) }

  // ───── Vẽ
  /** Khoang nào có mặt trong khung nhìn, tính bằng hình chiếu của cả khối khoang. */
  function visibleBays(): { list: number[]; px: number } {
    const px = (orbit.H / orbit.now.span) * Math.max(0.15, Math.abs(Math.cos(orbit.now.yaw)))
    if (orbit.out()[2] <= 0 && !frame.plan.loose) return { list: [], px }
    const list: number[] = []
    for (let b = 0; b < frame.bays; b++) {
      let l = Infinity, r = -Infinity, t = Infinity, u = -Infinity
      for (const x of [-BAY / 2, BAY / 2]) for (const y of [0, frame.top]) for (const z of [-0.6, 0.7]) { const p = orbit.project([frame.bayX(b) + x, y, z]); l = Math.min(l, p.x); r = Math.max(r, p.x); t = Math.min(t, p.y); u = Math.max(u, p.y) }
      if (r > -20 && l < orbit.W + 20 && u > -20 && t < orbit.H + 20) list.push(b)
    }
    return { list, px }
  }
  function lens(c: T.OrthographicCamera, w: number, h: number, a = orbit.now) {
    const o = orbit.out(a), s = a.span
    c.left = (-s * w) / h / 2; c.right = -c.left; c.top = s / 2; c.bottom = -s / 2
    c.position.set(a.x + o[0] * orbit.reach, a.y + o[1] * orbit.reach, a.z + o[2] * orbit.reach); c.lookAt(a.x, a.y, a.z); c.updateProjectionMatrix(); c.updateMatrixWorld()
  }
  /** Hạ tường gần mắt và món nội thất chắn chủ thể. Trả về true khi còn đang chuyển. */
  function lower(dt: number, calm: boolean) {
    const o = orbit.out(), m = view!.mode, h = hall!, k = calm || lowered !== m ? 1 : 1 - Math.exp(-dt / 90)
    // Vừa mở hoặc vừa đổi cảnh thì tường gần mắt phải hạ ngay, kẻo che mất tủ trên máy vẽ chậm.
    lowered = m
    let run = false
    const move = (x: { k: number }, to: number) => { if (Math.abs(to - x.k) < 0.004) { if (x.k !== to) { x.k = to; return true } return false } x.k += (to - x.k) * k; run = true; return true }
    let changed = false
    for (const w of h.walls) if (move(w, w.nx * o[0] + w.nz * o[2] > 0.1 ? 0 : 1)) changed = true
    const hw = frame.width / 2, out: V3 = [-o[0], -o[1], -o[2]]
    // Chỉ góc nhìn và khung tủ quyết định che khuất. Vị trí mèo không đổi nội thất.
    const hides = (x: number, y: number, z: number, r: number, tall: number) => m === 'tu' && [0.3, 0.8].some((q) => hitBox([x, y + tall * q, z], out, [-hw - r, -0.2, -0.7], [hw + r, frame.top + 0.3, 0.6]) !== null)
    for (const p of h.props) {
      const x = (p.lo[0] + p.hi[0]) / 2, z = (p.lo[2] + p.hi[2]) / 2
      if (move(p, hides(x, bottom, z, (p.hi[0] - p.lo[0]) / 2, p.hi[1] - p.lo[1]) ? 0 : 1)) changed = true
    }
    if (changed) h.draw()
    // Nhìn gần tủ thì Mây hoặc đứng trọn trong khung, hoặc ra hẳn ngoài; không để mép màn hình cắt ngang người.
    const px = orbit.project([h.doll.x, bottom + 2.5, h.doll.z]).x, half = (1.15 * orbit.H) / orbit.now.span, cut = m === 'tu' && !all && !view!.whole && (px - half < 0 || px + half > orbit.W)
    dollShownInView = !cut && !hides(h.doll.x, bottom, h.doll.z, 0.7, 5)
    closetK = h.space === 'khach' ? 1 : 0
    return run
  }
  const faceTo = (v: V3 | null) => v && ([v[0], v[1] - bottom, v[2]] as V3)
  function draw(t: number): boolean {
    const v = view
    if (!v || !hall) return false
    const now = performance.now(), quiet = now - used > 4000
    if ((v.light || pace.level === 3 || (quiet && !hand)) && t - prev < 30) return true
    const wide = t - prev || 16, dt = Math.min(64, wide)
    prev = t
    if (v.mode === 'meo') {
      const g = orbit.goal, f = fit('meo'), offset = orbit.H < 490 && aspect() > 1 ? g.span * aspect() * 0.1 : 0
      const right = orbit.right(g)
      g.x = f.x - right[0] * offset; g.y = f.y; g.z = f.z - right[2] * offset
    }
    let run = orbit.step(dt, v.calm)
    lens(camera, orbit.W, orbit.H)
    if (roomy()) run = lower(Math.min(400, wide), v.calm) || run
    else { dollShownInView = !v.bare && v.mode !== 'meo'; closetK = v.mode === 'may' || v.mode === 'meo' ? 0 : 1 }
    hall.hide(!roomy()); closet.visible = closetK > 0.5 && hall.space === 'khach'
    set?.show(v.mode === 'may', orbit.now.yaw)

    // Mở tủ một lần khi vào màn. Không chờ: trong lúc mở vẫn chạm và kéo được.
    if (doors) {
      if (!opened) opened = now
      const k = v.calm || v.whole ? 1 : Math.min(1, (now - opened) / OPENING)
      doors.set(k)
      if (k < 1) run = true; else { doors.dispose(); doors = null }
    }
    for (const x of things.values()) if (step(x, now, v.calm, Math.max(5, dt))) run = true
    const { list, px } = visibleBays(), detail = px > 24 || low === still, key = list.join() + detail
    if (key !== seen) { seen = key; dirty = true }
    if (dirty) {
      still!.begin(); if (low !== still) low!.begin()
      shade!.begin()
      for (const x of things.values()) {
        if (x.move !== 'still' || x.sweep || !x.spot || !list.includes(clamp(frame.bayAt(x.now.x), 0, frame.bays - 1))) continue
        put(detail ? still! : low!, x, detail)
        if (x.now.z > -0.4 && x.now.z < 0.5) shade!.add('blob', mat(x.now.x, x.now.y + 0.016, x.now.z + 0.06, shapeOf(x.model).w * x.now.s * 1.35, 0.72 * x.now.s, 1, -Math.PI / 2), '#8a4a5e', 0.5)
      }
      still!.end(); if (low !== still) low!.end(); shade!.end(); dirty = false
    }
    busy.begin(); touch.begin(); under.begin()
    for (const x of things.values()) {
      if ((x.move === 'still' && !x.sweep) || (x === hand && handAt.out)) continue
      if ((v.mode === 'may' || v.mode === 'meo') && x.move !== 'soi') continue
      put(busy, x, true)
      const b = below(x.now), w = shapeOf(x.model).w * x.now.s
      if (b !== null) { const up = Math.min(1, Math.max(0, x.now.y - b)); touch.add('blob', mat(x.now.x, b + 0.02, 0.06, w * (1.35 + up * 0.3), 0.72, 1, -Math.PI / 2), '#8a4a5e', 0.5 - up * 0.22) }
    }
    if (look) { const o = orbit.out(), n = orbit.now, s = n.span * 1.25; touch.add('blob', M.compose(P.set(n.x + o[0] * 24, n.y + o[1] * 24, n.z + o[2] * 24), Q.copy(camera.quaternion), S.set(s, s, 1)), '#fffaf2', 0.96) }
    if (hand) {
      over = target()
      if (over) {
        // Bóng trung tính theo cỡ món, giống nhau dù đúng hay sai mẫu.
        const a = over.spot, s = shapeOf(hand.model), z = a.z > 0.5 || a.z < -0.6 ? a.z : -0.44
        touch.add('panel', mat(a.x, a.y + (s.h * a.s) / 2, z, s.w * a.s * 1.2, s.h * a.s * 1.08, 1, 0, z < -0.6 ? Math.PI : 0), '#6b3f58', 0.24)
        if (z === -0.44) touch.add('ring', mat(a.x, a.y + 0.03, 0.05, Math.max(0.6, s.w * a.s * 1.1), 0.84, 1, -Math.PI / 2), '#6b3f58', 0.55)
      }
    }
    if (v.hint !== null && frame.slots[v.hint]) { const a = frame.slots[v.hint]; touch.add('panel', mat(a.x, a.y + 0.75, -0.43, a.w, 1.45, 1), '#ffb52e', 0.5 + (v.calm ? 0 : Math.sin(now / 160) * 0.18)); run = true }
    for (const i of v.wait) { const a = frame.slots[i]; if (a) touch.add('ring', mat(a.x, a.y + 0.03, 0.05, a.w, 0.86, 1, -Math.PI / 2), '#e0912a', 0.8) }
    if (sparks.length) {
      const r = orbit.right()
      for (let i = sparks.length - 1; i >= 0; i--) {
        const p = sparks[i], a = (now - p.t) / (p.tim ? 1200 : 520)
        if (a >= 1) { sparks.splice(i, 1); continue }
        const s = (p.tim ? 0.42 : 0.17) * Math.sin(Math.PI * Math.min(1, a * 1.15 + 0.1)), e = p.vx * a * 0.5
        busy.add(p.tim ? 'heart' : 'star', mat(p.x + r[0] * e, p.y + p.vy * a * (p.tim ? 1.4 : 0.5) - (p.tim ? 0 : a * a * 0.35), p.z + r[2] * e, s, s, 0.08, 0, orbit.now.yaw, p.tim ? 0 : a * 3), p.tim ? '#ff6f97' : i % 2 ? '#fff3b8' : '#ffd0e0', p.tim ? 'gloss' : 'metal', { glow: p.tim ? 0.6 : 1.4, sweep: 0, x: 0, y: 0 })
      }
      run = true
    }

    // Mây và Mochi
    living.begin()
    if (catShown()) {
      if (!(v.calm && cat.quiet)) { cat.tick(dt / 1000); if (!cat.quiet) run = true }
      for (const e of cat.events.splice(0)) { if (e === 'tim' || e === 'an') { const p = mochi.point('tran'); sparks.push({ x: p[0], y: p[1] + 0.35, z: p[2], vx: 0.2, vy: 0.9, t: now, tim: true }) } on.cat?.(e) }
      mochi.draw(cat, living, under, v.calm, bottom)
      const b = cat.ball
      if (v.mode === 'meo') {
        const x = cat.x, y = bottom + (cat.mode === 'vo' ? 0 : cat.y), z = cat.z
        living.add('tube', mat(x, y - 0.15, z, 22, 0.1, 22), '#f6dfdf', 'cloth')
        living.add('tube', mat(x, y - 0.065, z, 3.64, 0.13, 3.64), '#d9b5e3', 'cloth')
        living.add('tube', mat(x, y - 0.027, z, 3.45, 0.06, 3.45), '#f5dafa', 'cloth')
        for (let i = 0; i < 20; i++) {
          const a = i * Math.PI / 10
          living.add('bead', mat(x+1.58*Math.sin(a), y+0.006, z+1.58*Math.cos(a), 0.16, 0.012, 0.05, 0, a), '#fff8ed', 'matte')
        }
      } else if (!v.still) {
        living.add('ball', mat(b.x, b.y + bottom, b.z, 0.52, 0.52, 0.52), '#ffcf7a', 'gloss')
        for (let i = 0; i < 2; i++) living.add('torus', mat(b.x, b.y + bottom, b.z, 0.555, 0.09, 0.555, b.spin * Math.cos(cat.yaw) + i * 1.57, 0, b.spin * Math.sin(cat.yaw)), '#ff8cae', 'gloss')
        under.add('blob', mat(b.x, bottom + 0.1, b.z, 0.8, 0.8, 1, -Math.PI / 2), '#6b3f58', 0.4)
      }
      if (wand) {
        const [x, y, z] = wand, r = orbit.right(), w = Math.sin(now / 90) * 0.12
        for (const [i, c] of [[-1, '#ff8cae'], [0, '#ffcf7a'], [1, '#a8e5d3']] as const) living.add('pill', mat(x + r[0] * i * 0.13, y - 0.14, z + r[2] * i * 0.13, 0.14, 0.52, 0.14, 0, orbit.now.yaw, i * 0.4 + w), c, 'gloss')
        living.add('ball', mat(x, y + 0.12, z, 0.24, 0.24, 0.24), '#fff0de', 'gloss')
        for (let i = 1; i <= 5; i++) living.add('bead', mat(x + r[0] * i * 0.1, y + 0.12 + i * 0.32, z + r[2] * i * 0.1, 0.05, 0.36, 0.05), '#c99b66', 'matte')
        under.add('blob', mat(x, bottom + 0.1, z, 0.6, 0.6, 1, -Math.PI / 2), '#6b3f58', 0.3)
      }
      if (cat.treat) { const [x, y, z] = cat.treat; living.add('star', mat(x, y + bottom, z, 0.4, 0.4, 0.16, 0, orbit.now.yaw), '#e8a86a', 'matte'); living.add('bead', mat(x, y + bottom + 0.02, z, 0.13, 0.13, 0.24), '#ff8cae', 'gloss') }
      if (comb) { const [x, y, z] = comb, o = orbit.out(), q = 0.16, yaw = orbit.now.yaw; living.add('box', mat(x + o[0] * q, y + o[1] * q + 0.1, z + o[2] * q, 0.62, 0.24, 0.2, 0, yaw), '#c9b9ff', 'gloss'); living.add('pill', mat(x + o[0] * (q + 0.1), y + 0.32, z + o[2] * (q + 0.1), 0.17, 0.55, 0.15, 0, yaw), '#b9a5f2', 'gloss') }
    }
    if (dollShown()) {
      const p = hall.doll
      const livingRoom = v.mode === 'phong' && !v.still
      let walking = false
      if (livingRoom) {
        const hour = new Date().getHours()
        const night = hour >= 21 || hour < 6
        if (!dollAt.ready) {
          dollAt.ready = true
          dollManual = false
          if (night && hall.spots.giuong) {
            const s = hall.spots.giuong
            Object.assign(dollAt, { x: s.x, y: s.y ?? 0, z: s.z, yaw: s.yaw, gx: s.x, gy: s.y ?? 0, gz: s.z, gyaw: s.yaw, sleepPitch: -Math.PI / 2 })
            dollAct = 'ngu'; dollActStart = now; dollActBeat = now
          } else {
            const s = hall.spots.dung ?? { x: hall.doll.x, z: hall.doll.z, yaw: hall.doll.yaw, y: 0 }
            Object.assign(dollAt, { x: s.x, y: 0, z: s.z, yaw: s.yaw, gx: s.x, gy: 0, gz: s.z, gyaw: s.yaw, sleepPitch: 0 })
            dollAct = hour >= 6 && hour < 8 ? 'vuon' : null
            dollActStart = now; dollActBeat = now; autoNext = now + 12_000
          }
        }
        // Lịch sinh hoạt tự nhiên theo từng phòng & giờ thực tế khi người chơi không khóa thủ công.
        if (!dollManual) {
          if (night && hall.spots.giuong && dollAct !== 'ngu') {
            api.perform('ngu', false)
          } else if (!night && dollAct === 'ngu') {
            api.perform('vuon', false)
            autoNext = now + 9_000
          } else if ((!night || !hall.spots.giuong) && now >= autoNext) {
            const routine: (DollAct | null)[] = hall.space === 'ngu' ? ['ngoi', 'uong', 'vuon', null] : hall.space === 'tam' ? ['tam', 'rua', null] : ['ngoi', 'meo', null, 'vuon']
            api.perform(routine[autoStep++ % routine.length], false)
            autoNext = now + 16_000
          }
        }
        const dx = dollAt.gx - dollAt.x, dz = dollAt.gz - dollAt.z, dist = Math.hypot(dx, dz)
        const sec = dt / 1000
        if (dist > 0.08) {
          walking = true
          // Rời giường/ghế trước rồi bước đi tự nhiên.
          dollAt.sleepPitch += (0 - dollAt.sleepPitch) * (1 - Math.exp(-dt / 90))
          dollAt.y += (0 - dollAt.y) * (1 - Math.exp(-dt / 100))
          const stepDist = Math.min(dist, 2.35 * sec)
          dollAt.x += (dx / dist) * stepDist; dollAt.z += (dz / dist) * stepDist
          const walkYaw = Math.atan2(dx, dz)
          dollAt.yaw += (nearest(dollAt.yaw, walkYaw) - dollAt.yaw) * (1 - Math.exp(-dt / 90))
          gesture.dist += stepDist
          gesture.go += (1 - gesture.go) * (1 - Math.exp(-dt / 90))
          turnedGoal = 0; turned = 0; turnedVel = 0
        } else {
          gesture.go += (0 - gesture.go) * (1 - Math.exp(-dt / 90))
          dollAt.y += (dollAt.gy - dollAt.y) * (1 - Math.exp(-dt / 110))
          dollAt.yaw += (nearest(dollAt.yaw, dollAt.gyaw) - dollAt.yaw) * (1 - Math.exp(-dt / 110))
          const wantPitch = dollAct === 'ngu' ? -Math.PI / 2 : 0
          dollAt.sleepPitch += (wantPitch - dollAt.sleepPitch) * (1 - Math.exp(-dt / 120))
        }
        doll.root.position.set(dollAt.x, bottom + 0.02 + dollAt.y, dollAt.z)
        doll.root.rotation.set(dollAt.sleepPitch, dollAt.yaw + turned, 0)
      } else {
        gesture.go = 0
        doll.root.position.set(p.x, bottom + (v.mode === 'may' ? 0.06 : 0.02), p.z)
        doll.root.rotation.set(0, p.yaw + turned, 0)
      }
      // Tự đổi trang phục phù hợp khi tắm bồn (khăn tắm) hoặc khi ngủ (đồ ngủ gọn dưới chăn, không bị váy phồng xuyên chăn).
      const outfitMode = !livingRoom || walking ? 'full' : dollAct === 'tam' ? 'bath' : dollAct === 'ngu' ? 'sleep' : 'full'
      if (v.outfit !== lastOutfit || outfitMode !== lastOutfitMode) {
        lastOutfit = v.outfit; lastOutfitMode = outfitMode
        const effective: Outfit = outfitMode === 'bath' || outfitMode === 'sleep'
          ? { hair: v.outfit.hair, ...(v.outfit.head ? { head: v.outfit.head } : {}) }
          : v.outfit
        const k = JSON.stringify(effective)
        if (k !== worn) { worn = k; doll.dress(effective, null) }
      }
      if (Math.abs(turnedVel) > 1e-5) {
        turnedGoal += turnedVel * dt
        turnedVel *= Math.exp(-dt / 210)
        if (Math.abs(turnedVel) < 1e-4) turnedVel = 0
      }
      const turnEase = v.calm ? 1 : 1 - Math.exp(-dt / 42)
      turned += (turnedGoal - turned) * turnEase
      if (Math.abs(turnedGoal - turned) < 1e-4) turned = turnedGoal
      if (!livingRoom) doll.root.rotation.y = p.yaw + turned
      else doll.root.rotation.y = dollAt.yaw + turned
      const curX = doll.root.position.x, curZ = doll.root.position.z
      if (dollAct && !walking) {
        const elapsed = now - dollActStart
        gesture.act = dollAct; gesture.actT = elapsed / 1000
        const sparkGap = dollAct === 'ngu' ? 1100 : dollAct === 'tam' || dollAct === 'rua' ? 340 : 450
        if (!v.calm && now - dollActSpark > sparkGap) {
          dollActSpark = now
          const side = (Math.random() - 0.5) * 1.4
          const sx = dollAct === 'meo' ? (curX + cat.x) / 2 + side * 0.5 : curX + side * 0.6
          const sz = dollAct === 'meo' ? (curZ + cat.z) / 2 : curZ + (dollAct === 'ngu' ? -0.3 : 0.5)
          sparks.push({ x: sx, y: bottom + (dollAct === 'meo' ? 1.5 : dollAct === 'ngu' ? 2.1 : dollAct === 'tam' ? 1.9 : 2.8) + Math.random() * 0.9, z: sz, vx: side * 0.25, vy: dollAct === 'ngu' ? 0.65 : 1.05, t: now, tim: dollAct === 'hat' || dollAct === 'votay' || dollAct === 'meo' || dollAct === 'tam' })
        }
        // Chơi liên tục với Mochi: mỗi ~2.6 giây Mochi lại phản hồi đáng yêu cho tới khi người chơi tắt đi!
        if (livingRoom && now - dollActBeat > 2600) {
          dollActBeat = now
          if (dollAct === 'ngu') {
            if (cat.mode !== 'nam' && !cat.busy) cat.goTo(cat.world.spots.o)
          } else {
            cat.watch([curX, 1.8, curZ], 3.2)
            if (dollAct === 'meo') {
              const tx = curX + Math.sin(dollAt.yaw) * 1.55, tz = curZ + Math.cos(dollAt.yaw) * 1.55
              if (Math.hypot(cat.x - tx, cat.z - tz) > 1.35) cat.call(tx, tz)
              else {
                const turn = (dollActStep++ % 3)
                if (turn === 0) { cat.meow(); cat.highFive() }
                else if (turn === 1) cat.spinJump()
                else cat.cheer()
              }
              const toCat = Math.atan2(cat.x - curX, cat.z - curZ)
              dollAt.gyaw = toCat
            } else if (dollAct === 'nhay') {
              cat.spinJump()
            } else if (dollAct === 'votay') {
              cat.party()
            } else if (dollAct === 'hat') {
              cat.cheer()
            }
          }
        }
      } else {
        gesture.act = null; gesture.actT = 0
      }
      const aim = hand?.now
      const watch = livingRoom && !walking && dollAct !== 'ngu' && Math.hypot(cat.x - curX, cat.z - curZ) < 4
      const gaze = aim || (watch ? cat : null)
      const delta = gaze ? nearest(0, Math.atan2(gaze.x - curX, gaze.z - curZ) - doll.root.rotation.y) : 0
      const ease = v.calm ? 1 : 1 - Math.exp(-dt / 105)
      gesture.turn += ((v.mode === 'may' || walking || dollAct === 'ngu' ? 0 : clamp(delta, -0.55, 0.55)) - gesture.turn) * ease
      gesture.reach += ((aim && !v.calm ? 0.85 : 0) - gesture.reach) * ease
      gesture.up += ((watch ? -0.15 : 0) - gesture.up) * ease
      doll.draw(living, under, now, v.pose, v.calm, gesture)
    }
    living.end(); busy.end(); touch.end(); under.end()
    renderer.render(scene, camera)
    on.draw?.()
    if (!drawn) drawn = true
    return !v.calm || run || !!hand || !!look || !!dollAct || Math.abs(turnedGoal - turned) > 1e-4 || Math.abs(turnedVel) > 1e-5
  }
  const gesture = { ...DOLL_REST }
  const dollAt = { x: 0, y: 0, z: 0, yaw: 0, gx: 0, gy: 0, gz: 0, gyaw: 0, ready: false, sleepPitch: 0 }
  let lowered: Mode | null = null, turned = 0, turnedGoal = 0, turnedVel = 0, lastOutfit: Outfit | null = null, lastOutfitMode = 'full', dollAct: DollAct | null = null, dollManual = false, dollActStart = 0, dollActSpark = 0, dollActBeat = 0, dollActStep = 0, autoNext = 0, autoStep = 0, rub: { x: number; y: number; lx: number; ly: number } | null = null

  const api = {
    on, orbit, pick, draw, pace,
    get cat() { return cat }, get frame() { return frame }, get hall() { return hall! }, get bottom() { return bottom },
    ready: () => !!view,
    resize(w: number, h: number) {
      const first = orbit.W === 1
      orbit.W = w; orbit.H = h
      if (!view) return
      limits(view.mode)
      if (fitted || first) { const a = fit(view.mode); if (row && view.mode === 'tu' && !all) a.y = tierY(frame, a, row); orbit.fly(a); if (first) orbit.snap(); else { orbit.now.span = orbit.goal.span; orbit.now.x = orbit.goal.x; orbit.now.y = orbit.goal.y; orbit.now.z = orbit.goal.z } } else { orbit.goal.span = clamp(orbit.goal.span, orbit.near, orbit.far); clampAim() }
      tell()
    },
    show(v: Show) {
      const old = view, fresh = v.epoch !== epoch || v.plan.key !== planKey, first = !old
      if (v.plan.key !== planKey) {
        if (old) keep(old.mode, planKey)
        const looks = planKey ? { yaw: orbit.now.yaw, pitch: orbit.now.pitch } : null
        build(v.plan); view = v; enter(v.mode, first)
        // Tủ mới có tâm khác tủ cũ: giữ góc đang nhìn rồi bay tiếp từ đó.
        if (looks) Object.assign(orbit.now, looks)
      } else if (old && old.mode !== v.mode) { keep(old.mode, planKey); view = v; enter(v.mode, false) } else view = v
      if (old && old.bare !== v.bare && fitted) refit()
      if (v.mode === 'may' ? setKind !== v.set || !set : false) { set?.dispose(); setKind = v.set; set = buildSet(kit, scene, v.set ?? 'dau', { x: hall!.doll.x, y: bottom, z: hall!.doll.z }) }
      const plan = v.plan
      scene.background = new T.Color(v.mode === 'meo' ? '#ffdfeb' : v.mode === 'may' ? SKY[v.set ?? 'dau'].sky : plan.accent !== undefined ? ACCENT[plan.accent % ACCENT.length] : '#fff1ea').lerp(new T.Color('#ffffff'), v.mode === 'may' ? 0 : 0.35)
      cat.still = v.still
      if (v.mode !== 'meo') cat.grooming = cat.brushing = false
      else if (!cat.grooming) cat.beginCare()
      if (old?.mode !== v.mode && (cat.grooming || old?.mode === 'meo')) orbit.snap()
      epoch = v.epoch; stock(v.items.length)
      const at = new Map(v.items.map((x) => [x.id, x]))
      if (fresh) { for (const id of [...things.keys()]) if (!at.has(id) && things.get(id) !== hand) things.delete(id); dirty = true }
      const moved: Thing[] = []
      for (const [id, x] of at) {
        const t = things.get(id), s = place(x)
        if (!t) {
          const n = spawn(id, x.model, x.cell, rest(s)); n.spot = s
          if (!fresh) { const f = v.bagAt(x.model); n.now = fromPage(f.x, f.y); n.burst = true; send(n, 'arc', rest(s), 240, 0.35) }
          dirty = true
        } else {
          const same = !!t.spot && t.cell === x.cell && t.model === x.model && Math.abs(t.spot.x - s.x) + Math.abs(t.spot.y - s.y) + Math.abs(t.spot.z - s.z) + Math.abs(t.spot.s - s.s) + Math.abs(t.spot.r - s.r) < 1e-6
          t.cell = x.cell; t.model = x.model; t.spot = s
          if (fresh && t !== hand) { t.now = rest(s); t.move = 'still'; t.sweep = 0; dirty = true } else if (!same) moved.push(t)
        }
      }
      for (const t of moved) {
        t.burst = true
        if (t === hand || t.move === 'drag') { hand = null; send(t, 'drop', rest(t.spot!), 165, 0.095) }
        // Hai món đổi chỗ đi hai cung khác nhau: một cao ở trước, một thấp hơn.
        else { const far = Math.hypot(t.spot!.x - t.now.x, t.spot!.y - t.now.y) > 0.6; send(t, 'arc', rest(t.spot!), far ? 270 : 150, !far ? 0 : moved.length > 1 && t !== moved[0] ? 0.22 : 0.5, far && moved.length > 1 ? (t === moved[0] ? -1 : 1) : 0) }
      }
      for (const t of [...things.values()]) {
        if (at.has(t.id) || t.move === 'bag') continue
        t.cell = -1; t.spot = null
        if (t === hand || t === look) continue
        const p = v.bagAt(t.model)
        send(t, 'bag', { ...fromPage(p.x, p.y), s: 0.35 }, 200, 0.25)
      }
      for (const t of things.values()) {
        if (t === hand || t === look || !t.spot) continue
        if (t.id === v.held || t.id === press) { if (t.move !== 'lift' && t.move !== 'hold') send(t, 'lift', lifted(t.spot), 110) } else if (t.move === 'lift' || t.move === 'hold') send(t, 'home', rest(t.spot), 170)
      }
      wake()
    },

    /** Đổi chế độ hình giữa màn: tủ đã mở sẵn, không diễn lại cảnh mở. */
    settle() { doors?.dispose(); doors = null; /* Đang soi món mà rời cảnh thì món về chỗ cũ, không sót lại giữa phòng. */ if (look) this.done() },
    // ── Món đồ
    /** Phản hồi ngay khi vừa chạm, trước khi biết là kéo hay chạm. */
    press(id: number | null) {
      const old = press === null ? undefined : things.get(press), t = id === null ? undefined : things.get(id)
      press = id
      if (t?.spot && t.move !== 'lift' && t.move !== 'hold' && t !== hand) send(t, 'lift', lifted(t.spot), 110)
      if (old?.spot && old !== t && old !== hand && old.id !== view?.held && (old.move === 'lift' || old.move === 'hold')) send(old, 'home', rest(old.spot), 170)
    },
    /** Bắt đầu kéo. Món đang diễn hoạt thì tiếp tục từ đúng chỗ đang hiển thị. */
    grab(id: number, model: string, x: number, y: number, lift: number) {
      const r = renderer.domElement.getBoundingClientRect()
      handAt = { x: x - r.left, y: y - r.top, lift, out: false }; press = null
      hand = things.get(id) ?? spawn(id, model, -1, { ...fromPage(x, y), s: 0.8 })
      hand.move = 'drag'; hand.sweep = 0; hand.vx = 0; dirty = true; wake()
    },
    drag(x: number, y: number, out: boolean) { const r = renderer.domElement.getBoundingClientRect(); handAt.x = x - r.left; handAt.y = y - r.top; handAt.out = out; wake() },
    /** Chỗ đang nằm dưới món cầm trên tay. */
    aimed(): Goal | null { if (hand && view) step(hand, performance.now(), view.calm, 16); return target()?.goal ?? null },
    /** Buông tay. Nếu lệnh không đổi chỗ món này thì đưa nó về điểm xuất phát. */
    release(bagAt?: { x: number; y: number }) {
      const t = hand
      hand = null; over = null
      if (!t || t.move !== 'drag') return
      if (t.spot) { t.burst = false; send(t, 'home', rest(t.spot), 190, 0.1) } else if (bagAt) send(t, 'bag', { ...fromPage(bagAt.x, bagAt.y), s: 0.35 }, 190)
      else { things.delete(t.id); dirty = true }
      wake()
    },
    /** Soi một món: phóng to trước mắt và xoay đủ mọi phía. */
    inspect(id: number, model: string, from: { x: number; y: number }) { look = things.get(id) ?? spawn(id, model, -1, fromPage(from.x, from.y)); press = null; look.move = 'soi'; look.t0 = performance.now(); spin = 0; tip = orbit.now.pitch * 0.4; dirty = true; wake() },
    spin(dx: number, dy: number) { spin += dx * 0.00715; tip = clamp(tip + dy * 0.0052, -0.9, 1.1); wake() },
    done(bagAt?: { x: number; y: number }) { const t = look; look = null; if (!t) return; if (t.spot) send(t, 'home', rest(t.spot), 220, 0) ; else if (bagAt) send(t, 'bag', { ...fromPage(bagAt.x, bagAt.y), s: 0.35 }, 220); else things.delete(t.id); wake() },
    get looking() { return !!look }, get holding() { return !!hand },

    // ── Máy quay
    info: (): ViewInfo => ({ ...infoNow }),
    scale: () => orbit.H / orbit.now.span,
    turn(dx: number, dy: number, dt?: number) { before = null; orbit.turn(dx, Math.abs(dy) < Math.abs(dx) * 0.32 ? 0 : dy * 0.45, dt); tell(); wake() },
    let(go: boolean) { orbit.let(go && !view?.calm); wake() },
    pan(dx: number, dy: number) {
      orbit.pan(dx, dy, view?.mode === 'phong'); clampAim(); Object.assign(orbit.now, { x: orbit.goal.x, y: orbit.goal.y, z: orbit.goal.z }); fitted = false
      if (view?.mode === 'tu' && !all) bay = clamp(frame.bayAt(orbit.goal.x), 0, frame.bays - 1)
      tell(); wake()
    },
    zoomAt(f: number, px?: number, py?: number) { if (all) all = false; orbit.zoomAt(f, px, py); clampAim(); fitted = false; if (view?.mode === 'tu') bay = clamp(frame.bayAt(orbit.goal.x), 0, frame.bays - 1); tell(); wake() },
    fit() { all = false; refit() },
    overview() { all = !all; refit() },
    front() { before = { yaw: orbit.goal.yaw, pitch: orbit.goal.pitch }; const s = start(view!.mode); if (view!.mode === 'may') { turnedGoal = 0; turnedVel = 0 } go(s) },
    /** Trở về góc trước khi bấm chính diện. */
    previous() { if (before) { const b = before; before = null; go(b) } },
    hasPrevious: () => !!before,
    rotate(by: number, tilt = 0) { before = null; go({ yaw: orbit.goal.yaw + by, pitch: orbit.goal.pitch + tilt }) },
    /** Đặt thẳng góc nhìn, dùng cho kiểm thử và ảnh mở lại. */
    aim(a: Partial<Aim>, snap = false) { fitted = false; orbit.fly(a); if (snap) orbit.snap(); tell(); wake() },
    where: () => ({ ...orbit.goal }),
    bay(b: number) { all = false; bay = clamp(b, 0, frame.bays - 1); if (fitted) refit(); else { go({ x: frame.bayX(bay), z: 0 }) } },
    /** Đưa một tầng của khoang đang xem vào khung, khi tủ cao hơn khung. */
    tier(t: number) { if (all || view?.mode !== 'tu') return; row = t; const f = fit('tu'), g = fitted ? f : { ...f, span: orbit.goal.span }; go({ y: tierY(frame, g, t) }) },
    /** Sang khoang kế bên khi giữ món ở mép. Trả về false nếu đã hết khoang. */
    next(dir: number) { const way = Math.cos(orbit.now.yaw) < 0 ? -dir : dir, b = paired() && fitted ? bay - (bay % 2) + way * 2 : bay + way; if (b < 0 || b >= frame.bays) return false; api.bay(b); return true },
    project: (p: V3) => orbit.project(p),
    /** Điểm của một món hoặc một ô trên màn hình. */
    locate(i: number) { const c = frame.slots[i]; return c ? orbit.project([c.x, c.y + 0.55, 0.1]) : null },
    spotOf(id: number) { const t = things.get(id); return t ? orbit.project([t.now.x, t.now.y + (shapeOf(t.model).h * t.now.s) / 2, t.now.z]) : null },

    // ── Mây
    twirl(dx: number, dt = 16) {
      const step = dx * 0.0082
      turnedGoal += step
      const inst = step / Math.max(8, Math.min(60, dt))
      turnedVel = turnedVel * 0.55 + inst * 0.45
      wake()
    },
    twirlLet(go: boolean) {
      if (!go || view?.calm) turnedVel = 0
      else turnedVel = clamp(turnedVel, -0.012, 0.012)
      wake()
    },
    perform(act: DollAct | null, manual = true) {
      dollAct = act
      dollManual = manual && act !== null
      if (!manual && !act) autoNext = performance.now() + 14_000
      if (manual && !act) autoNext = performance.now() + 18_000
      dollActStart = performance.now()
      dollActSpark = 0
      dollActBeat = performance.now()
      dollActStep = 0
      if (view?.mode === 'phong' && hall) {
        const key = act === 'ngu' ? 'giuong' : act === 'ngoi' ? 'ghe' : act === 'uong' ? 'ban' : act === 'tam' ? 'tam' : act === 'rua' ? 'rua' : act === 'vesinh' ? 'vesinh' : act === 'meo' || act === 'nhay' || act === 'hat' || act === 'votay' ? 'tham' : 'dung'
        const s = hall.spots[key] ?? hall.spots.dung ?? { x: hall.doll.x, z: hall.doll.z, yaw: hall.doll.yaw, y: 0 }
        dollAt.gx = s.x; dollAt.gy = s.y ?? 0; dollAt.gz = s.z; dollAt.gyaw = s.yaw
        if (act === 'meo') {
          const tx = s.x + Math.sin(s.yaw) * 1.55, tz = s.z + Math.cos(s.yaw) * 1.55
          cat.call(tx, tz)
          cat.meow()
          cat.highFive()
        } else if (act === 'nhay') {
          cat.spinJump()
        } else if (act === 'votay') {
          cat.party()
        } else if (act === 'ngu') {
          if (!cat.busy) cat.goTo(cat.world.spots.o)
        } else if (act) {
          cat.cheer()
        }
      }
      wake()
    },
    get life() { return { act: dollAct, manual: dollManual, sleeping: dollAct === 'ngu' && Math.abs(dollAt.sleepPitch) > 0.8 } },
    dollHead() {
      const p = doll.root.position
      if (dollAct === 'ngu' && Math.abs(dollAt.sleepPitch) > 0.8) return orbit.project([p.x, p.y + 1.0, p.z - 3.2])
      return orbit.project([p.x, p.y + 4.0, p.z])
    },
    get turned() { return turnedGoal }, set turned(v: number) { turned = turnedGoal = v; turnedVel = 0 },

    // ── Mochi
    tool(t: Tool) {
      cat.brushing = t === 'luoc'
      if (view?.mode === 'meo' && t !== 'can-cau') {
        const brush = t === 'luoc'
        orbit.fly({ yaw: cat.yaw + (brush ? 1.26 : 0.12), pitch: brush ? 0.44 : 0.18 })
      }
      tool = t; rub = null; cat.feel(null); wand = comb = null; cat.feather = null; cat.treat = null; wake() },
    /** Tay hoặc lược đang ở điểm này. Trả về vùng chạm, null nếu trượt khỏi mèo. */
    feel(px: number, py: number): Zone | null {
      const { o, d } = orbit.ray(px, py), old = cat.touching
      let h = mochi.hit(o, d, tool === 'luoc', old?.zone)
      // Project the visible spine so a brush can reach the shoulder beside the head.
      if (tool === 'luoc') {
        const a = orbit.project(mochi.point('lung', 0)), b = orbit.project(mochi.point('lung', 1))
        const dx = b.x - a.x, dy = b.y - a.y, len = dx * dx + dy * dy
        const s = clamp(((px - a.x) * dx + (py - a.y) * dy) / Math.max(1, len), 0, 1)
        const u = orbit.H / orbit.now.span
        if (len > 0.09 * u * u && Math.hypot(px - a.x - s * dx, py - a.y - s * dy) < 0.4 * u)
          h = { t: 0, touch: { zone: 'lung', s, p: [s, 0, 0], brush: true } }
      }
      // Mèo dụi thì đầu đi, tay vẫn ở đó: chỉ đổi vùng hoặc tính là trượt khi chính ngón tay đã đi đủ xa.
      const near = old && rub && Math.hypot(px - rub.x, py - rub.y) < (0.5 * orbit.H) / orbit.now.span
      if (near && old.zone !== 'lung' && old.zone !== 'duoi') { if (!h) h = { t: 0, touch: { ...old } }; else h.touch.zone = old.zone }
      else rub = h ? { x: px, y: py, lx: rub?.lx ?? px, ly: rub?.ly ?? py } : null
      if (h && rub) {
        // Tốc độ vuốt tính theo ngón tay. Lấy điểm chạm trên đầu thì mỗi lần mèo cựa mình lại bị coi là vuốt quá nhanh.
        if (old) { const u = orbit.now.span / orbit.H; h.touch.p = [old.p[0] + (px - rub.lx) * u, old.p[1] - (py - rub.ly) * u, old.p[2]] }
        rub.lx = px; rub.ly = py
      }
      const contact = h?.touch && (tool === 'luoc' && h.touch.zone !== 'lung' || tool === 'khan' && ['lung', 'duoi'].includes(h.touch.zone)) ? null : h?.touch ?? null
      cat.feel(contact ? { ...contact, wipe: tool === 'khan' } : null)
      comb = h && contact && tool === 'luoc' ? mochi.point('lung', contact.s) : null
      wake(); return contact?.zone ?? null
    },
    offerTreat() { const ok = cat.offerTreat(); if (ok) wake(); return ok },
    unfeel() { rub = null; cat.feel(null); comb = null; wake() },
    /** Đưa cần câu hoặc bánh theo ngón tay, trong mặt phẳng đi qua mèo. */
    lure(px: number, py: number) {
      const { o, d } = orbit.ray(px, py), b = cat.world.bounds, y = tool === 'banh' ? cat.mouth()[1] : 0.55, k = (y + bottom - o[1]) / Math.min(-0.05, d[1]); let x = o[0] + d[0] * k, z = o[2] + d[2] * k
      if (tool === 'banh' && cat.busy) return
      if (tool === 'banh') { const m = cat.mouth(), out = orbit.out(), q = ((m[0] - o[0]) * out[0] + (m[1] + bottom - o[1]) * out[1] + (m[2] - o[2]) * out[2]) / (d[0] * out[0] + d[1] * out[1] + d[2] * out[2]); cat.treat = [o[0] + d[0] * q, clamp(o[1] + d[1] * q - bottom, 0.15, 2.4), o[2] + d[2] * q] }
      else { x = clamp(x, b.x0, b.x1); z = clamp(z, b.z0, b.z1); wand = [x, y + bottom, z]; cat.feather = [x, y, z] }
      wake()
    },
    unlure(cancel = false) { wand = null; cat.feather = null; cat.releaseTreat(cancel); wake() },
    /** Cầm bóng lăn trên sàn; vx, vz là vận tốc lúc buông. */
    ball(px: number, py: number) { const { o, d } = orbit.ray(px, py), k = (bottom + 0.26 - o[1]) / Math.min(-0.05, d[1]), b = cat.ball, w = cat.world.bounds; b.held = true; b.vx = b.vz = 0; b.x = clamp(o[0] + d[0] * k, w.x0, w.x1); b.z = clamp(o[2] + d[2] * k, w.z0, w.z1); wake() },
    roll(vx: number, vz: number) { const b = cat.ball, v = Math.hypot(vx, vz), k = v > 6 ? 6 / v : 1; b.held = false; b.vx = vx * k; b.vz = vz * k; wake() },
    cheer() { cat.cheer(); const p = mochi.point('tran'); sparks.push({ x: p[0], y: p[1] + 0.35, z: p[2], vx: 0, vy: 0.9, t: performance.now(), tim: true }); wake() },
    /** Mừng xong màn: Mochi nhảy lên và mỗi khoang bung sao trên nóc. */
    party() {
      cat.party()
      if (!view?.calm) for (let b = 0; b < frame.bays; b++) for (let i = 0; i < 6; i++) sparks.push({ x: frame.bayX(b) + (i - 2.5) * 0.9, y: frame.top + 0.3, z: 0.8, vx: (i - 2.5) * 0.5, vy: 1.6 + (i % 2) * 0.6, t: performance.now() + i * 40, tim: i % 3 === 0 })
      wake()
    },
    callCat() {
      const rug = cat.world.spots.tham
      if (!cat.busy) { cat.goTo(rug); cat.cheer(); wake() }
    },
    catMeow() {
      cat.meow()
      const p = mochi.point('tran')
      sparks.push({ x: p[0], y: p[1] + 0.35, z: p[2], vx: 0, vy: 0.95, t: performance.now(), tim: true })
      wake()
    },
    catWave() {
      cat.highFive()
      const p = mochi.point('tran')
      for (let i = 0; i < 3; i++) sparks.push({ x: p[0] + (i - 1) * 0.25, y: p[1] + 0.25, z: p[2] + 0.2, vx: (i - 1) * 0.3, vy: 1.05, t: performance.now() + i * 60, tim: i === 1 })
      wake()
    },
    catSpin() {
      cat.spinJump()
      const p = mochi.point('tran')
      for (let i = 0; i < 5; i++) sparks.push({ x: p[0] + (i - 2) * 0.24, y: p[1] + 0.2, z: p[2], vx: (i - 2) * 0.45, vy: 1.35, t: performance.now() + i * 45, tim: i % 2 === 0 })
      wake()
    },
    catToss() {
      const w = cat.world.bounds, fx = Math.sin(cat.yaw), fz = Math.cos(cat.yaw)
      cat.ball.held = false
      cat.ball.x = clamp(cat.x + fx * 1.1, w.x0 + 0.2, w.x1 - 0.2)
      cat.ball.z = clamp(cat.z + fz * 1.1, w.z0 + 0.2, w.z1 - 0.2)
      cat.ball.vx = fx * 2.4 + (Math.random() - 0.5) * 1.4
      cat.ball.vz = fz * 2.4 + (Math.random() - 0.5) * 1.4
      cat.cheer()
      wake()
    },
    catNap() {
      const sleeping = cat.nap()
      wake()
      return sleeping
    },
    goTo(s: Place) { cat.goTo(s); wake() },
    catPoint: (z: Zone, s?: number) => orbit.project(mochi.point(z, s)),
    faceTo,

    // ── Ảnh và số đo
    /** Chụp đúng góc đang thấy, không kèm vệt chọn hay nút. */
    photo(w: number, h: number): HTMLCanvasElement {
      const c = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 160), a = { ...orbit.now }, screen = aspect(), want = w / h
      if (want < screen) a.span *= Math.min(screen / want, 1.18)
      else if (view?.mode === 'phong') a.span *= Math.max(screen / want, 0.5)
      lens(c, w, h, a); touch.show(false); hall!.hide(!roomy())
      const bg = '#' + (scene.background as T.Color).getHexString(), out = shoot(scene, c, w, h, bg)
      touch.show(true); wake()
      return out
    },
    stats: () => ({ ...pace.stats(renderer), things: things.size, moving: [...things.values()].filter((t) => t.move !== 'still').length, living: living.dropped, still: still?.dropped ?? 0 }),
    peek: (id: number) => { const t = things.get(id); return t && { cell: t.cell, move: t.move, x: t.now.x, y: t.now.y, z: t.now.z, s: t.now.s, r: t.now.r } },
    flare: (y: number) => flare(view!.outfit, y),
    dispose() { if (view) keep(view.mode, planKey); for (const p of new Set([body, still, low, busy, living])) p?.dispose(); for (const s of [lining, shade, touch, under]) s?.dispose(); doors?.dispose(); hall?.dispose(); set?.dispose() },
  }
  return api
}
export { type Zone, type Tool }
export const slotWidth = (n: number) => INSIDE / n
