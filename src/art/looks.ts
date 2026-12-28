import type { Look, Plan } from '../engine/plan'
import { BAY } from '../engine/plan'
import type { Geo } from './models'
import type { Put } from './rig'

/** Cách mở tủ khi vào màn: cánh hộp, cửa cuốn, rèm hai bên, nắp lật, hoặc ngăn trượt xuống. */
export type Opening = 'canh' | 'cuon' | 'rem' | 'nap' | 'keo'
export interface Style {
  body: string; trim: string; soft: string; back: string; metal: string
  open: Opening
  /** Họa tiết tường và màu đèn hắt trong tủ. */
  wall: Geo; lamp: string
  /** Mái tròn gợn sóng như tủ kẹo; tắt đi thì nóc phẳng. */
  scallop?: boolean
  /** Thân tủ mảnh, viền kim loại đậm hơn. */
  slim?: boolean
  /** Chân tủ: ngăn kéo, rèm vải, vỏ tròn lượn, đan mây, hoặc ô kính. */
  foot?: 'vai' | 'tron' | 'dan' | 'kinh'
  /** Vật trên nóc mỗi khoang: x là tâm khoang, top là mép trên. */
  crest: (put: Put, x: number, top: number, bay: number, bays: number) => void
  /** Đồ gắn hai bên hông: q là phía, x là mép ngoài. */
  side?: (put: Put, q: number, x: number, top: number, rows: number) => void
}
const HALF = Math.PI / 2, GOLD = '#f2b957'
/** Chiếc nơ hai mặt, tâm ở (x, y). */
export const bow = (put: Put, x: number, y: number, z: number, s: number, c = '#ff8cae') => { for (const q of [-1, 1]) { put('heart', c, x + q * 0.44 * s, y, z, 0.8 * s, 0.78 * s, 0.34 * s, 'gloss', 0, 0, q * 1.45); put('heart', c, x + q * 0.24 * s, y - 0.38 * s, z - 0.05, 0.3 * s, 0.62 * s, 0.2 * s, 'gloss', 0, 0, q * 0.5) } put('ball', '#fff0de', x, y, z + 0.14 * s, 0.34 * s, 0.34 * s, 0.3 * s) }
const flower = (put: Put, x: number, y: number, z: number, s: number, c: string, heart = '#ffd86b') => { for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + HALF; put('ball', c, x + Math.cos(a) * 0.3 * s, y + Math.sin(a) * 0.3 * s, z, 0.42 * s, 0.42 * s, 0.22 * s) } put('ball', heart, x, y, z + 0.09 * s, 0.3 * s, 0.3 * s, 0.24 * s) }
const awning = (put: Put, x: number, top: number, a: string, b: string, h = 0.62) => { for (let i = 0; i < 8; i++) put('pill', i % 2 ? b : a, x + (i - 3.5) * 0.76, top + 0.4, 0.3, 0.76, h, 1.15, 'gloss', 0.5) }
const pennants = (put: Put, x: number, y: number, colors: string[]) => { for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; put('cone', colors[i % colors.length], x + u * 2.75, y - 0.28 * (1 - u * u) - 0.05, 0.62, 0.42, 0.44, 0.1, 'matte', Math.PI) } }
const base = { metal: GOLD, lamp: '#ffe2a8' }

