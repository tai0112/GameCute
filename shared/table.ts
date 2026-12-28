import { CAP } from '../src/engine/studio'
import { itemsOf, puzzle, type Action, type Change, type Reason } from './protocol'

export interface Table { level: number; board: (number | null)[]; owners: (number | null)[]; rev: number }
export function newTable(level: number, size: number): Table {
  const n = level ? puzzle(level).target.length : size * CAP
  return { level, board: Array<null>(n).fill(null), owners: Array<null>(n).fill(null), rev: 0 }
}
export const placed = (t: Pick<Table, 'board'>) => t.board.reduce<number>((n, v) => n + (v === null ? 0 : 1), 0)

type Verdict = { ok: true; changes: Change[] } | { ok: false; reason: Reason; by?: number }
const no = (reason: Reason, by?: number | null): Verdict => ({ ok: false, reason, ...(by === null || by === undefined ? {} : { by }) })
/** Luật duy nhất cho cả máy chủ và phản hồi tạm trên máy. Không sửa bàn, chỉ trả về phần cần đổi. */
export function judge(t: Table, a: Action, seat: number): Verdict {
  const items = itemsOf(t.level)
  const cell = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < t.board.length
  if (!a || !Number.isInteger(a.item) || a.item < 0 || a.item >= items.length) return no('bad')
  if (a.kind === 'place') {
    if (!cell(a.to)) return no('bad')
    const at = t.board.indexOf(a.item)
    if (at >= 0) return no('item', t.owners[at])
    if (t.board[a.to] !== null) return no('cell', t.owners[a.to])
    if (t.level && !puzzle(t.level).fits(a.to, items[a.item])) return no('wrong')
    return { ok: true, changes: [[a.to, a.item, seat]] }
  }
  if (a.kind !== 'move' && a.kind !== 'store') return no('bad')
  if (!cell(a.from)) return no('bad')
  // Món đã đúng trong thử thách được khóa, nên không rút ra để tính lại.
  if (t.level) return no('locked')
  if (t.board[a.from] !== a.item) return no('moved', t.owners[a.from])
  if (a.kind === 'store') return { ok: true, changes: [[a.from, null, null]] }
  if (!cell(a.to) || a.to === a.from) return no('bad')
  if (t.board[a.to] !== a.other) return no(t.board[a.to] === null ? 'moved' : 'cell', t.owners[a.to])
  return { ok: true, changes: [[a.from, a.other, a.other === null ? null : t.owners[a.to]], [a.to, a.item, seat]] }
}
export function apply(t: Table, changes: Change[], rev: number): Table {
  const board = [...t.board], owners = [...t.owners]
  for (const [i, item, seat] of changes) { board[i] = item; owners[i] = seat }
  return { ...t, board, owners, rev }
}
