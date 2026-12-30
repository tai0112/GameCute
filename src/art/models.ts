import { bodySize, COSMETICS, TONES, TOPPER_SIZE, type Cosmetic } from '../data/cosmetics'
import type { ChibiGeo } from './chibi'
import type { StickerKind } from '../data/shelves'

/** Các khối dùng chung; mỗi khối là một lượt vẽ gộp. */
export type Geo = 'ball' | 'bead' | 'slab' | 'box' | 'tube' | 'cone' | 'heart' | 'star' | 'slant' | 'pill' | 'bell' | 'torus' | 'dome' | 'tip' | ChibiGeo
export const GEOS: Geo[] = ['ball', 'bead', 'slab', 'box', 'tube', 'cone', 'heart', 'star', 'slant', 'pill', 'bell', 'torus', 'dome', 'tip', 'face', 'mop', 'bob', 'tail', 'lock', 'curl', 'loop', 'ribbon', 'skirt', 'frill', 'apron', 'arch', 'moon', 'hood', 'ear']
export type Finish = 'gloss' | 'glass' | 'metal' | 'matte' | 'cloth' | 'caro' | 'hair' | 'wicker' | 'skin' | 'face' | 'kitten' | 'tabby'
/** [độ nhám, độ kim loại]; cộng thêm 2 cho mỗi kiểu bề mặt: ca-rô, tóc, mây đan, da, khuôn mặt, vải. */
export const FINISH: Record<Finish, [number, number]> = { gloss: [0.3, 0], glass: [0.07, 0.12], metal: [0.24, 0.75], matte: [0.75, 0], caro: [2.8, 0], hair: [4.5, 0], wicker: [6.7, 0], skin: [8.6, 0], face: [10.6, 0], cloth: [12.85, 0], kitten: [14.9, 0], tabby: [16.9, 0] }
export interface Part { geo: Geo; color: string; at: [number, number, number]; size: [number, number, number]; rx: number; rz: number; finish: Finish; /** Vẫn vẽ khi nhìn toàn cảnh. */ main: boolean }
export interface Shape { parts: Part[]; w: number; h: number; d: number }

/** Một đơn vị tranh SVG đổi ra đơn vị cảnh, để giỏ, mẫu và mô hình cùng tỉ lệ. */
export const UNIT = 1 / 62
const GOLD = '#f3c069', PALE = '#fff8ef', WHITE = '#ffffff', ROSE = '#ff86a9'
type Opt = { rx?: number; rz?: number; finish?: Finish; main?: boolean }

