import { expect, test } from 'vitest'
import { onPage, settle, swipeDirection, turn } from '../src/engine/pages'

test('vuốt ngắn, vuốt nhanh và đổi hướng', () => {
  expect(swipeDirection(-19, 12)).toBe(0)
  expect(swipeDirection(-24, 240)).toBe(0)
  expect(swipeDirection(-24, 40)).toBe(1)
  expect(swipeDirection(34, 240)).toBe(-1)
})

test('trang xem trước khớp sau khi lấy đồ, không cuộn vòng ở mép', () => {
  const models = ['a','b','c','d','e']
  const start = settle(null, models, 2)
  expect(turn(start, models, -1)).toBe(start)
  const last = turn(turn(start, models, 1), models, 1)
  expect(turn(last, models, 1)).toBe(last)
  expect(onPage(turn(last, models, -1))).toEqual(['c','d'])
  const left = models.slice(1)
  expect(onPage(turn(settle(start, left, 2), left, 1))).toContain('c')
})