export const STYLES: Record<Look, Style> = {
  // Kem đào: sứ men trắng, mép cánh hoa lượn
  men: { ...base, foot: 'tron', body: '#fffaf2', trim: '#ffcdb8', soft: '#fff1e6', back: '#fff7ee', open: 'nap', wall: 'ball', scallop: true,
    crest: (p, x, t) => { for (let i = 0; i < 5; i++) p('ball', i % 2 ? '#ffd9c6' : '#fffaf2', x + (i - 2) * 1.12, t + 0.36, 0, 1.3, 0.95 + (i % 2 ? 0 : 0.25), 0.8); flower(p, x, t + 0.62, 0.5, 1, '#ffb59b') },
    side: (p, q, x, _, rows) => { for (let r = 0; r < rows; r++) p('ball', '#fffaf2', x + q * 0.12, r * 1.72 + 0.8, 0, 0.56, 1.5, 1) } },
  // Kẹo bông: hộp quà mở hai cánh, nắp dựng phía sau
  hopqua: { ...base, body: '#e9dcff', trim: '#c9b3f5', soft: '#f6f0ff', back: '#fbf7ff', open: 'canh', wall: 'star',
    crest: (p, x, t) => { p('slab', '#d8c5fb', x, t + 0.62, -0.62, 6.1, 1.05, 0.2, 'gloss', -0.18); p('box', '#ff9dbb', x, t + 0.62, -0.5, 0.5, 1.05, 0.1, 'gloss', -0.18); bow(p, x, t + 0.66, 0.42, 1.35) },
    side: (p, q, x, t) => { p('slab', '#e0d0fd', x + q * 0.55, t / 2, 1.05, 1.15, t, 0.12, 'gloss', 0, -q * 0.9); p('box', '#ff9dbb', x + q * 0.55, t / 2, 1.12, 0.26, t, 0.06, 'gloss', 0, -q * 0.9) } },
  // Trà sữa: quầy có mái hiên và ly ống hút
  quay: { ...base, foot: 'vai', body: '#f3dcc0', trim: '#c98f63', soft: '#fff3e2', back: '#fff8ee', open: 'cuon', wall: 'ball',
    crest: (p, x, t, b) => { awning(p, x, t, '#c98f63', '#fff6e8'); p('cone', '#fff3e2', x + (b % 2 ? 1.5 : 0), t + 1, 0.35, 0.86, 1.05, 0.86, 'gloss', Math.PI); p('tube', '#ffffff', x + (b % 2 ? 1.5 : 0), t + 1.54, 0.35, 0.94, 0.12, 0.94); p('tube', '#ff9dbb', x + 0.16 + (b % 2 ? 1.5 : 0), t + 1.8, 0.35, 0.12, 0.7, 0.12, 'gloss', 0, 0, -0.2); for (let i = 0; i < 3; i++) p('bead', '#6b4636', x - 0.2 + i * 0.2 + (b % 2 ? 1.5 : 0), t + 0.76, 0.74, 0.17, 0.17, 0.1) } },
  // Mưa hoa: giàn hoa leo, tay nắm ngăn kéo
  hoa: { ...base, body: '#fbe6ec', trim: '#ff9dbb', soft: '#fff3f6', back: '#fffafb', open: 'keo', wall: 'heart',
    crest: (p, x, t) => { for (let i = 0; i < 9; i++) p('ball', i % 2 ? '#9ed3a4' : '#b9e2b6', x + (i - 4) * 0.68, t + 0.16, 0.2, 0.7, 0.42, 0.8, 'matte'); flower(p, x - 1.75, t + 0.42, 0.55, 0.95, '#ffb3c8'); flower(p, x, t + 0.66, 0.55, 1.35, '#ff8cae'); flower(p, x + 1.75, t + 0.42, 0.55, 0.95, '#c9b3f5') },
    side: (p, q, x, _, rows) => { for (let r = 0; r < rows * 2; r++) { p('ball', '#9ed3a4', x + q * 0.16, r * 0.86 + 0.4, 0.45, 0.4, 0.3, 0.4, 'matte'); if (r % 2) flower(p, x + q * 0.1, r * 0.86 + 0.5, 0.68, 0.5, '#ffb3c8') } } },
  // Biển ngọc: vỏ sò xòe quạt
  voso: { ...base, foot: 'tron', body: '#d6f1ee', trim: '#7fcac4', soft: '#eefaf8', back: '#f5fdfc', open: 'nap', wall: 'bead', lamp: '#d8f3ff',
    crest: (p, x, t) => { for (let i = -3; i <= 3; i++) p('pill', i % 2 ? '#ffe3dc' : '#fff4ee', x + Math.sin(i * 0.4) * 0.95, t + 0.2 + Math.cos(i * 0.4) * 0.6, 0.1, 0.5, 1.5, 0.4, 'gloss', 0, 0, -i * 0.4); p('ball', '#ffffff', x, t + 0.3, 0.5, 0.56, 0.56, 0.56, 'metal'); for (const q of [-1, 1]) for (let i = 0; i < 3; i++) p('ball', '#ffffff', x + q * (1.9 + i * 0.42), t + 0.16, 0.45, 0.3 - i * 0.05, 0.3 - i * 0.05, 0.3) },
    side: (p, q, x, _, rows) => { for (let r = 0; r < rows * 3; r++) p('ball', '#ffffff', x + q * 0.1, r * 0.57 + 0.3, 0.6, 0.24, 0.24, 0.24) } },
  // Vườn hồng: bàn gương gỗ sáng, bóng đèn hai bên
  guong: { ...base, body: '#ffe6d6', trim: '#d9a47c', soft: '#fff4ea', back: '#fff9f3', open: 'rem', wall: 'heart', lamp: '#ffd9a0', slim: true,
    crest: (p, x, t) => { p('tube', '#d9a47c', x, t + 0.72, 0.02, 2.7, 0.2, 1.5, 'gloss', HALF); p('tube', '#d8ecf8', x, t + 0.72, 0.12, 2.35, 0.14, 1.2, 'glass', HALF); for (const q of [-1, 1]) { p('tube', '#d9a47c', x + q * 1.65, t + 0.35, 0, 0.18, 0.7, 0.18); flower(p, x + q * 1.65, t + 0.75, 0.2, 0.7, '#ff8cae') } },
    side: (p, q, x, _, rows) => { for (let r = 0; r < rows; r++) p('ball', '#fff3b8', x + q * 0.02, r * 1.72 + 0.85, 0.82, 0.36, 0.36, 0.36, 'metal') } },
  // Hồ thiên nga: hai cổ thiên nga chụm thành tim
  thiennga: { ...base, body: '#e6eefc', trim: '#9fbbe8', soft: '#f5f8ff', back: '#fafcff', open: 'rem', wall: 'star', lamp: '#e6efff',
    crest: (p, x, t) => { for (const q of [-1, 1]) { p('ball', '#ffffff', x + q * 1.25, t + 0.34, 0.1, 1.35, 0.72, 0.8); p('tip', '#ffffff', x + q * 1.95, t + 0.6, 0.1, 0.5, 0.75, 0.4, 'gloss', 0, 0, -q * 0.8); p('pill', '#ffffff', x + q * 0.72, t + 0.78, 0.15, 0.26, 0.95, 0.26, 'gloss', 0, 0, -q * 0.35); p('pill', '#ffffff', x + q * 0.42, t + 1.16, 0.15, 0.24, 0.62, 0.24, 'gloss', 0, 0, q * 0.85); p('ball', '#ffffff', x + q * 0.24, t + 1.02, 0.18, 0.32, 0.3, 0.3); p('cone', '#f5a04c', x + q * 0.1, t + 0.94, 0.2, 0.13, 0.2, 0.13, 'gloss', 0, 0, q * 2.2); p('bead', '#4d2438', x + q * 0.24, t + 1.06, 0.33, 0.07, 0.07, 0.05) } } },
  // Trăng mật: vali có quai, dây da và khóa
  vali: { ...base, body: '#e7b98f', trim: '#a8693f', soft: '#fbe9d2', back: '#fff4e3', open: 'nap', wall: 'ball',
    crest: (p, x, t) => { for (const q of [-1, 1]) { p('box', '#a8693f', x + q * 1.9, t + 0.18, 0.02, 0.5, 0.36, 1.4); p('box', GOLD, x + q * 1.9, t + 0.2, 0.74, 0.34, 0.3, 0.08, 'metal'); p('tube', '#a8693f', x + q * 0.8, t + 0.5, 0, 0.24, 0.6, 0.24) } p('pill', '#a8693f', x, t + 0.82, 0, 0.3, 1.9, 0.3, 'gloss', 0, 0, HALF); p('heart', '#ff8cae', x, t + 0.2, 0.72, 0.4, 0.38, 0.1) },
    side: (p, q, x, t) => { for (const y of [0.2, 0.8]) p('box', '#a8693f', x, t * y, 0.05, 0.42, 0.34, 1.5); p('ball', GOLD, x, t + 0.1, 0.6, 0.42, 0.42, 0.42, 'metal'); void q } },
  // Pha lê: khung mảnh viền vàng, chóp nhọn
  phale: { ...base, foot: 'kinh', body: '#efeaff', trim: '#cdbfff', soft: '#faf8ff', back: '#f7f4ff', open: 'canh', wall: 'star', lamp: '#f0e6ff', slim: true,
    crest: (p, x, t) => { for (let i = -2; i <= 2; i++) { const h = 1.35 - Math.abs(i) * 0.32; p('tip', i % 2 ? '#d9ccff' : '#cfeaff', x + i * 0.95, t + 0.2 + h / 2, 0.1, 0.62, h, 0.62, 'glass'); p('ball', GOLD, x + i * 0.95, t + 0.22, 0.1, 0.5, 0.18, 0.5, 'metal') } p('box', GOLD, x, t + 0.14, 0.55, 6, 0.1, 0.1, 'metal') },
    side: (p, q, x, t) => { p('tip', '#cfeaff', x, t + 0.7, 0.4, 0.44, 0.9, 0.44, 'glass'); void q } },
  // Dạ hội: rèm nhung rủ, trăng khuyết, đèn lồng
  dahoi: { ...base, foot: 'vai', body: '#c3addf', trim: '#8667b4', soft: '#e5d9f4', back: '#f4edfb', open: 'rem', wall: 'star', lamp: '#ffcf7a',
    crest: (p, x, t, b) => { for (let i = 0; i < 5; i++) p('ball', i % 2 ? '#8667b4' : '#9a7cc6', x + (i - 2) * 1.2, t + 0.12, 0.5, 1.35, 0.62, 0.5, 'matte'); if (b % 3 === 0) { p('ball', '#ffe39a', x, t + 1, 0, 0.95, 0.95, 0.3, 'metal'); p('ball', '#d9c9ef', x + 0.24, t + 1.1, 0.1, 0.78, 0.78, 0.34, 'matte') } else { p('tube', '#ffcf7a', x, t + 0.86, 0.1, 0.6, 0.66, 0.6, 'metal'); p('tip', '#8667b4', x, t + 1.32, 0.1, 0.66, 0.3, 0.66) } for (const q of [-1, 1]) p('star', '#ffe39a', x + q * 1.75, t + 0.75, 0.2, 0.48, 0.48, 0.14, 'metal') },
    side: (p, q, x, t) => { for (let i = 0; i < 3; i++) p('pill', i % 2 ? '#8667b4' : '#9a7cc6', x + q * (0.02 + i * 0.16), t * 0.6, 0.72 - i * 0.12, 0.26, t * 0.86, 0.22, 'matte') } },
  // Tủ lớn: cửa tiệm có biển hiệu và dây cờ
  tiem: { ...base, foot: 'vai', body: '#ffeede', trim: '#ff9dbb', soft: '#fff7ef', back: '#fffaf4', open: 'cuon', wall: 'ball',
    crest: (p, x, t, b) => { const c = ['#ff8cae', '#8fd3c0', '#f3b562', '#b9a5f2', '#7fb7e8', '#e58a6b'][b % 6]; p('slab', c, x, t + 0.66, 0.1, 3.6, 0.8, 0.3); p('slab', '#fffdf6', x, t + 0.66, 0.24, 3.2, 0.54, 0.1); for (let i = 0; i <= b % 6; i++) p('heart', c, x + (i - (b % 6) / 2) * 0.46, t + 0.66, 0.32, 0.32, 0.32, 0.08); pennants(p, x, t + 0.16, [c, '#fff6e8']) } },
  // ───── Kiểu tủ của các màn Xếp theo mẫu
  gio: { ...base, foot: 'dan', body: '#e6c08d', trim: '#b98850', soft: '#f6dfb8', back: '#fff6e4', open: 'nap', wall: 'star',
    crest: (p, x, t) => { for (let i = -5; i <= 5; i++) { const a = (i / 5) * 1.35; p('ball', i % 2 ? '#b98850' : '#d6a868', x + Math.sin(a) * 2.7, t + Math.cos(a) * 1.35 - 0.2, 0, 0.5, 0.4, 0.4, 'matte') } bow(p, x, t + 1.12, 0.3, 0.7, '#c9b9ff') },
    side: (p, q, x, _, rows) => { for (let r = 0; r < rows * 4; r++) p('pill', r % 2 ? '#b98850' : '#d6a868', x + q * 0.1, r * 0.43 + 0.15, 0, 0.3, 1.5, 0.3, 'matte', HALF) } },
  sangsom: { ...base, body: '#fff0de', trim: '#ffabc4', soft: '#fff6ec', back: '#fff9f0', open: 'cuon', wall: 'heart', lamp: '#fff0c0',
    crest: (p, x, t) => { p('ball', '#ffd26b', x, t + 0.5, -0.1, 1.5, 1.5, 0.4, 'metal'); for (let i = -3; i <= 3; i++) if (i) p('cone', '#ffc14d', x + Math.sin(i * 0.42) * 1.15, t + 0.5 + Math.cos(i * 0.42) * 1.0, -0.12, 0.26, 0.42, 0.2, 'gloss', 0, 0, -i * 0.42); for (const [d, r] of [[-1.9, 0.8], [-1.3, 1.05], [1.4, 1.1], [2, 0.75]]) p('ball', '#ffffff', x + d, t + 0.28, 0.25, r, r * 0.6, 0.6) } },
  mocua: { ...base, foot: 'vai', body: '#fff0de', trim: '#ff8cae', soft: '#fff6ec', back: '#fff9f0', open: 'cuon', wall: 'heart',
    crest: (p, x, t) => { awning(p, x, t, '#ff9dbb', '#fffaf2'); p('ball', '#f0405f', x, t + 1.06, 0.35, 0.9, 0.98, 0.7); for (let i = 0; i < 5; i++) p('bead', '#ffe7a0', x + (i % 3 - 1) * 0.24, t + 0.86 + (i > 2 ? 0.34 : 0) , 0.72, 0.07, 0.1, 0.05); for (const q of [-1, 0, 1]) p('tip', '#7cc492', x + q * 0.24, t + 1.52, 0.36, 0.3, 0.34, 0.2, 'gloss', 0, 0, -q * 0.9) } },
  hopnhac: { ...base, foot: 'tron', body: '#d9ccff', trim: '#a992ea', soft: '#efe8ff', back: '#fffbe8', open: 'nap', wall: 'star', lamp: '#fff0a8',
    crest: (p, x, t) => { p('tube', '#a992ea', x, t + 0.24, 0, 2.2, 0.3, 1.2); p('cone', '#ffc6d6', x, t + 0.72, 0, 0.95, 0.6, 0.95); p('pill', '#ffe9dc', x, t + 1.1, 0, 0.26, 0.5, 0.26); p('ball', '#ffe9dc', x, t + 1.46, 0, 0.32, 0.34, 0.32); p('ball', '#8a5a44', x, t + 1.62, -0.05, 0.24, 0.2, 0.26); for (const q of [-1, 1]) { p('tube', '#6b4a9a', x + q * 1.9, t + 0.66, 0.3, 0.08, 0.7, 0.08); p('ball', '#6b4a9a', x + q * 1.9 - 0.12, t + 0.34, 0.3, 0.3, 0.24, 0.16) } },
    side: (p, q, x, t) => { if (q > 0) { p('tube', GOLD, x + 0.3, t * 0.5, 0, 0.16, 0.6, 0.16, 'metal', 0, 0, HALF); p('heart', GOLD, x + 0.72, t * 0.5, 0, 0.6, 0.6, 0.16, 'metal', 0, HALF) } } },
  thapdau: { ...base, body: '#ffe3ea', trim: '#ff9dbb', soft: '#fff1f4', back: '#fff8f9', open: 'keo', wall: 'heart',
    crest: (p, x, t) => { p('tube', '#ffc9d9', x, t + 0.3, 0, 3.4, 0.5, 1.1); p('tube', '#ffe3ea', x, t + 0.75, 0, 2.2, 0.45, 0.9); p('tube', '#ffc9d9', x, t + 1.12, 0, 1.1, 0.36, 0.7); p('heart', '#f0405f', x, t + 1.55, 0.1, 0.6, 0.58, 0.24) } },
  gocphong: { ...base, body: '#fff0de', trim: '#ffc6d6', soft: '#ffeff0', back: '#fff6ec', open: 'rem', wall: 'heart', scallop: true,
    crest: (p, x, t) => { bow(p, x, t + 0.66, 0.5, 1); pennants(p, x, t + 0.2, ['#ff9dbb', '#ffd894', '#a8e5d3']); for (const q of [-1, 1]) p('ball', q > 0 ? '#ffd894' : '#a8e5d3', x + q * 2.2, t + 1, -0.1, 0.7, 0.82, 0.7) } },
  banhquy: { ...base, body: '#f0cfa6', trim: '#c98f63', soft: '#fff0da', back: '#fff8ea', open: 'keo', wall: 'ball',
    crest: (p, x, t) => { for (let i = 0; i < 4; i++) { const c = x + (i - 1.5) * 1.4; p('tube', i % 2 ? '#a8693f' : '#e8b878', c, t + 0.6, 0.1, 1.15, 0.24, 1.15, 'matte', HALF); for (const [a, b] of [[-0.2, 0.2], [0.24, 0.1], [0, -0.24]]) p('bead', '#6b4636', c + a, t + 0.6 + b, 0.25, 0.16, 0.16, 0.1) } } },
  quaybanh: { ...base, foot: 'vai', body: '#f0cfa6', trim: '#e58a6b', soft: '#fff0da', back: '#fff8ea', open: 'cuon', wall: 'ball',
    crest: (p, x, t) => { p('tube', '#fff6e8', x, t + 0.32, 0, 3.6, 0.44, 1.1); for (let i = 0; i < 7; i++) p('ball', '#ffb3c8', x + (i - 3) * 0.54, t + 0.56, 0.15, 0.56, 0.4, 0.9); p('pill', '#e8b878', x, t + 1.02, 0.2, 0.36, 2.5, 0.36, 'matte', 0, 0, HALF); for (const q of [-1, 1]) p('pill', '#a8693f', x + q * 1.42, t + 1.02, 0.2, 0.2, 0.5, 0.2, 'gloss', 0, 0, HALF) } },
  taitho: { ...base, foot: 'tron', body: '#fff3e6', trim: '#e2b48c', soft: '#fff8f0', back: '#fffaf4', open: 'nap', wall: 'ball',
    crest: (p, x, t) => { for (const q of [-1, 1]) { p('pill', '#fff3e6', x + q * 1.05, t + 0.92, 0, 0.92, 1.9, 0.5, 'gloss', 0, 0, -q * 0.22); p('pill', '#ffc1cf', x + q * 1.05, t + 0.92, 0.2, 0.5, 1.4, 0.3, 'gloss', 0, 0, -q * 0.22); p('bead', '#4d2438', x + q * 0.5, t + 0.12, 0.72, 0.17, 0.2, 0.1) } p('ball', '#ff8cae', x, t - 0.02, 0.76, 0.24, 0.17, 0.14) } },
  notim: { ...base, body: '#ecdffc', trim: '#c9b9ff', soft: '#f8f2ff', back: '#fcf9ff', open: 'canh', wall: 'heart',
    crest: (p, x, t) => { bow(p, x - 1.5, t + 0.66, 0.3, 1.25, '#ff8cae'); p('heart', '#f0405f', x + 1.5, t + 0.72, 0.2, 1.4, 1.35, 0.5) } },
  thu: { ...base, foot: 'dan', body: '#f7dcb9', trim: '#d9a47c', soft: '#fff3e0', back: '#fffaf0', open: 'nap', wall: 'star',
    crest: (p, x, t) => { for (const q of [-1, 1]) { const c = x + q * 1.45; p('slab', '#fffdf8', c, t + 0.7, 0.1, 2.1, 1.2, 0.16); p('box', '#e9c9a6', c - 0.5, t + 0.95, 0.2, 1.2, 0.07, 0.04, 'matte', 0, 0, -0.45); p('box', '#e9c9a6', c + 0.5, t + 0.95, 0.2, 1.2, 0.07, 0.04, 'matte', 0, 0, 0.45); p(q > 0 ? 'star' : 'heart', '#f0405f', c, t + 0.66, 0.24, 0.42, 0.42, 0.1) } } },
  haikhay: { ...base, foot: 'kinh', body: '#dfe9fb', trim: '#9fbbe8', soft: '#f3f7ff', back: '#f9fbff', open: 'rem', wall: 'bead',
    crest: (p, x, t) => { p('ball', '#ffffff', x - 1.6, t + 0.6, 0.1, 1.7, 0.95, 0.4); p('ball', '#7fb7e8', x - 1.6, t + 0.6, 0.26, 0.76, 0.76, 0.3); p('ball', '#3d2c4a', x - 1.6, t + 0.6, 0.38, 0.36, 0.36, 0.2); for (const q of [-1, 0, 1]) p('pill', '#6b4a9a', x - 1.6 + q * 0.5, t + 1.16 - Math.abs(q) * 0.1, 0.12, 0.1, 0.4, 0.1, 'gloss', 0, 0, -q * 0.5); p('tip', '#a8dcf5', x + 1.6, t + 1, 0.1, 0.8, 0.8, 0.6, 'glass'); p('ball', '#a8dcf5', x + 1.6, t + 0.52, 0.1, 0.95, 0.9, 0.7, 'glass') } },
  cot: { ...base, foot: 'kinh', body: '#fff6ea', trim: '#e2b48c', soft: '#fffaf3', back: '#fffaf3', open: 'cuon', wall: 'ball', slim: true,
    crest: (p, x, t) => { for (let i = -1; i <= 1; i++) { p('tube', '#fff6ea', x + i * 2, t + 0.5, 0, 0.6, 0.9, 0.6); p('tube', GOLD, x + i * 2, t + 0.96, 0, 0.8, 0.12, 0.8, 'metal'); if (i < 0) { for (const q of [-1, 1]) p('pill', '#ffffff', x + i * 2 + q * 0.16, t + 1.5, 0, 0.2, 0.62, 0.18, 'gloss', 0, 0, -q * 0.15); p('ball', '#ffffff', x + i * 2, t + 1.2, 0, 0.52, 0.46, 0.46) } else p('ball', i ? '#ffabc4' : '#c9b9ff', x + i * 2, t + 1.24, 0, 0.44, 0.44, 0.44) } } },
}

