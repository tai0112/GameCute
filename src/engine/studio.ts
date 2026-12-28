import { COSMETICS, COSMETIC, KIND_NAMES, TONES } from '../data/cosmetics'

export const CAP = 24
export const MAX = 100
export type Board = (string | null)[]
export type Studio = {
  size: number
  free: Board
  level: number
  stars: number[]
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
  const count = 12 + 6 * Math.min(10, Math.floor((n - 1) / 9))
  const target = [...shuffle([...pool]), ...shuffle([...pool])].slice(0, count)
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
export function remaining(bag: string[], board: Board) {
  const left = [...bag]
  for (const id of board)
    if (id) {
      const i = left.indexOf(id)
      if (i >= 0) left.splice(i, 1)
    }
  return left
}
export function readStudio(raw: unknown): Studio {
  const s = (raw ?? {}) as Partial<Studio>
  const valid = (v: number) => Number.isInteger(v) && v >= 1 && v <= MAX
  const clean = (b: unknown, len: number) =>
    Array.from({ length: len }, (_, i) => (Array.isArray(b) && COSMETIC.has(b[i]) ? String(b[i]) : null))
  const drafts: Studio['drafts'] = {}
  for (const [key, value] of Object.entries(s.drafts ?? {})) {
    if (!valid(+key) || !Array.isArray(value)) continue
    const g = challenge(+key),
      left = [...g.bag]
    drafts[+key] = clean(value, g.target.length).map((id, i) => {
      if (!id || !g.fits(i, id) || !left.includes(id)) return null
      left.splice(left.indexOf(id), 1)
      return id
    })
  }
  return {
    size: [1, 2, 3].includes(s.size!) ? s.size! : 1,
    free: clean(s.free, CAP * 3),
    level: valid(s.level!) ? s.level! : 1,
    stars: Array.isArray(s.stars) ? [...new Set(s.stars.filter(valid))] : [],
    drafts,
    hearts: Number.isSafeInteger(s.hearts) && s.hearts! > 0 ? s.hearts! : 0,
  }
}
