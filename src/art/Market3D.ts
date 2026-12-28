import * as T from 'three'
import { fairOf, NODES, walkAt, ZONES, type Fair, type Place, type Trip, type ZoneId } from '../../shared/market'
import { Cat } from '../engine/cat'
import { clamp, deg, hitBall, hitBox, nearest, Orbit, type V3 } from '../engine/orbit'
import type { Outfit } from '../engine/outfit'
import { DOLL_CAPS, makeDoll, TALL, type Doll, type Load, type Mood, type Move } from './doll'
import { gl, mount } from './gl'
import { GOODS } from './goods'
import { CAT_CAPS, makeMochi } from './mochi'
import { UNIT, type Finish, type Geo } from './models'
import { mat } from './rig'
import { Pile, Soft } from './three'

export interface Walker { seat: number; color: string; trip: Trip; me: boolean; look: string; outfit: Outfit; load: Load[]; mood: Mood; wave: boolean }
export type Pick = { t: 'mon'; sku: string; zone: ZoneId } | { t: 'khu'; zone: Place } | { t: 'meo' } | null
export interface Sign { zone: Place; x: number; y: number; brief: boolean }
/** Góc mặc định giữ nguyên như bản cũ. */
const TILT = 0.92, STAND_W = 2.5, SIZE = 0.37
/** Tâm quầy hàng, nằm sát chỗ đứng của khu. */
const stand = (z: Place) => { const [x, y] = NODES[z]; return { x: Math.sign(x) * (Math.abs(x) + 1.65), z: y - 0.25 } }
const turnTo = (z: Place) => (z === 'quay' ? 0 : z === 'cua' ? 1.1 : Math.sign(NODES[z][0]) * 1.02)

/** Đội hình khi cùng đi một lối, và chỗ đứng khi nhiều bạn ở cùng một nơi. Chỉ là hình vẽ, không đổi quyền lấy hàng. */
const LANE = [[-0.3, 0.34], [0.34, 0.3], [-0.34, -0.36], [0.3, -0.4]] as const
function spread(z: Place, i: number, n: number): [number, number] {
  if (z === 'cua') return [[-0.35, -0.75], [0.65, -0.62], [-0.3, 0.42], [0.72, 0.5]][i] as [number, number]
  if (z === 'quay') return [(i - (n - 1) / 2) * 0.86, -0.1]
  return n < 2 ? [0, 0] : [i % 2 ? -Math.sign(NODES[z][0]) * 0.86 : Math.sign(NODES[z][0]) * 0.05, (i - (n - 1) / 2) * 0.68]
}

/** Một người đi chợ: giữ nhịp chân, hướng và chỗ đứng riêng theo mã ghế, không tạo lại khi có gói mạng. */
class Shopper {
  doll: Doll = makeDoll(); worn = ''; x = 0; z = 0; yaw = 0; ox = 0; oz = 0; fresh = true; pickAt = -1e4; sadAt = -1e4
  move: Move = { dist: 0, go: 0, turn: 0, up: 0, mood: 0, reach: 0, wave: 0, basket: null, small: false }
  constructor() { this.doll.root.rotation.order = 'YXZ' }
}