export function builder() {
  const parts: Part[] = []
  /** x giữa, y là đáy khối, z giữa; đơn vị SVG. */
  const add = (geo: Geo, color: string, x: number, y: number, z: number, sw: number, sh: number, sd: number, o: Opt = {}) => {
    // Hạt nhỏ dùng quả cầu ít mặt, mắt thường không nhận ra.
    if (geo === 'ball' && Math.max(sw, sh) <= 8) geo = 'bead'
    parts.push({ geo, color, at: [x * UNIT, (y + sh / 2) * UNIT, z * UNIT], size: [sw * UNIT, sh * UNIT, sd * UNIT], rx: o.rx ?? 0, rz: o.rz ?? 0, finish: o.finish ?? 'gloss', main: o.main ?? false })
  }
  const done = (max = 0.94): Shape => {
    let half = 0, top = 0, deep = 0
    for (const p of parts) { deep = Math.max(deep, Math.abs(p.at[2]) + (p.rx === Math.PI / 2 ? p.size[1] : p.size[2]) / 2); half = Math.max(half, Math.abs(p.at[0]) + (p.rz ? Math.max(p.size[0], p.size[1]) * 0.6 : p.size[0]) / 2); top = Math.max(top, p.at[1] + (p.rx === Math.PI / 2 ? p.size[2] : p.size[1]) / 2) }
    return { parts, w: Math.min(max, half * 2), h: top, d: deep * 2 }
  }
  return { parts, add, done }
}
function shape(m: Cosmetic): Shape {
  const { parts, add, done } = builder()
  const [w, h] = bodySize(m.kind, m.shape), tone = TONES[m.tone].hex
  const emblem = (x: number, y: number, z: number, k = 1) => {
    if (m.theme === 'dau') {
      add('heart', '#f0405f', x, y - 6 * k, z, 12 * k, 12 * k, 4)
      add('star', '#69bd82', x, y + 2.5 * k, z + 0.6, 9 * k, 5 * k, 4)
    } else {
      for (const s of [-1, 1]) { add('ball', WHITE, x + s * 3 * k, y + 1 * k, z, 4 * k, 10 * k, 3); add('ball', '#4d2f45', x + s * 2.5 * k, y - 2.5 * k, z + 2, 2 * k, 2 * k, 2) }
      add('ball', WHITE, x, y - 6 * k, z, 14 * k, 11 * k, 4)
    }
  }
  const topper = (x: number, y: number, z: number, s: number) => {
    const k = s / 24, T = (geo: Geo, c: string, dx: number, dy: number, sw: number, sh: number, sd: number, o: Opt = {}) => add(geo, c, x + dx * k, y + dy * k, z, sw * k, sh * k, sd * k, o)
    switch (m.topper) {
      case 'tho':
        T('ball', WHITE, 0, -2, 21, 12, 14, { main: true })
        for (const q of [-1, 1]) { T('ball', WHITE, q * 6, 5, 8.5, 18, 7, { rz: -q * 0.18, main: true }); add('ball', '#ff9dbb', x + q * 6 * k, y + 8 * k, z + 2.6 * k, 4 * k, 11 * k, 3 * k, { rz: -q * 0.18 }) }
        break
      case 'no':
        for (const q of [-1, 1]) T('heart', ROSE, q * 7.5, 0, 14, 15, 8, { rz: q * 1.4, main: true })
        T('ball', '#ffd0dd', 0, 4, 8, 8, 10)
        break
      case 'tim': T('heart', '#ff5f88', 0, 0, 20, 19, 10, { main: true }); break
      case 'tron': T('ball', '#ffeec2', 0, 0, 18, 18, 18, { main: true, finish: 'glass' }); break
      case 'la': T('heart', '#f0405f', 0, -1, 19, 16, 13, { main: true }); T('star', '#69bd82', 0, 9, 19, 9, 10, { main: true }); break
      case 'banh':
        T('ball', '#fff0d6', 0, -2, 23, 11, 17, { main: true }); T('ball', '#fff0d6', 0, 4, 16, 9, 13, { main: true }); T('ball', '#fff0d6', 0, 9, 9, 7, 8); T('ball', '#f0405f', 0, 13, 6.5, 6.5, 6.5, { main: true })
        break
      case 'sao': T('star', '#ffcb4d', 0, 0, 22, 21, 8, { main: true, finish: 'metal' }); break
      case 'mu':
        T('cone', GOLD, 0, -1, 21, 9, 15, { rx: Math.PI, main: true, finish: 'metal' })
        for (const q of [-1, 0, 1]) { T('cone', GOLD, q * 8, 6, 7, q ? 8 : 11, 6, { main: true, finish: 'metal' }); T('ball', '#ff86a9', q * 8, q ? 13 : 16, 4, 4, 4) }
    }
  }
  /** Nhãn mặt sau: tấm giấy, ba dòng chữ in và một tem tim, để soi từ phía sau vẫn có gì để đọc. */
  const label = (x: number, y: number, z: number, lw: number, lh: number) => {
    add('box', PALE, x, y, z, lw, lh, 2.4)
    for (let i = 0; i < 3; i++) add('slab', '#b98a9c', x - (i === 2 ? lw * 0.14 : 0), y + lh * (0.72 - i * 0.17), z - 1.4, lw * (i === 2 ? 0.42 : 0.7), Math.max(0.9, lh * 0.06), 0.8)
    add('heart', '#f0405f', x + lw * 0.24, y + lh * 0.12, z - 1.4, lh * 0.24, lh * 0.24, 1.4)
  }
  const s = TOPPER_SIZE[m.kind]
  switch (m.kind) {
    case 'son':
      // Thỏi son mở nắp, chiếc nắp mang kiểu trang trí đứng cạnh.
      add('tube', PALE, -9, 0, -3, 23, 22, 23, { main: true }); add('tube', GOLD, -9, 21, -3, 21, 7, 21, { finish: 'metal', main: true }); add('slant', tone, -9, 27, -3, 15, 24, 15, { main: true }); emblem(-9, 12, 9, 0.85); label(-9, 4, -14.6, 12, 14)
      add('tube', tone, 14, 0, 4, 20, 20, 20, { main: true }); add('tube', GOLD, 14, 0, 4, 21, 4, 21, { finish: 'metal' }); topper(14, 20, 4, s * 0.95)
      break
    case 'phan':
      // Hộp phấn mở: nắp gương phía sau, mặt phấn phía trước.
      add('tube', tone, 0, 3, -9, 46, 7, 46, { rx: Math.PI / 2, main: true }); parts.at(-1)!.at[1] = 27 * UNIT
      add('tube', '#b9dcee', 0, 0, -5, 36, 3, 36, { rx: Math.PI / 2, finish: 'glass', main: true }); parts.at(-1)!.at[1] = 27 * UNIT
      add('box', WHITE, -7, 26, -3.4, 3, 14, 1.5, { rz: -0.6, finish: 'glass' })
      add('tube', GOLD, 0, 0, 4, 46, 4, 32, { finish: 'metal', main: true }); add('tube', PALE, 0, 3, 4, 44, 7, 30, { main: true }); add('tube', tone, 0, 9, 4, 34, 2.5, 22, { finish: 'matte', main: true }); emblem(0, 6, 19, 0.75)
      topper(0, 46, -9, s * 0.85); label(0, 17, -13, 24, 20)
      break
    case 'mat': {
      add('box', tone, 0, 0, -4, w, h, 9, { main: true }); add('box', PALE, 0, 4, 0, w - 8, h - 8, 4)
      const pans = ['#ff9dbb', '#c3aefa', '#ffcf7a', '#8fdcc3', '#d98a6a', '#f7e3e9']
      pans.forEach((c, i) => { const x = ((i % 3) - 1) * 14.5, y = i < 3 ? 25 : 11; add('tube', c, x, 0, 2.4, 11.5, 2.5, 11.5, { rx: Math.PI / 2, finish: i % 2 ? 'gloss' : 'matte', main: true }); parts.at(-1)!.at[1] = y * UNIT })
      add('box', GOLD, 0, 0, 6, w - 4, 5, 16, { finish: 'metal' }); emblem(0, 5, 14, 0.6); topper(0, h - 1, -4, s); label(0, 8, -9.2, w * 0.6, h * 0.56)
      break
    }
    case 'nuochoa':
      if (m.shape === 'tim') { add('heart', tone, 0, 0, 0, 50, 44, 24, { finish: 'glass', main: true }); emblem(0, 23, 13, 1.05) }
      else if (m.shape === 'vuong') { add('box', tone, 0, 0, 0, w, 42, 26, { finish: 'glass', main: true }); add('box', PALE, 0, 9, 12, w - 16, 23, 3, { main: true }); emblem(0, 21, 14, 1) }
      else if (m.shape === 'am') {
        add('ball', tone, 0, 0, 0, 40, 40, 30, { finish: 'glass', main: true }); emblem(0, 20, 15, 1)
        add('cone', tone, -22, 16, 0, 9, 19, 9, { rz: 0.65, main: true, finish: 'glass' }); add('ball', GOLD, 22, 12, 0, 7, 20, 7, { finish: 'metal', main: true }); add('ball', GOLD, 18, 28, 0, 12, 5, 6, { finish: 'metal' })
      } else { add('ball', tone, 0, 0, 0, 43, 43, 30, { finish: 'glass', main: true }); emblem(0, 22, 15, 1.05) }
      add('box', WHITE, -13, 22, 9, 3.5, 11, 3, { rz: -0.25, finish: 'glass' })
      add('tube', GOLD, 0, 38, 0, 16, 9, 16, { finish: 'metal', main: true }); add('tube', '#ffe3ec', 0, 46, 0, 18, 9, 18, { finish: 'glass', main: true })
      // Nơ lụa ở cổ chai: dấu hiệu chung của nước hoa.
      for (const q of [-1, 1]) add('heart', ROSE, q * 6.5, 35, 10, 11, 11, 5, { rz: q * 1.4 })
      add('ball', '#ffd0dd', 0, 37.5, 12, 6, 6, 5); topper(0, 54, 0, s * 0.85); label(0, 11, m.shape === 'tim' ? -13 : m.shape === 'vuong' ? -13.6 : -15, 21, 19)
      break
    case 'mong':
      add('tube', tone, 0, 0, 0, w, 25, 24, { finish: 'glass', main: true }); add('tube', GOLD, 0, 24, 0, 16, 4, 16, { finish: 'metal' }); add('cone', PALE, 0, 27, 0, 16, h - 26, 16, { main: true }); emblem(0, 13, 12, 0.9); topper(0, h, 0, s); label(0, 5, -12, 13, 15)
      break
    case 'duong':
      if (m.shape === 'voi') {
        add('box', tone, 0, 0, 0, w, 42, 24, { main: true }); add('box', PALE, 0, 9, 11, w - 11, 22, 3, { main: true }); emblem(0, 20, 13)
        add('tube', GOLD, 0, 41, 0, 20, 7, 18, { finish: 'metal', main: true }); add('tube', GOLD, 0, 47, 0, 7, 11, 7, { finish: 'metal' }); add('box', GOLD, 6, 55, 3, 19, 5, 8, { finish: 'metal', main: true }); topper(-1, 59, 0, s * 0.85); label(0, 9, -12.6, w * 0.6, 24)
      } else {
        add('tube', tone, 0, 0, 0, w - 2, 25, 36, { finish: 'glass', main: true }); add('tube', GOLD, 0, 23, 0, w - 1, 3, 36, { finish: 'metal' }); add('tube', PALE, 0, 25, 0, w, 11, 37, { main: true }); emblem(0, 12, 18, 0.95); topper(0, h, 0, s); label(0, 5, -18, 20, 15)
      }
      break
    case 'nen':
      add('tube', GOLD, 0, 0, 0, w - 4, 15, 22, { finish: 'metal', main: true }); add('cone', tone, 0, 13, 0, w + 3, h - 13, 20, { rx: Math.PI, main: true }); emblem(0, 32, 9, 1); topper(0, h - 1, 0, s); label(0, 21, -9.6, 15, 22)
      break
    case 'mascara':
      add('tube', tone, 0, 0, 0, w, 35, w, { main: true }); add('tube', GOLD, 0, 33, 0, w + 1, 5, w + 1, { finish: 'metal', main: true }); add('tube', PALE, 0, 37, 0, w - 3, h - 37, w - 3, { main: true }); emblem(0, 16, w / 2, 0.85); topper(0, h, 0, s); label(0, 6, -w / 2, 10, 22)
      break
    case 'ke':
      add('tube', GOLD, 0, 0, 0, 17, 13, 17, { finish: 'metal', main: true }); add('tube', tone, 0, 12, 0, 13, h - 12, 13, { main: true }); add('tube', PALE, 0, 24, 0, 13.6, 16, 13.6); emblem(0, 32, 7, 0.65); topper(0, h, 0, s); label(0, 25, -6.8, 7, 14)
  }
  return done()
}
export const SHAPES = new Map(COSMETICS.map((m) => [m.id, shape(m)]))

