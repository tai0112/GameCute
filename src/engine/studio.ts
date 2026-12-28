import { COSMETICS, COSMETIC, KIND_NAMES, TONES } from '../data/cosmetics'

export const CAP = 24
/** 100 màn gốc, rồi 10 màn chuyên đề tủ lớn tùy chọn. */
export const MAX = 100
export const LAST = 110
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
  drafts: Record<number, Board>
  hearts: number
}
export const titles = [
  'Kem đào',
  'Kẹo bông',
  'Trà sữa',
  'Mưa hoa',
  'Biển ngọc',
  'Vườn hồng',
  'Hồ thiên nga',
  'Trăng mật',
  'Pha lê',
  'Dạ hội',
  'Tủ lớn',
]
export const nameOf = (n: number) => titles[Math.floor((n - 1) / 10)]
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
const cache = new Map<number, ReturnType<typeof challenge>>()
/** Như challenge nhưng chỉ sinh một lần. */
export function puzzle(level: number) {
  let g = cache.get(level)
  if (!g) cache.set(level, (g = challenge(level)))
  return g
}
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
/** Chấm cả bàn: số ô đúng mẫu hoặc đúng nhóm. Không nói ô nào sai. */
export function grade(level: number, board: Board) {
  const g = puzzle(level)
  let right = 0
  board.forEach((item, i) => { if (item !== null && g.fits(i, g.bag[item])) right++ })
  return { right, total: g.target.length, ok: right === g.target.length }
}
/** Một ô hợp với món đang cầm mà chưa có món hợp; chỉ dùng cho Gợi ý lần hai. */
export function hintCell(level: number, board: Board, model: string) {
  const g = puzzle(level)
  const i = board.findIndex((item, i) => g.fits(i, model) && (item === null || !g.fits(i, g.bag[item])))
  return i < 0 ? undefined : i
}
/** Đọc bàn cũ (mã mẫu) hoặc mới (mã bản sao). Giữ cả món đang đứng sai, chỉ bỏ món không có thật hoặc bị lặp. */
function readBoard(level: number, raw: unknown, len: number): Board {
  const board: Board = Array(len).fill(null)
  if (!Array.isArray(raw)) return board
  const used = new Set<number>()
  for (let i = 0; i < len; i++) if (isItem(level, raw[i]) && !used.has(raw[i])) { used.add(raw[i]); board[i] = raw[i] }
  for (let i = 0; i < len; i++) if (typeof raw[i] === 'string') board[i] = copyOf(level, raw[i], board) ?? null
  return board
}
export function readStudio(raw: unknown): Studio {
  const s = (raw ?? {}) as Partial<Studio>
  const valid = (v: number) => Number.isInteger(v) && v >= 1 && v <= LAST
  const list = (v: unknown) => (Array.isArray(v) ? [...new Set(v.filter(valid))] : [])
  const drafts: Studio['drafts'] = {}
  for (const [key, value] of Object.entries(s.drafts ?? {})) if (valid(+key) && Array.isArray(value)) drafts[+key] = readBoard(+key, value, puzzle(+key).target.length)
  const whole = (n: number) => !!drafts[n] && grade(n, drafts[n]).ok
  return {
    size: Number.isInteger(s.size) && s.size! >= 1 && s.size! <= SIZES.length ? s.size! : 1,
    free: readBoard(0, s.free, CAP * MAX_BAYS),
    level: valid(s.level!) ? s.level! : 1,
    stars: list(s.stars),
    // Bản lưu cũ chưa có mục này: khi đó kệ đầy đồng nghĩa đã xong.
    sealed: (Array.isArray(s.sealed) ? list(s.sealed) : Object.keys(drafts).map(Number)).filter(whole),
    drafts,
    hearts: Number.isSafeInteger(s.hearts) && s.hearts! > 0 ? s.hearts! : 0,
  }
}
