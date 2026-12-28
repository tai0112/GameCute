import * as T from 'three'
import { FASHIONS, type Fashion, type Motif, type Slot } from '../data/fashion'
import type { Outfit } from '../engine/outfit'
import { UNIT, type Finish, type Geo } from './models'
import type { Pile, Soft } from './three'
import { limb, mat, Rig } from './rig'

const SKIN = '#ffdfce', INK = '#5b3750', WHITE = '#fffdf8'
/** Độ rộng váy theo chiều cao, khớp khối 'bell': t từ 0,5 (eo) xuống -0,5 (gấu). */
const BELL = [[-0.5, 0.5], [-0.42, 0.49], [-0.2, 0.42], [0.12, 0.33], [0.4, 0.24], [0.5, 0.22]]
const bell = (t: number) => { for (let i = 1; i < BELL.length; i++) if (t <= BELL[i][0]) { const [a, r] = BELL[i - 1], [b, q] = BELL[i]; return r + ((q - r) * Math.max(0, t - a)) / (b - a) } return 0.22 }
interface Skirt { w: number; d: number; top: number; low: number }
const SKIRTS: Record<string, Skirt> = { xoe: { w: 128, d: 112, top: 164, low: 80 }, suong: { w: 100, d: 88, top: 164, low: 78 }, dai: { w: 154, d: 138, top: 164, low: 10 }, tutu: { w: 118, d: 104, top: 164, low: 116 } }
/** Bán kính váy (ngang, sâu) ở độ cao y; 0 nếu váy không tới đó. Tóc, tay và túi dựa vào đây để không xuyên váy. */
export function flare(o: Outfit, y: number): [number, number] {
  const f = FASHIONS.get(o.dress ?? o.bottom ?? ''), k = f && (f.cut === 'tutu' ? { w: 142, d: 124, top: 164, low: 100 } : SKIRTS[f.cut])
  if (!k || y > k.top || y < k.low - 4) return [y > 150 ? 25 : 0, y > 150 ? 19 : 0]
  const r = bell((y - k.low) / (k.top - k.low) - 0.5); return [Math.max(25, r * k.w), Math.max(19, r * k.d)]
}
export const DOLL_CAPS = { ball: 150, bead: 190, box: 30, slab: 30, tube: 20, cone: 26, heart: 60, star: 40, pill: 44, bell: 6, torus: 26, dome: 4 }