// ───── Hình dán trong góc trang trí, cũng là khối thật có hai mặt.
const sticker = (draw: (b: ReturnType<typeof builder>['add']) => void) => { const b = builder(); draw(b.add); return b.done(2) }
export const STICKER_SHAPES: Record<StickerKind, Shape> = {
  no: sticker((a) => { for (const q of [-1, 1]) a('heart', ROSE, q * 13, 6, 0, 24, 26, 10, { rz: q * 1.4, main: true }); a('ball', '#ffd0dd', 0, 13, 0, 13, 13, 12, { main: true }) }),
  nokem: sticker((a) => { for (const q of [-1, 1]) a('heart', '#fff0d6', q * 13, 6, 0, 24, 26, 10, { rz: q * 1.4, main: true }); a('ball', GOLD, 0, 13, 0, 13, 13, 12, { main: true, finish: 'metal' }) }),
  den: sticker((a) => { for (let i = -3; i <= 3; i++) { const y = 18 - (9 - i * i) * 1.6; a('ball', ['#ffcf7a', '#ff9dbb', '#a8e5d3', '#c9b9ff'][Math.abs(i)], i * 15, y - 8, 0, 9, 12, 9, { main: true, finish: 'glass' }); a('tube', GOLD, i * 15, y + 3, 0, 4.5, 4, 4.5, { finish: 'metal' }); if (i < 3) { const n = 18 - (9 - (i + 1) ** 2) * 1.6; a('slab', '#b98a6c', i * 15 + 7.5, (y + n) / 2 + 6, 0, Math.hypot(15, n - y), 1.4, 1.4, { rz: Math.atan2(n - y, 15) }) } } }),
  sao: sticker((a) => a('star', '#ffcb4d', 0, 0, 0, 30, 29, 9, { main: true, finish: 'metal' })),
  tim: sticker((a) => a('heart', '#ff5f88', 0, 0, 0, 29, 27, 11, { main: true })),
  nhan: sticker((a) => { a('box', PALE, 0, 0, 0, 62, 26, 5, { main: true }); a('ball', '#fff2dc', -17, 5, 3, 19, 15, 6, { main: true }); for (const q of [-1, 1]) { a('cone', '#ffbd65', -17 + q * 6, 16, 3, 7, 8, 4, { main: true }); a('ball', '#512e45', -17 + q * 3.6, 11, 6, 2.4, 3, 2) } for (let i = 0; i < 3; i++) a('heart', ROSE, 3 + i * 10, 9, 3, 8, 8, 4) }),
}
/** Mã bản vẽ của mọi thứ bày được trên tủ: mỹ phẩm, hoặc hình dán có tiền tố st:. */
export const shapeOf = (model: string): Shape => (model.startsWith('st:') ? STICKER_SHAPES[model.slice(3) as StickerKind] : SHAPES.get(model)!)