type Tint = [body: string, trim: string, soft: string, back: string]
/** Hai chương tủ dài: thu nhỏ thì thân tủ quá giống nhau, nên mỗi màn một bộ màu và một vật lớn trên nóc. */
const TINTS: Partial<Record<Look, Tint[]>> = {
  tiem: [['#ffeede', '#ff9dbb', '#fff7ef', '#fffaf4'], ['#dff3ea', '#6fc4a8', '#f1fbf6', '#f8fdfb'], ['#e9e0fb', '#a68be0', '#f7f2ff', '#fbf9ff'], ['#ffeebf', '#eeb23c', '#fff8e2', '#fffcf2'], ['#ffd9cb', '#f0805f', '#fff0ea', '#fff8f5'], ['#ffdbe7', '#e8618d', '#fff0f5', '#fff9fb'], ['#d9e9fb', '#6ea5dd', '#eff6fe', '#f8fbff'], ['#e9d3bd', '#a06a48', '#f9ede0', '#fff8f0'], ['#d9eebf', '#86b54a', '#f1f9e4', '#fafdf4'], ['#cbbce8', '#7552ad', '#ece4f8', '#f8f4fd']],
  dahoi: [['#c3addf', '#8667b4', '#e5d9f4', '#f4edfb'], ['#aeb9e6', '#4f63ad', '#dbe1f7', '#f0f3fd'], ['#e2b3d0', '#ad4d86', '#f5dcea', '#fdf1f8'], ['#a9d3d9', '#3d8593', '#d9eef1', '#f1fafb'], ['#e8bdb3', '#b1594b', '#f8e0da', '#fef5f2'], ['#d9c59b', '#8d6b2d', '#f3e8cf', '#fdf8ec'], ['#b9a3e8', '#5b3aa8', '#e2d8f8', '#f5f1fd'], ['#b5d2b4', '#4f8557', '#deeedd', '#f4faf3'], ['#eaa9bb', '#a52f56', '#f9dae2', '#fef3f6'], ['#a392cf', '#3f2d78', '#dcd3f0', '#f3effb']],
}
const roof = (p: Put, x: number, t: number, step: number, c: string) => {
  const y = t + 1.75
  switch (step % 10) {
    case 0: p('heart', '#ff7fa5', x, y, 0.2, 2, 1.9, 0.7); break
    case 1: bow(p, x, y, 0.2, 1.9, c); break
    case 2: p('ball', '#fff3cf', x, y, 0.1, 1.8, 1.8, 0.7); p('ball', '#ffffff', x + 0.4, y + 0.2, 0.3, 1.2, 1.2, 0.5); break
    case 3: p('star', '#ffc94d', x, y, 0.2, 2.2, 2.2, 0.6); break
    case 4: flower(p, x, y, 0.2, 2.3, '#ff9d86'); break
    case 5: for (let i = 0; i < 3; i++) p('tube', i % 2 ? '#fff6ee' : '#ff9dbb', x, t + 0.85 + i * 0.56, 0, 2.6 - i * 0.7, 0.56, 1.2 - i * 0.25); p('heart', '#f0405f', x, t + 2.7, 0, 0.7, 0.66, 0.3); break
    case 6: for (const q of [-1, 0, 1]) { p('ball', q ? c : '#fffaf4', x + q * 0.85, y + (q ? 0 : 0.4), 0.1, 1, 1.2, 0.9); p('tube', '#ffffff', x + q * 0.4, y - 0.95, 0.1, 0.05, 0.9, 0.05, 'matte', 0, 0, -q * 0.5) } break
    case 7: p('tube', '#d9a066', x, y, 0.2, 2, 0.4, 2, 'matte', HALF); for (const [a, b] of [[-0.4, 0.4], [0.45, 0.25], [-0.1, -0.45], [0.4, -0.4]]) p('ball', '#6b4636', x + a, y + b, 0.42, 0.34, 0.34, 0.2); break
    case 8: for (const q of [-1, 0, 1]) p('ball', '#9ed36a', x + q * 0.62, y - 0.15 + (q ? 0 : 0.5), 0.1, 1.15, 1.05, 0.7); p('tube', '#8a6a3c', x, y - 0.95, 0.1, 0.26, 0.8, 0.26); break
    default: p('slab', GOLD, x, y - 0.55, 0.1, 2.3, 0.5, 0.6, 'metal'); for (const q of [-1, 0, 1]) { p('tip', GOLD, x + q * 0.82, y + 0.15, 0.1, 0.66, 1.1, 0.5, 'metal'); p('ball', '#ff7fa5', x + q * 0.82, y + 0.78, 0.1, 0.34, 0.34, 0.34) }
  }
}
export function styleOf(plan: Plan): Style | null {
  if (!plan.look) return null
  const s = STYLES[plan.look], tints = TINTS[plan.look], step = plan.step
  if (!tints || step === undefined) return s
  const [body, trim, soft, back] = tints[step % 10]
  return { ...s, body, trim, soft, back, crest: (p, x, t, b, n) => { s.crest(p, x, t, b, n); if (b === Math.floor((n - 1) / 2)) roof(p, n % 2 ? x + (plan.look === 'dahoi' ? 1.75 : 0) : x + BAY / 2, t - (n % 2 ? 0.2 : 0.7), step, trim) } }
}
