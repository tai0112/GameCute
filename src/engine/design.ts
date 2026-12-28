import { COSMETICS, COSMETIC, KIND_NAMES, silhouetteKey, THEME_NAMES, TONES, type Cosmetic, type Kind, type Theme, type Tone, type Topper } from '../data/cosmetics'

/** Đặc điểm nhìn thấy được của một món. `co` là cỡ cao thấp. */
export type Trait = 'tone' | 'kind' | 'theme' | 'topper' | 'co'
export type Size = 'thap' | 'vua' | 'cao'
export const TRAIT_NAMES: Record<Trait, string> = { tone: 'màu', kind: 'loại', theme: 'bộ', topper: 'nắp', co: 'cỡ' }
export const SIZE_NAMES: Record<Size, string> = { thap: 'Thấp', vua: 'Vừa', cao: 'Cao' }
export const TOPPER_NAMES: Record<Topper, string> = { tho: 'Tai thỏ', no: 'Nơ', tim: 'Tim', tron: 'Viên tròn', la: 'Lá', banh: 'Bánh kem', sao: 'Sao', mu: 'Vương miện' }
export const sizeOf = (c: Cosmetic): Size => (c.h < 62 ? 'thap' : c.h < 72 ? 'vua' : 'cao')
const RANK: Record<Size, number> = { thap: 0, vua: 1, cao: 2 }
export const traitOf = (c: Cosmetic, t: Trait): string => (t === 'co' ? sizeOf(c) : c[t])

/** Một điều kiện nói về chính ô đó. */
export type Clue = { on: Trait; is: string }
/**
 * Cách viết một tầng:
 *   h d t k x n          màu hồng, đỏ, tím, kem, bạc hà, nâu
 *   S P M N O D E A K    son, phấn, bảng mắt, nước hoa, sơn móng, dưỡng da, kem nền, mascara, kẻ mắt
 *   ^no @dau cao         nắp nơ, bộ Sữa dâu, cỡ cao;  a+b là phải đủ cả hai;  ? là tự chọn
 *   *h                   đúng một món cụ thể (màu hồng) theo ảnh mẫu
 *   1 2 3                cùng số thì cùng đặc điểm `same` của khoang
 *   h!                   món đã bày sẵn
 *   [S S N]              ba chỗ này cần đúng ba món đó, thứ tự tùy ý; [a: …] ở nhiều tầng là chung một danh sách
 *   = 0 tone, < 1.0 tone giống tầng 0 (hoặc tầng 0 của khoang 1), dấu < là soi gương trái phải
 *   = 0 tone : ? ^no S   như trên, và từng ô còn phải đủ dấu hiệu riêng
 *   1+h                  ô mang số 1 mà còn phải màu hồng
 *   [Q: …]               chữ HOA là phiếu chung cho cả tủ, chữ thường chỉ chung trong khoang
 *   [S! S N]             món S đã bày sẵn vẫn được đếm vào phiếu
 *   | up, down, all tone, diff tone, apart tone   luật của cả tầng
 */
export interface BayDesign { rule: string; note: string; rows: string[]; same?: Trait; /** Đặc điểm thứ hai mà các ô cùng số cũng phải giống. */ also?: Trait; /** Tên riêng của khoang trong màn tủ lớn. */ name?: string; /** Mẫu ghi màu bằng ký hiệu, không tô màu. */ mark?: boolean; /** Ảnh mẫu chỉ còn bóng. */ shade?: boolean; /** Vách ngăn giữa tầng. */ split?: boolean }
export type Role = 'mo' | 'bien' | 'nhieu' | 'nghi' | 'hop' | 'ket'
export interface Design { title: string; role: Role; note?: string; bays: BayDesign[]; /** Số món dư, được để lại trong giỏ. */ extra?: number; salt?: number
  /** Ghi chú của 120 màn nâng cao: mục tiêu một câu, việc nên làm đầu tiên, và một ví dụ không lộ lời giải. */
  goal?: string; start?: string; example?: string
  /** Dấu hiệu của những món dư dễ nhầm, xét trước món dư ngẫu nhiên. */
  tempt?: string[] }

