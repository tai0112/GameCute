import { expect, it } from 'vitest'
import { challenge, copyOf, modelOf, OLD, PAST, puzzle, readStudio, grade, type Board } from '../src/engine/studio'
import { newSave, parseSave } from '../src/engine/save'

/** Đề cũ chỉ còn để chơi nốt ván dở; mã đề là OLD + số màn. */
const solved = (n: number): Board => { const g = challenge(n), board: Board = g.target.map(() => null); g.bag.forEach((m, item) => { board[board.findIndex((v, i) => v === null && g.fits(i, m))] = item }); return board }
it('110 đề cũ vẫn dựng lại y nguyên và chấm được bằng mã riêng', () => {
  for (let n = 1; n <= PAST; n++) {
    const g = challenge(n), p = puzzle(OLD + n)
    expect([p.target, p.bag, p.rule]).toEqual([g.target, g.bag, g.rule])
    expect(grade(OLD + n, solved(n)).ok).toBe(true); expect(readStudio({ drafts: { [n]: solved(n) } }, true).drafts).toEqual({ [OLD + n]: solved(n) })
  }
})
it('ván dở của bản lưu 1, 2, 3 chuyển sang mã đề cũ: giữ từng vị trí, giữ sao, không đọc bằng sơ đồ mới', () => {
  const g = challenge(7), half: Board = solved(7).map((x, i) => (i % 2 ? x : null)), wrong = [...solved(12).slice(1), solved(12)[0]]
  for (const version of [1, 2, 3]) {
    const s = parseSave(JSON.parse(JSON.stringify({ ...newSave(), version, studio: { size: 1, level: 7, stars: [1, 7], sealed: [1], hearts: 2, free: [], drafts: { 1: solved(1), 7: half, 12: wrong, 20: challenge(20).target.map(() => null) } } }))).studio
    expect(Object.keys(s.drafts).map(Number)).toEqual([1001, 1007, 1012])
    expect(s.drafts[1007].map((x) => (x === null ? null : modelOf(1007, x)))).toEqual(half.map((x) => (x === null ? null : g.bag[x])))
    expect(s.drafts[1012]).toEqual(wrong)
    expect(s).toMatchObject({ level: 7, stars: [1, 7], sealed: [1001], hearts: 2 })
    // Đọc lại lần nữa ở bản mới thì không chuyển thêm.
    expect(parseSave(JSON.parse(JSON.stringify({ ...newSave(), studio: s }))).studio).toEqual(s)
  }
})
it('đọc bản lưu phiên bản 1: chuyển mã mẫu thành mã bản sao, giữ sao, màn dở và màn đã xong', () => {
  const save = newSave(), g = challenge(1), full = g.target
  const old = { ...save, version: 1, studio: { size: 3, level: 7, stars: [1, 2, 2, 999], hearts: 4, free: Array.from({ length: 72 }, (_, i) => (i < 5 ? 'son-tho' : i === 71 ? 'mat-tim' : null)), drafts: { 1: full, 7: [challenge(7).target[0], ...challenge(7).target.slice(1).map(() => null)] } } }
  const s = parseSave(JSON.parse(JSON.stringify(old))).studio
  expect(s).toMatchObject({ size: 3, level: 7, stars: [1, 2], sealed: [1001], hearts: 4 })
  expect(s.free).toHaveLength(144)
  expect(s.free.slice(0, 5).map((x) => modelOf(0, x!))).toEqual(Array(5).fill('son-tho'))
  expect(new Set(s.free.filter((x) => x !== null)).size).toBe(6)
  expect(s.drafts[1001].map((x) => modelOf(1001, x!))).toEqual(full)
  expect(s.drafts[1007].filter((x) => x !== null)).toHaveLength(1)
  expect(parseSave(JSON.parse(JSON.stringify({ ...save, studio: s }))).studio).toEqual(s)
})
it('thu nhỏ rồi mở rộng không mất đồ; dữ liệu hỏng và bản sao lặp bị bỏ', () => {
  const save = newSave()
  expect(parseSave({ ...save, studio: undefined }).studio).toEqual(save.studio)
  save.studio.free[143] = copyOf(0, 'son-tho', save.studio.free)!
  save.studio.size = 1
  expect(parseSave(save).studio).toEqual(save.studio)
  const bad = readStudio({ size: 9, stars: [1, 1, 231], sealed: [1, 5], free: [3, 3, -1, 1.5, 'zzz', {}], drafts: { 100: puzzle(100).target.map(() => 0), 500: [1] } })
  expect(bad).toMatchObject({ size: 1, stars: [1], sealed: [] })
  expect(bad.free.filter((x) => x !== null)).toEqual([3])
  expect(bad.drafts[100].filter((x) => x !== null)).toEqual([0]); expect(bad.drafts[500]).toBeUndefined()
})
