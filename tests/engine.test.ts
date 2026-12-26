import { describe, expect, it } from 'vitest'
import { toggleWear } from '../src/engine/outfit'
import { newSave, parseSave } from '../src/engine/save'
import { INNER, placeFree, toX, widthOf, X0, X1, type FreeItem } from '../src/engine/shelf'

const overlaps = (items: FreeItem[]) => items.some((a) => items.some((b) => a.uid < b.uid && a.tier === b.tier && Math.abs(toX(a.u) - toX(b.u)) < (widthOf(a.model) + widthOf(b.model)) / 2 - 0.1))

describe('kệ tự do', () => {
  it('chặn vượt mép và chồng lên nhau', () => {
    let s = placeFree([], { uid: 'a', model: 'phan-tim', tier: 0 }, -50, false)!
    expect(toX(s[0].u)).toBeCloseTo(X0 + 24)
    s = placeFree(s, { uid: 'b', model: 'phan-la', tier: 0 }, 70, false)!
    expect(overlaps(s)).toBe(false)
    expect(placeFree(s, { uid: 'c', model: 'phan-la', tier: 0 }, X0 + 40, false)).toBeNull()
  })
  it('căn đều giữ món trong kệ và từ chối khi hết chỗ', () => {
    let s: FreeItem[] = []
    let n = 0
    for (; n < 20; n++) { const next = placeFree(s, { uid: `u${n}`, model: 'mat-tim', tier: 1 }, X1, true); if (!next) break; s = next }
    expect(n).toBe(Math.floor(INNER / widthOf('mat-tim')))
    expect(overlaps(s)).toBe(false)
  })
})
describe('trang phục', () => {
  it('váy liền và đồ rời loại trừ nhau, tóc không tháo được', () => {
    let o = toggleWear({ hair: 'h-dai', top: 't-dau', bottom: 'b-bo' }, 'd-dau')
    expect(o).toEqual({ hair: 'h-dai', dress: 'd-dau' })
    o = toggleWear(o, 'b-xoe')
    expect(o).toEqual({ hair: 'h-dai', bottom: 'b-xoe' })
    expect(toggleWear(o, 'h-dai').hair).toBe('h-dai')
    expect(toggleWear({ ...o, bag: 'g-dau' }, 'g-dau').bag).toBeUndefined()
  })
})
describe('bản lưu', () => {
  it('đi một vòng xuất nhập không đổi', () => {
    const s = { ...newSave(), done: [1, 2], drafts: { 3: { 'm0-0': '1-1' } } }
    expect(parseSave(JSON.parse(JSON.stringify(s)))).toEqual(s)
  })
  it('từ chối tệp lạ, bản mới hơn; bỏ dữ liệu hỏng', () => {
    expect(() => parseSave([])).toThrow(); expect(() => parseSave({ a: 1 })).toThrow()
    expect(() => parseSave({ ...newSave(), version: 99 })).toThrow('mới hơn')
    const s = parseSave({ ...newSave(), done: [1, 1, 999, 'x'], outfit: { hair: 'd-dau', bag: 'zzz' }, room: '__proto__', favorite: 'mất', drafts: { 1: { 'm0-0': '0-0', 'm0-1': '0-0', bad: '0-2' } }, layouts: [{ rows: 2, items: [{ model: 'son-tho', tier: 5, u: 0 }, { model: 'son-tho', tier: 1, u: 9 }] }] })
    expect(s.done).toEqual([1]); expect(s.outfit).toEqual({ hair: 'h-dai' }); expect(s.room).toBe('dau'); expect(s.favorite).toBeNull()
    expect(s.drafts[1]).toEqual({ 'm0-0': '0-0' })
    expect(s.layouts[0].items).toHaveLength(1); expect(s.layouts[0].items[0].u).toBe(1)
  })
})
