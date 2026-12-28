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
  const layout = { id: 'k', name: 'Kệ', shelf: 'keo', rows: 3, wall: 'kem', even: false, items: [{ uid: 'a', model: 'son-la', tier: 0, u: 0.3 }], stickers: [{ uid: 's', kind: 'no', x: 90, y: 40 }], borrowed: [] }
  it('nâng cấp bản 1, 2 và 3: giữ kệ, bộ đồ và ảnh cũ', () => {
    for (const version of [1, 2, 3]) {
      const old = { ...newSave(), version, outfit: { hair: 'h-bim', dress: 'd-dau' }, layouts: [layout], favorite: 'k', outfits: [{ id: 'o', name: 'Bộ xinh', outfit: { hair: 'h-dai', dress: 'd-may' }, backdrop: 'dem' }], album: [{ id: 'p', title: 'Ảnh cũ', at: 5, type: 'shelf', layout }, { id: 'q', title: 'Mây', at: 6, type: 'outfit', outfit: { hair: 'h-dai', dress: 'd-may', shoes: 's-bup' }, backdrop: 'tim' }] }
      const s = parseSave(JSON.parse(JSON.stringify(old)))
      expect(s.version).toBe(4); expect(s.outfit).toEqual(old.outfit); expect(s.layouts).toEqual(old.layouts); expect(s.outfits).toEqual(old.outfits); expect(s.album).toEqual(old.album)
      expect(s.album.every((p) => !p.view)).toBe(true)
    }
  })
  it('bộ mặc định cũ chưa ai đổi thì chuyển sang bộ mới, chỉ một lần', () => {
    const plain = { hair: 'h-dai', dress: 'd-may', shoes: 's-bup' }
    expect(parseSave({ ...newSave(), version: 2, outfit: plain }).outfit).toEqual(newSave().outfit)
    expect(parseSave({ ...newSave(), outfit: plain }).outfit).toEqual(plain)
  })
  it('bản mới giữ góc xoay, hình dán sau lưng và góc máy của ảnh; góc máy hỏng thì chỉ bỏ góc máy', () => {
    const turned = { ...layout, items: [{ ...layout.items[0], r: 1.25 }], stickers: [{ ...layout.stickers[0], back: true }] }
    const view = { scene: 'tu', aim: { yaw: 7.1, pitch: 0.4, x: 1, y: 3, z: 0, span: 9 }, turn: 0.5, pose: 0, assets: 1, room: 'dau' }
    const s = { ...newSave(), layouts: [turned], album: [{ id: 'p', title: 'Ảnh', at: 1, type: 'shelf', layout: turned, view }] }
    expect(parseSave(JSON.parse(JSON.stringify(s)))).toEqual(s)
    const bad = parseSave({ ...s, album: [{ ...s.album[0], view: { scene: '__proto__', aim: {} } }] })
    expect(bad.album[0].view).toBeUndefined(); expect(bad.album[0].type).toBe('shelf')
  })
})
