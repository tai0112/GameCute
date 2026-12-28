import { COSMETICS, COSMETIC, KIND_NAMES, THEME_NAMES, TONES } from '../data/cosmetics'
import { chapterOf } from '../data/chapters'
import { STAGES } from '../data/stages'
import { dice, fill, layout, marks, shuffle, SIZE_NAMES, sizeOf, spare, TOPPER_NAMES, type Spec, type Trait } from './design'

export const CAP = 24
/** 100 màn gốc, 10 màn tủ lớn tùy chọn, rồi 120 màn nâng cao 111–230. */
export const MAX = 100
/** Màn cuối từng có đề thế hệ đầu. Mã đề cũ chỉ có nghĩa tới đây. */
export const PAST = 110
export const LAST = 230
/** Các cỡ phòng, tính bằng số khoang; mỗi khoang 4 tầng × 6 vị trí. */
export const SIZES = [
  { name: 'Nhỏ', bays: 1 },
  { name: 'Vừa', bays: 2 },
  { name: 'Lớn', bays: 3 },
  { name: 'XL', bays: 4 },
  { name: 'XXL', bays: 6 },
]
export const MAX_BAYS = 6
export const baysOf = (size: number) => SIZES[size - 1]?.bays ?? 1
export const BAY_NAMES = ['Nơ', 'Tim', 'Thỏ', 'Dâu', 'Sao', 'Mây']
/** Mỗi phần tử là mã bản sao đang đứng ở ô đó, không phải mã mẫu. */
export type Board = (number | null)[]
export type Studio = {
  size: number
  free: Board
  level: number
  stars: number[]
  /** Màn đã bấm Kiểm tra và đúng trọn vẹn với bản nháp đang giữ. */
  sealed: number[]
  /** Khóa là mã đề: 1–230 là đề hiện hành, 1001–1110 là ván dở của bản đề cũ. */
  drafts: Record<number, Board>
  /** Khoang đã bấm Kiểm tra và đúng, theo mã đề. Đổi món trong khoang thì bỏ dấu. */
  parts: Record<number, number[]>
  hearts: number
}
export const nameOf = (n: number) => chapterOf(n).name
/** Tên, số khoang và số vị trí của một màn, đọc từ bố cục mà không cần giải đề. */
export const about = (n: number) => brief[n] ??= sum(n)
const sum = (n: number) => { const d = STAGES[n - 1], l = layout(d); return { title: d.title, goal: d.goal ?? d.bays.map((b) => b.note).join(' '), bays: d.bays.length, cells: l.cells.length, given: l.cells.filter((c) => c.given).length, extra: d.extra ?? 0 } }
const brief: ReturnType<typeof sum>[] = []
/** Đề thế hệ đầu, xáo ngẫu nhiên. Chỉ còn dùng để chơi nốt ván đang dở từ trước. */
export function challenge(n: number) {
  let seed = 751 * n
  const rand = (max: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed % max
  }
  const pool = COSMETICS.map((m) => m.id)
  const shuffle = (list: string[]) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = rand(i + 1)
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  const count = n > 105 ? 144 : n > MAX ? 96 : 12 + 6 * Math.min(10, Math.floor((n - 1) / 9))
  const target = [...shuffle([...pool]), ...shuffle([...pool])]
  if (count > target.length) target.push(...shuffle([...pool]))
  target.length = count
  const mode = n % 5
  const label = (id: string) => {
    const m = COSMETIC.get(id)!
    return mode === 1
      ? TONES[m.tone].name
      : mode === 2
        ? KIND_NAMES[m.kind]
        : mode === 3
          ? m.theme === 'dau'
            ? 'Sữa dâu'
            : 'Bánh thỏ'
          : mode === 4
            ? KIND_NAMES[m.kind] + ' · ' + TONES[m.tone].name
            : m.name
  }
  const fits = (i: number, id: string) =>
    !!target[i] && (mode === 0 ? target[i] === id : label(target[i]) === label(id))
  return {
    target,
    bag: shuffle([...target]),
    fits,
    label,
    rule: ['Đúng mẫu', 'Theo màu', 'Theo loại', 'Theo bộ', 'Loại và màu'][mode],
  }
}
/** Mã đề cũ của màn n là OLD + n, nên vị trí cũ không bao giờ bị đọc bằng sơ đồ mới. */
export const OLD = 1000
export const levelOf = (id: number) => (id > OLD ? id - OLD : id)
/** Quy tắc của đề cũ, dùng cho Gợi ý lần đầu. Không nhắc tới món hay vị trí nào. */
export const RULE_TEXT: Record<string, string> = {
  'Đúng mẫu': 'Mỗi vị trí cần đúng món như trong ảnh mẫu.',
  'Theo màu': 'Mỗi vị trí cần một món cùng màu với ảnh mẫu. Loại nào cũng được.',
  'Theo loại': 'Mỗi vị trí cần một món cùng loại với ảnh mẫu. Màu nào cũng được.',
  'Theo bộ': 'Mỗi vị trí cần một món cùng bộ với ảnh mẫu: Sữa dâu hoặc Bánh thỏ.',
  'Loại và màu': 'Mỗi vị trí cần một món cùng loại và cùng màu với ảnh mẫu.',
}
export interface Part { from: number; n: number; rule: string; note: string; split: boolean; name?: string; mark?: boolean }
export interface Puzzle {
  id: number; level: number; title: string; rule: string
  /** Một cách xếp đúng, dùng để kiểm thử và chọn ô cho Gợi ý. Không hiện cho người chơi. */
  target: string[]
  bag: string[]; lines: number[][]; parts: Part[]
  /** Bàn lúc mới mở, có thể đã bày sẵn vài món. */
  start: Board
  /** Điều kiện của từng ô; đề cũ thì không có. */
  cells: Spec[] | null
  /** Số món dư được để lại trong giỏ. */
  extra: number
  /** Ghi chú có cấu trúc của màn nâng cao. */
  guide: { goal: string; start: string; example: string } | null
  fits: (i: number, model: string) => boolean
  label: (model: string) => string
  right: (put: (string | null)[]) => boolean[]
}
function vintage(id: number): Puzzle {
  const level = id - OLD, g = challenge(level), n = g.target.length, parts: Part[] = [], lines: number[][] = []
  for (let from = 0; from < n; from += CAP) { const k = Math.min(CAP, n - from); parts.push({ from, n: k, rule: g.rule, note: RULE_TEXT[g.rule], split: false }); lines.push(Array.from({ length: Math.ceil(k / 6) }, () => 6)) }
  return { id, level, title: nameOf(level), ...g, lines, parts, start: Array<null>(n).fill(null), cells: null, extra: 0, guide: null, right: (put) => put.map((m, i) => !!m && g.fits(i, m)) }
}
const say = (model: string, t: Trait) => { const m = COSMETIC.get(model)!; return t === 'tone' ? TONES[m.tone].name : t === 'kind' ? KIND_NAMES[m.kind] : t === 'theme' ? THEME_NAMES[m.theme] : t === 'topper' ? `Nắp ${TOPPER_NAMES[m.topper].toLowerCase()}` : `Cỡ ${SIZE_NAMES[sizeOf(m)].toLowerCase()}` }
function make(id: number): Puzzle {
  const d = STAGES[id - 1], l = layout(d), seed = id * 13 + (d.salt ?? 0), target = fill(l, seed, !!d.goal), bag = shuffle([...target, ...spare(l, target, d.extra ?? 0, seed, d.tempt)], dice(seed * 101 + 7))
  const used = new Set<Trait>([...l.cells.flatMap((c) => c.clues.map((x) => x.on)), ...l.links.flatMap((k) => (k.t === 'pool' ? k.need.flat().map((x) => x.on) : 'on' in k ? [k.on] : (['co'] as Trait[])))])
  const start: Board = target.map(() => null), took = new Set<number>()
  l.cells.forEach((c, i) => { if (c.given) { const item = bag.findIndex((m, k) => m === target[i] && !took.has(k)); took.add(item); start[i] = item } })
  let from = 0
  const parts = d.bays.map((b, k): Part => { const n = l.lines[k].reduce((a, x) => a + x, 0), p = { from, n, rule: b.rule, note: b.note, split: !!b.split, name: b.name, mark: b.mark }; from += n; return p })
  return {
    id, level: id, title: d.title, rule: parts.length > 1 ? `${parts.length} khoang, mỗi khoang một luật` : parts[0].rule, target, bag, lines: l.lines, parts, start, cells: l.cells, extra: d.extra ?? 0, guide: d.goal ? { goal: d.goal, start: d.start!, example: d.example! } : null,
    fits: (i, m) => target[i] === m, label: (m) => [...used].slice(0, 3).map((t) => say(m, t)).join(' · '), right: (put) => marks(l, target, put),
  }
}
const cache = new Map<number, Puzzle>()
export function puzzle(id: number): Puzzle {
  let g = cache.get(id)
  if (!g) cache.set(id, (g = id > OLD ? vintage(id) : make(id)))
  return g
}
/** Bàn mới của một màn, đã đặt sẵn những món thuộc phần mẫu. */
export const blank = (level: number, size: number): Board => (level ? [...puzzle(level).start] : Array<null>(baysOf(size) * CAP).fill(null))
export const partAt = (level: number, i: number) => (level ? puzzle(level).parts.findIndex((p) => i < p.from + p.n) : Math.floor(i / CAP))
const KINDS = COSMETICS.length
/** Tự do không giới hạn số bản sao: mã = mẫu + 48 × số thứ tự bản. */
export const FREE_COPIES = CAP * MAX_BAYS * 4
export const cellsOf = (level: number, size: number) => (level ? puzzle(level).target.length : baysOf(size) * CAP)
export const isItem = (level: number, item: unknown): item is number =>
  Number.isInteger(item) && (item as number) >= 0 && (item as number) < (level ? puzzle(level).bag.length : KINDS * FREE_COPIES)