const CODE: Record<string, Clue> = {
  ...Object.fromEntries(([['h', 'hong'], ['d', 'do'], ['t', 'tim'], ['k', 'kem'], ['x', 'xanh'], ['n', 'nau']] as const).map(([c, is]) => [c, { on: 'tone', is }])),
  ...Object.fromEntries(([['S', 'son'], ['P', 'phan'], ['M', 'mat'], ['N', 'nuochoa'], ['O', 'mong'], ['D', 'duong'], ['E', 'nen'], ['A', 'mascara'], ['K', 'ke']] as const).map(([c, is]) => [c, { on: 'kind', is }])),
  thap: { on: 'co', is: 'thap' }, vua: { on: 'co', is: 'vua' }, cao: { on: 'co', is: 'cao' },
} as Record<string, Clue>
export const clues = (s: string): Clue[] => s === '?' || !s ? [] : s.split('+').map((p) => {
  const c = p[0] === '^' ? ({ on: 'topper', is: p.slice(1) } as Clue) : p[0] === '@' ? ({ on: 'theme', is: p.slice(1) } as Clue) : CODE[p]
  if (!c || (c.on === 'topper' && !Object.hasOwn(TOPPER_NAMES, c.is)) || (c.on === 'theme' && !Object.hasOwn(THEME_NAMES, c.is))) throw new Error(`Không hiểu điều kiện “${p}”`)
  return c
})
export const clueName = (c: Clue): string => c.on === 'tone' ? TONES[c.is as Tone].name : c.on === 'kind' ? KIND_NAMES[c.is as Kind] : c.on === 'theme' ? THEME_NAMES[c.is as Theme] : c.on === 'topper' ? `Nắp ${TOPPER_NAMES[c.is as Topper].toLowerCase()}` : `Cỡ ${SIZE_NAMES[c.is as Size].toLowerCase()}`
export const meets = (c: Cosmetic, l: Clue[]) => l.every((x) => traitOf(c, x.on) === x.is)

/** Luật nối nhiều ô với nhau. */
export type Link =
  | { t: 'same'; on: Trait; cells: number[]; /** Chữ cái, hoặc tầng được soi theo. */ tag?: string; like?: { bay: number; row: number; flip: boolean }; whole?: boolean }
  | { t: 'up' | 'down'; cells: number[] }
  | { t: 'diff' | 'apart'; on: Trait; cells: number[] }
  | { t: 'pool'; cells: number[]; need: Clue[][] }
export interface Spec { bay: number; row: number; col: number; clues: Clue[]; exact: boolean; shade: boolean; given: boolean; links: Link[] }
export interface Layout { lines: number[][]; cells: Spec[]; links: Link[] }

export function layout(d: Design): Layout {
  const cells: Spec[] = [], links: Link[] = [], lines: number[][] = [], at: number[][][] = []
  const link = (l: Link) => { links.push(l); for (const i of l.cells) cells[i].links.push(l) }
  const shared = new Map<string, { cells: number[]; need: Clue[][] }>()
  d.bays.forEach((b, bay) => {
    lines.push([]); at.push([])
    const letters = new Map<string, number[]>(), pools = new Map<string, { cells: number[]; need: Clue[][] }>()
    b.rows.forEach((text, row) => {
      const [body, tail = ''] = text.split('|').map((s) => s.trim()), mine: number[] = []
      const add = (c: Partial<Spec>) => { const i = cells.length; cells.push({ bay, row, col: mine.length, clues: [], exact: false, shade: !!b.shade, given: false, links: [], ...c }); mine.push(i); return i }
      const copy = /^([=<]) (?:(\d)\.)?(\d) (\w+)(?: : (.+))?$/.exec(body)
      if (copy) {
        const from = at[copy[2] ? +copy[2] : bay][+copy[3]], flip = copy[1] === '<', like = { bay: copy[2] ? +copy[2] : bay, row: +copy[3], flip }
        if (!from?.length) throw new Error(`Tầng “${text}” trỏ tới tầng chưa có`)
        const own = copy[5]?.split(/\s+/)
        if (own && own.length !== from.length) throw new Error(`Tầng “${text}” thiếu hoặc thừa dấu hiệu`)
        from.forEach((_, c) => add({ clues: clues(own?.[c] ?? '?') }))
        mine.forEach((i, c) => link({ t: 'same', on: copy[4] as Trait, cells: [flip ? from[from.length - 1 - c] : from[c], i], like }))
      } else {
        let pool: string | null = null, k = 0
        for (let w of body.replace(/\[/g, ' [ ').replace(/\]/g, ' ] ').split(/\s+/).filter(Boolean)) {
          if (w === '[') { pool = `${row}:${k++}`; continue }
          if (w === ']') { pool = null; continue }
          if (pool !== null && /^\w:$/.test(w)) { pool = w; continue }
          const given = w.endsWith('!'); if (given) w = w.slice(0, -1)
          if (pool !== null) { const all = /^[A-Z]:$/.test(pool) ? shared : pools, p = all.get(pool) ?? { cells: [], need: [] }; all.set(pool, p); p.cells.push(add(given ? { given, exact: true, clues: clues(w) } : {})); p.need.push(clues(w)); continue }
          if (/^\d$/.test(w)) { const i = add({ given, exact: given }); letters.set(w, [...(letters.get(w) ?? []), i]); continue }
          const both = /^(\d)\+(.+)$/.exec(w)
          if (both) { const i = add({ given, exact: given, clues: clues(both[2]) }); letters.set(both[1], [...(letters.get(both[1]) ?? []), i]); continue }
          const exact = w[0] === '*'
          add({ given, exact: exact || given, clues: clues(exact ? w.slice(1) || '?' : w) })
        }
      }
      for (const rule of tail.split(',').map((s) => s.trim()).filter(Boolean)) {
        const [t, on] = rule.split(' ') as [string, Trait]
        if (t === 'up' || t === 'down') link({ t, cells: mine })
        else if (t === 'all') link({ t: 'same', on, cells: mine, whole: true })
        else if (t === 'diff' || t === 'apart') link({ t, on, cells: mine })
        else throw new Error(`Không hiểu luật “${rule}”`)
      }
      lines[bay].push(mine.length); at[bay].push(mine)
    })
    for (const [tag, l] of letters) { if (!b.same) throw new Error('Thiếu đặc điểm cho các cặp số'); link({ t: 'same', on: b.same, cells: l, tag }); if (b.also) link({ t: 'same', on: b.also, cells: l, tag }) }
    for (const p of pools.values()) link({ t: 'pool', ...p })
  })
  for (const p of shared.values()) link({ t: 'pool', ...p })
  return { lines, cells, links }
}