/** Công chúa Mây: khung khớp thật, quần áo là khối đủ mặt. Tọa độ dùng đơn vị tranh cũ, gốc ở gót chân. */
export function makeDoll() {
  const rig = new Rig(), root = rig.root, hip = rig.joint(root, 0, 164, 0), chest = rig.joint(hip, 0, 24, 0), head = rig.joint(chest, 0, 40, 0)
  root.scale.setScalar(UNIT)
  let worn: Outfit = {}, only: Slot | null = null, blink = 0
  const base = new Map<T.Object3D, number>([[root, 0], [hip, 164], [chest, 188], [head, 228]])
  /** Thêm khối theo tọa độ lúc đứng nghỉ, tự đổi sang hệ của khớp. */
  const add = (on: T.Object3D, g: Geo, c: string, x: number, y: number, z: number, w: number, h: number, d: number, f: Finish = 'gloss', rx = 0, ry = 0, rz = 0) => rig.add(on, g === 'ball' && Math.max(w, h) <= 9 ? 'bead' : g, c, x, y - base.get(on)!, z, w, h, d, f, rx, ry, rz)
  function mark(on: T.Object3D, m: Motif, x: number, y: number, z: number, ry: number, s: number, c: string) {
    const p = (g: Geo, col: string, dx: number, dy: number, w: number, h: number, dz = 0, d = 2.4) => add(on, g, col, x + (Math.cos(ry) * dx + Math.sin(ry) * dz) * s, y + dy * s, z + (-Math.sin(ry) * dx + Math.cos(ry) * dz) * s, w * s, h * s, d * s, 'gloss', 0, ry)
    if (m === 'dau') { p('heart', '#f0405f', 0, -1, 11, 11); p('star', '#69bd82', 0, 5, 8, 5, 0.6) }
    else if (m === 'tho') { p('ball', WHITE, 0, -1, 11, 9, 0, 3); for (const q of [-1, 1]) { p('bead', WHITE, q * 2.6, 5.5, 3.6, 9); p('bead', INK, q * 2.1, -0.4, 1.5, 1.7, 1.6, 1) } }
    else if (m === 'anhdao') { for (const q of [-1, 1]) p('bead', '#ef5a74', q * 3.6, -2, 6.4, 6.4, 0, 4); p('star', '#7cb98a', 0, 4, 6, 4) }
    else if (m === 'hoa') { for (let i = 0; i < 5; i++) p('bead', i % 2 ? '#ff9dbb' : '#ffb7cd', Math.sin(i * 1.257) * 3.6, Math.cos(i * 1.257) * 3.6, 5, 5); p('bead', '#ffe08a', 0, 0, 4, 4, 1) }
    else if (m === 'sao') p('star', '#ffe9a8', 0, 0, 10, 10)
    else if (m === 'mua') { p('bead', '#6fb2ea', 0, -1, 6, 7, 0, 3); p('cone', '#6fb2ea', 0, 4, 4, 6) }
    else if (m === 'tim') p('heart', c, 0, 0, 9, 9)
    else if (m === 'cham') p('bead', '#fff', 0, 0, 5, 5)
  }
  const tint = (f: Fashion) => (f.trim === '#FFFFFF' ? '#FFABC4' : f.trim)
  const bow = (on: T.Object3D, c: string, knot: string, x: number, y: number, z: number, s: number, ry = 0) => { for (const q of [-1, 1]) add(on, 'heart', c, x + Math.cos(ry) * q * 7 * s, y, z - Math.sin(ry) * q * 7 * s, 12 * s, 14 * s, 6 * s, 'gloss', 0, ry, q * 1.42); add(on, 'ball', knot, x, y, z + Math.cos(ry) * 1.5 * s, 6 * s, 6 * s, 7 * s) }

  function skirt(f: Fashion) {
    if (f.cut === 'quan') {
      for (const s of [-1, 1]) { add(hip, 'pill', f.color, s * 13, 122, 0, 30, 92, 32); add(hip, 'torus', f.trim, s * 13, 84, 0, 30, 8, 32) }
      add(hip, 'ball', f.color, 0, 152, 0, 54, 36, 40); add(hip, 'slab', f.trim, 0, 150, 19.6, 2, 14, 2); for (const s of [-1, 1]) add(hip, 'box', f.trim, s * 12, 143, -17.6, 12, 12, 4)
      return
    }
    const k = SKIRTS[f.cut] ?? SKIRTS.xoe, h = k.top - k.low, y = (k.top + k.low) / 2, hem = (w: number, d: number, at: number, c: string, n: number, r: number) => { for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; add(hip, 'ball', c, Math.sin(a) * w * 0.485, at, Math.cos(a) * d * 0.485, r, r * 0.8, r) } }
    if (f.cut === 'tutu') { add(hip, 'bell', f.trim, 0, 132, 0, 142, 64, 124); hem(142, 124, 102, f.trim, 16, 17) }
    add(hip, 'bell', f.color, 0, y, 0, k.w, h, k.d)
    if (f.cut === 'suong') add(hip, 'torus', f.trim, 0, k.low + 6, 0, k.w * 1.0, 10, k.d * 1.0); else hem(k.w, k.d, k.low + 3, f.cut === 'tutu' ? f.color : f.trim, f.cut === 'dai' ? 20 : 16, f.cut === 'dai' ? 17 : 13)
    // Họa tiết chạy quanh váy nên xoay góc nào cũng thấy.
    const ring = (at: number, n: number, off: number, s: number) => { const r = bell((at - k.low) / h - 0.5); for (let i = 0; i < n; i++) { const a = ((i + off) / n) * Math.PI * 2; mark(hip, f.motif, Math.sin(a) * r * k.w * 1.015, at, Math.cos(a) * r * k.d * 1.015, a, s, tint(f)) } }
    if (f.motif === 'caro') { for (const t of [0.25, 0.62]) { const at = k.low + h * t, r = bell(t - 0.5) * 2; add(hip, 'torus', f.trim, 0, at, 0, k.w * r * 1.06, 6, k.d * r * 1.06) } for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, r = 0.375; add(hip, 'slab', f.trim, Math.sin(a) * k.w * r, y - 4, Math.cos(a) * k.d * r, 4, h * 0.86, 2.4, 'gloss', -0.4, a) } }
    else if (f.cut === 'dai') { ring(112, 5, 0.5, 1.5); ring(74, 7, 0, 1.7); ring(38, 8, 0.5, 1.8) } else if (f.cut === 'tutu') ring(134, 7, 0.5, 1.3); else { ring(127, 5, 0.5, 1.3); ring(101, 7, 0, 1.45) }
  }
  function bodice(f: Fashion) {
    add(chest, 'pill', f.color, 0, 190, 0, 52, 72, 39); add(chest, 'torus', f.trim, 0, 217, 0, 32, 12, 26); add(chest, 'ball', f.color, 0, 205, 0, 54, 24, 37)
  }
  const buttons = (f: Fashion, z: number) => { for (let i = 0; i < 3; i++) add(chest, 'bead', f.trim, 0, 205 - i * 13, z, 4.5, 4.5, 3) }
  const wear: Record<Slot, (f: Fashion) => void> = {
    dress(f) {
      skirt(f); bodice(f); add(hip, 'torus', f.trim, 0, 163, 0, 53, 16, 42); buttons(f, -19.4)
      bow(hip, f.trim, f.color, 0, 163, -23, 1.35, Math.PI)
      if (f.cut === 'dai') { bow(hip, f.trim, '#fff', 0, 163, 23, 1.1); add(chest, 'heart', f.trim, 0, 201, 19, 10, 10, 4) }
      if (f.motif === 'tho') { add(chest, 'box', '#fff7ea', 0, 187, 19, 31, 36, 4); add(hip, 'box', '#fff7ea', 0, 127, 33, 44, 62, 5, 'gloss', -0.27); mark(hip, 'tho', 0, 128, 37, 0, 2, '') } else mark(chest, f.motif, 0, 192, 20, 0, 1.2, tint(f))
    },
    top(f) { bodice(f); if (f.id === 't-no') bow(chest, f.trim, '#fff', 0, 200, 21, 1.2); else if (f.id === 't-mua') { buttons(f, 20); add(chest, 'ball', f.color, 0, 216, -17, 40, 26, 16) } else mark(chest, f.motif, 0, 189, 20.5, 0, 1.7, tint(f)); add(chest, 'torus', f.trim, 0, 163, 0, 50, 10, 40); mark(chest, f.motif, 0, 192, -20.5, Math.PI, 1.3, tint(f)) },
    bottom(f) { skirt(f); add(hip, 'torus', f.trim, 0, 163, 0, 55, 14, 44) },
    shoes(f) {
      for (const s of [-1, 1]) {
        const x = s * 13
        if (f.cut === 'ung') { add(root, 'tube', f.color, x, 28, 0, 25, 40, 26); add(root, 'torus', f.trim, x, 47, 0, 27, 12, 28); add(root, 'ball', f.color, x, 9, 8, 26, 21, 38) }
        else if (f.cut === 'thao') { add(root, 'ball', f.color, x, 9, 7, 24, 20, 36); add(root, 'box', f.trim, x, 2.6, 7, 25, 5, 37); add(root, 'tube', f.color, x, 17, -3, 20, 12, 21); for (let i = 0; i < 2; i++) add(root, 'slab', f.trim, x, 16.5 - i * 3, 11 + i * 5, 11, 1.6, 2) }
        else if (f.cut === 'tho') { add(root, 'ball', f.color, x, 9, 8, 27, 20, 38); for (const q of [-1, 1]) { add(root, 'ball', f.color, x + q * 5, 23, 14, 6.5, 19, 6, 'gloss', -0.2, 0, -q * 0.2); add(root, 'bead', INK, x + q * 4.5, 11, 25.6, 2.6, 3, 2) } add(root, 'bead', f.trim, x, 7.5, 27, 4, 3, 2) }
        else { const g: Finish = f.id === 's-tinh' ? 'glass' : 'gloss'; add(root, 'ball', f.color, x, 6.5, 7, 23, 14, 35, g); add(root, 'box', f.color, x, 3, -7, 13, 7, 9, g); add(root, 'torus', f.trim, x, 14, -1, 20, 8, 21); add(root, 'bead', f.trim, x, 12.5, 16, 6, 5, 5, 'metal') }
      }
    },
    hair(f) { hair(f) },
    head(f) {
      if (f.cut === 'hoa') for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, c = ['#FFABC4', '#FFFFFF', '#C9B9FF'][i % 3], x = Math.sin(a) * 47, z = Math.cos(a) * 45 - 4, y = 306 + Math.cos(a) * 3; add(head, 'bead', '#7cc58f', Math.sin(a + 0.26) * 46, y - 1, Math.cos(a + 0.26) * 44 - 4, 9, 6, 9); for (let k = 0; k < 4; k++) add(head, 'bead', c, x + Math.cos(k * 1.57) * 4 * Math.cos(a), y + Math.sin(k * 1.57) * 4, z - Math.cos(k * 1.57) * 4 * Math.sin(a), 7, 7, 7); add(head, 'bead', '#FFE08A', x * 1.08, y, z * 1.08, 5, 5, 5) }
      else if (f.cut === 'mien') { add(head, 'torus', f.color, 0, 318, -2, 50, 26, 48, 'metal'); for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, big = i % 2 === 0; add(head, 'cone', f.color, Math.sin(a) * 22.5, 326, Math.cos(a) * 21.5 - 2, 11, big ? 20 : 13, 6, 'metal', 0, a); add(head, 'bead', big ? f.trim : '#FFABC4', Math.sin(a) * 23, big ? 337 : 333, Math.cos(a) * 22 - 2, 6, 6, 6, 'glass') } }
      else { bow(head, f.color, f.trim, 30, 312, 14, 1.75, 0.35); if (f.motif === 'dau') mark(head, 'dau', 31.5, 312, 21, 0.35, 1.35, '') }
    },
    bag(f) { bag(f) },
    jewel(f) {
      if (f.cut === 'chuoi') for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; add(chest, 'bead', f.color, Math.sin(a) * 18, 219 - (Math.cos(a) + 1) * 3.4, Math.cos(a) * 16 + 2, 6, 6, 6, 'glass') }
      else if (f.cut === 'day') { add(chest, 'torus', f.trim, 0, 217, 2, 35, 8, 31, 'metal', 0.24); add(chest, 'heart', f.color, 0, 207, 21, 13, 13, 6, 'glass') }
      else for (const s of [-1, 1]) { if (f.cut === 'taisao') add(head, 'star', f.color, s * 45, 253, 4, 13, 13, 5, 'metal', 0, s * 0.7); else { add(head, 'bead', f.trim, s * 44, 259, 4, 5, 5, 5, 'metal'); add(head, 'ball', f.color, s * 45, 250, 4, 9, 13, 9, 'glass') } }
    },
  }
  function bag(f: Fashion) {
    // Gắn vào khớp riêng đi theo bàn tay.
    const at = (g: Geo, c: string, x: number, y: number, z: number, w: number, h: number, d: number, fin: Finish = 'gloss', rx = 0, ry = 0, rz = 0) => rig.add(purse, g, c, x, y, z, w, h, d, fin, rx, ry, rz)
    at('torus', f.cut === 'gio' ? f.color : INK, 0, -14, 0, 26, 24, 36, 'gloss', Math.PI / 2)
    if (f.cut === 'gio') { at('cone', f.color, 0, -46, 0, 52, 34, 36, 'gloss', Math.PI); for (const y of [-38, -48]) at('torus', '#c18e5e', 0, y, 0, 50 + (y + 38) * 0.6, 9, 35); at('ball', '#FFABC4', 0, -29, 0, 46, 12, 32); at('bead', '#fff', 10, -25, 10, 8, 5, 8) }
    else if (f.cut === 'tho') { at('ball', f.color, 0, -44, 0, 42, 35, 28); for (const s of [-1, 1]) { at('ball', f.color, s * 9, -20, 0, 11, 28, 9); at('bead', f.trim, s * 9, -20, 4, 5, 17, 3); at('bead', INK, s * 8, -42, 13, 4, 5, 3); at('bead', f.trim, s * 14, -48, 11.5, 6, 4, 3) } at('bead', f.trim, 0, -46, 14, 4, 3, 3); at('ball', '#fff', 0, -46, -14, 12, 12, 9) }
    else { at('heart', f.color, 0, -47, 0, 46, 46, 26); at('star', f.trim, 0, -27, 0, 34, 14, 22); for (const [x, y] of [[-9, -40], [9, -40], [0, -50], [-5, -58], [6, -58], [0, -35]]) for (const s of [-1, 1]) at('bead', '#FFE9B8', x, y, s * 12.4, 2.6, 4, 2) }
  }
  const purse = rig.joint(root, 60, 120, 6)
  function hair(f: Fashion) {
    const c = f.color, back = (y: number) => -Math.max(23, flare(worn, y)[1] + 5)
    add(head, 'ball', c, 0, 279, -8, 98, 94, 90); add(head, 'ball', c, 0, 262, -20, 88, 72, 62)
    // Mái: các lọn dẹt ôm trán, chừa khuôn mặt.
    for (const [x, y, rz] of [[-30, 302, 0.75], [-12, 308, 0.3], [9, 309, -0.25], [28, 303, -0.72]]) add(head, 'ball', c, x, y, 26 - Math.abs(x) * 0.28, 34, 20, 26, 'gloss', 0.3, x * 0.012, rz)
    for (const s of [-1, 1]) add(head, 'ball', c, s * 41, 282, 12, 17, 46, 30, 'gloss', 0, 0, s * 0.12)
    add(head, 'bead', '#ffffff', -20, 317, 17, 22, 4, 9, 'gloss', 0.5, -0.3, 0.32)
    if (f.cut === 'dai') { for (let i = 0; i < 6; i++) { const y = 246 - i * 22; add(chest, 'ball', c, 0, y, back(y) - 1, 86 - i * 4.5, 44, 25) } for (const s of [-1, 1]) add(chest, 'pill', c, s * 35, 222, 15, 14, 64, 14, 'gloss', 0, 0, s * 0.06) }
    else if (f.cut === 'bim') for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) add(chest, 'ball', c, s * (40 - i * 0.6), 234 - i * 16, 15 + i, 23 - i * 1.8, 21, 21 - i * 1.6); bow(chest, f.trim, '#fff', s * 38, 158, 21, 0.75); add(chest, 'cone', c, s * 38, 146, 19, 13, 18, 12) }
    else if (f.cut === 'bui') for (const s of [-1, 1]) { add(head, 'ball', c, s * 38, 322, -6, 42, 40, 40); add(head, 'torus', f.trim, s * 31, 309, -5, 28, 12, 28, 'gloss', 0, 0, s * -0.7); add(head, 'ball', c, s * 38, 325, 8, 22, 20, 18) }
    else if (f.cut === 'bob') { for (const s of [-1, 1]) add(head, 'ball', c, s * 38, 243, 3, 26, 52, 46); add(head, 'ball', c, 0, 243, -24, 86, 50, 40); add(head, 'torus', f.trim, 0, 291, -8, 101, 12, 94) }
    else if (f.cut === 'duoi') { add(head, 'torus', f.trim, 0, 306, -43, 30, 26, 30, 'gloss', -0.9); for (let i = 0; i < 7; i++) { const y = 310 - i * 21; add(i < 3 ? head : chest, 'ball', c, 0, y, Math.min(-52 - Math.sin((i / 6) * Math.PI) * 13 + i * 2.4, back(y) - 6), 36 - Math.abs(i - 2.4) * 3.4, 34, 31 - Math.abs(i - 2) * 2.6) } }
    else if (f.cut === 'xoan') for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y = 250 - i * 23; add(chest, 'ball', i % 2 ? f.trim : c, s * (42 - (i % 2) * 4), y, Math.min(4, back(y) + 24) - i * 2, 31 - i * 1.6, 29, 29); add(chest, 'ball', i % 2 ? c : f.trim, s * 17, y - 6, back(y) - 1, 36, 32, 25) }
  }
  function body() {
    // Đầm dạ hội phủ kín chân; ủng phủ cổ chân. Phần bị che thì không vẽ.
    const long = FASHIONS.get(worn.dress ?? '')?.cut === 'dai'
    if (!long) for (const s of [-1, 1]) { add(root, 'pill', SKIN, s * 13, 82, 0, 20, 156, 21); if (!worn.shoes) add(root, 'ball', SKIN, s * 13, 6, 6, 19, 13, 31) }
    add(chest, 'tube', SKIN, 0, 224, 0, 20, 22, 19)
    if (!worn.dress && !worn.top) { add(chest, 'pill', WHITE, 0, 190, 0, 49, 72, 36); add(chest, 'heart', '#ffabc4', 0, 200, 18, 8, 8, 3); add(chest, 'torus', '#ffe4ec', 0, 216, 0, 32, 9, 26) }
    if (!worn.dress && !worn.bottom) { add(hip, 'bell', WHITE, 0, 149, 0, 74, 40, 58); add(hip, 'torus', '#ffe4ec', 0, 131, 0, 72, 8, 57) }
    face()
  }
  function face() {
    add(head, 'ball', SKIN, 0, 270, 2, 87, 86, 80); for (const s of [-1, 1]) { add(head, 'ball', SKIN, s * 42, 264, 2, 13, 17, 10); add(head, 'ball', '#ffabb8', s * 27, 251, 34, 17, 10, 6, 'matte', 0, s * 0.62); add(head, 'pill', INK, s * 18, 284, 36.4, 13, 2.4, 2.6, 'matte', 0, s * 0.4, -s * 0.16) }
    for (const q of [-1, 0, 1]) add(head, 'pill', '#c8566f', q * 3.4, 246.6 + Math.abs(q) * 1.3, 39.4, 5.4, 2.4, 2.4, 'matte', 0, q * 0.1, q * 0.5); add(head, 'bead', '#f5c3b4', 0, 257, 42, 5, 4, 4)
  }
  const eyes = rig.joint(head, 0, 267 - 228, 0)
  function look() { for (const s of [-1, 1]) { const e = (g: Geo, c: string, x: number, y: number, z: number, w: number, h: number, d: number) => rig.add(eyes, g, c, s * 18 + x, y, z, w, h, d, 'gloss', 0, s * 0.4); e('ball', INK, 0, 0, 37.2, 14, 19, 6); e('bead', '#a9719a', 0, -4.4, 39.2, 9, 8, 4); e('bead', '#ffffff', 2.4, 4, 40, 5.4, 5.4, 3); e('bead', '#ffffff', -2.6, -3, 40, 2.6, 2.6, 3) } }

  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3(), hands = [new T.Vector3(), new T.Vector3()], want = new T.Vector3()
  function dress(o: Outfit, slot: Slot | null) {
    worn = o; only = slot; rig.pieces.length = 0
    if (slot) { if (slot === 'hair' || slot === 'head' || (slot === 'jewel' && FASHIONS.get(o.jewel ?? '')?.cut.startsWith('tai'))) { face(); look() } } else { body(); look() }
    for (const s of ['shoes', 'bottom', 'top', 'dress', 'hair', 'jewel', 'head', 'bag'] as Slot[]) { const f = FASHIONS.get(o[s] ?? ''); if (f && (!slot || slot === s)) wear[s](f) }
  }
  return {
    root, dress,
    /** pose: 0 đứng nghỉ, 1 đưa tay chỉnh nơ, 2 vẫy tay. */
    draw(pile: Pile, shade: Soft | null, t: number, pose: number, calm: boolean) {
      const s = t / 1000, slow = calm ? 0 : 1, f = FASHIONS.get(worn.dress ?? worn.top ?? ''), sleeve = !f ? '' : f.slot === 'dress' ? 'phong' : f.cut === 'dai' ? 'dai' : 'ngan'
      if (s > blink + 0.14) blink = s + 2.4 + (Math.sin(s * 91) + 1) * 1.2
      eyes.scale.y = slow && s > blink ? 0.12 : 1
      const w = Math.sin(s * 1.3) * slow
      hip.position.x = w * 1.1; hip.rotation.z = w * -0.012; chest.rotation.set(Math.sin(s * 1.9) * 0.012 * slow, w * 0.02, w * 0.02); chest.scale.set(1, 1 + Math.sin(s * 1.9) * 0.006 * slow, 1)
      head.rotation.set(pose === 1 ? -0.04 : 0.02 + Math.sin(s * 0.8) * 0.03 * slow, Math.sin(s * 0.55) * 0.12 * slow, w * -0.035 + (pose === 1 ? -0.12 : 0))
      root.updateMatrixWorld(true)
      if (!only) {
        for (const [i, d] of [[0, 1], [1, -1]] as const) {
          a.set(d * 24, 209 - 164, 1).applyMatrix4(hip.matrix)
          // Tay buông theo váy, không xuyên qua vải; tay xách túi đưa ra xa hơn.
          const holds = d === 1 && !!worn.bag, y = holds ? 142 : 132, out = Math.max(holds ? 50 : 40, flare(worn, holds ? 96 : 130)[0] + (holds ? 22 : 9))
          want.set(d * out, y + w * 1.5, holds ? 10 : 8)
          if (pose === 1 && d === 1) want.set(46, 301 + Math.sin(s * 2.4) * 3 * slow, 24); if (pose === 2 && d === -1) want.set(-62 + Math.sin(s * 7) * 9 * slow, 268, 16)
          hands[i].lerp(want, hands[i].lengthSq() ? 0.14 : 1)
          // Hai đốt tay: khuỷu lùi ra sau và ra ngoài.
          const L = 41, dist = Math.min(L * 1.98, n.subVectors(hands[i], a).length()); n.normalize(); b.copy(a).addScaledVector(n, dist / 2); const up = Math.sqrt(Math.max(0, L * L - (dist / 2) ** 2)); c.set(d * 0.8, -0.35, -0.6); c.addScaledVector(n, -c.dot(n)).normalize(); b.addScaledVector(c, up); c.copy(a).addScaledVector(n, dist)
          const R = root.matrixWorld
          limb(pile, a, b, 7.4, SKIN, 'gloss', R); limb(pile, b, c, 6.4, SKIN, 'gloss', R); pile.add('ball', mat(c.x, c.y, c.z, 15, 16, 14).premultiply(R), SKIN, 'gloss')
          if (f) {
            if (sleeve === 'dai') { limb(pile, a, b, 10.4, f.color, 'gloss', R); n.subVectors(c, b).multiplyScalar(0.78).add(b); limb(pile, b, n, 9.6, f.color, 'gloss', R) }
            else if (sleeve === 'phong') pile.add('ball', mat(a.x + d * 4, a.y - 1, a.z, 29, 27, 29).premultiply(R), f.color, 'gloss'); else { n.subVectors(b, a).multiplyScalar(0.62).add(a); limb(pile, a, n, 11.4, f.color, 'gloss', R) }
          }
          if (holds) { purse.position.copy(c); purse.rotation.set(0, 0.35, w * 0.05) }
        }
      } else purse.position.set(0, 120, 0)
      rig.draw(pile)
      if (shade && !only) { const p = root.getWorldPosition(n), k = Math.max(1, flare(worn, 80)[0] / 40); shade.add('blob', mat(p.x, p.y + 0.02, p.z, 1.9 * k, 1.5 * k, 1, -Math.PI / 2), '#6b3f58', 0.42) }
    },
  }
}
export type Doll = ReturnType<typeof makeDoll>
