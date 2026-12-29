import { describe, expect, test } from 'vitest'
import { drawFeast } from '../src/art/feast'
import { GOODS } from '../src/art/goods'
import { FEAST_ALL, feastName, feastOf } from '../src/engine/feast'
import { newSave, parseSave } from '../src/engine/save'
import { FAIRS } from '../shared/fairs'

const n = (k: number, from = 1) => Array.from({ length: k }, (_, i) => i + from), ROOM = { L: -3, R: 3, x0: -6.7, x1: 5.7, z0: -0.9, z1: 8.4, high: 9 }
const parts = (has: number[]) => { let k = 0; const put = () => { k++ }; drawFeast(has, ROOM, put, put, put); return k }
describe('buổi tiệc trong phòng chính', () => {
  const all = feastOf({ done: n(20), fairs: n(30), studio: { stars: n(230) } })
  test('đủ 280 màn là đủ 172 món, chơi lại không thêm món', () => {
    expect(all).toHaveLength(FEAST_ALL); expect(feastOf({ done: [1, 1], fairs: [], studio: { stars: [3, 3] } })).toEqual([1, 103])
  })
  test('món nào cũng thêm khối thật vào phòng và có tên', () => {
    for (const c of all) { const rest = all.filter((x) => x !== c); expect(parts(all), `món ${c}`).toBeGreaterThan(parts(rest)); expect(feastName(c)).toBeTruthy() }
  })
  test('bản lưu cũ chưa có mục đi chợ vẫn đọc được, số lạ bị bỏ', () => {
    const { fairs: _, ...old } = newSave(); expect(parseSave(old).fairs).toEqual([]); expect(parseSave({ ...old, fairs: [2, 2, 99, 'x'] }).fairs).toEqual([2])
  })
  test('ảnh chụp cùng Mây giữ lại được, màn lạ bị bỏ', () => {
    const p = { id: 'a', title: 'x', at: 1, type: 'man', level: 91, board: [], outfit: {} }
    const album = parseSave({ ...newSave(), album: [p, { ...p, level: 500 }] }).album
    expect(album).toHaveLength(1); expect(album[0]).toMatchObject({ type: 'man', level: 91 })
  })
  test('30 phiên chợ có tượng món chủ đề khác nhau và có thật', () => {
    expect(new Set(FAIRS.map((f) => f.hero)).size).toBe(30)
    for (const f of FAIRS) for (const h of f.hero.split(' ')) expect(GOODS.has(h.replace(':', '-')), h).toBe(true)
  })
})
