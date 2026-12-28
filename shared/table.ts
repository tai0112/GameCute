import { cellsOf, isItem, type Board } from '../src/engine/studio'
import type { Action, Change, Reason } from './protocol'

export interface Table { level: number; board: Board; owners: (number | null)[]; rev: number }
export function newTable(level: number, size: number): Table {
  const n = cellsOf(level, size)
  return { level, board: Array<null>(n).fill(null), owners: Array<null>(n).fill(null), rev: 0 }
}
export const placed = (t: Pick<Table, 'board'>) => t.board.reduce<number>((n, v) => n + (v === null ? 0 : 1), 0)

type Verdict = { ok: true; changes: Change[] } | { ok: false; reason: Reason; by?: number }
const no = (reason: Reason, by?: number | null): Verdict => ({ ok: false, reason, ...(by === null || by === undefined ? {} : { by }) })
/**
 * Luật vật lý dùng chung cho chơi đơn, máy chủ và phản hồi tạm. Không xét đúng hay sai mẫu:
 * việc đó chỉ xảy ra khi bấm Kiểm tra. Mỗi lệnh ghi rõ hai ô đang chứa gì, nên không đè lên thay đổi mới của bạn khác.
 */
export function judge(t: Table, a: Action, seat: number): Verdict {
  const cell = (i: unknown): i is number => Number.isInteger(i) && (i as number) >= 0 && (i as number) < t.board.length
  if (!a || !['place', 'move', 'store'].includes(a.kind) || !isItem(t.level, a.item)) return no('bad')
  if (a.kind !== 'place') {
    if (!cell(a.from)) return no('bad')
    if (t.board[a.from] !== a.item) return no('moved', t.owners[a.from])
    if (a.kind === 'store') return { ok: true, changes: [[a.from, null, null]] }
  }
  if (!cell(a.to) || (a.other !== null && !isItem(t.level, a.other))) return no('bad')
  if (a.kind === 'place') { const at = t.board.indexOf(a.item); if (at >= 0) return no('item', t.owners[at]) }
  else if (a.to === a.from) return no('bad')
  if (t.board[a.to] !== a.other) return no(t.board[a.to] === null ? 'moved' : 'cell', t.owners[a.to])
  if (a.kind === 'place') return { ok: true, changes: [[a.to, a.item, seat]] }
  return { ok: true, changes: [[a.from, a.other, a.other === null ? null : t.owners[a.to]], [a.to, a.item, seat]] }
}
export function apply(t: Table, changes: Change[], rev: number): Table {
  const board = [...t.board], owners = [...t.owners]
  for (const [i, item, seat] of changes) { board[i] = item; owners[i] = seat }
  return { ...t, board, owners, rev }
}
/** Lệnh đưa bàn về trước khi làm `a`. Nếu bạn khác đã đổi ô đó thì judge sẽ từ chối. */
export function inverse(a: Action): Action {
  if (a.kind === 'store') return { kind: 'place', item: a.item, to: a.from, other: null }
  if (a.kind === 'move') return { ...a, from: a.to, to: a.from }
  return a.other === null ? { kind: 'store', item: a.item, from: a.to } : { kind: 'place', item: a.other, to: a.to, other: a.item }
}
