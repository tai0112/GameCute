import { expect, it } from 'vitest'
import { CAP, MAX, challenge, readStudio, remaining } from '../src/engine/studio'
import { newSave, parseSave } from '../src/engine/save'

it('100 kệ khác nhau, đủ đồ, có thể hoàn thành theo mọi thứ tự trong giỏ', () => {
  const seen = new Set<string>()
  for (let n = 1; n <= MAX; n++) {
    const g = challenge(n)
    seen.add(g.target.join(','))
    expect(g.target.length).toBeLessThanOrEqual(3 * CAP)
    const board = Array<string | null>(g.target.length).fill(null)
    for (const m of g.bag) {
      const i = board.findIndex((v, i) => !v && g.fits(i, m))
      expect(i).toBeGreaterThanOrEqual(0)
      board[i] = m
    }
    expect(remaining(g.bag, board)).toEqual([])
    expect(readStudio({ drafts: { [n]: board } }).drafts[n]).toEqual(board)
  }
  expect(seen.size).toBe(100)
  expect(challenge(MAX).target).toHaveLength(72)
})
it('đọc bản lưu cũ và giữ đồ ở kệ đang ẩn', () => {
  const save = newSave()
  expect(parseSave({ ...save, studio: undefined }).studio).toEqual(save.studio)
  save.studio.free[71] = 'son-tho'
  save.studio.hearts = 4
  expect(parseSave(save).studio).toEqual(save.studio)
  const g = challenge(100)
  const clean = readStudio({ stars: [1, 1, 101], drafts: { 100: g.target.map(() => g.target[0]) } })
  expect(clean.stars).toEqual([1])
  expect(clean.drafts[100].filter(Boolean).length).toBeLessThanOrEqual(2)
})
