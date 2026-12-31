import * as T from 'three'
import { FASHIONS, type Fashion, type Motif, type Slot } from '../data/fashion'
import type { Outfit } from '../engine/outfit'
import { bell } from './chibi'
import { UNIT, type Finish, type Geo } from './models'
import { limb, mat, Rig } from './rig'
import type { Pile, Soft } from './three'

const SKIN = '#ffdcc8', INK = '#5b3750', CREAM = '#fff4e6', WHITE = '#fffdf8', RED = '#e8364c', LEAF = '#6fae58', GOLD = '#f3c558'
/** Thân cao khoảng 2,4 đầu. Đơn vị tranh cũ, gốc ở gót chân: hông 124, vai 168, cổ 182, giữa mặt 238. */
const HIP = 124, CHEST = 138, NECK = 182, FACE = 238, W = 120, H = 108, D = 112, SHOULDER = 168
export const TALL = 322 * UNIT
/** Đầu to so với thân để giữ dáng chibi. */
const HEAD = 1.2
interface Skirt { w: number; d: number; top: number; low: number }
const SKIRTS: Record<string, Skirt> = {
  xoe: { w: 132, d: 122, top: 134, low: 54 }, suong: { w: 112, d: 102, top: 134, low: 52 }, dai: { w: 156, d: 144, top: 134, low: 5 }, tutu: { w: 118, d: 108, top: 134, low: 82 },
  tapde: { w: 142, d: 130, top: 134, low: 56 }, bacha: { w: 134, d: 124, top: 134, low: 58 }, tang: { w: 150, d: 138, top: 134, low: 48 },
}
/** Bán kính váy (ngang, sâu) ở độ cao y. Tay, tóc và giỏ dựa vào đây để không xuyên váy. */
export function flare(o: Outfit, y: number): [number, number] {
  const f = FASHIONS.get(o.dress ?? o.bottom ?? ''), k = f && (f.cut === 'tutu' ? { w: 150, d: 138, top: 134, low: 70 } : SKIRTS[f.cut])
  if (!k || y > k.top || y < k.low - 4) return [y > 116 ? 23 : 0, y > 116 ? 18 : 0]
  const r = bell((y - k.low) / (k.top - k.low) - 0.5); return [Math.max(23, r * k.w), Math.max(18, r * k.d)]
}
export const DOLL_CAPS = { ball: 90, bead: 232, box: 26, slab: 24, tube: 16, cone: 20, heart: 40, star: 36, pill: 40, bell: 3, torus: 26, dome: 3, tip: 26, face: 1, mop: 1, hood: 1, ear: 4, bob: 1, tail: 6, lock: 12, curl: 6, loop: 26, ribbon: 14, skirt: 4, frill: 12, apron: 1, arch: 2, moon: 1 }

/** Tâm trạng trên mặt: mỉm cười, cười tươi, thắc mắc, chăm chú. */
export type Mood = 0 | 1 | 2 | 3
/** Hoạt động tương tác & sinh hoạt của công chúa Mây: hát, nhảy, vỗ tay, chơi với Mochi, ngồi ghế, đi ngủ, uống trà, vươn vai, tắm bọt, rửa mặt, đi vệ sinh. */
export type DollAct = 'hat' | 'nhay' | 'votay' | 'meo' | 'ngoi' | 'ngu' | 'uong' | 'vuon' | 'tam' | 'rua' | 'vesinh'
export interface Load { color: string; geo: 'ball' | 'box' | 'pill' | 'tube' | 'cone' }
export interface Move {
  /** Quãng đường đã đi (đơn vị cảnh). Bước chân tính từ đây nên bàn chân không trượt. */
  dist: number
  /** 0 đứng yên, 1 đang đi. */
  go: number
  /** Đầu quay thêm so với thân, và ngẩng lên. */
  turn: number; up: number
  mood: Mood; reach: number; wave: number
  /** Hoạt động đang biểu diễn và thời gian đã chạy (giây). */
  act?: DollAct | null; actT?: number
  basket: { load: Load[]; color: string; mark: number } | null
  /** Bỏ chi tiết li ti khi nhân vật nhỏ trên màn hình; mắt, nơ và dáng đi luôn giữ. */
  small: boolean
}
export const REST: Move = { dist: 0, go: 0, turn: 0, up: 0, mood: 0, reach: 0, wave: 0, act: null, actT: 0, basket: null, small: false }
/** Lò xo có giảm chấn cho tóc, nơ, váy và giỏ: đi thì trễ lại, dừng thì đung đưa rồi lặng. */
class Spring { x = 0; v = 0; constructor(private k: number, private c: number) {} to(goal: number, dt: number) { const n = Math.ceil(dt / 0.012); for (let i = 0; i < n; i++) { const h = dt / n; this.v += ((goal - this.x) * this.k - this.v * this.c) * h; this.x += this.v * h } return this.x } }