type Put = (Cosmetic | null)[]
/** Những ô đang phá luật nối này. Ô còn trống thì chưa tính là sai. */
function broken(l: Link, put: Put): number[] {
  const on = l.cells.filter((i) => put[i])
  if (l.t === 'same') {
    const n = new Map<string, number>()
    for (const i of on) { const v = traitOf(put[i]!, l.on); n.set(v, (n.get(v) ?? 0) + 1) }
    if (n.size < 2) return []
    const [best, second] = [...n].sort((a, b) => b[1] - a[1])
    return best[1] === second[1] ? on : on.filter((i) => traitOf(put[i]!, l.on) !== best[0])
  }
  if (l.t === 'diff') { const had = new Set<string>(); return on.filter((i) => { const v = traitOf(put[i]!, l.on); return had.has(v) || !had.add(v) }) }
  if (l.t === 'apart') return l.cells.filter((i, k) => k > 0 && put[i] && put[l.cells[k - 1]] && traitOf(put[i]!, l.on) === traitOf(put[l.cells[k - 1]]!, l.on))
  if (l.t === 'pool') {
    const owner: (number | undefined)[] = [], give = (i: number, seen: Set<number>): boolean => l.need.some((c, k) => { if (seen.has(k) || !meets(put[i]!, c)) return false; seen.add(k); if (owner[k] === undefined || give(owner[k]!, seen)) { owner[k] = i; return true } return false })
    return on.filter((i) => !give(i, new Set()))
  }
  // Giữ dãy dài nhất đã xếp đúng chiều, phần còn lại mới là chưa đúng.
  const r = on.map((i) => RANK[sizeOf(put[i]!)] * (l.t === 'up' ? 1 : -1)), len = r.map(() => 1), prev = r.map(() => -1)
  for (let i = 0; i < r.length; i++) for (let j = 0; j < i; j++) if (r[j] <= r[i] && len[j] + 1 > len[i]) { len[i] = len[j] + 1; prev[i] = j }
  const keep = new Set<number>(); for (let k = len.indexOf(Math.max(...len, 0)); k >= 0; k = prev[k]) keep.add(k)
  return on.filter((_, k) => !keep.has(k))
}
/** Hai món có thay cho nhau được ở ô cần đúng mẫu không? Mẫu bóng thì chỉ so dáng. */
const twin = (s: Spec, a: string, b: string) => a === b || (s.shade && !s.given && silhouetteKey(COSMETIC.get(a)!) === silhouetteKey(COSMETIC.get(b)!))
/** Ô nào đang đúng. Chỉ dùng để cộng tổng và chọn ô cho Gợi ý, không bao giờ hiện từng ô. */
export function marks(l: Layout, target: string[], put: (string | null)[]): boolean[] {
  const on: Put = put.map((m) => (m ? COSMETIC.get(m)! : null)), bad = new Set(l.links.flatMap((k) => {
    // Món gói sẵn còn đúng chỗ thì không bị trách vì món mới đặt cạnh nó sai.
    const all = broken(k, on), mine = all.filter((i) => !(l.cells[i].given && put[i] === target[i]))
    return mine.length ? mine : all
  }))
  return l.cells.map((s, i) => !!on[i] && !bad.has(i) && meets(on[i]!, s.clues) && (!s.exact || twin(s, on[i]!.id, target[i])))
}