export const modelOf = (level: number, item: number) => (level ? puzzle(level).bag[item] : COSMETICS[item % KINDS].id)
/** Bản sao còn trong giỏ của một mẫu. Mỗi ghế ưu tiên một bản khác nhau để đỡ tranh nhau. */
export function copyOf(level: number, model: string, board: Board, seat = 0) {
  const used = new Set(board)
  if (level) {
    const list = puzzle(level).bag.flatMap((m, i) => (m === model && !used.has(i) ? [i] : []))
    return list.length ? list[seat % list.length] : undefined
  }
  const kind = COSMETICS.findIndex((m) => m.id === model)
  for (let k = seat; kind >= 0 && k < FREE_COPIES; k += 4) if (!used.has(kind + KINDS * k)) return kind + KINDS * k
}
/** Các món còn trong giỏ. Tự do luôn còn đủ 48 mẫu. */
export function remaining(level: number, board: Board): number[] {
  if (!level) return COSMETICS.map((m) => copyOf(0, m.id, board)!)
  const used = new Set(board)
  return puzzle(level).bag.flatMap((_, i) => (used.has(i) ? [] : [i]))
}
export interface Grade { right: number; total: number; ok: boolean; /** Khoang đã đúng trọn vẹn. */ parts: number[] }
const modelsOn = (level: number, board: Board) => { const g = puzzle(level); return board.map((x) => (x === null ? null : g.bag[x])) }
/** Chấm theo mục tiêu của màn, không đòi giỏ phải trống. Chỉ nói tổng số và khoang nào đã xong, không nói ô nào sai. */
export function grade(level: number, board: Board): Grade {
  const g = puzzle(level), ok = g.right(modelsOn(level, board)), right = ok.filter(Boolean).length
  return { right, total: ok.length, ok: right === ok.length, parts: g.parts.flatMap((p, k) => (ok.slice(p.from, p.from + p.n).every(Boolean) ? [k] : [])) }
}
/** Một ô hợp với món đang cầm mà chưa có món hợp; chỉ dùng cho Gợi ý lần hai. */
export function hintCell(level: number, board: Board, model: string) {
  const g = puzzle(level), now = modelsOn(level, board), ok = g.right(now), base = ok.filter(Boolean).length
  // Ưu tiên chỗ của món này trong lời giải đã kiểm chứng, nếu chỗ đó chưa đúng.
  const home = g.target.flatMap((m, i) => (m === model && now[i] !== model ? [i] : [])), easy = home.find((i) => !ok[i] && !now[i]) ?? home.find((i) => !ok[i])
  if (easy !== undefined) return easy
  let best: number | undefined, top = 0
  // Người chơi đã xếp theo cách khác: tìm ô làm cả bàn tốt lên nhiều nhất.
  if (home.length || !g.extra) ok.forEach((good, i) => {
    if (good) return
    const put = [...now]; put[i] = model
    const next = g.right(put), gain = (next.filter(Boolean).length - base) * 2 + (now[i] ? 0 : 1)
    if (next[i] && gain > top) { top = gain; best = i }
  })
  // Kẹt hẳn thì đưa món về chỗ của lời giải mẫu.
  return best ?? (base < ok.length ? home[0] : undefined)
}
/** Đọc bàn cũ (mã mẫu) hoặc mới (mã bản sao). Giữ cả món đang đứng sai, chỉ bỏ món không có thật hoặc bị lặp. */
export function readBoard(level: number, raw: unknown, len: number): Board {
  const board: Board = Array(len).fill(null)
  if (!Array.isArray(raw)) return board
  const used = new Set<number>()
  for (let i = 0; i < len; i++) if (isItem(level, raw[i]) && !used.has(raw[i])) { used.add(raw[i]); board[i] = raw[i] }
  for (let i = 0; i < len; i++) if (typeof raw[i] === 'string') board[i] = copyOf(level, raw[i], board) ?? null
  return board
}
/** `past` là bản lưu trước khi có đề mới: ván dở được giữ nguyên dưới mã đề cũ. */
export function readStudio(raw: unknown, past = false): Studio {
  const s = (raw ?? {}) as Partial<Studio>
  const valid = (v: number) => Number.isInteger(v) && v >= 1 && v <= LAST
  const old = (v: number) => valid(v) && v <= PAST, real = (v: number) => valid(v) || old(v - OLD), as = (n: number) => (past && old(n) ? OLD + n : n)
  const list = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter(valid))] : [])
  const drafts: Studio['drafts'] = {}
  for (const [key, value] of Object.entries(s.drafts ?? {})) if (real(+key) && Array.isArray(value) && (!past || value.some((x) => x !== null))) drafts[as(+key)] = readBoard(as(+key), value, puzzle(as(+key)).target.length)
  const whole = (n: number) => !!drafts[n] && grade(n, drafts[n]).ok
  return {
    size: Number.isInteger(s.size) && s.size! >= 1 && s.size! <= SIZES.length ? s.size! : 1,
    free: readBoard(0, s.free, CAP * MAX_BAYS),
    level: valid(s.level!) ? s.level! : 1,
    stars: list(s.stars),
    // Bản lưu cũ chưa có mục này: khi đó kệ đầy đồng nghĩa đã xong.
    sealed: (Array.isArray(s.sealed) ? [...new Set(s.sealed.filter(real).map(as))] : Object.keys(drafts).map(Number)).filter(whole),
    drafts,
    parts: Object.fromEntries(Object.entries(s.parts ?? {}).filter(([k, v]) => drafts[+k] && Array.isArray(v)).map(([k, v]) => { const ok = grade(+k, drafts[+k]).parts; return [k, (v as number[]).filter((b) => ok.includes(b))] })),
    hearts: Number.isSafeInteger(s.hearts) && s.hearts! > 0 ? s.hearts! : 0,
  }
}