let born = 0
/** Công chúa Mây chibi: khung khớp thật, quần áo và tóc đủ mặt sau. Mọi cảnh trong game dùng chung bộ này. */
export function makeDoll() {
  const seed = born++ * 1.37, rig = new Rig(), root = rig.root, hip = rig.joint(root, 0, HIP, 0), cloth = rig.joint(hip, 0, 10, 0), chest = rig.joint(hip, 0, CHEST - HIP, 0), head = rig.joint(chest, 0, NECK - CHEST, 0)
  const knot = rig.joint(head, 0, 286 - NECK, -4), tails = [-1, 1].map((s) => rig.joint(head, s * 55, 218 - NECK, -8)), mane = rig.joint(head, 0, 226 - NECK, -34), feet = [-1, 1].map((s) => rig.joint(root, s * 13, 14, 0)), purse = rig.joint(root, 60, 110, 6)
  /** Chỗ mỗi bàn chân đang bám trên mặt đất, và độ lệch còn lại khi vừa nhấc lên. */
  const hold = [0, 1].map(() => ({ on: false, x: 0, z: 0, yaw: 0, dx: 0, dz: 0, turn: 0 }))
  root.scale.setScalar(UNIT); head.scale.setScalar(HEAD)
  let worn: Outfit = {}, only: Slot | null = null, blink = 0, last = 0, fine = 0, mug: { m: T.Matrix4 } | null = null
  let actBlend = 0, lastAct: DollAct | null = null
  const base = new Map<T.Object3D, [number, number, number]>([[root, [0, 0, 0]], [hip, [0, HIP, 0]], [cloth, [0, HIP + 10, 0]], [chest, [0, CHEST, 0]], [head, [0, NECK, 0]], [knot, [0, 286, -4]], [tails[0], [-55, 218, -8]], [tails[1], [55, 218, -8]], [mane, [0, 226, -34]], [feet[0], [-13, 14, 0]], [feet[1], [13, 14, 0]], [purse, [0, 0, 0]]])
  /** Thêm khối theo tọa độ lúc đứng nghỉ, tự đổi sang hệ của khớp. */
  const add = (on: T.Object3D, g: Geo, c: string, x: number, y: number, z: number, w: number, h: number, d: number, f: Finish = 'gloss', rx = 0, ry = 0, rz = 0) => { const b = base.get(on)!; rig.add(on, g === 'ball' && Math.max(w, h) <= 9 ? 'bead' : g, c, x - b[0], y - b[1], z - b[2], w, h, d, f, rx, ry, rz) }
  const tint = (f: Fashion) => (f.trim === '#FFFFFF' ? '#FFABC4' : f.trim)
  function mark(on: T.Object3D, m: Motif, x: number, y: number, z: number, ry: number, s: number, c: string, tilt = 0) {
    const p = (g: Geo, col: string, dx: number, dy: number, w: number, h: number, dz = 0, d = 2.4, rz = 0) => { const ty = dy * Math.cos(tilt) - dz * Math.sin(tilt), tz = dy * Math.sin(tilt) + dz * Math.cos(tilt); add(on, g, col, x + (Math.cos(ry) * dx + Math.sin(ry) * tz) * s, y + ty * s, z + (-Math.sin(ry) * dx + Math.cos(ry) * tz) * s, w * s, h * s, d * s, 'cloth', tilt, ry, rz) }
    if (m === 'dau') { p('heart', RED, 0, -1, 11, 11); p('star', LEAF, 0, 5, 8, 5, 0.6) }
    else if (m === 'tho') { p('ball', WHITE, 0, -1, 11, 9, 0, 3); for (const q of [-1, 1]) { p('bead', WHITE, q * 2.6, 5.5, 3.6, 9); p('bead', INK, q * 2.1, -0.4, 1.5, 1.7, 1.6, 1) } }
    else if (m === 'anhdao') { for (const q of [-1, 1]) p('bead', '#ef5a74', q * 3.6, -2, 6.4, 6.4, 0, 4); p('star', '#7cb98a', 0, 4, 6, 4) }
    else if (m === 'hoa') daisy(on, x, y, z, ry, s * 0.95, ['#ff9dbb', '#ffb7cd'], tilt)
    else if (m === 'sao') p('star', '#ffe9a8', 0, 0, 10, 10)
    else if (m === 'mua') { p('bead', '#6fb2ea', 0, -1, 6, 7, 0, 3); p('tip', '#6fb2ea', 0, 4, 4, 6) }
    else if (m === 'tim') p('heart', c, 0, 0, 9, 9)
    else if (m === 'cham') p('bead', '#fff', 0, 0, 5, 5)
  }
  function daisy(on: T.Object3D, x: number, y: number, z: number, ry: number, s: number, c = [WHITE, WHITE], tilt = 0) {
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3, dx = Math.sin(a) * 3.9, dy = Math.cos(a) * 3.9 * Math.cos(tilt), dz = Math.cos(a) * 3.9 * Math.sin(tilt); add(on, 'bead', c[i % 2], x + (Math.cos(ry) * dx + Math.sin(ry) * dz) * s, y + dy * s, z + (-Math.sin(ry) * dx + Math.cos(ry) * dz) * s, 5 * s, 5 * s, 2.6 * s, 'cloth', tilt, ry) }
    add(on, 'bead', '#ffce4a', x + Math.sin(ry) * s * 1.1, y, z + Math.cos(ry) * s * 1.1, 4.4 * s, 4.4 * s, 3.4 * s, 'gloss', tilt, ry)
  }
  function berry(on: T.Object3D, x: number, y: number, z: number, s: number) {
    add(on, 'tip', '#e2354b', x, y, z, 15 * s, 17 * s, 14 * s, 'gloss', Math.PI); add(on, 'ball', '#e2354b', x, y + 3 * s, z, 15.6 * s, 13 * s, 14.6 * s); add(on, 'star', LEAF, x, y + 9 * s, z, 15 * s, 15 * s, 4 * s, 'cloth', Math.PI / 2 - 0.35); add(on, 'pill', LEAF, x, y + 12 * s, z, 2.4 * s, 6 * s, 2.4 * s)
    for (const [dx, dy] of [[-4, 3], [4, 3.6], [0, -1], [-3, -4.6], [3.4, -4], [0, 6]]) add(on, 'bead', '#ffdf9a', x + dx * s, y + dy * s, z + (7.4 - Math.abs(dy - 3) * 0.42 - Math.abs(dx) * 0.3) * s, 1.5 * s, 2.3 * s, 1 * s)
  }
  /** Nơ hai cánh phồng, có thể kèm dải rủ. ry là hướng nhìn của nơ. */
  function bow(on: T.Object3D, c: string, mid: string | null, x: number, y: number, z: number, s: number, ry = 0, o: { f?: Finish; drop?: number; up?: number } = {}) {
    for (const q of [-1, 1]) {
      add(on, 'loop', c, x, y, z, 17 * s, 16 * s, 15 * s, o.f ?? 'cloth', 0, q > 0 ? ry : ry + Math.PI, o.up ?? 0.12)
      if (o.drop) add(on, 'ribbon', c, x, y - 1 * s, z - Math.cos(ry) * 1.2 * s, 9 * s, o.drop * s, 12 * s, o.f ?? 'cloth', 0, ry, q * 0.42)
    }
    if (mid) add(on, 'ball', mid, x + Math.sin(ry) * 1.2 * s, y, z + Math.cos(ry) * 1.2 * s, 6.4 * s, 7.4 * s, 6.6 * s, 'cloth', 0, ry)
  }

  function skirt(f: Fashion) {
    if (f.cut === 'quan') {
      for (const s of [-1, 1]) { add(cloth, 'pill', f.color, s * 12.5, 88, 0, 31, 74, 33, 'cloth'); add(cloth, 'torus', f.trim, s * 12.5, 56, 0, 32, 9, 34, 'cloth') }
      add(cloth, 'ball', f.color, 0, 114, 0, 54, 36, 42, 'cloth'); for (const s of [-1, 1]) add(cloth, 'box', f.trim, s * 12, 108, -19, 12, 12, 4, 'cloth')
      return
    }
    const k = SKIRTS[f.cut] ?? SKIRTS.xoe, h = k.top - k.low, y = (k.top + k.low) / 2
    /** Lớp váy phụ và bèo nhún ở gấu. */
    const layer = (low: number, w: number, d: number, c: string, fin: Finish = 'cloth') => add(cloth, 'skirt', c, 0, (k.top + low) / 2, 0, w, k.top - low, d, fin), hem = (at: number, w: number, d: number, tall: number, c: string) => add(cloth, 'frill', c, 0, at, 0, w, tall, d, 'cloth')
    // Họa tiết chạy quanh váy nên xoay góc nào cũng thấy.
    const ring = (at: number, n: number, off: number, s: number, skip = 0, m = f.motif, c = tint(f)) => { const r = bell((at - k.low) / h - 0.5) + 0.012; for (let i = 0; i < n; i++) { const a = ((i + off) / n) * TAU; if (skip && Math.cos(a) > skip) continue; mark(cloth, m, Math.sin(a) * r * k.w, at, Math.cos(a) * r * k.d, a, s, c, -0.5) } }
    if (f.cut === 'tapde') {
      hem(k.low - 1, k.w * 0.95, k.d * 0.95, 17, CREAM); add(cloth, 'skirt', f.color, 0, y, 0, k.w, h, k.d, 'caro')
      ring(88, 7, 0.5, 1.15, 0.45)
      add(cloth, 'apron', CREAM, 0, 100, 0, 134, 72, 124, 'cloth'); for (let i = 0; i <= 14; i++) { const q = (i / 14) * 2 - 1, a = q * 0.84, at = 100 + 72 * (-0.4 + 0.46 * Math.abs(q) ** 3.2), r = bell((at - 100) / 72) * 1.08; add(cloth, 'ball', WHITE, Math.sin(a) * r * 134, at, Math.cos(a) * r * 124, 11, 9.4, 8, 'cloth', -0.4, a) }
      add(cloth, 'box', WHITE, 0, 93, 56.5, 36, 25, 4, 'cloth', -0.42); add(cloth, 'heart', '#d43c55', 0, 93.5, 59, 15, 14.5, 3.4, 'cloth', -0.42)
      return
    }
    if (f.cut === 'bacha') { hem(k.low - 1, k.w * 0.96, k.d * 0.96, 15, CREAM); layer(k.low, k.w, k.d, f.color); add(cloth, 'frill', '#6da088', 0, k.low + 7, 0, k.w * 1.0, 3.4, k.d * 1.0, 'cloth'); ring(76, 5, 0, 1.7, 0, 'hoa'); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, r = bell((74 - k.low) / h - 0.5) + 0.012; if (i % 4) add(cloth, 'bead', i % 2 ? '#e9f3d8' : '#cfe5b8', Math.sin(a) * r * k.w, 74 + Math.sin(i * 1.9) * 3, Math.cos(a) * r * k.d, 6, 3.4, 2.6, 'cloth', -0.5, a, 0.5) } return }
    if (f.cut === 'tang') { hem(k.low, k.w * 0.97, k.d * 0.97, 16, '#dccbf7'); layer(k.low + 4, k.w * 0.96, k.d * 0.96, '#c5abee'); for (const [at, c] of [[72, '#b593e8'], [94, f.color]] as const) { const r = bell((at - k.low) / h - 0.5) * 2.16; layer(at, k.w * r, k.d * r, c); hem(at, k.w * r * 1.005, k.d * r * 1.005, 6, f.trim) } ring(61, 9, 0.5, 1, 0); ring(83, 7, 0, 0.9, 0); return }
    if (f.cut === 'tutu') { hem(74, 146, 134, 18, f.trim); layer(76, 144, 132, f.trim); hem(k.low, k.w, k.d, 12, f.color) }
    add(cloth, 'skirt', f.color, 0, y, 0, k.w, h, k.d, f.motif === 'caro' ? 'caro' : 'cloth')
    if (f.cut !== 'tutu') hem(k.low, k.w * 0.985, k.d * 0.985, f.cut === 'dai' ? 15 : f.cut === 'suong' ? 8 : 12, f.trim)
    if (f.motif === 'caro') return
    if (f.cut === 'dai') { ring(96, 5, 0.5, 1.4); ring(62, 7, 0, 1.6); ring(30, 8, 0.5, 1.7) } else if (f.cut === 'tutu') ring(98, 7, 0.5, 1.3); else { ring(102, 5, 0.5, 1.15); ring(78, 7, 0, 1.4) }
  }
  const TAU = Math.PI * 2
  function bodice(f: Fashion, color = f.color, fin: Finish = 'cloth') { add(chest, 'pill', color, 0, 151, 0, 49, 58, 38, fin); add(chest, 'ball', color, 0, 163, 0, 52, 26, 37, fin) }
  const collar = (c: string) => add(chest, 'frill', c, 0, 174, 0, 45, 8, 38, 'cloth')
  const waist = (c: string) => add(hip, 'torus', c, 0, 131, 0, 51, 15, 41, 'cloth')
  const buttons = (f: Fashion, z: number, c = f.trim) => { for (let i = 0; i < 3; i++) add(chest, 'bead', c, 0, 164 - i * 10.5, z, 4.6, 4.6, 3) }
  const wear: Record<Slot, (f: Fashion) => void> = {
    dress(f) {
      skirt(f)
      if (f.cut === 'tapde') {
        bodice(f, f.color, 'caro'); collar(CREAM); waist(CREAM); add(chest, 'box', CREAM, 0, 150, 18, 29, 34, 6, 'cloth'); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { add(chest, 'ball', WHITE, s * (16 + i * 0.9), 138 + i * 10.4, 18.5 - i * 1.6, 9.4, 11.5, 6, 'cloth'); if (i > 1) add(chest, 'ball', WHITE, s * 17, 138 + i * 10.4, -16, 9, 11.5, 6, 'cloth') }
        bow(chest, '#a92a3c', '#8e2233', 0, 170, 22, 0.85, 0, { drop: 15 }); add(chest, 'bead', '#d43c55', 0, 151, 22, 4.4, 4.4, 3)
        bow(hip, '#a92a3c', '#8e2233', 0, 131, -23, 1.75, Math.PI, { drop: 26, up: 0.2 }); return
      }
      if (f.cut === 'bacha') { bodice(f, CREAM); add(chest, 'box', f.color, 0, 147, 0.5, 45, 36, 39, 'cloth'); for (const s of [-1, 1]) { add(chest, 'box', f.color, s * 15, 162, 0, 11, 30, 39, 'cloth'); add(chest, 'ball', WHITE, s * 11, 175, 14, 21, 8, 17, 'cloth', 0.4, s * 0.3) } add(chest, 'ball', WHITE, 0, 175, -13, 36, 8, 18, 'cloth', -0.4); waist('#6da088'); for (let i = 0; i < 3; i++) add(chest, 'bead', '#f5c443', 11, 160 - i * 12, 19.5, 6, 6, 3); bow(hip, '#6da088', f.color, 0, 131, -22, 1.3, Math.PI, { drop: 18 }); return }
      if (f.cut === 'tang') { bodice(f); collar('#e6d8fb'); waist('#c9b0f2'); mark(chest, 'sao', -12, 152, 19, -0.3, 0.7, ''); mark(chest, 'sao', 12, 158, 18.5, 0.3, 0.6, ''); bow(hip, '#c9b0f2', null, 0, 132, 23, 1.5, 0, { drop: 24 }); add(hip, 'star', GOLD, 0, 132, 28, 14, 14, 5, 'metal'); bow(hip, '#c9b0f2', GOLD, 0, 131, -23, 1.7, Math.PI, { drop: 30, up: 0.2 }); return }
      bodice(f); collar(f.trim); waist(f.trim); buttons(f, -19)
      bow(hip, f.trim, f.color, 0, 131, -23, 1.45, Math.PI, { drop: 18 })
      if (f.cut === 'dai') { bow(hip, f.trim, WHITE, 0, 132, 22, 1.1); add(chest, 'heart', f.trim, 0, 161, 18.6, 10, 10, 4, 'cloth') }
      if (f.motif === 'tho') { add(chest, 'box', CREAM, 0, 150, 18, 29, 30, 5, 'cloth'); add(cloth, 'apron', CREAM, 0, 98, 0, 112, 74, 104, 'cloth'); mark(cloth, 'tho', 0, 92, 50, 0, 2, '', -0.4) } else mark(chest, f.motif, 0, 153, 20, 0, 1.2, tint(f))
    },
    top(f) { bodice(f); collar(f.trim); if (f.id === 't-no') bow(chest, f.trim, WHITE, 0, 164, 21, 1.15, 0, { drop: 12 }); else if (f.id === 't-mua') { buttons(f, 20); add(chest, 'ball', f.color, 0, 174, -18, 44, 26, 18, 'cloth') } else mark(chest, f.motif, 0, 152, 20.4, 0, 1.6, tint(f)); add(chest, 'torus', f.trim, 0, 128, 0, 51, 10, 41, 'cloth'); mark(chest, f.motif, 0, 153, -19.8, Math.PI, 1.3, tint(f)) },
    bottom(f) { skirt(f); add(hip, 'torus', f.trim, 0, 131, 0, 54, 13, 44, 'cloth') },
    shoes(f) {
      for (const i of [0, 1]) {
        const s = i ? 1 : -1, x = s * 13, on = feet[i]
        if (f.cut === 'ung') { add(on, 'tube', f.color, x, 27, 0, 28, 34, 29); add(on, 'torus', f.trim, x, 43, 0, 30, 12, 31); add(on, 'ball', f.color, x, 11, 7, 28, 24, 40); add(on, 'box', f.trim, x, 2.5, 6, 27, 5, 38) }
        else if (f.cut === 'bot') { add(on, 'tube', f.color, x, 24, 0, 28, 28, 29, 'cloth'); add(on, 'torus', f.trim, x, 38, 0, 30, 13, 31, 'cloth'); add(on, 'ball', f.color, x, 12, 7, 29, 23, 39, 'cloth'); add(on, 'box', '#e8d3ae', x, 2.6, 5.5, 28, 5.4, 39, 'cloth'); bow(on, f.trim, f.trim, x, 24, 16, 0.62); add(on, 'slab', f.trim, x, 18.5, 17.6, 11, 2, 2, 'cloth', -0.5) }
        else if (f.cut === 'quai') { add(on, 'tube', CREAM, x, 24, 0, 21, 22, 21, 'cloth'); add(on, 'frill', WHITE, x, 34, 0, 30, 10, 30, 'cloth'); add(on, 'ball', f.color, x, 10, 7, 28, 21, 39); add(on, 'box', f.color, x, 3, 5, 25, 6, 36); add(on, 'ball', CREAM, x, 17.5, 2.5, 19, 9, 19, 'cloth'); add(on, 'torus', f.color, x, 19.5, 2, 24, 11, 25, 'gloss', 0.12); if (f.id === 's-do') bow(on, f.color, f.color, x + s * 12, 21, 6, 0.55, s * 1.1); else bow(on, GOLD, GOLD, x, 17, 21, 0.62, 0, { f: 'metal' }) }
        else if (f.cut === 'thao') { add(on, 'ball', f.color, x, 10, 7, 27, 22, 38, 'cloth'); add(on, 'box', f.trim, x, 2.8, 6, 27, 5.6, 38, 'cloth'); add(on, 'tube', f.color, x, 19, -3, 23, 14, 24, 'cloth'); for (let k = 0; k < 2; k++) add(on, 'slab', f.trim, x, 19.5 - k * 3.4, 11 + k * 5, 12, 1.8, 2.4, 'cloth', 0.5) }
        else if (f.cut === 'tho') { add(on, 'ball', f.color, x, 10, 8, 30, 22, 41, 'cloth'); for (const q of [-1, 1]) { add(on, 'ball', f.color, x + q * 5.5, 25, 14, 7.5, 21, 7, 'cloth', -0.2, 0, -q * 0.2); add(on, 'bead', INK, x + q * 5, 12, 27, 3, 3.4, 2) } add(on, 'bead', f.trim, x, 8.4, 28.6, 4.4, 3.4, 2) }
        else { const g: Finish = f.id === 's-tinh' ? 'glass' : 'gloss'; add(on, 'ball', f.color, x, 8, 7, 26, 17, 37, g); add(on, 'box', f.color, x, 3, -7, 15, 7, 10, g); add(on, 'torus', f.trim, x, 15.5, -1, 22, 9, 23); bow(on, f.trim, f.trim, x, 14, 20, 0.5) }
      }
    },
    hair(f) { hair(f) },
    head(f) {
      if (f.cut === 'hoa') for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU, c = ['#FFABC4', '#FFFFFF', '#C9B9FF'][i % 3], x = Math.sin(a) * 57, z = Math.cos(a) * 54 - 5, y = 276 + Math.cos(a) * 5; add(head, 'ball', '#7cc58f', Math.sin(a + 0.24) * 56, y - 1, Math.cos(a + 0.24) * 53 - 5, 12, 7, 12, 'cloth'); daisy(head, x, y, z, a, 1.75, [c, c]) }
      else if (f.cut === 'mien') { add(knot, 'torus', f.color, 0, 297, -4, 56, 28, 54, 'metal'); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, big = i % 2 === 0; add(knot, 'tip', f.color, Math.sin(a) * 25, 306, Math.cos(a) * 24 - 4, 12, big ? 24 : 16, 7, 'metal', 0, a); add(knot, 'bead', big ? f.trim : '#FFABC4', Math.sin(a) * 25.6, big ? 319 : 314, Math.cos(a) * 24.6 - 4, 7, 7, 7, 'glass') } }
      else if (f.cut === 'nocaro') {
        for (const q of [-1, 1]) { add(knot, 'loop', f.color, q * 4, 294, -6, 74, 62, 54, 'caro', 0, q > 0 ? 0.1 : Math.PI - 0.1, 0.24); add(knot, 'loop', f.color, q * 22, 287, -15, 56, 34, 34, 'caro', 0, q > 0 ? 0.3 : Math.PI - 0.3, -0.62) }
        berry(knot, 0, 292, 13, 1.75)
      } else if (f.cut === 'munho') {
        add(head, 'hood', f.color, 0, FACE, 0, W, H, D, 'cloth')
        for (let i = 0; i < 26; i++) { const a = -1.75 + (i / 25) * 3.5, q = Math.min(1, Math.max(0, (Math.abs(a) - 0.55) / 0.95)), e = 0.66 - 1.28 * q * q * (3 - 2 * q) + 0.1, r = 1.26 * Math.sqrt(Math.max(0.1, 1 - (Math.max(0, e) / 1.27) ** 2)); add(head, 'bead', '#d6eedd', Math.sin(a) * r * W * 0.5, FACE + e * H * 0.5, Math.cos(a) * r * D * 0.5, 4.4, 2.2, 2.2, 'cloth', 0, a) }
        for (const [i, s] of [-1, 1].entries()) { const on = ears[i], y = s > 0 ? 0 : Math.PI; add(on, 'ear', f.color, 0, 0, 0, 92, 92, 74, 'cloth', 0, y, 0.12); add(on, 'ear', f.trim, s * 9, 0, 5.4, 78, 74, 58, 'cloth', 0, y, 0.12) }
        daisy(head, -40, 290, 47, -0.65, 2.9, [WHITE, WHITE], -0.5); daisy(head, -63, 266, 40, -0.95, 1.9)
      } else if (f.cut === 'miensao') { add(knot, 'torus', f.color, 0, 291, 6, 60, 14, 50, 'metal', 0.3); for (let i = -3; i <= 3; i++) { const a = i * 0.36, big = 3 - Math.abs(i); add(knot, 'tip', f.color, Math.sin(a) * 29, 298 + big * 2, 6 + Math.cos(a) * 25, 9, 12 + big * 5, 5, 'metal', -0.12, a); add(knot, 'bead', big === 3 ? f.trim : '#ffe9a8', Math.sin(a) * 30, 305 + big * 4.2, 6 + Math.cos(a) * 25.6, big === 3 ? 8 : 5, big === 3 ? 10 : 5, 6, 'glass') } }
      else { bow(knot, f.color, f.motif === 'dau' ? null : f.trim, 27, 286, 24, 1.75, 0.42, { drop: 14 }); if (f.motif === 'dau') berry(knot, 29, 286, 31, 0.95) }
    },
    bag(f) { bag(f) },
    jewel(f) {
      if (f.cut === 'chuoi') for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; add(chest, 'bead', f.color, Math.sin(a) * 26, 177 - (Math.cos(a) + 1) * 5.4, Math.cos(a) * 22.5 + 1.5, 6.4, 6.4, 6.4, 'glass') }
      else if (f.cut === 'day') { add(chest, 'torus', f.trim, 0, 173, 2, 52, 7, 48, 'metal', 0.24); add(chest, 'heart', f.color, 0, 162, 27, 14, 14, 6, 'glass') }
      else for (const s of [-1, 1]) { const x = s * 58; if (f.cut === 'taisao') add(head, 'star', f.color, x, 214, 16, 16, 16, 5, 'metal', 0, s * 0.7); else { add(head, 'bead', f.trim, x, 221, 14, 6, 6, 6, 'metal'); add(head, 'ball', f.color, x, 211, 14, 11, 15, 11, 'glass') } }
    },
  }
  const ears = [-1, 1].map((s) => { const j = rig.joint(head, s * 26, 294 - NECK, -4); base.set(j, [0, 0, 0]); return j })
  function bag(f: Fashion) {
    if (f.cut === 'cheo') {
      add(chest, 'torus', '#dca62f', 0, 146, 0, 62, 7, 52, 'cloth', 0, 0, -0.72)
      const r = flare(worn, 104), x = r[0] * 0.62 + 8, z = r[1] * 0.72 + 6, y = 0.66
      add(cloth, 'box', f.color, x, 108, z, 36, 29, 14, 'cloth', -0.25, y); add(cloth, 'box', '#e6b02f', x + 2.4, 113.5, z + 3, 37, 17, 13, 'cloth', -0.25, y); add(cloth, 'ball', WHITE, x + 9, 103, z + 7.5, 16, 14, 8, 'cloth', 0, y)
      for (const q of [-1, 1]) { add(cloth, 'ball', WHITE, x + 9 + q * 3.6, 114, z + 7.6 - q * 2.4, 4.6, 13, 4, 'cloth', 0, y, -q * 0.15); add(cloth, 'bead', INK, x + 11 + q * 2.6, 103.6, z + 10.8 - q * 2, 2, 2.4, 1.4) } add(cloth, 'bead', '#ff9dac', x + 11.6, 101, z + 11.2, 2.4, 1.8, 1.4)
      return
    }
    // Gắn vào khớp riêng đi theo bàn tay.
    const at = (g: Geo, c: string, x: number, y: number, z: number, w: number, h: number, d: number, fin: Finish = 'cloth', rx = 0, ry = 0, rz = 0) => rig.add(purse, g, c, x, y, z, w, h, d, fin, rx, ry, rz)
    at('arch', f.cut === 'gio' ? '#b98350' : f.trim, 0, -27, 0, 34, 28, 34, f.cut === 'gio' ? 'wicker' : 'cloth', 0, Math.PI / 2)
    if (f.cut === 'gio') wicker(f.color, at)
    else if (f.cut === 'tho') { at('ball', f.color, 0, -44, 0, 42, 35, 28); for (const s of [-1, 1]) { at('ball', f.color, s * 9, -20, 0, 11, 28, 9); at('bead', f.trim, s * 9, -20, 4, 5, 17, 3); at('bead', INK, s * 8, -42, 13, 4, 5, 3); at('bead', f.trim, s * 14, -48, 11.5, 6, 4, 3) } at('bead', f.trim, 0, -46, 14, 4, 3, 3); at('ball', WHITE, 0, -46, -14, 12, 12, 9) }
    else { at('ball', f.color, 0, -40, 0, 44, 32, 30, 'gloss'); at('tip', f.color, 0, -52, 0, 43, 32, 29, 'gloss', Math.PI); at('star', f.trim, 0, -24, 0, 38, 38, 8, 'cloth', Math.PI / 2); for (const [x, y] of [[-10, -36], [10, -36], [0, -44], [-6, -54], [7, -54]]) for (const s of [-1, 1]) at('bead', '#FFE9B8', x, y, s * (13.6 - Math.abs(y + 40) * 0.2), 2.6, 4, 2) }
  }
  function wicker(c: string, at: (g: Geo, c: string, x: number, y: number, z: number, w: number, h: number, d: number, f?: Finish, rx?: number, ry?: number, rz?: number) => void) { at('cone', c, 0, -45, 0, 52, 32, 42, 'wicker', Math.PI); at('torus', '#c08a52', 0, -29.5, 0, 53, 13, 43, 'wicker'); at('torus', '#a8743f', 0, -60, 0, 38, 10, 31, 'wicker') }
  function hair(f: Fashion) {
    const c = f.color, short = f.cut === 'bob' || f.cut === 'mat', back = (y: number) => -Math.max(21, flare(worn, y)[1] + 4)
    add(head, short ? 'bob' : 'mop', c, 0, FACE, 0, W, H, D, 'hair')
    const lock = (on: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0, col = c) => add(on, 'lock', col, x, y, z, w, h, d, 'hair', Math.cos(ry) < 0 ? -rx : rx, ry, rz)
    /** Hai lọn mềm trước má. */
    const sides = (len = 58) => { lock(head, 57, 246, 22, 34, len, 34, 0, 0.5, 0.06); lock(head, -57, 246, 22, 34, len, 34, 0, Math.PI - 0.5, -0.06) }
    if (f.cut === 'dai') { sides(74); for (const [x, w, h, rz] of [[-42, 62, 122, -0.05], [42, 62, 122, 0.05], [-20, 70, 134, -0.02], [20, 70, 134, 0.02], [0, 74, 138, 0]]) lock(mane, x, 250, -34 - (30 - Math.abs(x)) * 0.35, w, h, 74, 0.2 + Math.max(0, -back(90) - 60) * 0.006, x > 0 ? 0 : Math.PI, rz) }
    else if (f.cut === 'bim') { sides(46); for (const [i, s] of [-1, 1].entries()) { const on = tails[i]; for (let k = 0; k < 5; k++) add(on, 'ball', c, s * (57 + Math.sin(k * 0.8) * 5), 208 - k * 16, 4 + k * 2.4, 27 - k * 2, 23, 25 - k * 1.8, 'hair', 0, 0, s * (k % 2 ? 0.5 : -0.5)); bow(on, f.trim, WHITE, s * 60, 130, 15, 0.95); add(on, 'tip', c, s * 60, 117, 13, 15, 24, 14, 'hair', Math.PI) } }
    else if (f.cut === 'bui' || f.cut === 'sao') {
      const big = f.cut === 'sao'; sides(big ? 40 : 50)
      for (const s of [-1, 1]) {
        const x = s * (big ? 55 : 47), y = big ? 287 : 291, r = big ? 60 : 48
        add(head, 'ball', c, x, y, -10, r, r * 0.95, r, 'hair', 0.5, 0, s * 0.7); add(head, 'torus', c, x, y, -10, r * 1.02, r * 0.5, r * 1.02, 'hair', 0.5, 0, s * 0.35); add(head, 'torus', c, x, y, -10, r * 0.99, r * 0.5, r * 0.99, 'hair', 1.2, 0, s * 0.9)
        if (big) { bow(head, f.trim, GOLD, s * 60, 264, 22, 1.35, s * 0.6, { drop: 22 }); add(head, 'curl', c, s * 58, 226, 26, 40, 48, 40, 'hair', 0, s > 0 ? 0.4 : Math.PI - 0.4) } else add(head, 'torus', f.trim, s * 38, 278, -8, 34, 16, 34, 'cloth', 0, 0, s * -0.75)
      }
      if (big) { add(head, 'moon', GOLD, -60, 290, 22, 22, 22, 20, 'metal', 0, -0.5, 0.3); add(head, 'star', GOLD, -62, 247, 32, 15, 15, 5, 'metal', 0, -0.6); add(head, 'bead', GOLD, -62, 257, 31, 3, 6, 3, 'metal') }
    } else if (short) { if (f.cut === 'mat') { if (!worn.head) daisy(head, 45, 274, 40, 0.75, 1.7) ; else daisy(head, 50, 262, 41, 0.85, 1.6) } else add(head, 'torus', f.trim, 0, 268, -4, 137, 13, 128, 'cloth', -0.3) }
    else if (f.cut === 'duoi') { sides(48); add(knot, 'torus', f.trim, 0, 276, -52, 32, 26, 32, 'cloth', -1.0); bow(knot, f.trim, WHITE, 0, 284, -58, 1.3, Math.PI); lock(knot, -6, 284, -56, 112, 128, 120, 0.42, 0, 0); lock(knot, 6, 284, -60, 104, 114, 116, 0.55, Math.PI, 0) }
    else if (f.cut === 'xoan') { sides(56); for (const [i, s] of [-1, 1].entries()) for (let k = 0; k < 3; k++) add(k === 2 ? mane : tails[i], 'tail', k === 1 ? f.trim : c, s * (46 - k * 21), 222 - k * 2, -12 - k * 14, 54, 78 + k * 5, 60, 'hair', s * 0.1 * k, s > 0 ? k * 0.4 : Math.PI - k * 0.4) }
    else if (f.cut === 'dautay') {
      sides(52)
      for (const [i, s] of [-1, 1].entries()) { const on = tails[i]; add(on, 'tail', c, s * 55, 216, -8, 70, 66, 66, 'hair', 0, s > 0 ? 0 : Math.PI, 0.1); bow(on, CREAM, null, s * 64, 217, 11, 1.5, s * 0.3, { drop: 14, up: 0.3 }); berry(on, s * 65, 217, 19, 0.9) }
      for (const s of [-1, 1]) add(head, 'ball', c, s * 56, 226, -14, 26, 34, 44, 'hair', 0, 0, s * 0.3)
    }
  }
  function body() {
    if (!worn.shoes) for (const i of [0, 1]) add(feet[i], 'ball', SKIN, i ? 13 : -13, 7, 6, 22, 15, 33, 'skin')
    add(chest, 'tube', SKIN, 0, 182, 0, 22, 18, 21, 'skin')
    if (!worn.dress && !worn.top) { add(chest, 'pill', WHITE, 0, 151, 0, 48, 58, 37, 'cloth'); add(chest, 'heart', '#ffabc4', 0, 160, 18, 8, 8, 3); add(chest, 'frill', '#ffe4ec', 0, 173, 0, 44, 7, 37, 'cloth') }
    if (!worn.dress && !worn.bottom) { add(cloth, 'skirt', WHITE, 0, 113, 0, 84, 38, 72, 'cloth'); add(cloth, 'frill', '#ffe4ec', 0, 95, 0, 84, 7, 72, 'cloth') }
    visage()
  }
  function visage() { add(head, 'face', SKIN, 0, FACE, 0, W, H, D, 'face'); mug = rig.pieces[rig.pieces.length - 1]; for (const s of [-1, 1]) add(head, 'ball', SKIN, s * 58, 226, -2, 13, 19, 12, 'skin') }

  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3(), rel = new T.Matrix4(), hands = [new T.Vector3(), new T.Vector3()], want = new T.Vector3(), was = new T.Vector3(), here = new T.Vector3()
  const swayX = new Spring(90, 7), swayZ = new Spring(90, 7), dress2 = new Spring(130, 13), dress3 = new Spring(130, 13), swing = new Spring(60, 5), swing2 = new Spring(60, 5)
  let yaw0 = 0, side = 0, fore = 0
  function dress(o: Outfit, slot: Slot | null) {
    worn = o; only = slot; rig.pieces.length = 0; mug = null
    if (slot) { if (slot === 'hair' || slot === 'head' || (slot === 'jewel' && FASHIONS.get(o.jewel ?? '')?.cut.startsWith('tai'))) visage() } else body()
    for (const s of ['shoes', 'bottom', 'top', 'dress', 'hair', 'jewel', 'head', 'bag'] as Slot[]) { const f = FASHIONS.get(o[s] ?? ''); if (f && (!slot || slot === s)) wear[s](f) }
    fine = Math.max(...rig.pieces.map((p) => p.m.elements[0]), 0)
  }
  const cross = () => FASHIONS.get(worn.bag ?? '')?.cut === 'cheo'
  const limbTo = (from: T.Vector3, to: T.Vector3, L: number, bend: T.Vector3, mid: T.Vector3) => {
    // Hai đốt bằng nhau: tính khớp giữa theo hướng gập cho trước.
    const len = Math.min(L * 1.97, n.subVectors(to, from).length()); n.normalize(); to.copy(from).addScaledVector(n, len); mid.copy(from).addScaledVector(n, len / 2)
    const up = Math.sqrt(Math.max(0, L * L - (len / 2) ** 2)); bend.addScaledVector(n, -bend.dot(n)).normalize(); mid.addScaledVector(bend, up)
  }
  const E = new T.Vector3(), K = new T.Matrix4()
  const FX = { glow: 1, sweep: 0, x: 0, y: 0 }
  return {
    root, dress,
    /** Gần đúng độ cao đỉnh đầu, để đặt dấu và nhãn phía trên. */
    /** Vị trí hai bàn chân trong cảnh, để kiểm tra chân không trượt. */
    feet: () => feet.map((j) => { j.getWorldPosition(E); return { x: E.x, y: E.y, z: E.z } }),
    get top() { return 328 * root.scale.y },
    /** pose: 0 đứng nghỉ, 1 đưa tay chỉnh tóc, 2 vẫy tay. */
    draw(pile: Pile, shade: Soft | null, t: number, pose: number, calm: boolean, move: Move = REST) {
      const s = t / 1000 + seed, dt = Math.min(0.05, last ? Math.max(0.001, (t - last) / 1000) : 0.016), jump = last === 0 || t - last > 400; last = t
      const slow = calm ? 0 : 1, f = FASHIONS.get(worn.dress ?? worn.top ?? ''), go = move.go, k = root.scale.x, st = 0.44, stride = 1.62 * (k / UNIT / 0.38), phase = move.dist / Math.max(0.01, stride), wave = Math.max(move.wave, pose === 2 ? 1 : 0)
      // Gia tốc và vận tốc của thân trong hệ của Mây, để tóc, váy, giỏ trễ theo.
      root.getWorldPosition(here); const ry = root.rotation.y, vx = jump ? 0 : (here.x - was.x) / dt, vz = jump ? 0 : (here.z - was.z) / dt, vy = jump ? 0 : Math.atan2(Math.sin(ry - yaw0), Math.cos(ry - yaw0)) / dt; was.copy(here); yaw0 = ry
      fore += ((vz * Math.cos(ry) + vx * Math.sin(ry)) - fore) * 0.35; side += ((vx * Math.cos(ry) - vz * Math.sin(ry)) - side) * 0.35
      const step = Math.sin(phase * TAU * 2) * go * slow, hz = calm ? 0 : swayX.to(T.MathUtils.clamp(fore * 0.055, -0.4, 0.4) + step * 0.07, dt), hx = calm ? 0 : swayZ.to(T.MathUtils.clamp(-vy * 0.045 - side * 0.05, -0.4, 0.4) + Math.sin(phase * TAU) * go * 0.08, dt)
      if (s > blink + 0.13) blink = s + 1.8 + (Math.sin(s * 91.7) + 1) * 1.7
      const w = Math.sin(s * 1.3) * slow * (1 - go), breath = Math.sin(s * 1.9) * slow
      // Hòa mượt vào/ra động tác (ease-in/out) để chuyển động tự nhiên, không bao giờ bị giật khựng.
      const wantAct = slow && go < 0.1 ? (move.act ?? null) : null
      if (wantAct) lastAct = wantAct
      actBlend += ((wantAct ? 1 : 0) - actBlend) * (jump ? 1 : 1 - Math.exp(-dt * 8.5))
      if (actBlend < 0.005) { actBlend = 0; lastAct = null }
      const act = actBlend > 0.005 ? lastAct : null, mix = actBlend, actT = move.actT ?? 0
      // Nhảy: bước nhún mềm có đà (anticipation) + đổi chân nhẹ + xoay vòng uyển chuyển mỗi chu kỳ 3.6s.
      const danceBeat = actT * 4.2, danceSin = Math.sin(danceBeat)
      const hop = act === 'nhay' ? Math.max(0, danceSin) ** 1.45 * mix : 0
      const dip = act === 'nhay' ? Math.min(0, danceSin) * 5.5 * mix : 0
      const danceSway = act === 'nhay' ? Math.sin(actT * 2.1) * mix : 0
      const cycle = actT % 3.6, spinU = act === 'nhay' ? T.MathUtils.clamp((cycle - 1.9) / 0.85, 0, 1) : 0
      const spinYaw = spinU > 0 && spinU < 1 ? (spinU * spinU * (3 - 2 * spinU)) * TAU * mix : 0
      // Hát: nhịp thở đung đưa mềm mại, lệch pha tự nhiên từ hông -> ngực -> đầu.
      const singHip = act === 'hat' ? Math.sin(actT * 2.4) * mix : 0
      const singChest = act === 'hat' ? Math.sin(actT * 2.4 - 0.35) * mix : 0
      const singHead = act === 'hat' ? Math.sin(actT * 2.4 - 0.65) * mix : 0
      const singBob = act === 'hat' ? (0.5 - 0.5 * Math.cos(actT * 4.8)) * mix : 0
      // Vỗ tay: nhịp mở-khép êm theo đường cos, có độ nảy tự nhiên ở vai và đầu.
      const clapWave = act === 'votay' ? 0.5 - 0.5 * Math.cos(actT * 6.0) : 0
      const clapHit = act === 'votay' ? (1 - clapWave) * mix : 0
      // Chơi với Mochi: hơi cúi dịu dàng, đầu nghiêng nhẹ và tay vuốt vòng mềm mại.
      const petPhase = actT * 3.1, petWave = act === 'meo' ? Math.sin(petPhase) * mix : 0, petArch = act === 'meo' ? Math.cos(petPhase) * mix : 0
      const meoK = act === 'meo' ? mix : 0
      // Ngồi ghế / tắm bồn / đi vệ sinh: hạ hông, đưa chân ra trước tự nhiên.
      const sitK = act === 'ngoi' || act === 'tam' || act === 'vesinh' ? mix : 0
      // Tắm bọt: vẩy tay chơi bong bóng vui vẻ.
      const bathWave = act === 'tam' ? Math.sin(actT * 3.4) * mix : 0
      // Rửa mặt / đánh răng: hơi nghiêng người vào bồn rửa, tay đưa nhẹ trước mặt.
      const washWave = act === 'rua' ? Math.sin(actT * 5.6) * mix : 0
      const ruaK = act === 'rua' ? mix : 0
      // Ngủ: hít thở chậm rãi, nhắm mắt ngủ ngoan.
      const sleepK = act === 'ngu' ? mix : 0
      // Uống trà: nâng tách trà lên nhấp nhẹ theo nhịp êm ái.
      const teaSip = act === 'uong' ? Math.max(0, Math.sin(actT * 1.5)) ** 2 * mix : 0
      // Vươn vai buổi sáng: vươn cao hai tay, ngẩng đầu khoan khoái.
      const stretchK = act === 'vuon' ? (0.5 - 0.5 * Math.cos(actT * 2.0)) * mix : 0
      const showMood: Mood = act === 'hat' ? (Math.sin(actT * 5.8) > 0.25 ? 2 : 1) : act === 'ngu' ? 0 : act === 'vuon' && stretchK > 0.65 ? 2 : act ? 1 : move.mood
      hip.position.set(
        Math.sin(phase * TAU) * 1.6 * go * slow + w * 1.1 * (1 - sleepK) + danceSway * 7.5 + singHip * 5.5,
        HIP - 1.5 * go + Math.abs(Math.cos(phase * TAU)) * 2.4 * go * slow + hop * 22 + dip + singBob * 4 + clapHit * 4.5 - meoK * 11 - sitK * 28,
        meoK * 6 - sitK * 6,
      )
      hip.rotation.set(
        0.1 * go * slow + move.reach * 0.1 - hop * 0.06 + meoK * 0.2 - sitK * 0.08 - stretchK * 0.08 + ruaK * 0.14,
        Math.sin(phase * TAU) * -0.09 * go * slow + danceSway * 0.2 + spinYaw,
        w * -0.012 * (1 - sleepK) - (calm ? 0 : T.MathUtils.clamp(vy * 0.02, -0.12, 0.12)) + danceSway * 0.06 + singHip * 0.045 + (act === 'votay' ? Math.sin(actT * 3.0) * 0.03 * mix : 0) + bathWave * 0.05,
      )
      chest.rotation.set(
        breath * (sleepK ? 0.025 : 0.012) + clapHit * 0.045 + meoK * 0.1 - stretchK * 0.12,
        Math.sin(phase * TAU) * 0.15 * go * slow + move.turn * 0.22 - danceSway * 0.11,
        w * 0.02 * (1 - sleepK) + singChest * 0.075 + meoK * 0.05,
      )
      chest.scale.set(1, 1 + breath * (sleepK ? 0.014 : 0.006), 1)
      head.rotation.set(
        (pose === 1 ? -0.03 : 0.01) + Math.sin(s * 0.8) * 0.03 * slow * (1 - go) * (1 - sleepK) - move.up - 0.1 * go * slow - (act === 'hat' ? (0.04 + singBob * 0.04) : 0) + clapHit * 0.06 + meoK * 0.14 + teaSip * 0.12 - stretchK * 0.18,
        Math.sin(s * 0.55) * 0.12 * slow * (1 - go) * (1 - sleepK) + move.turn + singHead * 0.11,
        w * -0.03 * (1 - sleepK) + (pose === 1 ? -0.1 : 0) + (move.mood === 2 ? 0.2 : 0) + danceSway * 0.13 + singHead * 0.13 + (act === 'votay' ? Math.sin(actT * 3.0) * 0.09 * mix : 0) - meoK * 0.14 + petWave * 0.04 + sleepK * 0.16,
      )
      cloth.rotation.set(calm ? 0 : dress2.to(hz * 0.35, dt), 0, calm ? 0 : dress3.to(hx * 0.4, dt)); mane.rotation.set(hz * 0.55 + move.up * 0.55, 0, hx * 0.5)
      knot.rotation.set(-hz * 0.22, 0, hx * 0.18)
      tails.forEach((j, i) => j.rotation.set(hz * 0.95 + move.up * 0.6, (i ? 1 : -1) * hz * 0.25, hx * 0.8 + (i ? 1 : -1) * (Math.abs(hz) * 0.22 + 0.02 * breath)))
      ears.forEach((j, i) => { j.rotation.set(hz * 0.5, 0, hx * 0.7 + (i ? -1 : 1) * Math.abs(step) * 0.12) })
      // Chân: bàn chân chạm đất đứng yên so với mặt đất, chỉ di chuyển khi nhấc lên.
      const half = (st * stride) / 2 / k
      root.updateMatrixWorld(true)
      if (!only) {
        const long = FASHIONS.get(worn.dress ?? '')?.cut === 'dai', R = root.matrixWorld
        for (const i of [0, 1]) {
          const q = (((phase + i * 0.5) % 1) + 1) % 1, u = (q - st) / (1 - st), plant = q < st, z = plant ? half - (q / st) * 2 * half : -half + 2 * half * (u * u * (3 - 2 * u)), lift = plant ? 0 : Math.sin(u * Math.PI) * 20, d = i ? 1 : -1
          const x = d * (13 - go * 2.5), o = hold[i]
          // Bàn chân chạm đất được ghim vào mặt đất, nên lúc thân xoay ở góc cua chân vẫn không trượt.
          if (plant && go > 0.4 && slow && !jump) {
            if (!o.on) { o.on = true; n.set(x, 0, z * go).applyMatrix4(root.matrixWorld); o.x = n.x; o.z = n.z; o.yaw = ry }
            n.set(o.x, here.y, o.z).applyMatrix4(rel.copy(root.matrixWorld).invert()); o.dx = n.x - x; o.dz = n.z - z * go; o.turn = T.MathUtils.clamp(Math.atan2(Math.sin(o.yaw - ry), Math.cos(o.yaw - ry)), -0.7, 0.7)
            const far = Math.hypot(o.dx, o.dz); if (far > 34) { o.dx *= 34 / far; o.dz *= 34 / far; n.set(x + o.dx, 0, z * go + o.dz).applyMatrix4(root.matrixWorld); o.x = n.x; o.z = n.z }
          } else { o.on = false; const e = jump || !slow ? 0 : Math.exp(-dt * 14); o.dx *= e; o.dz *= e; o.turn *= e }
          const footLift = (act === 'nhay' ? hop * 18 + Math.max(0, Math.sin(danceBeat + i * Math.PI)) * 6 * mix : 0) + sitK * (16 + Math.sin(actT * 2.1 + i * Math.PI) * 3.5)
          feet[i].position.set(x + o.dx, 14 + lift * go + footLift, z * go + o.dz + sitK * 38); feet[i].rotation.set((plant ? 0 : (Math.sin(u * Math.PI * 0.9) * 0.75 - 0.35 * u) * go) + hop * 0.18 + sitK * 0.35, d * 0.1 + o.turn, 0); feet[i].updateMatrixWorld(true)
          if (long && go < 0.05) continue
          a.set(d * 12.5, 102, 0).applyMatrix4(rel.makeTranslation(0, 0, 0)); a.x += hip.position.x; c.copy(feet[i].position); c.y += 10; c.z -= 1; E.set(0, 0, 1); limbTo(a, c, 40, E, b)
          limb(pile, a, b, 11, SKIN, 'skin', R); limb(pile, b, c, 9.6, SKIN, 'skin', R)
        }
        const basket = move.basket, bag = !!worn.bag && !cross() && !basket, sleeve = !f ? '' : f.cut === 'bacha' ? 'dai' : f.cut === 'tang' ? 'voan' : f.slot === 'dress' ? 'phong' : f.cut === 'dai' ? 'dai' : 'ngan', cuff = f?.cut === 'tapde' ? CREAM : f?.trim ?? ''
        for (const [i, d] of [[0, 1], [1, -1]] as const) {
          rel.multiplyMatrices(hip.matrix, chest.matrix)
          a.set(d * 21, SHOULDER - CHEST, 0).applyMatrix4(rel)
          // Tay buông theo váy, không xuyên qua vải; tay xách giỏ đưa ra xa hơn.
          const holds = d === 1 && (bag || !!basket), arm = Math.sin(phase * TAU + (d > 0 ? Math.PI : 0)) * go, y = holds ? 126 : 118, out = Math.max(holds ? 48 : 36, flare(worn, holds ? 92 : 118)[0] + (basket && holds ? 21 : holds ? 14 : 8))
          want.set(d * (out - (holds ? 0 : go * 3)), y + w * 1.5 + (holds ? 0 : Math.abs(arm) * 7), (holds ? 14 : 7) + arm * (holds ? 5 : 26))
          if (pose === 1 && d === 1) want.set(58, 204 + Math.sin(s * 2.4) * 2 * slow, 26)
          if (d === -1 && wave > 0.02) want.lerp(E.set(-66 + Math.sin(s * 9) * 8 * slow, 204, 40), wave)
          if (d === -1 && move.reach > 0.01) want.lerp(E.set(-16, 160, 66), move.reach)
          if (d === -1 && move.mood === 2) want.set(-26, 186, 46)
          if (act === 'hat') {
            want.lerp(d === 1 ? E.set(19 + singChest * 3, 196 + singBob * 5, 47) : E.set(-54 - singChest * 6, 176 + Math.sin(actT * 2.4 - 0.8) * 11, 32), mix)
          } else if (act === 'nhay') {
            want.lerp(E.set(d * (52 + danceSway * d * 9), 196 + hop * 18 + Math.sin(danceBeat - 0.35 + i) * 7, 24 + Math.sin(danceBeat + d) * 9), mix)
          } else if (act === 'votay') {
            want.lerp(E.set(d * (9 + clapWave * 22), 174 + clapHit * 5, 50), mix)
          } else if (act === 'meo') {
            want.lerp(d === 1 ? E.set(16 + petWave * 11, 146 + petArch * 7, 64 + petArch * 5) : E.set(-44, 148 + petWave * 4, 28), mix)
          } else if (act === 'ngoi' || act === 'vesinh') {
            want.lerp(E.set(d * 34, 108, 36), mix)
          } else if (act === 'tam') {
            want.lerp(E.set(d * (32 + bathWave * d * 8), 124 + Math.abs(bathWave) * 18, 42 + bathWave * d * 6), mix)
          } else if (act === 'rua') {
            if (d === 1) want.lerp(E.set(14 + washWave * 10, 194 + Math.abs(washWave) * 5, 48), mix)
            else want.lerp(E.set(-34, 146, 36), mix)
          } else if (act === 'ngu') {
            want.lerp(d === 1 ? E.set(22, 168, 34) : E.set(-24, 158, 32), mix)
          } else if (act === 'uong') {
            if (d === 1) want.lerp(E.set(20, 158 + teaSip * 38, 42 + teaSip * 8), mix)
            else want.lerp(E.set(-40, 128, 22), mix)
          } else if (act === 'vuon') {
            want.lerp(E.set(d * (34 + stretchK * 14), 210 + stretchK * 28, 18), mix)
          }
          hands[i].lerp(want, hands[i].lengthSq() && !jump ? 1 - Math.exp(-dt * 15) : 1); c.copy(hands[i]); E.set(d * 0.8, -0.3, -0.7); limbTo(a, c, 27, E, b)
          limb(pile, a, b, 7.4, SKIN, 'skin', R); limb(pile, b, c, 6.6, SKIN, 'skin', R); pile.add('ball', mat(c.x, c.y, c.z, 16.5, 17, 15.5).premultiply(R), SKIN, 'skin'); pile.add('bead', mat(c.x - d * 5, c.y + 3, c.z + 6.5, 6.5, 9, 6.5, 0, 0, d * 0.5).premultiply(R), SKIN, 'skin')
          // Micro hồng ngôi sao dễ thương khi Mây hát!
          if (act === 'hat' && d === 1 && mix > 0.3) {
            pile.add('tube', mat(c.x - 3, c.y + 10, c.z + 4, 7.5 * mix, 24 * mix, 7.5 * mix, 0.35, 0, 0.3).premultiply(R), '#ff7ca8', 'gloss')
            pile.add('ball', mat(c.x - 8, c.y + 23, c.z + 9, 17 * mix, 17 * mix, 17 * mix).premultiply(R), '#fff1f7', 'gloss')
            pile.add('star', mat(c.x - 8, c.y + 23, c.z + 18, 11 * mix, 11 * mix, 4 * mix).premultiply(R), '#ffcf54', 'gloss')
          }
          // Bàn chải đánh răng pastel dễ thương khi Mây rửa mặt & đánh răng!
          if (act === 'rua' && d === 1 && mix > 0.3) {
            pile.add('tube', mat(c.x - 4, c.y + 4, c.z + 6, 4.5 * mix, 22 * mix, 4.5 * mix, 0.2, 0, 1.25).premultiply(R), '#9ae0ce', 'gloss')
            pile.add('box', mat(c.x - 14, c.y + 6, c.z + 8, 9 * mix, 6 * mix, 5 * mix).premultiply(R), '#ffffff', 'matte')
          }
          // Tách trà ấm khi Mây uống trà!
          if (act === 'uong' && d === 1 && mix > 0.3) {
            pile.add('tube', mat(c.x - 2, c.y + 6, c.z + 6, 16 * mix, 15 * mix, 16 * mix).premultiply(R), '#fff8f2', 'gloss')
            pile.add('tube', mat(c.x - 2, c.y + 12, c.z + 6, 13 * mix, 2 * mix, 13 * mix).premultiply(R), '#e59a68', 'gloss')
            pile.add('torus', mat(c.x + 7, c.y + 6, c.z + 6, 8 * mix, 8 * mix, 4 * mix, Math.PI / 2).premultiply(R), '#ff9dbb', 'gloss')
          }
          if (f) {
            const col = sleeve === 'voan' ? '#dccbf7' : f.cut === 'bacha' ? CREAM : f.color, fin: Finish = f.cut === 'tapde' ? 'caro' : 'cloth'
            if (sleeve === 'dai' || sleeve === 'voan') { limb(pile, a, b, 12.5, col, 'cloth', R); n.subVectors(c, b).multiplyScalar(0.62).add(b); limb(pile, b, n, 12, col, 'cloth', R); K.copy(mat(n.x, n.y, n.z, 23, 9, 23)).premultiply(R); pile.add('ball', K, sleeve === 'voan' ? '#efe6fd' : WHITE, 'cloth') }
            else if (sleeve === 'phong') { pile.add('ball', mat(a.x + d * 4.5, a.y - 3, a.z, 30, 29, 30, 0, 0, d * 0.35).premultiply(R), col, fin); n.subVectors(b, a).multiplyScalar(0.72).add(a); pile.add('ball', mat(n.x, n.y, n.z, 22, 9, 22, 0, 0, d * 0.7).premultiply(R), cuff, 'cloth') }
            else { n.subVectors(b, a).multiplyScalar(0.7).add(a); limb(pile, a, n, 11.6, col, 'cloth', R) }
          }
          if (holds) {
            purse.position.copy(c); purse.rotation.set(calm ? 0 : swing.to(hz * 0.9 - arm * 0.12, dt), 0.25, calm ? 0 : swing2.to(hx * 0.8 + w * 0.03, dt)); purse.scale.setScalar(basket ? 1.32 : 1); purse.updateMatrixWorld(true)
            if (basket) {
              const B = purse.matrixWorld, at = (g: Geo, c: string, x: number, y: number, z: number, w: number, h: number, d: number, fin: Finish = 'cloth', rx = 0, ry = 0, rz = 0) => pile.add(g, mat(x, y, z, w, h, d, rx, ry, rz).premultiply(B), c, fin)
              at('arch', '#b98350', 0, -29, 0, 46, 32, 40, 'wicker', 0, Math.PI / 2); wicker('#dcab6e', at); at('tube', '#8a5a34', 0, -30.5, 0, 45, 5, 36, 'wicker'); at('frill', CREAM, 0, -32, 0, 60, 11, 50);
              basket.load.forEach((l, i) => { const a = i * 2.4 + 0.5, r = i ? 13 : 0, y = -22 + Math.floor(i / 6) * 9 - (i ? 2 : 0); if (l.geo === 'ball') at('ball', l.color, Math.sin(a) * r, y, Math.cos(a) * r * 0.75, 17, 16, 17, 'gloss'); else at(l.geo, l.color, Math.sin(a) * r, y + 5, Math.cos(a) * r * 0.75, 14, 25, 14, 'gloss', 0.18 * Math.cos(a), a, -0.3 * Math.sin(a)) })
              // Ký hiệu của người chơi trên quai giỏ: tròn, tam giác, vuông, sao.
              const g: Geo = (['ball', 'tip', 'box', 'star'] as Geo[])[basket.mark % 4], q = basket.mark % 4 === 3 ? 21 : 16; for (const z of [1]) { at('tube', WHITE, 0, -44, 22 * z, 25, 6, 25, 'gloss', Math.PI / 2 - 0.12); at(g, basket.color, 0, -44, 26 * z, q, q, 6, 'gloss') }
            }
          }
        }
        if (!basket && !bag) purse.position.set(0, -999, 0)
        // Khăn tắm hồng bông xốp + bọt bong bóng khi tắm bồn (kín đáo, tự nhiên, không mặc váy vào bồn tắm).
        if (act === 'tam' && mix > 0.35) {
          pile.add('tube', mat(0, 128, 0, 56 * mix, 66 * mix, 46 * mix).premultiply(R), '#ffbfd4', 'cloth')
          pile.add('torus', mat(0, 158, 0, 56 * mix, 10 * mix, 46 * mix).premultiply(R), '#fff4f8', 'cloth')
          for (const [bx, by, bz, br] of [[-46, 108, 22, 28], [46, 110, 20, 26], [0, 102, 42, 30], [-28, 104, 38, 24], [30, 106, 36, 25]] as const) {
            pile.add('ball', mat(bx, by, bz, br * mix, br * 0.85 * mix, br * mix).premultiply(R), '#ffffff', 'glass')
          }
        }
        // Chăn bông pastel dày đắp phủ kín ngang ngực xuống chân khi nằm ngủ (áo ngủ gọn bên trong, không xuyên chăn).
        if (act === 'ngu' && mix > 0.35) {
          pile.add('pill', mat(0, 154, 0, 50 * mix, 54 * mix, 38 * mix).premultiply(R), '#fff0f6', 'cloth')
          pile.add('box', mat(0, 74, 24, 152 * mix, 162 * mix, 54 * mix).premultiply(R), '#ffb6cd', 'cloth')
          pile.add('box', mat(0, 156, 28, 156 * mix, 28 * mix, 56 * mix).premultiply(R), '#fff5f9', 'cloth')
          pile.add('heart', mat(0, 102, 53, 30 * mix, 28 * mix, 6 * mix).premultiply(R), '#fff5f9', 'cloth')
        }
        // Tấm rèm riêng tư dễ thương khi đi vệ sinh.
        if (act === 'vesinh' && mix > 0.35) {
          pile.add('box', mat(0, 110, 62, 112 * mix, 145 * mix, 8 * mix).premultiply(R), '#fff7fb', 'cloth')
          pile.add('heart', mat(0, 126, 68, 32 * mix, 30 * mix, 6 * mix).premultiply(R), '#ff9dbb', 'gloss')
        }
      } else purse.position.set(0, 110, 0)
      if (mug) { FX.glow = sleepK > 0.45 ? 0.08 : calm || s < blink ? 1 : 0.1; FX.sweep = showMood; FX.x = T.MathUtils.clamp(move.turn * 1.2 + Math.sin(s * 0.55) * 0.5 * slow * (1 - go) * (1 - sleepK), -1, 1); FX.y = 0 }
      const hide = move.small ? fine * 0.028 : 0
      for (const p of rig.pieces) { if (p.on === purse && !(only || (worn.bag && !cross() && !move.basket))) continue; if (hide && p.m.elements[0] !== 0 && Math.abs(p.m.elements[0]) + Math.abs(p.m.elements[1]) + Math.abs(p.m.elements[2]) < hide && p.geo === 'bead') continue; pile.add(p.geo, K.multiplyMatrices(p.on.matrixWorld, p.m), p.color, p.finish, p === (mug as unknown) ? FX : undefined) }
      if (shade && !only) { const p = root.getWorldPosition(n), z = (Math.max(44, flare(worn, 80)[0]) / 40) * (k / UNIT); shade.add('blob', mat(p.x, p.y + 0.02, p.z, 1.8 * z, 1.45 * z, 1, -Math.PI / 2), '#6b3f58', 0.42) }
    },
  }
}
export type Doll = ReturnType<typeof makeDoll>