/** Chợ 3D xoay được, dùng chung bộ vẽ với cả game. Vị trí người đi tính từ hành trình của máy chủ. */
export function createMarket(host: HTMLElement, now: () => number, events: { onDraw: () => void; onLost: () => void; onSigns: (s: Sign[]) => void }) {
  const { kit, renderer, pace } = gl(), scene = new T.Scene(), camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.1, 160), orbit = new Orbit()
  orbit.low = deg(25); orbit.high = deg(80); Object.assign(orbit.goal, { yaw: 0, pitch: TILT }); orbit.snap()
  scene.background = new T.Color('#e4f5e6')
  const B = new T.Matrix4(), L = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3()
  const room: Partial<Record<Geo, number>> = { ball: 460, bead: 210, slab: 110, box: 380, tube: 330, cone: 180, heart: 190, star: 140, frill: 20, torus: 24, dome: 8, pill: 12, bell: 8, tip: 12 }
  // Hàng và quầy chỉ ghi một lần cho mỗi sơ đồ; người đi ghi mỗi khung.
  const still = new Pile(kit, scene, room), busy = new Pile(kit, scene, Object.fromEntries(Object.entries(DOLL_CAPS).map(([g, n]) => [g, n * 4 + 4])))
  const ground = new Soft(scene, 90, 0), shade = new Soft(scene, 16, 1)
  // Mochi ngồi trên quầy, thu nhỏ theo cả nhóm.
  const perch = new T.Group(), fur = new Pile(kit, perch, CAT_CAPS), dim = new Soft(perch, 4, 1), mochi = makeMochi(), cat = new Cat({ spots: { tham: { x: 0, z: 0, y: 0, lie: false } }, hub: { x: 0, z: 0 }, bounds: { x0: -1, x1: 1, z0: -1, z1: 1 }, posts: [] })
  perch.position.set(0.42, 0.94, 6); perch.scale.setScalar(0.5); scene.add(perch); cat.put({ x: 0, z: 0, y: 0, lie: false }, 0); cat.still = true
  const people = new Map<number, Shopper>(), goods: { sku: string; zone: ZoneId; lo: V3; hi: V3 }[] = []
  let zones: Place[] = [], walkers: Walker[] = [], calm = false, light = false, prev = 0, depth = 11, mid = 0.8, fitted = true, told = '', flash = { sku: '', t: -1e4 }, target: Place = 'cua'

  function lay(f: Fair) {
    zones = [...f.zones]; goods.length = 0
    const rows = zones.length / 2, back = Math.min(...zones.map((z) => NODES[z][1])) - 2.2
    depth = 6.6 - back; mid = (6.6 + back) / 2
    still.begin(); ground.begin()
    const put = (g: Geo, c: string, x: number, y: number, z: number, w: number, h: number, d: number, fin: Finish = 'gloss', rx = 0, rz = 0, ry = 0) => still.add(g, mat(x, y, z, w, h, d, rx, ry, rz), c, fin)
    // Mỗi cỡ chợ một mặt bằng: cỏ của chợ nhỏ, gạch phố lên đèn, sàn sáng của siêu thị. Mỗi màn một màu cờ và đồ trang trí.
    const look = fairOf(f.level), size = f.level <= 10 ? 0 : f.level <= 20 ? 1 : 2, step = f.level - 1, tint = (c: string, k: number) => '#' + new T.Color(c).lerp(new T.Color(look.flag[0]), k).getHexString(), field = tint(['#dff0d8', '#e3daf2', '#dcebf5'][size], 0.3), lane = tint(['#ffe0cf', '#ead2de', '#d8e8f3'][size], 0.35)
    scene.background = new T.Color(tint(['#e4f5e6', '#ece4f8', '#e6f1f9'][size], 0.3))
    put('slab', field, 0, -0.35, mid, 90, 0.2, 90, 'matte')
    put('box', ['#fff3e4', '#f6e6da', '#fafcff'][size], 0, -0.2, mid + 0.1, 9.6, 0.36, depth + 0.6, 'matte')
    // Lối đi giữa thông thoáng và các nhánh vào khu.
    // Lối giữa đổi kiểu lát theo màn: dải liền, đá tròn, ô bàn cờ, vạch ngang.
    const long = 7.2 - back, way = step % 4
    if (way === 0) put('slab', lane, 0, -0.01, (back + 7.4) / 2, 1.5, 0.05, long, 'matte')
    else for (let i = 0, n = Math.round(long / 0.8); i < n; i++) {
      const z = back + 0.5 + (i * long) / n
      if (way === 1) put('tube', lane, (i % 2 ? 1 : -1) * 0.24, -0.01, z, 1.05, 0.05, 0.72, 'matte')
      else if (way === 2) for (const q of [-1, 1]) put('box', (i + q) % 4 === 1 || (i + q) % 4 === -1 ? lane : '#fffaf4', q * 0.38, -0.005, z, 0.74, 0.05, 0.76, 'matte')
      else put('slab', lane, 0, -0.01, z, 1.6, 0.05, 0.46, 'matte')
    }
    // Tượng món chủ đề: chợ nhỏ đứng ở góc còn trống, chợ lớn đứng cuối lối đi, nên không che quầy nào.
    const cast = look.hero.split(' ').map((h) => GOODS.get(h.replace(':', '-'))!), spot = size ? { x: 0, z: back + 0.75 } : { x: 3.1, z: -2.3 }, room3 = (size ? 3.5 : 2.7) / cast.length
    ground.add('blob', mat(spot.x, 0.02, spot.z, 4, 2.4, 1, -Math.PI / 2), '#8a5a4e', 0.3)
    put('tube', '#fffaf4', spot.x, 0.12, spot.z, size ? 3.6 : 2.9, 0.26, 1.7); put('torus', look.flag[0], spot.x, 0.2, spot.z, size ? 3.6 : 2.9, 0.2, 1.7)
    cast.forEach((g, i) => {
      const k = Math.min((room3 * 0.94) / g.w, 2.1 / g.h, 2.9); B.compose(P.set(spot.x + (i - (cast.length - 1) / 2) * room3, 0.25, spot.z + (cast.length > 2 && i === 1 ? 0.22 : 0)), Q.identity(), S.setScalar(k))
      for (const p of g.parts) still.add(p.geo, L.multiplyMatrices(B, mat(p.at[0], p.at[1], p.at[2], ...p.size, p.rx, 0, p.rz)), p.color, p.finish)
    })
    for (const z of zones) { const [x, y] = NODES[z]; put('slab', '#ffe9dc', x / 2 + Math.sign(x) * 0.3, -0.01, y, 1.6, 0.045, 1.2, 'matte') }
    put('slab', '#ffe9dc', -1.6, -0.01, 4.5, 3.2, 0.045, 1.2, 'matte')
    for (const zone of f.zones) {
      const { x, z } = stand(zone), color = ZONES[zone].color, list = f.shelves[zone]!, cols = list.length > 4 ? 3 : 2
      ground.add('blob', mat(x, 0.02, z + 0.1, STAND_W * 1.35, 2.7, 1, -Math.PI / 2), '#8a5a4e', 0.35)
      put('box', '#ffeedd', x, 0.36, z, STAND_W, 0.72, 1.5); put('box', color, x, 0.36, z + 0.76, STAND_W - 0.2, 0.5, 0.08); put('heart', '#fffaf4', x, 0.36, z + 0.82, 0.3, 0.3, 0.06)
      // Hông và lưng quầy cũng được trang trí để xoay ra sau vẫn đẹp.
      for (const q of [-1, 1]) put('box', color, x + q * (STAND_W / 2 + 0.01), 0.36, z, 0.06, 0.5, 1.3)
      put('box', color, x, 0.62, z - 0.78, STAND_W - 0.2, 0.98, 0.08); put('heart', '#fffaf4', x, 0.66, z - 0.84, 0.42, 0.42, 0.08, 'gloss', 0, 0, Math.PI); for (const q of [-0.75, 0.75]) put('bead', '#fffaf4', x + q, 0.66, z - 0.83, 0.16, 0.16, 0.06)
      put('box', '#fff8ef', x, 0.74, z + 0.3, STAND_W + 0.06, 0.08, 0.95); put('box', '#ffeedd', x, 0.95, z - 0.45, STAND_W, 0.6, 0.62); put('box', '#fff8ef', x, 1.27, z - 0.45, STAND_W + 0.06, 0.08, 0.7)
      // Mái sọc thấp phía sau, không che hàng.
      for (let i = 0; i < 6; i++) { const c = i % 2 ? '#fffaf4' : color, ax = x + (i - 2.5) * 0.42, cut = step % 3; if (cut === 0) put('ball', c, ax, 1.52, z - 0.95, 0.46, 0.34, 0.6); else if (cut === 1) put('slab', c, ax, 1.54, z - 0.95, 0.42, 0.12, 0.72, 'gloss', 0.35); else put('cone', c, ax, 1.62, z - 0.95, 0.46, 0.5, 0.56) }
      for (const q of [-1, 1]) put('tube', '#f3c069', x + q * 1.16, 0.8, z - 0.95, 0.08, 1.6, 0.08, 'metal')
      list.forEach((sku, i) => {
        const g = GOODS.get(sku)!, row = Math.floor(i / cols), k = 0.68 / Math.max(0.8, g.w), at: V3 = [x + (i % cols - (cols - 1) / 2) * (STAND_W / cols), row ? 0.79 : 1.31, row ? z + 0.36 : z - 0.42], w = Math.max(0.3, (g.w * k) / 2), d = Math.max(0.26, (g.d * k) / 2)
        goods.push({ sku, zone, lo: [at[0] - w, at[1] - 0.04, at[2] - d], hi: [at[0] + w, at[1] + Math.max(0.5, g.h * k), at[2] + d] })
        B.compose(P.set(...at), Q.identity(), S.setScalar(k))
        for (const p of g.parts) still.add(p.geo, L.multiplyMatrices(B, mat(p.at[0], p.at[1], p.at[2], ...p.size, p.rx, 0, p.rz)), p.color, p.finish)
      })
    }
    // Quầy thu ngân ở dưới giữa, cửa vào bên trái.
    ground.add('blob', mat(0, 0.02, 6, 4, 1.9, 1, -Math.PI / 2), '#8a5a4e', 0.35)
    put('box', '#ffd3de', 0, 0.42, 6, 3, 0.84, 0.95); put('box', '#fff8ef', 0, 0.88, 6, 3.16, 0.12, 1.1); for (const s of [-1, 1]) { put('heart', '#ff7fa5', 0, 0.4, 6 + s * 0.5, 0.5, 0.5, 0.1, 'gloss', 0, 0, s < 0 ? Math.PI : 0); put('box', '#ffeef3', s * 0.95, 0.42, 6 + 0.49, 0.6, 0.44, 0.04); put('box', '#ffeef3', s * 0.95, 0.42, 6 - 0.49, 0.6, 0.44, 0.04) }
    put('box', '#c9b3f5', -0.95, 1.14, 5.95, 0.6, 0.44, 0.5); put('box', '#fffaf4', -0.95, 1.42, 5.9, 0.5, 0.3, 0.1); put('tube', '#f3c069', 1.2, 1.0, 6.1, 0.3, 0.14, 0.3, 'metal')
    put('box', '#ffc77a', -4.1, 0.7, 5.4, 0.2, 1.5, 1.7); for (const s of [-1, 1]) put('box', '#fff6e8', -4.1 + s * 0.12, 0.62, 5.4, 0.08, 1.1, 1.2)
    ground.add('panel', mat(-3.2, 0.03, 5.4, 1.3, 1.3, 1, -Math.PI / 2), '#ff9dbb', 0.5)
    for (let i = 0; i <= rows; i++) for (const s of [-1, 1]) { const z = back + 0.6 + i * 2.8, x = s * 4.55; put('tube', '#f3dcb8', x, 0.16, z, 0.42, 0.32, 0.42); put('ball', '#8fd0a0', x, 0.55, z, 0.62, 0.66, 0.62); for (const q of [-1, 1]) put('bead', '#ff9dbb', x + q * 0.1, 0.8, z + q * 0.2, 0.14, 0.14, 0.14) }
    // Dây cờ hai bên lối và đồ trang trí trên cột, đặt ngoài lối đi nên không che hàng.
    for (const s of [-1, 1]) {
      const n = Math.round(depth / 1.15)
      for (let i = 0; i < n; i++) put('cone', look.flag[i % 2], s * 4.86, 1.62 - Math.sin((i % 3) * 1.05) * 0.1, back + 0.7 + i * 1.15, 0.42, 0.4, 0.1, 'matte', Math.PI, 0, Math.PI / 2)
      for (let i = 0; i <= rows; i++) {
        const z = back + 0.6 + i * 2.8, x = s * 4.86; put('tube', '#f3c069', x, 0.95, z, 0.09, 1.9, 0.09, 'metal')
        for (let k = 0; k < (look.deco === 'bong' ? 3 : 1); k++) { const c = look.flag[(i + k) % 2], y = 2.12 + k * 0.16, dx = (k - 1) * 0.3; if (look.deco === 'bong') put('ball', k === 1 ? '#fffaf4' : c, x, y, z + dx, 0.42, 0.5, 0.42); else if (look.deco === 'long') { put('tube', c, x, y, z, 0.46, 0.44, 0.46); put('ball', '#ffe7a0', x, y - 0.02, z, 0.36, 0.52, 0.36, 'metal') } else if (look.deco === 'hoa') { for (let q = 0; q < 5; q++) put('ball', c, x, y + Math.sin(q * 1.257) * 0.19, z + Math.cos(q * 1.257) * 0.19, 0.18, 0.27, 0.27); put('ball', '#ffd86b', x, y, z, 0.24, 0.2, 0.2) } else put(look.deco === 'sao' ? 'star' : 'heart', c, x, y, z, 0.56, 0.56, 0.18, 'gloss', 0, 0, Math.PI / 4) }
      }
    }
    still.end(); ground.end(); resize(orbit.W, orbit.H); told = ''; wake()
  }
  // ───── Máy quay
  function fit() {
    const g = orbit.goal, c = Math.abs(Math.cos(g.yaw)), s = Math.abs(Math.sin(g.yaw)), wide = c * 9.9 + s * (depth + 0.4), deep = s * 9.6 + c * depth
    // Giữ đúng cỡ của bản cũ ở góc mặc định; góc thấp cần thêm chỗ cho đầu nhân vật.
    const span = Math.max(deep * Math.sin(g.pitch) + 1.0 + 1.6 * Math.cos(g.pitch), wide / (orbit.W / orbit.H))
    orbit.fly({ x: 0, y: 0.45, z: mid, span }); orbit.near = Math.min(span, 4); orbit.far = Math.max(span * 1.5, 12); fitted = true
  }
  const clampAim = () => { const g = orbit.goal; g.x = clamp(g.x, -4.6, 4.6); g.z = clamp(g.z, mid - depth / 2, mid + depth / 2); fitted = false }
  function resize(w: number, h: number) { const first = orbit.W === 1; orbit.W = w; orbit.H = h; if (fitted) { fit(); if (first) orbit.snap(); else Object.assign(orbit.now, { span: orbit.goal.span, x: orbit.goal.x, y: orbit.goal.y, z: orbit.goal.z }) } told = '' }
  function lens() {
    const a = orbit.now, o = orbit.out(), h = a.span / 2, w = (h * orbit.W) / orbit.H
    camera.left = -w; camera.right = w; camera.top = h; camera.bottom = -h
    camera.position.set(a.x + o[0] * orbit.reach, a.y + o[1] * orbit.reach, a.z + o[2] * orbit.reach); camera.lookAt(a.x, a.y, a.z); camera.updateProjectionMatrix(); camera.updateMatrixWorld()
  }
  /** Biển tên theo máy quay; biển chồng nhau thì biển sau rút gọn còn biểu tượng. */
  function signs() {
    if (!zones.length) return
    const o = orbit.out(), n = Math.hypot(o[0], o[2]) || 1, all = [...zones, 'quay' as const].map((zone) => {
      const c = zone === 'quay' ? { x: 0, z: 6 } : stand(zone), hx = zone === 'quay' ? 1.5 : 1.3, hz = zone === 'quay' ? 0.6 : 0.85, k = Math.min(hx / Math.max(1e-6, Math.abs(o[0] / n)), hz / Math.max(1e-6, Math.abs(o[2] / n))), p = orbit.project([c.x + (o[0] / n) * k, 0.2, c.z + (o[2] / n) * k])
      return { zone: zone as Place, x: clamp(p.x, 24, orbit.W - 24), y: clamp(p.y + 5, 14, orbit.H - 14), brief: false, depth: p.depth }
    }).sort((a, b) => Number(b.zone === target) - Number(a.zone === target) || b.depth - a.depth)
    const done: typeof all = [], size = (s: (typeof all)[number]) => (s.brief ? 19 : s.zone === 'quay' ? 40 : 44)
    for (const s of all) {
      const hits = () => done.some((d) => Math.abs(d.x - s.x) < size(d) + size(s) && Math.abs(d.y - s.y) < 26)
      if (hits()) s.brief = true
      for (let i = 0; i < 3 && hits(); i++) s.y += s.y > orbit.H - 40 ? -26 : 26
      if (!s.brief) s.x = clamp(s.x, 48, orbit.W - 48)
      done.push(s)
    }
    const out = done.map(({ zone, x, y, brief }) => ({ zone, x: Math.round(x), y: Math.round(y), brief })), key = JSON.stringify(out)
    if (key !== told) { told = key; events.onSigns(out) }
  }
  /** Vật gần máy nhất nằm trên tia nhìn. Quầy và mái chắn nên không chọn xuyên từ phía sau. */
  function pick(px: number, py: number): Pick {
    const { o, d } = orbit.ray(px, py); let best = Infinity, hit: Pick = null
    const offer = (t: number | null, h: Pick) => { if (t !== null && t < best) { best = t; hit = h } }
    for (const g of goods) offer(hitBox(o, d, g.lo, g.hi), { t: 'mon', sku: g.sku, zone: g.zone })
    for (const zone of zones) {
      const { x, z } = stand(zone), w = STAND_W / 2
      offer(hitBox(o, d, [x - w, 0, z - 0.8], [x + w, 0.76, z + 0.8]), { t: 'khu', zone }); offer(hitBox(o, d, [x - w, 0.7, z - 0.8], [x + w, 1.3, z - 0.12]), { t: 'khu', zone }); offer(hitBox(o, d, [x - w - 0.05, 1.32, z - 1.25], [x + w + 0.05, 1.7, z - 0.72]), { t: 'khu', zone })
    }
    offer(hitBox(o, d, [-1.6, 0, 5.4], [1.6, 0.94, 6.55]), { t: 'khu', zone: 'quay' }); offer(hitBall(o, d, [0.42, 1.35, 6], 0.5), { t: 'meo' })
    if (!hit) {
      // Chạm nền: chọn khu gần nhất nếu đủ gần, như bấm vào lối đi dẫn tới khu đó.
      const t = (0 - o[1]) / Math.min(-1e-6, d[1]), x = o[0] + d[0] * t, z = o[2] + d[2] * t, near = [...zones, 'quay' as const].map((q) => ({ q, d: Math.hypot(NODES[q][0] - x, NODES[q][1] - z) })).sort((a, b) => a.d - b.d)[0]
      if (near && near.d < 1.1) hit = { t: 'khu', zone: near.q }
    }
    return hit
  }

  // ───── Mỗi khung
  function draw(t: number): boolean {
    if (!zones.length) return true
    const at = now(), local = performance.now(), going = walkers.some((w) => w.trip.end > at)
    if ((light || pace.level === 3) && t - prev < 30) return true
    const dt = Math.min(64, t - prev || 16), first = !prev, s = dt / 1000; prev = t
    const run = orbit.step(dt, calm); lens(); signs()
    busy.begin(); shade.begin()
    const px = (orbit.H / orbit.now.span) * TALL * SIZE, stay = new Map<string, number[]>()
    for (const w of walkers) if (w.trip.end <= at) stay.set(w.trip.to, [...(stay.get(w.trip.to) ?? []), w.seat])
    for (const w of walkers) {
      let p = people.get(w.seat); if (!p) people.set(w.seat, (p = new Shopper()))
      if (p.worn !== w.look) { p.worn = w.look; p.doll.dress(w.outfit, null) }
      const moving = w.trip.end > at, m = p.move, ease = (v: number, to: number, k: number) => (calm || p!.fresh ? to : v + (to - v) * (1 - Math.exp(-s * k)))
      // Góc rẽ được bo nhẹ bằng trung bình hai mốc thời gian; điểm đầu, điểm cuối và thời gian không đổi.
      const a = walkAt(w.trip, at - 70).at, b = walkAt(w.trip, at + 70).at, x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, ahead = walkAt(w.trip, at + 150).at, behind = walkAt(w.trip, at - 50).at
      // Đứng cùng chỗ thì xếp hàng lệch nhau, không ai chắn ai.
      const row = stay.get(w.trip.to) ?? [], [sx, sz] = moving ? LANE[w.seat % 4] : spread(w.trip.to, row.indexOf(w.seat), row.length)
      p.ox = ease(p.ox, sx, 6); p.oz = ease(p.oz, sz, 6)
      const X = x + p.ox, Z = z + p.oz, far = Math.hypot(X - p.x, Z - p.z), jump = p.fresh || far > 1.5
      const dx = ahead[0] - behind[0], dz = ahead[1] - behind[1], want = moving && Math.hypot(dx, dz) > 0.02 ? Math.atan2(dx, dz) : turnTo(w.trip.to)
      p.yaw = jump || calm ? want : p.yaw + (nearest(p.yaw, want) - p.yaw) * (1 - Math.exp(-s * (moving ? 13 : 8)))
      if (!jump) m.dist += far
      p.x = X; p.z = Z; p.fresh = false
      m.go = calm ? (moving ? 0.6 : 0) : ease(m.go, moving ? Math.min(1, far / Math.max(1e-3, s) / 3) : 0, 11)
      const reach = clamp(1 - Math.abs((local - p.pickAt) / 260 - 1), 0, 1), sad = local - p.sadAt < 2600
      m.reach = moving ? 0 : reach * reach * (3 - 2 * reach); m.wave = ease(m.wave, w.wave && !moving ? 1 : 0, 7)
      // Đầu quay về hướng sắp đi trước, thân xoay theo sau; đứng thì liếc nhìn hàng rồi nhìn về phía máy quay.
      const look = moving ? clamp(nearest(0, want - p.yaw), -0.6, 0.6) : clamp(nearest(0, orbit.now.yaw - p.yaw) * 0.38, -0.55, 0.55); m.turn = ease(m.turn, look, 9)
      // Máy quay ở trên cao nên hơi ngẩng mặt để luôn thấy mắt.
      m.up = 0.42 * Math.sin(orbit.now.pitch) * Math.max(0.25, Math.cos(nearest(0, orbit.now.yaw - p.yaw)))
      m.mood = sad ? 2 : w.wave || w.mood === 1 || (local - p.pickAt > 200 && local - p.pickAt < 1500) ? 1 : moving ? 0 : w.mood; m.small = px < 62; m.basket = { load: w.load, color: w.color, mark: w.seat }
      const r = p.doll.root; r.position.set(X, 0.03, Z); r.rotation.y = p.yaw; r.scale.setScalar(UNIT * SIZE * (w.me ? 1 : 0.94))
      shade.add('ring', mat(X, 0.045, Z, 1.02, 1.02, 1, -Math.PI / 2), w.color, w.me ? 0.95 : 0.7)
      p.doll.draw(busy, shade, local, 0, calm, m)
      if (w.me) { const y = p.doll.top + 0.36 + (calm ? 0 : Math.sin(local / 320) * 0.05); busy.add('tip', mat(X, y, Z, 0.24, 0.26, 0.24, Math.PI, orbit.now.yaw), w.color, 'gloss'); busy.add('bead', mat(X, y + 0.16, Z, 0.17, 0.17, 0.17), '#ffffff', 'gloss') }
    }
    for (const id of people.keys()) if (!walkers.some((w) => w.seat === id)) people.delete(id)
    const q = clamp(1 - (local - flash.t) / 420, 0, 1), g = q ? goods.find((x) => x.sku === flash.sku) : null
    if (g) shade.add('ring', mat((g.lo[0] + g.hi[0]) / 2, g.lo[1] + 0.06, (g.lo[2] + g.hi[2]) / 2, 0.75 + (1 - q) * 0.35, 0.75 + (1 - q) * 0.35, 1, -Math.PI / 2), '#a43e66', q)
    busy.end(); shade.end()
    if (!calm || !cat.quiet || first) { cat.tick(s); cat.events.length = 0; fur.begin(); dim.begin(); mochi.draw(cat, fur, dim, calm, 0); fur.end(); dim.end() }
    renderer.render(scene, camera)
    return !calm || going || run || !cat.quiet || q > 0
  }
  const m = mount(host, { resize, draw, ready: () => zones.length > 0 }, { draw: events.onDraw, lost: events.onLost })
  const wake = () => m.request()
  return {
    canvas: m.canvas, orbit, wake, fit: () => { fit(); wake() }, clamp: clampAim, pick, lay,
    front: () => { orbit.fly({ yaw: 0, pitch: TILT }); fit(); wake() }, rotate: (a: number) => { orbit.fly({ yaw: orbit.goal.yaw + a }); if (fitted) fit(); wake() }, zoom: () => 1,
    set(w: Walker[], c: boolean, l: boolean, to: Place) { walkers = w; calm = c; light = l; if (to !== target) { target = to; told = '' } wake() },
    /** Người chơi vừa lấy một món: với tay ngay, không chờ máy chủ; món chỉ vào giỏ khi đã xác nhận. */
    reach(seat: number, sku?: string) { const p = people.get(seat); if (p) p.pickAt = performance.now(); if (sku) flash = { sku, t: performance.now() }; wake() },
    puzzled(seat: number) { const p = people.get(seat); if (p) p.sadAt = performance.now(); wake() },
    cheer() { cat.cheer(); wake() },
    /** Cho kiểm thử: vị trí trên khung vẽ của một món hoặc một khu. */
    locate(id: string) { const g = goods.find((x) => x.sku === id), c = g ? ([(g.lo[0] + g.hi[0]) / 2, (g.lo[1] + g.hi[1]) / 2, (g.lo[2] + g.hi[2]) / 2] as V3) : ((s) => [s.x, 0.3, s.z] as V3)(id === 'quay' ? { x: 0, z: 6 } : stand(id as Place)); return orbit.project(c) },
    people: () => [...people].map(([seat, p]) => ({ seat, x: p.x, z: p.z, yaw: p.yaw, go: p.move.go, dist: p.move.dist, load: p.move.basket?.load.length ?? 0 })), feet: (seat: number) => people.get(seat)?.doll.feet() ?? [],
    stats: () => ({ ...pace.stats(renderer), dropped: still.dropped + busy.dropped + fur.dropped }),
    dispose() { m.stop(); for (const p of [still, busy, fur]) p.dispose(); for (const s of [ground, shade, dim]) s.dispose() },
  }
}
export type Market = ReturnType<typeof createMarket>
