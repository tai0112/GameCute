import { expect, it } from 'vitest'
import { CAP, LAST, MAX, challenge, copyOf, grade, hintCell, modelOf, readStudio, remaining, type Board } from '../src/engine/studio'
import { newSave, parseSave } from '../src/engine/save'

const solved = (n: number): Board => {
  const g = challenge(n), board: Board = g.target.map(() => null)
  g.bag.forEach((m, item) => { board[board.findIndex((v, i) => v === null && g.fits(i, m))] = item })
  return board
}
it('110 kệ khác nhau, đủ đồ, hoàn thành được theo mọi thứ tự trong giỏ', () => {
  const seen = new Set<string>()
  for (let n = 1; n <= LAST; n++) {
    const g = challenge(n), board = solved(n)
    seen.add(g.target.join(','))
    expect(g.target.length % 6).toBe(0)
    expect([...g.bag].sort()).toEqual([...g.target].sort())
    expect(board).not.toContain(null)
    expect(remaining(n, board)).toEqual([])
    expect(grade(n, board).ok).toBe(true)
    expect(readStudio({ drafts: { [n]: board } }).drafts[n]).toEqual(board)
  }
  expect(seen.size).toBe(LAST)
  expect([MAX, 101, 105, 106, 110].map((n) => challenge(n).target.length)).toEqual([3 * CAP, 96, 96, 144, 144])
})
it('giữ món đang xếp sai, chấp nhận hoán vị hợp lệ, chấm chỉ có tổng số', () => {
  for (const n of [1, 5, 6, 100, 101, 110]) {
    const g = challenge(n), board = solved(n)
    // Quay cả bàn một ô: gần như sai hết nhưng vẫn phải còn nguyên sau khi lưu.
    const wrong = [...board.slice(1), board[0]]
    expect(readStudio({ drafts: { [n]: wrong } }).drafts[n]).toEqual(wrong)
    expect(grade(n, wrong).ok).toBe(false)
    const a = board.findIndex((v, i) => board.some((w, j) => j > i && g.fits(i, g.bag[w!]) && g.fits(j, g.bag[v!])))
    if (a >= 0) { const b = board.findIndex((w, j) => j > a && g.fits(a, g.bag[w!]) && g.fits(j, g.bag[board[a]!])), swap = [...board]; [swap[a], swap[b]] = [swap[b], swap[a]]; expect(grade(n, swap).ok).toBe(true) }
  }
  const h = hintCell(1, solved(1).map((v, i) => (i ? v : null)), challenge(1).target[0])
  expect(h).toBe(0)
})
it('đọc bản lưu phiên bản 1: chuyển mã mẫu thành mã bản sao, giữ sao, màn dở và màn đã xong', () => {
  const save = newSave(), g = challenge(1), full = g.target
  const old = { ...save, version: 1, studio: { size: 3, level: 7, stars: [1, 2, 2, 999], hearts: 4, free: Array.from({ length: 72 }, (_, i) => (i < 5 ? 'son-tho' : i === 71 ? 'mat-tim' : null)), drafts: { 1: full, 7: [challenge(7).target[0], ...challenge(7).target.slice(1).map(() => null)] } } }
  const s = parseSave(JSON.parse(JSON.stringify(old))).studio
  expect(s).toMatchObject({ size: 3, level: 7, stars: [1, 2], sealed: [1], hearts: 4 })
  expect(s.free).toHaveLength(144)
  expect(s.free.slice(0, 5).map((x) => modelOf(0, x!))).toEqual(Array(5).fill('son-tho'))
  expect(new Set(s.free.filter((x) => x !== null)).size).toBe(6)
  expect(s.drafts[1].map((x) => modelOf(1, x!))).toEqual(full)
  expect(s.drafts[7].filter((x) => x !== null)).toHaveLength(1)
  expect(parseSave(JSON.parse(JSON.stringify({ ...save, studio: s }))).studio).toEqual(s)
})
it('thu nhỏ rồi mở rộng không mất đồ; dữ liệu hỏng và bản sao lặp bị bỏ', () => {
  const save = newSave()
  expect(parseSave({ ...save, studio: undefined }).studio).toEqual(save.studio)
  save.studio.free[143] = copyOf(0, 'son-tho', save.studio.free)!
  save.studio.size = 1
  expect(parseSave(save).studio).toEqual(save.studio)
  const bad = readStudio({ size: 9, stars: [1, 1, 111], sealed: [1, 5], free: [3, 3, -1, 1.5, 'zzz', {}], drafts: { 100: challenge(100).target.map(() => 0), 500: [1] } })
  expect(bad).toMatchObject({ size: 1, stars: [1], sealed: [] })
  expect(bad.free.filter((x) => x !== null)).toEqual([3])
  expect(bad.drafts[100].filter((x) => x !== null)).toEqual([0]); expect(bad.drafts[500]).toBeUndefined()
})
