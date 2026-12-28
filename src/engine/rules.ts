import { COSMETIC, type Cosmetic } from '../data/cosmetics'
import type { Level, Match, Zone } from '../data/levels'

export interface Piece { id: string; model: string }
export interface Cell { id: string; row: number; col: number }
/** Món (theo id bản sao) → ô đang đứng. */
export type Placement = Record<string, string>

export const cellId = (row: number, col: number) => `${row}-${col}`
export const cells = (level: Level): Cell[] => level.solution.flatMap((r, row) => r.map((_, col) => ({ id: cellId(row, col), row, col })))

/** Danh sách món của màn, trộn cố định theo mã màn để giỏ không lộ lời giải. */
export function pieces(level: Level): Piece[] {
  const list = level.solution.flatMap((r, row) => r.map((model, col) => ({ id: `m${cellId(row, col)}`, model })))
  let seed = (level.id % 1000) * 7919 + 13
  for (let i = list.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) % 2147483648
    const j = Math.floor((seed / 2147483648) * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  if (list.every((p, i) => p.model === level.solution.flat()[i])) list.push(list.shift()!)
  return list
}

export function matches(c: Cosmetic, m: Match): boolean {
  return (!m.kinds || m.kinds.includes(c.kind)) && (!m.theme || m.theme === c.theme) && (!m.topper || m.topper === c.topper)
}
export const zonesAt = (level: Level, cell: Cell): Zone[] =>
  level.rule === 'zones' ? level.zones.filter((z) => z.cells.some(([r, a, b]) => r === cell.row && cell.col >= a && cell.col <= b)) : []

export function allowed(level: Level, model: string, cell: Cell): boolean {
  if (level.rule === 'exact') return level.solution[cell.row][cell.col] === model
  const c = COSMETIC.get(model)
  return !!c && zonesAt(level, cell).every((z) => matches(c, z.match))
}

/** Chỉ giữ các vị trí có thật và mỗi ô một món. Dùng khi đọc màn dở từ bản lưu. */
export function cleanPlacement(level: Level, p: Placement): Placement {
  const ids = new Set(pieces(level).map((x) => x.id))
  const free = new Set(cells(level).map((c) => c.id))
  const out: Placement = {}
  for (const [piece, cell] of Object.entries(p)) if (ids.has(piece) && free.delete(cell)) out[piece] = cell
  return out
}

const name = (model: string) => `“${COSMETIC.get(model)?.name}”`
export const compartmentLabel = (level: Level, cell: Cell) => zonesAt(level, cell).map((z) => z.label).join(' · ')

/** Chỉ có tổng số, không nói ô nào sai. */
export interface Result { filled: boolean; ok: boolean; right: number; total: number }
export function check(level: Level, placement: Placement): Result {
  const list = pieces(level)
  const all = cells(level)
  const at = new Map(list.filter((p) => placement[p.id]).map((p) => [placement[p.id], p]))
  const filled = all.every((c) => at.has(c.id)) && at.size === list.length
  const right = all.filter((c) => at.has(c.id) && allowed(level, at.get(c.id)!.model, c)).length
  return { filled, ok: filled && right === all.length, right, total: all.length }
}

/** Ghép đủ món–ô đúng luật với các cặp cố định cho trước; null nếu không thể. */
function complete(level: Level, fixed: Placement): Placement | null {
  const list = pieces(level)
  const model = new Map(list.map((p) => [p.id, p.model]))
  const taken = new Set(Object.values(fixed))
  const all = cells(level).filter((c) => !taken.has(c.id))
  const owner = new Map<string, string>()
  const assign = (piece: string, seen: Set<string>): boolean => {
    for (const c of all) {
      if (seen.has(c.id) || !allowed(level, model.get(piece)!, c)) continue
      seen.add(c.id)
      const cur = owner.get(c.id)
      if (!cur || assign(cur, seen)) { owner.set(c.id, piece); return true }
    }
    return false
  }
  for (const p of list) if (!fixed[p.id] && !assign(p.id, new Set())) return null
  return { ...fixed, ...Object.fromEntries([...owner].map(([c, p]) => [p, c])) }
}

/** Lời giải giữ nguyên các món đang đứng đúng, miễn là phần còn lại vẫn xếp được. */
export function solve(level: Level, placement: Placement): Placement | null {
  let best = complete(level, {})
  let fixed: Placement = {}
  for (const c of cells(level)) {
    const p = pieces(level).find((x) => placement[x.id] === c.id)
    if (!p || !allowed(level, p.model, c)) continue
    const next = { ...fixed, [p.id]: c.id }
    const sol = complete(level, next)
    if (sol) { fixed = next; best = sol }
  }
  return best
}

export interface Hint { piece: string; cell: string; /** Món đang chiếm ô cần đặt. */ blocker?: string; text: string; exactText: string }
/** prefer: món người chơi đang chọn, nếu có thì gợi ý cho chính món đó. */
export function hint(level: Level, placement: Placement, prefer?: string | null): Hint | null {
  const target = solve(level, placement)
  if (!target) return null
  const list = pieces(level)
  const at = new Map(Object.entries(placement).map(([p, c]) => [c, p]))
  const todo = list.filter((p) => placement[p.id] !== target[p.id])
  if (!todo.length) return null
  const piece = todo.find((p) => p.id === prefer) ?? todo.find((p) => !at.has(target[p.id])) ?? todo[0]
  const cell = cells(level).find((c) => c.id === target[piece.id])!
  const blocker = at.get(cell.id)
  const blockerModel = list.find((p) => p.id === blocker)?.model
  return {
    piece: piece.id, cell: cell.id, blocker,
    // Lần đầu chỉ nhắc quy tắc, không nói món nào hay tầng nào.
    text: level.rule === 'exact' ? 'Mỗi chỗ cần đúng món như trong ảnh mẫu. Nhìn bảng Mẫu để so lại nhé.' : 'Mỗi ngăn cần đúng nhóm ghi trên nhãn. Trong một ngăn thì thứ tự nào cũng được.',
    exactText: blockerModel ? `Nhấc ${name(blockerModel)} ra hoặc đổi chỗ, ô đang sáng hợp với ${name(piece.model)}.` : `Ô đang sáng hợp với ${name(piece.model)}.`,
  }
}