export const dice = (seed: number) => { let s = seed >>> 0; return (n: number) => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n } }
export function shuffle<T>(list: T[], rand: (n: number) => number) { for (let i = list.length - 1; i > 0; i--) { const j = rand(i + 1); [list[i], list[j]] = [list[j], list[i]] } return list }

/** Chọn món cụ thể cho bố cục đã thiết kế, luôn ra cùng một kết quả với cùng mã màn. Ưu tiên bày nhiều món khác nhau. */
export function fill(l: Layout, seed: number, ahead = false): string[] {
  /** Ô sau bị ô này ràng buộc mà không còn món nào hợp thì bỏ nhánh ngay. Đề cũ không dùng, để kết quả giữ nguyên. */
  const stuck = (i: number, put: Put) => ahead && l.cells[i].links.some((k) => k.t === 'same' && k.cells.some((j) => j > i && !put[j] && l.cells[j].clues.length && !COSMETICS.some((c) => meets(c, l.cells[j].clues) && l.cells[j].links.every((q) => q.t !== 'same' || q.cells.every((x) => !put[x] || traitOf(put[x]!, q.on) === traitOf(c, q.on))))))
  for (let turn = 0; turn < 60; turn++) {
    const rand = dice(seed * 977 + turn * 7919), put: Put = l.cells.map(() => null), used = new Map<string, number>(); let steps = 0
    const next = (i: number): boolean => {
      if (i === put.length) return true
      if (++steps > 6000) return false
      const s = l.cells[i], left = put[i - 1]?.id
      const list = shuffle(COSMETICS.filter((c) => meets(c, s.clues)), rand).map((c) => [c, (used.get(c.id) ?? 0) * 10 + (c.id === left ? 5 : 0)] as const).sort((a, b) => a[1] - b[1])
      for (const [c] of list) {
        put[i] = c
        if (!s.links.some((k) => broken(k, put).length) && !stuck(i, put)) { used.set(c.id, (used.get(c.id) ?? 0) + 1); if (next(i + 1)) return true; used.set(c.id, used.get(c.id)! - 1) }
        put[i] = null
      }
      return false
    }
    if (next(0)) return put.map((c) => c!.id)
  }
  throw new Error('Bố cục không có lời giải')
}
/** Món dư: ưu tiên thứ không ai cần, để đọc kỹ thư là chọn được. */
export function spare(l: Layout, target: string[], n: number, seed: number, tempt: string[] = []): string[] {
  if (!n) return []
  const rand = dice(seed * 31 + 5), asks = [...l.cells.map((s) => s.clues), ...l.links.flatMap((k) => (k.t === 'pool' ? k.need : []))].filter((c) => c.length), had = new Set(target)
  const free = shuffle(COSMETICS.filter((c) => !had.has(c.id)), rand)
  // Món gây nhầm: giống dấu hiệu ghi trong đề, nhưng không ô nào nhận.
  const near = tempt.map((t) => { const c = free.find((c) => meets(c, clues(t)) && !asks.some((q) => meets(c, q))); if (!c) throw new Error(`Không có món gây nhầm “${t}”`); free.splice(free.indexOf(c), 1); return c })
  // Màn to dùng gần hết các mẫu: thiếu thì thêm bản sao của món đã có.
  return [...near, ...free.filter((c) => !asks.some((q) => meets(c, q))), ...free.filter((c) => asks.some((q) => meets(c, q))), ...shuffle(COSMETICS.filter((c) => had.has(c.id)), rand)].slice(0, n).map((c) => c.id)
}
