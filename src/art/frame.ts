import { SHELVES } from '../data/shelves'
import type { V3 } from '../engine/orbit'
import { BAY, CHEST, Frame, SHELF, TIER, type Plan } from '../engine/plan'
import { styleOf } from './looks'
import type { Put } from './rig'

/** Bản vẽ khung tủ và các mốc của căn phòng. Không phụ thuộc bộ vẽ nào nên cảnh 3D và tranh 2D dùng chung. */
export const ACCENT = ['#ffe3e4', '#eee4ff', '#ffecd6', '#ffdbe7', '#d9f3ee', '#ffd9e4', '#dfecfb', '#ffeccb', '#e6e0ff', '#c9b6e6', '#ffe6ee', '#e0f4ea', '#e3edfb', '#fbe9da', '#e9e4fb', '#fff0d2', '#fde3da', '#fdeaf0', '#dff1f1', '#f3e6fb', '#dcf0fa', '#fdf0dc', '#cfc6ee']
const CREAM = '#fff0de', GOLD = '#f2b957', ROSE = '#ff8cae', LINING = '#fff6ec'
// Trộn màu trong không gian tuyến tính, cho đúng màu mà bộ vẽ 3D dùng.
const lin = (v: number) => (v < 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v: number) => (v < 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
export const blend = (a: string, b: string, k: number) => '#' + [1, 3, 5].map((i) => { const p = lin(parseInt(a.slice(i, i + 2), 16) / 255), q = lin(parseInt(b.slice(i, i + 2), 16) / 255); return Math.round(srgb(p + (q - p) * k) * 255).toString(16).padStart(2, '0') }).join('')
const light = (hex: string, k: number) => blend(hex, '#ffffff', k)

/** Vỏ tủ đủ sáu mặt: lưng có ván và khung, hông có ô gỗ, đáy có chân. */
export function drawFrame(put: Put, f: Frame, chest: number) {
  const { bays, rows, width, top, plan } = f, look = styleOf(plan), s = plan.style && !look ? SHELVES[plan.style] : null, body = look?.body ?? (s ? light(s.frame, 0.35) : CREAM), back = look?.back ?? s?.back ?? LINING, trim = look?.trim ?? (s ? s.frame : '#ffdfe5'), soft = look?.soft ?? (s ? light(s.lip, 0.45) : '#ffeff0'), mid = (top - SHELF) / 2, thin = look?.slim ? 0.6 : 1
  put('slab', body, 0, mid, -0.64, width, top + SHELF, 0.2); put('slab', back, 0, mid, -0.51, width - 0.3, top, 0.08, 'matte')
  for (let b = 0; b <= bays; b++) {
    const x = (b - bays / 2) * BAY, edge = b === 0 || b === bays, w = (edge ? 0.3 : 0.18) * thin
    put('slab', body, x, mid, -0.04, w, top + 0.1, 1.2); put('tube', body, x, mid, 0.52, (edge ? 0.34 : 0.22) * thin, top + 0.3, 0.3 * thin); put('box', GOLD, x, mid, 0.67, 0.05, top - 0.1, 0.03, 'metal')
    if (edge) { const q = b ? 1 : -1; for (let r = 0; r < rows; r++) { put('box', soft, x + q * 0.15, r * TIER + TIER / 2 - 0.1, -0.04, 0.05, TIER - 0.36, 0.86); put('heart', trim, x + q * 0.19, r * TIER + TIER / 2 - 0.1, -0.04, 0.36, 0.36, 0.06, 'gloss', 0, Math.PI / 2) } look?.side?.(put, q, x, top, rows) }
  }
  for (let b = 0; b < bays; b++) {
    const x = f.bayX(b), open = plan.lines[b].length
    // Lưng tủ: hai tấm ván mỗi tầng, nẹp vàng, một trái tim ở giữa.
    for (let r = 0; r < rows; r++) { for (const q of [-1, 1]) put('box', soft, x + q * 1.52, r * TIER + TIER / 2 - 0.08, -0.75, 2.8, TIER - 0.26, 0.06); put('heart', trim, x, r * TIER + TIER / 2 - 0.08, -0.79, 0.42, 0.42, 0.08) }
    put('box', GOLD, x, top - 0.02, -0.76, BAY - 0.3, 0.05, 0.05, 'metal')
    for (let t = 0; t < rows; t++) {
      const y = f.floor(t)
      put('slab', body, x, y - SHELF / 2, 0.04, BAY - 0.12, SHELF, 1.3); put('box', GOLD, x, y - SHELF / 2, 0.7, BAY - 0.2, 0.045, 0.03, 'metal')
      // Tầng không dùng thành ngăn kín có tay nắm, không để ô trống gây nhầm.
      if (t >= open) for (const q of [-1, 1]) { put('box', '#fff0ea', x + q * 1.5, y + 0.78, 0.42, 2.86, 1.42, 0.12); put('box', '#ffe0e6', x + q * 1.5, y + 0.78, 0.49, 2.4, 1, 0.04); put('heart', GOLD, x + q * 0.28, y + 0.78, 0.56, 0.2, 0.2, 0.12, 'metal') }
    }
    for (const l of b === 0 ? (plan.labels ?? []) : []) if (l.from > 0) put('slab', body, x + (l.from / l.of - 0.5) * 6, f.floor(l.tier) + (TIER - SHELF) / 2, 0.02, 0.09, TIER - SHELF, 1.2)
    // Vách giữa của hộp hai cánh, thấp hơn món để không che.
    if (plan.split?.[b]) for (let t = 0; t < open; t++) if (plan.lines[b][t] % 2 === 0) put('slab', trim, x, f.floor(t) + 0.42, 0.05, 0.1, 0.84, 1.15)
    for (let k = 0; k < chest; k++) {
      const y = -SHELF - CHEST * (k + 0.5), n = k % 2 ? 2 : 3, w = (BAY - 0.24) / n
      put('slab', k % 2 && !s ? '#ffe9d4' : body, x, y, -0.02, BAY - 0.04, CHEST + 0.02, 1.36)
      const foot = look?.foot
      if (foot === 'vai') for (let i = 0; i < 10; i++) put('pill', i % 2 ? trim : soft, x + (i - 4.5) * 0.6, y + 0.02, 0.6, 0.62, CHEST - 0.16, 0.34, 'matte')
      else if (foot === 'tron') for (let i = 0; i < 4; i++) { put('ball', trim, x + (i - 1.5) * 1.46, y, 0.6, 1.42, CHEST - 0.24, 0.3); put('ball', soft, x + (i - 1.5) * 1.46, y, 0.68, 1.12, CHEST - 0.52, 0.24); put('ball', GOLD, x + (i - 1.5) * 1.46, y, 0.82, 0.18, 0.18, 0.12, 'metal') }
      else if (foot === 'dan') { for (let i = 0; i < 12; i++) for (let r = 0; r < 3; r++) put('pill', (i + r) % 2 ? trim : soft, x + (i - 5.5) * 0.5, y + (r - 1) * 0.42, 0.66, 0.42, 0.56, 0.16, 'matte', 0, 0, Math.PI / 2) }
      else if (foot === 'kinh') for (let i = 0; i < 2; i++) { const at = x + (i - 0.5) * 3; put('box', GOLD, at, y + 0.02, 0.66, 2.86, CHEST - 0.24, 0.08, 'metal'); put('box', soft, at, y + 0.02, 0.7, 2.7, CHEST - 0.4, 0.08, 'glass'); put('star', trim, at, y + 0.02, 0.76, 0.6, 0.6, 0.08) }
      else for (let i = 0; i < n; i++) { const at = x + (i - (n - 1) / 2) * w; put('box', trim, at, y + 0.02, 0.68, w - 0.14, CHEST - 0.34, 0.08); put('box', soft, at, y + 0.02, 0.72, w - 0.42, CHEST - 0.62, 0.05); put(k % 2 ? 'heart' : 'ball', GOLD, at, y + 0.02, 0.8, 0.22, 0.22, 0.16, 'metal') }
      put('box', soft, x, y, -0.71, BAY - 0.5, CHEST - 0.3, 0.05); put('box', GOLD, x, y + CHEST / 2 - 0.06, 0.68, BAY - 0.1, 0.05, 0.05, 'metal')
    }
    const base = -SHELF - CHEST * chest
    for (const q of [-1, 1]) for (const z of [-0.5, 0.46]) put('ball', GOLD, x + q * (BAY / 2 - 0.3), base - 0.1, z, 0.34, 0.24, 0.34, 'metal')
    put('box', body, x, top + 0.2, -0.05, BAY + 0.02, 0.24, 1.3); put('box', GOLD, x, top + 0.3, 0.6, BAY - 0.04, 0.05, 0.05, 'metal')
    if (look) {
      if (look.scallop) for (let i = 0; i < 9; i++) for (const z of [0.4, -0.5]) put('ball', i % 2 ? trim : body, x + (i - 4) * 0.7, top + 0.02, z, 0.78, z > 0 ? 0.5 : 0.42, z > 0 ? 0.72 : 0.5)
      look.crest(put, x, top, b, bays)
      // Mười hạt trên gờ tủ: mỗi màn trong chương thắp thêm một hạt.
      if (plan.step !== undefined) for (let i = 0; i < 10; i++) put('ball', i <= plan.step ? '#ffb52e' : '#fffaf2', x + (i - 4.5) * 0.56, top + 0.08, 0.7, i <= plan.step ? 0.2 : 0.13, i <= plan.step ? 0.2 : 0.13, 0.13, i <= plan.step ? 'metal' : 'gloss')
      continue
    }
    // Mái và vật trang trí trên nóc theo kiểu kệ, làm cả hai mặt.
    for (let i = 0; i < 9; i++) for (const z of [0.4, -0.5]) put('ball', i % 2 ? (s ? s.frame : '#ffe3ea') : body, x + (i - 4) * 0.7, top + 0.02, z, 0.78, z > 0 ? 0.5 : 0.42, z > 0 ? 0.72 : 0.5)
    const style = plan.style ?? 'keo'
    if (style === 'may') { for (const [dx, r] of [[-1.5, 0.8], [-0.7, 1.2], [0.2, 1.45], [1.1, 1.05], [1.7, 0.7]]) put('ball', '#e8e0ff', x + dx, top + 0.34 + r * 0.22, 0, r, r * 0.8, 0.8); put('star', '#ffcb4d', x, top + 0.75, 0.5, 0.5, 0.5, 0.16, 'metal'); put('star', '#ffcb4d', x, top + 0.75, -0.5, 0.5, 0.5, 0.16, 'metal') }
    else if (style === 'laudai') { for (const q of [-1, 1]) { put('tube', body, x + q * 2.5, top + 0.75, 0, 0.8, 1, 0.8); put('cone', s!.frame, x + q * 2.5, top + 1.5, 0, 1.1, 0.8, 1.1); put('ball', GOLD, x + q * 2.5, top + 1.95, 0, 0.2, 0.2, 0.2, 'metal') } for (let i = -2; i <= 2; i++) put('box', body, x + i * 0.7, top + 0.5, 0, 0.42, 0.5, 0.7); put('heart', ROSE, x, top + 0.75, 0.42, 0.5, 0.5, 0.16) }
    else if (style === 'banh') { for (let i = 0; i < 8; i++) put('pill', i % 2 ? '#fff8ec' : '#ffabc4', x + (i - 3.5) * 0.74, top + 0.42, 0.25, 0.74, 0.62, 1.1, 'gloss', 0.5); put('ball', '#fff0d6', x, top + 0.95, 0, 1.2, 0.8, 0.9); put('ball', '#f0405f', x, top + 1.42, 0, 0.36, 0.36, 0.36) }
    else for (const z of [0.55, -0.55]) { for (const q of [-1, 1]) { put('heart', ROSE, x + q * 0.44, top + 0.62, z, 0.8, 0.78, 0.34, 'gloss', 0, 0, q * 1.45); put('heart', '#ff7ba2', x + q * 0.24, top + 0.24, z - Math.sign(z) * 0.05, 0.3, 0.62, 0.2, 'gloss', 0, 0, q * 0.5) } put('ball', '#ffc1d2', x, top + 0.6, z + Math.sign(z) * 0.17, 0.36, 0.36, 0.32) }
  }
}

/** Chỗ treo biển tên của một món nội thất. Tính từ sơ đồ nên có ngay trước khi dựng cảnh. */
export function doorAt(plan: Plan, name: string): V3 {
  const f = new Frame(plan), hw = f.width / 2, y = floorOf(f), at: Record<string, V3> = { guong: [-(hw + 3.7) + 1.1, y + 1.2, 3.1], 'tu-ao': [-hw - 1.85, y + 5.2, 0.95], album: [hw + 1.4, y + 0.7, 5.6], tu: [-0.8, y + 0.95, 1] }
  return at[name]
}
/** Chân tủ một lớp ngăn kéo, để tầng nhận đồ là phần lớn nhất kể cả ở màn ít món. */
export const chestOf = (_: Frame) => 1
/** Độ cao mặt sàn; sàn nằm dưới chân tủ. */
export const floorOf = (f: Frame) => -SHELF - CHEST * chestOf(f) - 0.2
export const SKY = { dau: { sky: '#ffe4ec', deco: '#ffb3c8', ground: '#bfe8c8' }, tim: { sky: '#ece6ff', deco: '#ffffff', ground: '#d5caff' }, baoha: { sky: '#e0f6ee', deco: '#ffffff', ground: '#ffe3c2' }, dem: { sky: '#6e62a8', deco: '#ffe9a8', ground: '#8e80c9' } } as const
