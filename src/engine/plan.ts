import type { Level } from '../data/levels'
import type { RoomTheme, ShelfStyle, Wall } from '../data/shelves'
import { CHAPTERS } from '../data/chapters'
import { CAP, OLD, puzzle } from './studio'
import { compartmentLabel } from './rules'
import { along, hitBox, type V3 } from './orbit'
import { surface, TIER as SVG_TIER, X0, INNER, W } from './shelf'

/** Kích thước tủ, đơn vị cảnh. Mỗi khoang rộng BAY, lòng khoang INSIDE, mỗi tầng cao TIER. */
export const BAY = 6.3, INSIDE = 6, TIER = 1.72, SHELF = 0.16, CHEST = 1.5, CREST = 0.95
export const FRONT = 0.7, BACK = -0.74
/** Dáng tủ của từng nơi, khác nhau cả khi bỏ màu. */
export type Look = 'men' | 'hopqua' | 'quay' | 'hoa' | 'voso' | 'guong' | 'thiennga' | 'vali' | 'phale' | 'dahoi' | 'tiem'
  | 'nodoi' | 'hoguong' | 'thapmen' | 'anhsac' | 'phieu' | 'valikin' | 'ngankeo' | 'haimat' | 'khophale' | 'lehoi' | 'nhakinh' | 'dahoixxl'
  | 'gio' | 'sangsom' | 'mocua' | 'hopnhac' | 'thapdau' | 'gocphong' | 'banhquy' | 'quaybanh' | 'taitho' | 'notim' | 'thu' | 'haikhay' | 'cot'
/** Tủ của 20 màn Xếp theo mẫu, theo đúng câu chuyện từng màn. */
export const LEVEL_LOOK: Look[] = ['men', 'thapdau', 'gio', 'sangsom', 'mocua', 'hopnhac', 'guong', 'hopnhac', 'thapdau', 'gocphong', 'banhquy', 'quaybanh', 'banhquy', 'taitho', 'notim', 'mocua', 'thu', 'haikhay', 'cot', 'tiem']
export type RoomSpace = 'khach' | 'ngu' | 'tam'
export interface RoomDecor { wall: string; dot: string; floorA: string; floorB: string; rug: string; accent: string; /** Danh sách đồ bày trí đang đặt trong phòng. */ props?: string[] }
export interface Plan {
  /** Cùng khóa thì cùng tủ: không dựng lại, và máy quay nhớ góc cũ. */
  key: string
  /** Số ô của từng tầng, từ trên xuống, theo từng khoang. */
  lines: number[][]
  /** Đặt tự do theo tọa độ liên tục thay vì theo ô. */
  loose?: boolean
  style?: ShelfStyle; wall?: Wall; room?: RoomTheme
  /** Căn phòng độc lập đang mở trong nhà công chúa (mặc định phòng khách). */
  space?: RoomSpace
  /** Bảng màu trang trí riêng của từng phòng. */
  decor?: RoomDecor
  /** Những món của buổi tiệc đã có trong phòng chính. */
  feast?: number[]
  /** Bảng màu theo chương của phòng 3D. */
  accent?: number
  /** Kiểu dáng tủ của địa điểm. */
  look?: Look
  /** Thứ tự trong chương, 0–9: số hạt sáng trên gờ tủ. */
  step?: number
  /** Khoang có vách giữa, như hộp hai cánh. */
  split?: boolean[]
  /** Tên ngăn, dùng cho màn chia nhóm. */
  labels?: { tier: number; from: number; to: number; of: number; text: string }[]
}
export function studioPlan(level: number, cells: number): Plan {
  if (!level) return { key: `studio:0:${cells}`, accent: 0, lines: Array.from({ length: Math.ceil(cells / CAP) }, () => [6, 6, 6, 6]) }
  const g = puzzle(level), c = Math.floor((g.level - 1) / 10)
  return { key: `studio:${level}`, accent: c, look: CHAPTERS[c].look, lines: g.lines, step: (g.level - 1) % 10, split: g.parts.map((p) => p.split) }
}
export function levelPlan(l: Level): Plan {
  const labels: NonNullable<Plan['labels']> = []
  if (l.rule === 'zones') l.solution.forEach((r, tier) => r.forEach((_, col) => {
    const text = compartmentLabel(l, { id: '', row: tier, col }), last = labels.at(-1)
    if (last && last.tier === tier && last.text === text) last.to = col
    else labels.push({ tier, from: col, to: col, of: r.length, text })
  }))
  return { key: `man:${l.id}`, labels, lines: [l.solution.map((r) => r.length)], style: l.shelf, look: LEVEL_LOOK[(l.id % OLD) - 1], wall: l.id % OLD > 10 ? 'kem' : 'dau' }
}

