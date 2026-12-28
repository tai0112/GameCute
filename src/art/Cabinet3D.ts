import * as T from 'three'
import { CAP, modelOf, type Board } from '../engine/studio'
import { GEOS, SHAPES, type Finish, type Geo } from './models'
import { makeMochi } from './mochi'
import { makeKit, Pace, Pile, Soft, type Fx } from './three'

/** Kích thước tủ, đơn vị cảnh. Mỗi khoang 6 cột × tối đa 4 tầng, các khoang liền nhau. */
const BAY = 6.3, TIER = 1.72, COL = 1, SHELF = 0.16, CHEST = 1.5, CREST = 0.95
const TILT = 0.17
const ACCENT = ['#ffe3e4', '#eee4ff', '#ffecd6', '#ffdbe7', '#d9f3ee', '#ffd9e4', '#dfecfb', '#ffeccb', '#e6e0ff', '#eadcf6', '#ffe6ee']
const CREAM = '#fff0de', GOLD = '#f2b957', ROSE = '#ff8cae', BACK = '#fff6ec'

export interface View {
  board: Board
  /** Đổi giá trị nghĩa là nạp lại (mở màn, bản lưu, đồng bộ mạng): đặt thẳng vào chỗ, không diễn hoạt. */
  epoch: string
  /** Món đang chọn trên kệ, được nhấc nhẹ. */
  held: number | null
  /** Ô được gợi ý trong chốc lát, null khi không gợi ý. */
  hint: number | null
  wait: number[]
  angle: number
  calm: boolean
  light: boolean
  /** Toàn màn hình tủ: ẩn trang trí phòng và mèo. */
  bare: boolean
  pets: number
  /** Vị trí thật trong giỏ của một mẫu, tính theo trang. */
  bagAt: (model: string) => { x: number; y: number }
}
export interface Events { onDraw?: () => void; onLost?: () => void; onView?: (v: { bay: number; zoom: number; all: boolean }) => void }
interface Pose { x: number; y: number; z: number; s: number; squash: number; tilt: number; glow: number }
type Move = 'still' | 'lift' | 'hold' | 'drag' | 'drop' | 'arc' | 'home' | 'bag'
interface Thing {
  id: number; model: string; cell: number
  now: Pose; from: Pose; to: Pose
  move: Move; t0: number; ms: number
  /** Độ cao cung và hướng lệch khi hai món đổi chỗ. */
  arc: number; side: number
  sweep: number; settled: number; vx: number; lastX: number; burst: boolean
}
const REST = { s: 1, squash: 0, tilt: 0, glow: 0 }
const ease = (t: number) => 1 - (1 - t) ** 3

