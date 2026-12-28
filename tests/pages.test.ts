import { expect, test } from 'vitest'
import { onPage, pageCount, settle, turn } from '../src/engine/pages'

const names = (n: number) => Array.from({ length: n }, (_, i) => 'm' + i)
test('lấy một món thì các món khác đứng yên, trang chỉ đổi khi trống hẳn', () => {
  const all = names(12)
  let left = [...all], p = turn(settle(null, all, 5), all, 1)
  expect(onPage(p)).toEqual(['m5', 'm6', 'm7', 'm8', 'm9'])
  for (const m of ['m6', 'm5', 'm9', 'm7']) { left = left.filter((x) => x !== m); p = settle(p, left, 5); expect(onPage(p)).toEqual(['m5', 'm6', 'm7', 'm8', 'm9']) }
  left = left.filter((x) => x !== 'm8'); p = settle(p, left, 5)
  expect(onPage(p)).toEqual(['m10', 'm11']); expect(pageCount(p)).toBe(2)
  // Trang cuối trống thì lùi về trang trước.
  left = left.filter((x) => x !== 'm10' && x !== 'm11'); p = settle(p, left, 5)
  expect(onPage(p)).toEqual(['m0', 'm1', 'm2', 'm3', 'm4'])
})
test('món trả về giỏ nằm lại chỗ cũ, hoặc vào chỗ trống của trang đang xem', () => {
  const all = names(10), p = settle(null, all, 5), less = settle(p, all.filter((m) => m !== 'm2'), 5)
  expect(onPage(settle(less, all, 5))).toEqual(onPage(p))
  expect(onPage(settle(less, [...all.filter((m) => m !== 'm2'), 'moi'], 5))[2]).toBe('moi')
})
test('đi hết các trang thì thấy đủ mọi món còn lại, dù giỏ đang thưa', () => {
  for (const per of [4, 5, 10]) for (const gone of [0, 3, 7]) {
    const all = names(48); let p = settle(null, all, per)
    const left = all.filter((_, i) => !gone || i % gone !== 1); p = settle(p, left, per)
    const seen = new Set<string>(onPage(p).filter((m) => left.includes(m)))
    for (let k = 0; k < 40; k++) { const q = turn(p, left, 1); if (q === p) break; p = q; onPage(p).forEach((m) => left.includes(m) && seen.add(m)) }
    expect(seen.size).toBe(left.length)
    const back = new Set<string>(onPage(p)); for (let k = 0; k < 40; k++) { const q = turn(p, left, -1); if (q === p) break; p = q; onPage(p).forEach((m) => back.add(m)) }
    expect(left.every((m) => back.has(m))).toBe(true)
  }
})
test('đổi cỡ giỏ vẫn giữ món đang xem; giỏ trống không lỗi', () => {
  const all = names(30), p = turn(turn(settle(null, all, 5), all, 1), all, 1), q = settle(p, all, 8)
  expect(onPage(q)).toContain('m10')
  expect(onPage(settle(p, [], 5))).toEqual([]); expect(pageCount(settle(p, [], 5))).toBe(1)
})