export interface Slot { bay: number; tier: number; x: number; y: number; w: number }
/** Hình học của một tủ: vị trí từng ô, vật chắn và phép chọn ô theo tia nhìn. */
export class Frame {
  readonly bays: number; readonly rows: number; readonly width: number; readonly top: number; readonly slots: Slot[] = []
  constructor(readonly plan: Plan) {
    this.bays = plan.lines.length; this.rows = Math.max(...plan.lines.map((l) => l.length)); this.width = this.bays * BAY + 0.3; this.top = this.rows * TIER
    plan.lines.forEach((l, b) => l.forEach((n, t) => { for (let c = 0; c < n; c++) this.slots.push({ bay: b, tier: t, x: this.bayX(b) + ((c + 0.5) / n - 0.5) * INSIDE, y: this.floor(t), w: INSIDE / n }) }))
  }
  bayX(b: number) { return (b - (this.bays - 1) / 2) * BAY }
  floor(tier: number) { return (this.rows - 1 - tier) * TIER }
  bayAt(x: number) { return Math.floor(x / BAY + this.bays / 2) }
  /** Tầng mở nào chứa điểm này trên mặt tủ? */
  tierAt(x: number, y: number, slack = 0): { bay: number; tier: number } | null {
    const b = this.bayAt(x)
    if (b < 0 || b >= this.bays || y < -0.7 || y > this.top + 0.3) return null
    const t = Math.max(0, this.rows - 1 - Math.floor((y + slack) / TIER))
    return t < this.plan.lines[b].length ? { bay: b, tier: t } : null
  }
  cellAt(x: number, y: number, slack = 0): number | null {
    const at = this.tierAt(x, y, slack)
    if (!at) return null
    const n = this.plan.lines[at.bay][at.tier], c = Math.floor(((x - this.bayX(at.bay)) / INSIDE + 0.5) * n)
    if (!n) return null
    let i = 0
    for (let b = 0; b < at.bay; b++) for (const k of this.plan.lines[b]) i += k
    for (let t = 0; t < at.tier; t++) i += this.plan.lines[at.bay][t]
    return i + Math.min(n - 1, Math.max(0, c))
  }
  /**
   * Vật liệu tủ đầu tiên mà tia chạm phải. `inside` nghĩa là nhìn thấy lòng tủ qua cửa trước,
   * còn lại là vỏ: hông, lưng, nóc, ngăn kéo. Không bao giờ xuyên qua vỏ để chọn đồ bên trong.
   */
  solid(o: V3, d: V3, bottom: number): { t: number; inside: boolean; at: V3 } | null {
    const hw = this.width / 2, all = hitBox(o, d, [-hw - 0.05, bottom, BACK], [hw + 0.05, this.top + 0.5, FRONT])
    if (all === null) return null
    let best = Infinity, inside = false
    const test = (lo: V3, hi: V3, open: boolean) => { const t = hitBox(o, d, lo, hi); if (t !== null && t < best) { best = t; inside = open } }
    test([-hw, -SHELF, BACK], [hw, this.top, -0.6], false)
    test([-hw + 0.1, 0, -0.6], [hw - 0.1, this.top, -0.46], true)
    test([-hw, this.top, BACK], [hw, this.top + 0.4, FRONT], false)
    test([-hw, bottom, BACK], [hw, -SHELF, FRONT], false)
    for (let b = 0; b <= this.bays; b++) { const x = (b - this.bays / 2) * BAY, e = b === 0 || b === this.bays ? 0.15 : 0.09; test([x - e, 0, BACK], [x + e, this.top, FRONT - 0.05], false) }
    for (let t = 0; t < this.rows; t++) test([-hw + 0.1, this.floor(t) - SHELF, -0.6], [hw - 0.1, this.floor(t), FRONT], true)
    for (let b = 0; b < this.bays; b++) for (let t = this.plan.lines[b].length; t < this.rows; t++) test([this.bayX(b) - 3, this.floor(t), 0.3], [this.bayX(b) + 3, this.floor(t) + TIER, 0.5], false)
    return best === Infinity ? null : { t: best, inside, at: along(o, d, best) }
  }
  /** Điểm trên mặt phẳng z = `z` mà tia đi tới được từ phía trước, null nếu nhìn từ sau, sát cạnh hoặc bị vỏ tủ che. */
  through(o: V3, d: V3, z: number, bottom: number): V3 | null {
    if (d[2] > -0.1) return null
    const t = (z - o[2]) / d[2], s = this.solid(o, d, bottom)
    if (s && !s.inside && s.t < t - 0.02) return null
    return along(o, d, t)
  }
}

// ───── Tọa độ của góc trang trí cũ (khung 360, mỗi tầng 118) đổi sang cảnh 3D
export const LOOSE = INNER / INSIDE
export const looseX = (x: number) => (x - W / 2) / LOOSE
export const looseY = (y: number, rows: number) => (rows - 1) * TIER - ((y - surface(0)) / SVG_TIER) * TIER
export const svgX = (x: number) => x * LOOSE + W / 2
export const svgY = (y: number, rows: number) => surface(0) + (((rows - 1) * TIER - y) / TIER) * SVG_TIER
export const uToX = (u: number) => looseX(X0 + u * INNER)