export function createCabinet(canvas: HTMLCanvasElement, events: Events = {}) {
  let level = 0, cells = CAP, bays = 1, rows = 4, width = BAY, top = TIER * 4
  /** Số hàng ngăn kéo dưới tủ: máy dọc còn chỗ thì thêm hàng thay vì để trống. */
  let chest = 1, bottom = -SHELF - CHEST
  const rowsIn = (b: number) => Math.min(4, Math.ceil((cells - b * CAP) / 6))
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false })
  renderer.toneMapping = T.NoToneMapping
  const pace = new Pace(() => { renderer.setPixelRatio(pace.dpr); dirty = true })
  renderer.setPixelRatio(pace.dpr)
  const kit = makeKit(), scene = new T.Scene(), camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 80)
  const bayX = (b: number) => (b - (bays - 1) / 2) * BAY
  const anchor = (i: number) => { const b = Math.floor(i / CAP), j = i % CAP; return { x: bayX(b) + ((j % 6) - 2.5) * COL, y: (rows - 1 - Math.floor(j / 6)) * TIER, z: 0 } }

  // ───── Tủ và phòng: dựng một lần, gộp hết vào vài lượt vẽ.
  const M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), M2 = new T.Matrix4()
  const mat = (x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) => M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(w, h, d))
  const room = new T.Group(), cabinet = new T.Group()
  scene.add(room, cabinet)
  const count = (fn: (put: (g: Geo) => void) => void) => { const n: Partial<Record<Geo, number>> = {}; fn((g) => { n[g] = (n[g] ?? 0) + 1 }); return n }
  type Put = (g: Geo, c: string, x: number, y: number, z: number, w: number, h: number, d: number, f?: Finish, rx?: number, rz?: number) => void
  function bake(parent: T.Group, draw: (put: Put) => void) {
    const pile = new Pile(kit, parent, count((c) => draw((g) => c(g))))
    pile.begin(); draw((g, c, x, y, z, w, h, d, f = 'gloss', rx = 0, rz = 0) => pile.add(g, mat(x, y, z, w, h, d, rx, 0, rz), c, f)); pile.end()
    return pile
  }
  const build = () => [
    bake(cabinet, (put) => {
      put('slab', CREAM, 0, (top - SHELF) / 2, -0.62, width, top + SHELF, 0.24)
      put('slab', BACK, 0, (top - SHELF) / 2, -0.52, width - 0.3, top, 0.1, 'matte')
      for (let b = 0; b <= bays; b++) {
        const x = (b - bays / 2) * BAY, edge = b === 0 || b === bays
        put('slab', CREAM, x, (top - SHELF) / 2, -0.04, edge ? 0.3 : 0.18, top + 0.1, 1.2); put('tube', CREAM, x, (top - SHELF) / 2, 0.52, edge ? 0.34 : 0.22, top + 0.3, 0.3); put('box', GOLD, x, (top - SHELF) / 2, 0.67, 0.05, top - 0.1, 0.03, 'metal')
      }
      for (let b = 0; b < bays; b++) {
        const x = bayX(b), open = rowsIn(b)
        for (let r = 0; r < rows; r++) {
          const y = (rows - 1 - r) * TIER
          put('slab', CREAM, x, y - SHELF / 2, 0.04, BAY - 0.12, SHELF, 1.3); put('box', GOLD, x, y - SHELF / 2, 0.7, BAY - 0.2, 0.045, 0.03, 'metal')
          if (r >= open) {
            // Tầng không dùng thành ngăn kín có tay nắm, không để ô trống gây nhầm.
            for (const s of [-1, 1]) { put('box', '#fff0ea', x + s * 1.5, y + 0.78, 0.42, 2.86, 1.42, 0.12); put('box', '#ffe0e6', x + s * 1.5, y + 0.78, 0.49, 2.4, 1, 0.04); put('heart', GOLD, x + s * 0.28, y + 0.78, 0.56, 0.2, 0.2, 0.12, 'metal') }
          }
        }
        // Mái viền kem và tủ ngăn kéo bên dưới.
        for (let i = 0; i < 9; i++) put('ball', i % 2 ? '#ffe3ea' : CREAM, x + (i - 4) * 0.7, top + 0.02, 0.4, 0.78, 0.5, 0.72)
        for (let k = 0; k < chest; k++) {
          const y = -SHELF - CHEST * (k + 0.5), n = k % 2 ? 2 : 3, w = (BAY - 0.24) / n
          put('slab', k % 2 ? '#ffe9d4' : CREAM, x, y, -0.02, BAY - 0.04, CHEST + 0.02, 1.36)
          for (let i = 0; i < n; i++) { const at = x + (i - (n - 1) / 2) * w; put('box', '#ffdfe5', at, y + 0.02, 0.68, w - 0.14, CHEST - 0.34, 0.08); put('box', '#ffeff0', at, y + 0.02, 0.72, w - 0.42, CHEST - 0.62, 0.05); put(k % 2 ? 'heart' : 'ball', GOLD, at, y + 0.02, 0.8, 0.22, 0.22, 0.16, 'metal') }
          put('box', GOLD, x, y + CHEST / 2 - 0.06, 0.68, BAY - 0.1, 0.05, 0.05, 'metal')
        }
        put('box', CREAM, x, top + 0.2, -0.05, BAY + 0.02, 0.24, 1.3); put('box', GOLD, x, top + 0.3, 0.6, BAY - 0.04, 0.05, 0.05, 'metal')
      }
      for (let b = 0; b < bays; b++) {
        const x = bayX(b)
        for (const s of [-1, 1]) { put('heart', ROSE, x + s * 0.44, top + 0.62, 0.55, 0.8, 0.78, 0.34, 'gloss', 0, s * 1.45); put('heart', '#ff7ba2', x + s * 0.24, top + 0.24, 0.5, 0.3, 0.62, 0.2, 'gloss', 0, s * 0.5) }
        put('ball', '#ffc1d2', x, top + 0.6, 0.72, 0.36, 0.36, 0.32)
      }
    }),
    bake(room, (put) => {
      for (let x = -width / 2 - 12; x <= width / 2 + 12; x += 1.5) put('box', '#fff6f4', x, bottom + 9, -1.6, 0.5, 18, 0.05, 'matte')
      put('box', '#fffaf4', 0, bottom + 0.22, -1.35, width + 30, 0.55, 0.3)
      for (let i = 0; i < 26; i++) put('box', i % 2 ? '#f7cfae' : '#fcdcbf', 0, bottom - 0.12, i * 1.15 - 0.9, width + 30, 0.24, 1.15, 'matte')
      put('slab', '#f7cfae', 0, bottom - 15.2, 26, width + 40, 30, 0.2, 'matte')
    }),
  ]
  const drawDeco = () => {
  const deco = new Soft(cabinet, bays * rows * 8 + 2, 0)
  deco.begin()
  for (let b = 0; b < bays; b++) for (let r = 0; r < rowsIn(b); r++) {
    const x = bayX(b), y = (rows - 1 - r) * TIER
    // Đèn hắt dưới mép tầng và miếng lót ren, mọi vị trí như nhau.
    deco.add('light', mat(x, y + TIER - SHELF - 0.62, -0.46, BAY - 0.3, 1.24, 1), '#ffe2a8', 0.75)
    for (let c = 0; c < 6; c++) deco.add('ring', mat(x + (c - 2.5) * COL, y + 0.012, 0.02, 0.86, 0.72, 1, -Math.PI / 2), '#e3a9b8', 0.32)
  }
  deco.end()
  return deco
  }

  const mochi = makeMochi(kit, scene), cat = mochi.group

  // ───── Đồ: chồng đứng yên chỉ ghi lại khi có thay đổi, chồng đang động ghi mỗi khung.
  const most: Partial<Record<Geo, number>> = {}
  for (const g of GEOS) most[g] = Math.max(...[...SHAPES.values()].map((s) => s.parts.filter((p) => p.geo === g).length))
  const cap = (n: number) => Object.fromEntries(GEOS.map((g) => [g, most[g]! * n]))
  let still: Pile, low: Pile, shade: Soft, fixed: Pile[] = [], deco: Soft | null = null
  const busy = new Pile(kit, scene, { ...cap(14), star: most.star! * 14 + 40 })
  const touch = new Soft(scene, 40, 2)
  const things = new Map<number, Thing>()
  const sparks: { x: number; y: number; z: number; vx: number; vy: number; t: number }[] = []
  let view: View | null = null, dirty = true, frame = 0, prev = 0, last = 0, lost = false, drawn = false, used = 0, epoch = ''
  // Máy quay: tâm, độ phóng so với vừa khung, và chế độ toàn cảnh.
  let aspect = 1, W = 1, H = 1, bay = 0, all = false, zoom = 1, aimX = bayX(0), aimY = 0, cx = aimX, cy = 0, span = 9, yaw = 0, placedCamera = false, sent = ''
  let look = 0, gaze = 0, petAt = -5000
  let hand: Thing | null = null, press: number | null = null, handAt = { x: 0, y: 0, lift: 0, out: false }, over: number | null = null, visible = ''

  /** Chiều cao nhìn thấy khi vừa một khoang: theo bề ngang trên máy dọc, theo chiều cao trên máy ngang. */
  const fit = () => {
    // Đủ chỗ thì chừa phần thảm cho Mochi, còn không thì ưu tiên trọn các tầng.
    crest = aspect < 1 && H / ((BAY + 0.42) / 0.95 / aspect) < H / (top + CREST + SHELF + 0.15) ? CREST : aspect < 1 ? 0.55 : CREST
    const shelf = top + crest + SHELF + 0.15, tall = !view?.bare && H / (shelf + 2.1) >= 56 ? shelf + 2.1 : shelf
    if (all) return Math.max(shelf + 0.6, (width + 0.6) / aspect)
    // iPad và PC: hiện trọn hai khoang khi mỗi ô vẫn từ 52 px.
    const two = Math.max(shelf, (BAY * 2 + 0.42) / 0.97 / aspect)
    pair = bays > 1 && H / two >= 52
    return pair ? Math.max(two, Math.min(tall, H / 52)) : Math.max(tall, (BAY + 0.42) / 0.95 / aspect)
  }
  let pair = false, crest = CREST
  const spot = (b: number) => (pair ? bayX(Math.min(bays - 2, b - (b % 2))) + BAY / 2 : bayX(b))
  /** Màn thấp: phóng sẵn để mỗi ô đủ 44 px. */
  const base = () => (all ? 1 : Math.min(2.5, Math.max(1, (44.5 * fit()) / (COL * H))))
  const goal = () => fit() / Math.max(zoom, base())
  function clampAim() {
    const s = goal(), hw = (s * aspect) / 2, hh = s / 2
    const l = -width / 2 - 0.35, r = width / 2 + 0.35, t = top + crest, b = zoom > 1.01 || base() > 1.01 ? -SHELF - 0.45 : bottom - 1.4
    if (all) { aimX = 0; aimY = (top + CREST + bottom) / 2; return }
    aimX = r - l <= hw * 2 ? 0 : Math.min(r - hw, Math.max(l + hw, aimX))
    aimY = t - b <= hh * 2 ? t - hh + Math.min(0.5, (hh * 2 - (t - b)) / 2) : Math.min(t - hh, Math.max(b + hh, aimY))
  }
  function frameBay() { fit(); aimX = all ? 0 : spot(bay); aimY = 99; clampAim(); told(); request() }
  function told(panned = false) {
    if (panned && !all && Math.abs(aimX - spot(bay)) > (pair ? BAY : BAY / 2)) bay = Math.min(bays - 1, Math.max(0, Math.round(aimX / BAY + (bays - 1) / 2)))
    const v = { bay, zoom: Math.round(Math.max(zoom, base()) * 100) / 100, all }, k = JSON.stringify(v)
    if (k !== sent) { sent = k; events.onView?.(v) }
  }
  const observer = new ResizeObserver(() => {
    const w = canvas.clientWidth, h = canvas.clientHeight
    if (!w || !h) return
    const near = !placedCamera || zoom <= 1.01
    W = w; H = h; aspect = w / h
    fill()
    renderer.setSize(w, h, false)
    if (near) frameBay(); else { clampAim(); told() }
    snapCamera(); placedCamera = true
    // Vẽ ngay để đổi cỡ không chớp trắng.
    if (view && !lost) { cancelAnimationFrame(frame); frame = 0; draw(performance.now()) }
  })
  function snapCamera() { cx = aimX; cy = aimY; span = goal(); aim() }
  function aim() {
    camera.left = (-span * aspect) / 2; camera.right = -camera.left; camera.top = span / 2; camera.bottom = -span / 2
    const dx = Math.sin(yaw) * Math.cos(TILT), dz = Math.cos(yaw) * Math.cos(TILT)
    camera.position.set(cx + dx * 30, cy + Math.sin(TILT) * 30, dz * 30); camera.lookAt(cx, cy, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld()
  }
  observer.observe(canvas)
  const wake = () => { last = 0; if (document.hidden) { cancelAnimationFrame(frame); frame = 0 } else request() }
  const onLost = (e: Event) => { e.preventDefault(); lost = true; events.onLost?.() }
  const onBack = () => { lost = false; dirty = true; request() }
  document.addEventListener('visibilitychange', wake); canvas.addEventListener('webglcontextlost', onLost); canvas.addEventListener('webglcontextrestored', onBack)
  function request() { if (!frame && !document.hidden && !lost) frame = requestAnimationFrame(draw) }

  // ───── Đổi điểm trên màn hình ra điểm trong cảnh, không cần dò từng khối.
  const D = new T.Vector3(), O = new T.Vector3()
  function onPlane(px: number, py: number, z: number) {
    O.set((px / W) * 2 - 1, 1 - (py / H) * 2, -1).unproject(camera); camera.getWorldDirection(D)
    const k = (z - O.z) / D.z
    return { x: O.x + D.x * k, y: O.y + D.y * k }
  }
  function cellNear(x: number, y: number, slack: number): number | null {
    const u = x / BAY + bays / 2, b = Math.floor(u)
    if (b < 0 || b >= bays) return null
    const c = Math.floor((x - bayX(b)) / COL + 3), r = rows - 1 - Math.floor((y + slack) / TIER)
    if (c < -0 || c > 5 || r < 0 || r >= rowsIn(b) || y < -0.7) return null
    return b * CAP + r * 6 + c
  }
  const inMap = (px: number, py: number) => px >= 0 && py >= 0 && px <= W && py <= H
  function pick(px: number, py: number): number | null {
    if (!inMap(px, py)) return null
    const p = onPlane(px, py, 0.1)
    const i = cellNear(p.x, p.y, 0.12)
    if (i !== null) return i
    if (!cat.visible) return null
    const c = onPlane(px, py, cat.position.z)
    return Math.abs(c.x - cat.position.x) < 0.8 && c.y > cat.position.y - 0.1 && c.y < cat.position.y + 1.35 ? -1 : null
  }

  // ───── Chuyển động
  const pose = (i: number): Pose => ({ ...anchor(i), ...REST })
  const lifted = (i: number): Pose => ({ ...anchor(i), y: anchor(i).y + 0.13, z: 0.32, s: 1.06, squash: 0, tilt: 0, glow: 0.55 })
  function go(t: Thing, move: Move, to: Pose, ms: number, arc = 0, side = 0) { t.from = { ...t.now }; t.to = to; t.move = move; t.t0 = performance.now(); t.ms = ms; t.arc = arc; t.side = side; dirty = true; request() }
  const spawn = (id: number, model: string, cell: number, at: Pose): Thing => { const t: Thing = { id, model, cell, now: { ...at }, from: { ...at }, to: { ...at }, move: 'still', t0: 0, ms: 0, arc: 0, side: 0, sweep: 0, settled: 0, vx: 0, lastX: at.x, burst: false }; things.set(id, t); return t }
  /** Vị trí trong cảnh ứng với một điểm bất kỳ trên trang, dùng cho giỏ nằm ngoài khung vẽ. */
  function fromPage(x: number, y: number): Pose { const r = canvas.getBoundingClientRect(), p = onPlane(x - r.left, y - r.top, 1.1); return { ...REST, x: p.x, y: p.y - 0.4, z: 1.1, s: 0.7 } }
  function step(t: Thing, now: number, calm: boolean) {
    const n = t.now
    if (t.move === 'drag') {
      const p = onPlane(handAt.x, handAt.y, 1.1), h = SHAPES.get(t.model)!.h
      const y = p.y + (handAt.lift * span) / H - (handAt.lift ? 0 : h * 0.5)
      const vx = p.x - n.x
      // Bám sát ngón tay; chỉ độ nghiêng mềm theo vận tốc, tối đa 5 độ.
      t.vx += (vx - t.vx) * 0.25
      n.x = p.x; n.y = y; n.z += (1.1 - n.z) * 0.35
      n.tilt = calm ? 0 : T.MathUtils.clamp(-t.vx * 0.9, -0.087, 0.087); n.s += (1.06 - n.s) * 0.3; n.glow += (0.6 - n.glow) * 0.3; n.squash = 0
      return true
    }
    if (t.move === 'still') { if (t.sweep && now - t.settled > 520) { t.sweep = 0; dirty = true } else if (t.sweep) t.sweep = Math.min(1, (now - t.settled) / 500); return t.sweep > 0 }
    const k = Math.min(1, (now - t.t0) / t.ms), e = ease(k), hop = calm ? 0 : Math.sin(Math.PI * k) * t.arc
    n.x = t.from.x + (t.to.x - t.from.x) * e + t.side * Math.sin(Math.PI * k) * (calm ? 0 : 0.35); n.y = t.from.y + (t.to.y - t.from.y) * e + hop
    n.z = t.from.z + (t.to.z - t.from.z) * e + Math.abs(hop) * 0.8; n.s = t.from.s + (t.to.s - t.from.s) * e; n.tilt = t.from.tilt * (1 - e); n.glow = t.from.glow + (t.to.glow - t.from.glow) * e; n.squash = 0
    if (k < 1) return true
    if (t.move === 'bag') { things.delete(t.id); dirty = true; return false }
    if (t.move === 'lift') { t.move = 'hold'; return true }
    if (t.move === 'hold') return true
    // Chạm mặt tầng: lún một nhịp rồi đứng yên.
    const b = (now - t.t0 - t.ms) / 110
    if (!t.settled || t.settled < t.t0) { t.settled = now; t.sweep = calm ? 0 : 0.001; if (t.burst && !calm) sparkle(t) ; t.burst = false }
    if (t.sweep) t.sweep = Math.min(1, (now - t.settled) / 500)
    if (b < 1) { n.squash = calm ? 0 : Math.sin(Math.PI * b) * 0.09; return true }
    t.move = 'still'; t.now = pose(t.cell); dirty = true
    return t.sweep > 0
  }
  function sparkle(t: Thing) {
    const a = t.to
    for (let i = 0; i < 7; i++) { const d = (i / 7) * Math.PI * 2; sparks.push({ x: a.x + Math.cos(d) * 0.3, y: a.y + 0.45 + Math.sin(d) * 0.25, z: 0.6, vx: Math.cos(d) * 0.9, vy: 0.8 + Math.sin(d) * 0.7, t: performance.now() }) }
    if (sparks.length > 36) sparks.splice(0, sparks.length - 36)
  }
  const local = new Map<string, T.Matrix4[]>()
  const partsOf = (model: string) => {
    let l = local.get(model)
    if (!l) local.set(model, (l = SHAPES.get(model)!.parts.map((p) => mat(p.at[0], p.at[1], p.at[2], ...p.size, p.rx, 0, p.rz).clone())))
    return l
  }
  const fx: Fx = { glow: 0, sweep: 0, x: 0, y: 0 }
  function put(pile: Pile, t: Thing, detail: boolean) {
    const n = t.now, m = partsOf(t.model), sq = n.squash
    M2.compose(P.set(n.x, n.y, n.z), Q.setFromEuler(E.set(0, 0, n.tilt)), S.set(n.s * (1 + sq * 0.6), n.s * (1 - sq), n.s))
    fx.glow = n.glow; fx.sweep = t.sweep; fx.x = n.x; fx.y = n.y
    SHAPES.get(t.model)!.parts.forEach((p, i) => { if (detail || p.main) pile.add(p.geo, M.multiplyMatrices(M2, m[i]), p.color, p.finish, fx) })
  }

  function draw(t: number) {
    frame = 0
    const v = view
    if (!v || lost) return
    if (last) pace.add(t - last)
    last = t
    const now = performance.now()
    const quiet = now - used > 4000
    if ((v.light || pace.level === 3 || (quiet && !hand)) && t - prev < 30) { request(); return }
    const dt = Math.min(64, t - prev)
    prev = t
    const k = v.calm ? 1 : 1 - Math.exp(-dt / 85)
    cx += (aimX - cx) * k; cy += (aimY - cy) * k; span += (goal() - span) * k; yaw += (v.angle - yaw) * k; gaze += (look - gaze) * k
    aim()
    const roaming = Math.abs(aimX - cx) + Math.abs(aimY - cy) + Math.abs(goal() - span) + Math.abs(v.angle - yaw) > 0.002

    let moving = false
    for (const x of things.values()) if (step(x, now, v.calm)) moving = true
    // Chỉ vẽ chi tiết các khoang nhìn thấy; toàn cảnh dùng bản ít khối.
    const hw = (span * aspect) / 2 + 0.6, from = Math.max(0, Math.floor((cx - hw) / BAY + bays / 2)), to = Math.min(bays - 1, Math.floor((cx + hw) / BAY + bays / 2)), detail = to - from < 3
    const key = `${from}:${to}:${detail}`
    if (key !== visible) { visible = key; dirty = true }
    if (dirty) {
      still.begin(); if (low !== still) low.begin()
      shade.begin()
      for (const x of things.values()) {
        const b = Math.floor(x.cell / CAP)
        if (x.move !== 'still' || x.sweep || (x.cell >= 0 && (b < from || b > to))) continue
        put(detail ? still : low, x, detail)
        shade.add('blob', mat(x.now.x, x.now.y + 0.016, 0.06, SHAPES.get(x.model)!.w * 1.35, 0.72, 1, -Math.PI / 2), '#8a4a5e', 0.5)
      }
      still.end(); if (low !== still) low.end(); shade.end()
      dirty = false
    }
    busy.begin(); touch.begin()
    for (const x of things.values()) {
      if ((x.move === 'still' && !x.sweep) || (x === hand && handAt.out)) continue
      put(busy, x, true)
      // Bóng nằm trên mặt tầng ngay dưới đáy món, xa dần thì nhạt và rộng ra.
      const b = below(x.now), w = SHAPES.get(x.model)!.w
      if (b !== null) { const up = Math.min(1, Math.max(0, x.now.y - b)); touch.add('blob', mat(x.now.x, b + 0.02, 0.06, w * (1.35 + up * 0.3), 0.72, 1, -Math.PI / 2), '#8a4a5e', 0.5 - up * 0.22) }
    }
    if (hand) {
      const was = over
      over = target()
      if (over !== null) {
        // Bóng trung tính theo cỡ món, giống nhau dù đúng hay sai mẫu.
        const a = anchor(over), s = SHAPES.get(hand.model)!
        touch.add('panel', mat(a.x, a.y + s.h / 2, -0.44, s.w * 1.2, s.h * 1.08, 1), '#6b3f58', 0.24); touch.add('ring', mat(a.x, a.y + 0.03, 0.05, 0.98, 0.84, 1, -Math.PI / 2), '#6b3f58', 0.55)
      }
      if (was !== over) used = now
    }
    if (v.hint !== null) { const a = anchor(v.hint); touch.add('panel', mat(a.x, a.y + 0.75, -0.43, 1, 1.45, 1), '#ffb52e', 0.5 + (v.calm ? 0 : Math.sin(now / 160) * 0.18)) }
    for (const i of v.wait) { const a = anchor(i); touch.add('ring', mat(a.x, a.y + 0.03, 0.05, 1, 0.86, 1, -Math.PI / 2), '#e0912a', 0.8) }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i], a = (now - p.t) / 520
      if (a >= 1) { sparks.splice(i, 1); continue }
      const s = 0.17 * Math.sin(Math.PI * Math.min(1, a * 1.15 + 0.1))
      busy.add('star', mat(p.x + p.vx * a * 0.5, p.y + p.vy * a * 0.5 - a * a * 0.35, p.z, s, s, 0.05, 0, 0, a * 3), i % 2 ? '#fff3b8' : '#ffd0e0', 'metal', { glow: 1.4, sweep: 0, x: 0, y: 0 })
    }
    busy.end(); touch.end()

    room.visible = !v.bare; cat.visible = !v.bare && !all
    if (cat.visible) {
      const jump = mochi.live(now, v.calm, gaze, petAt)
      const cw = Math.min(BAY / 2 - 0.9, (span * aspect) / 2 - 1.2)
      cat.position.set((pair ? cx : bayX(bay)) + cw * (pair ? 0.9 : 0.55), bottom - 0.02 + jump * 0.35, 2.6)
    }
    renderer.render(scene, camera)
    if (!drawn) { drawn = true; events.onDraw?.() }
    if (!v.calm || moving || roaming || hand || sparks.length || v.hint !== null) request(); else last = 0
  }
  /** Mặt tầng ngay dưới một điểm. */
  function below(p: Pose): number | null {
    const b = Math.floor(p.x / BAY + bays / 2)
    if (b < 0 || b >= bays || p.y < -0.6) return null
    return Math.min(rows - 1, Math.max(0, Math.floor((p.y + 0.25) / TIER))) * TIER
  }
  function target(): number | null {
    if (!hand || handAt.out || !inMap(handAt.x, handAt.y - handAt.lift * 0.5)) return null
    // Tính theo chỗ người chơi nhìn thấy đáy món, không theo ngón tay.
    camera.getWorldDirection(D)
    const n = hand.now, k = (0 - n.z) / D.z
    return cellNear(n.x + D.x * k, n.y + D.y * k, 0.5)
  }

  /** Dựng lại phần tủ đứng yên khi số hàng ngăn kéo đổi theo hướng máy. */
  function fill(force = false) {
    const n = 1 + Math.min(3, Math.max(0, Math.round(((BAY + 0.42) / 0.95 / aspect - (top + CREST + SHELF + 2.4)) / CHEST)))
    if (n === chest && !force) return
    chest = n; bottom = -SHELF - CHEST * chest
    for (const p of fixed) p.dispose()
    fixed = build()
  }
  /** Đổi màn hoặc cỡ tủ mà không tạo lại ngữ cảnh WebGL. */
  function setup(lv: number, n: number, chapter: number) {
    for (const p of new Set([still, low])) p?.dispose()
    deco?.dispose(); shade?.dispose()
    level = lv; cells = n; bays = Math.ceil(n / CAP); rows = rowsIn(0); width = bays * BAY + 0.3; top = rows * TIER
    scene.background = new T.Color(ACCENT[chapter % ACCENT.length])
    fill(true); deco = drawDeco()
    still = new Pile(kit, scene, cap(Math.min(n, CAP * 3))); low = bays > 3 ? new Pile(kit, scene, cap(n)) : still
    shade = new Soft(scene, n + 4, 1)
    things.clear(); sparks.length = 0; hand = null; press = null; over = null; visible = ''; epoch = ''; dirty = true
    all = false; bay = 0; zoom = 1; drawn = false; frameBay(); snapCamera()
  }

  return {
    pick, setup,
    /** Số điểm ảnh của một đơn vị cảnh. */
    scale: () => H / span,
    where: () => ({ bay, all, bays }),
    refresh(v: View) {
      if (view && v.pets !== view.pets) petAt = performance.now()
      const bare = view?.bare !== v.bare
      const fresh = v.epoch !== epoch
      epoch = v.epoch; view = v
      if (bare && placedCamera) { if (zoom > 1.01) clampAim(); else frameBay() }
      const at = new Map<number, number>()
      v.board.forEach((id, i) => { if (id !== null) at.set(id, i) })
      if (fresh) { for (const id of [...things.keys()]) if (!at.has(id) && things.get(id) !== hand) things.delete(id); dirty = true }
      const moved: Thing[] = []
      for (const [id, i] of at) {
        const t = things.get(id)
        if (!t) {
          const n = spawn(id, modelOf(level, id), i, pose(i))
          if (!fresh) { const f = v.bagAt(n.model); n.now = fromPage(f.x, f.y); n.burst = true; go(n, 'arc', pose(i), 240, 0.35) }
          dirty = true
        } else if (fresh && t !== hand) { t.cell = i; t.now = pose(i); t.move = 'still'; t.sweep = 0 }
        else if (t.cell !== i) { t.cell = i; moved.push(t) }
      }
      for (const t of moved) {
        t.burst = true
        const own = t === hand || t.move === 'drag'
        if (own) { hand = null; go(t, 'drop', pose(t.cell), 170) }
        // Hai món đổi chỗ đi hai cung khác nhau: một cao ở trước, một thấp hơn.
        else go(t, 'arc', pose(t.cell), 270, moved.length > 1 && t !== moved[0] ? 0.22 : 0.5, moved.length > 1 ? (t === moved[0] ? -1 : 1) : 0)
      }
      for (const t of [...things.values()]) {
        if (at.has(t.id) || t === hand || t.move === 'bag') continue
        const p = v.bagAt(t.model)
        t.cell = -1; go(t, 'bag', { ...fromPage(p.x, p.y), s: 0.35 }, 200, 0.25)
      }
      for (const t of things.values()) {
        if (t === hand || t.cell < 0) continue
        if (t.id === v.held || t.id === press) { if (t.move !== 'lift' && t.move !== 'hold') go(t, 'lift', lifted(t.cell), 110) } else if (t.move === 'lift' || t.move === 'hold') go(t, 'home', pose(t.cell), 170)
      }
      used = performance.now()
      request()
    },
    /** Phản hồi ngay khi vừa chạm, trước khi biết là kéo hay chạm. */
    press(id: number | null) {
      const old = press === null ? undefined : things.get(press), t = id === null ? undefined : things.get(id)
      press = id
      if (t && t.cell >= 0 && t.move !== 'lift' && t.move !== 'hold' && t !== hand) go(t, 'lift', lifted(t.cell), 110)
      if (old && old !== t && old !== hand && old.cell >= 0 && old.id !== view?.held && (old.move === 'lift' || old.move === 'hold')) go(old, 'home', pose(old.cell), 170)
    },
    /** Bắt đầu kéo. Món đang diễn hoạt thì tiếp tục từ đúng chỗ đang hiển thị. */
    grab(id: number, x: number, y: number, lift: number) {
      const r = canvas.getBoundingClientRect()
      handAt = { x: x - r.left, y: y - r.top, lift, out: false }; press = null
      hand = things.get(id) ?? spawn(id, modelOf(level, id), -1, { ...fromPage(x, y), s: 0.8 })
      hand.move = 'drag'; hand.sweep = 0; hand.vx = 0
      dirty = true; used = performance.now(); request()
    },
    drag(x: number, y: number, out: boolean) { const r = canvas.getBoundingClientRect(); handAt.x = x - r.left; handAt.y = y - r.top; handAt.out = out; used = performance.now(); request() },
    /** Ô đang nằm dưới món cầm trên tay. */
    aimed() { if (hand && view) { step(hand, performance.now(), view.calm) } return target() },
    /** Buông tay. Nếu lệnh không đổi chỗ món này thì đưa nó về điểm xuất phát. */
    release(bagAt?: { x: number; y: number }) {
      const t = hand
      hand = null; over = null
      if (!t || t.move !== 'drag') return
      if (t.cell >= 0) { t.burst = false; go(t, 'home', pose(t.cell), 190, 0.1) } else if (bagAt) go(t, 'bag', { ...fromPage(bagAt.x, bagAt.y), s: 0.35 }, 190)
      else { things.delete(t.id); dirty = true }
    },
    look(dir: number) { if (dir !== look) { look = dir; request() } },
    locate(i: number) { const a = anchor(i), p = P.set(a.x, a.y + 0.55, 0.1).project(camera); return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H } },
    bay(b: number) { all = false; bay = Math.min(bays - 1, Math.max(0, b)); used = performance.now(); const z = zoom; if (z > 1.01) { aimX = bayX(bay); clampAim(); told(); request() } else frameBay() },
    /** Sang khoang kế bên khi giữ món ở mép. Trả về false nếu đã hết khoang. */
    turn(dir: number) { const b = pair && zoom <= 1.01 ? bay - (bay % 2) + dir * 2 : bay + dir; if (b < 0 || b >= bays) return false; this.bay(b); return true },
    overview() { all = !all; zoom = 1; frameBay() },
    fit() { all = false; zoom = 1; frameBay() },
    zoomBy(f: number, px = W / 2, py = H / 2) {
      if (all) { all = false; const p = onPlane(px, py, 0); aimX = p.x }
      const p = onPlane(px, py, 0), old = goal()
      zoom = Math.min(2.5, Math.max(1, Math.max(zoom, base()) * f))
      const q = goal() / old
      // Giữ điểm dưới ngón tay đứng yên khi phóng.
      aimX = p.x + (aimX - p.x) * q; aimY = p.y + (aimY - p.y) * q
      if (zoom <= 1.01 && base() <= 1.01) { zoom = 1; frameBay(); return }
      clampAim(); told(true); used = performance.now(); request()
    },
    pan(dx: number, dy: number) { if (all) return; aimX -= (dx * span) / H; aimY += (dy * span) / H; if (zoom <= 1.01) { const lo = bayX(0), hi = bayX(bays - 1); aimX = Math.min(hi + 0.8, Math.max(lo - 0.8, aimX)); const x = aimX; clampAim(); aimX = x } else clampAim(); cx = aimX; cy = aimY; used = performance.now(); request() },
    /** Kết thúc vuốt: ở mức vừa khung thì dừng gọn tại một khoang. */
    settle(flick: number) { if (all) return; if (zoom <= 1.01) { const near = aimX / BAY + (bays - 1) / 2; const push = Math.abs(flick) > 0.35 ? Math.sign(flick) * 0.45 : 0, to = pair ? Math.round((near - 0.5) / 2 + push) * 2 : Math.round(near + push); bay = Math.min(bays - 1, Math.max(0, to)); frameBay() } else told(true) },
    stats: () => ({ ...pace.stats(renderer), things: things.size, moving: [...things.values()].filter((t) => t.move !== 'still').length }),
    /** Cho kiểm thử: trạng thái chuyển động của một món. */
    peek: (id: number) => { const t = things.get(id); return t && { cell: t.cell, move: t.move, x: t.now.x, y: t.now.y, z: t.now.z, s: t.now.s } },
    dispose() {
      observer.disconnect(); cancelAnimationFrame(frame); lost = true
      document.removeEventListener('visibilitychange', wake); canvas.removeEventListener('webglcontextlost', onLost); canvas.removeEventListener('webglcontextrestored', onBack)
      for (const p of new Set([...fixed, still, busy, low])) p.dispose()
      for (const s of [deco, shade, touch]) s?.dispose()
      mochi.dispose(); kit.dispose(); renderer.dispose()
      // Trả lại ngữ cảnh WebGL ngay, vì iOS chỉ cho mở một số ít cùng lúc.
      setTimeout(() => { if (!canvas.isConnected) renderer.forceContextLoss() })
    },
  }
}
export type Cabinet = ReturnType<typeof createCabinet>
