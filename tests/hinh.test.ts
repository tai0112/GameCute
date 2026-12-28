import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import { draftCase, draftItem, draftShape } from '../src/art/draft'
import { drawFair, stand } from '../src/art/fair'
import { FeastFloor, FeastWall, type Spots } from '../src/art/feast2'
import { GOODS } from '../src/art/goods'
import { STICKER_SHAPES } from '../src/art/models'
import { COSMETICS } from '../src/data/cosmetics'
import { FASHION, LOOKS } from '../src/data/fashion'
import { LEVELS } from '../src/data/levels'
import { FashionIcon, PrincessPicture } from '../src/art/Princess'
import { Frame, levelPlan, studioPlan } from '../src/engine/plan'
import { feastOf } from '../src/engine/feast'
import { newSave, parseSave } from '../src/engine/save'
import { makeFair, MARKET_LEVELS } from '../shared/market'

const n = (k: number) => Array.from({ length: k }, (_, i) => i + 1), sound = (svg: string, what: string) => { expect(svg.length, what).toBeGreaterThan(60); expect(svg, what).not.toMatch(/NaN|undefined|Infinity/) }
describe('tranh 2D', () => {
  test('mọi mỹ phẩm, hình dán và hàng chợ đều có tranh, kể cả mặt sau', () => {
    for (const id of [...COSMETICS.map((c) => c.id), ...Object.keys(STICKER_SHAPES).map((k) => 'st:' + k)]) { sound(draftItem(id), id); sound(draftItem(id, Math.PI), id + ' lưng') }
    for (const [sku, g] of GOODS) sound(draftShape('hang:' + sku, g), sku)
    expect(draftItem(COSMETICS[0].id)).not.toBe(draftItem(COSMETICS[0].id, Math.PI))
  })
  test('đủ 130 tủ của màn mẫu và màn phòng vẽ được, đúng số ô', () => {
    for (const l of LEVELS) { const p = levelPlan(l); sound(draftCase(p), `màn ${l.id}`); expect(new Frame(p).slots).toHaveLength(l.solution.flat().length) }
    for (const k of n(230)) sound(draftCase(studioPlan(k, 0)), `màn phòng ${k}`)
  })
  test('đủ 53 món thời trang và ba bộ, mỗi món một hình riêng', () => {
    const all = FASHION.map((f) => renderToStaticMarkup(createElement(FashionIcon, { id: f.id }))); expect(all).toHaveLength(53); all.forEach((s, i) => sound(s, FASHION[i].id)); expect(new Set(all).size).toBe(53)
    expect(new Set(LOOKS.map((l) => renderToStaticMarkup(createElement(PrincessPicture, { outfit: l.outfit, backdrop: 'dau' })))).size).toBe(LOOKS.length)
  })
})
test('30 màn chợ: bản vẽ chung có đủ từng món hàng ở đúng khu, không món nào chồng lên nhau', () => {
  for (let level = 1; level <= MARKET_LEVELS; level++) for (const seed of [3, 77, 901]) {
    const f = makeFair(level, seed), { goods } = drawFair(f, () => {}, () => {}), want = f.zones.flatMap((z) => (f.shelves[z] ?? []).map((s) => `${z}:${s}`))
    expect(goods.map((g) => `${g.zone}:${g.sku}`).sort(), `màn ${level}`).toEqual(want.sort())
    for (const g of goods) expect(Math.abs((g.lo[0] + g.hi[0]) / 2 - stand(g.zone).x), g.sku).toBeLessThan(1.4)
    // Hai món cạnh nhau có hộp chạm riêng, nên bấm vào giữa món nào cũng ra đúng món đó.
    for (const a of goods) { const c = a.lo.map((v, i) => (v + a.hi[i]) / 2); expect(goods.filter((b) => c.every((v, i) => v >= b.lo[i] && v <= b.hi[i])), a.sku).toHaveLength(1) }
  }
})
test('phòng tiệc 2D: mỗi màn thêm đúng một món, ở cả hai khổ phòng', () => {
  const all = feastOf({ done: n(20), fairs: n(30), studio: { stars: n(230) } }), at: Spots = { w: 400, h: 690, floor: 455, rug: [208, 640, 120, 30], table: [330, 588], gifts: [262, 672], pack: 0.72, prizes: [66, 288, 25], mirror: [93, 150, 72, 84], balls: [[168, 86], [374, 316]], roses: [150, 270], stars: [150, 392, 26] }
  const draw = (has: number[]) => renderToStaticMarkup(createElement('svg', null, createElement(FeastWall, { has, at }), createElement(FeastFloor, { has, at }))), none = draw([]).length, full = draw(all); sound(full, 'tiệc')
  for (const c of all) { expect(draw([c]).length, `món ${c}`).toBeGreaterThan(none + 40); expect(draw(all.filter((x) => x !== c)).length, `món ${c}`).toBeLessThan(full.length) }
})
test('bản lưu: ảnh 2D có dấu riêng, ảnh cũ không bị gắn dấu, bản v1 tới v4 vẫn đọc được', () => {
  const a = { id: 'a', title: 'x', at: 1, type: 'room', layout: null, outfit: {}, room: 'dau' }, s = parseSave({ ...newSave(), album: [a, { ...a, id: 'b', tranh: true, feast: [1, 101, 9999] }] })
  expect(s.album[0].tranh).toBeUndefined(); expect(s.album[1]).toMatchObject({ tranh: true, feast: [1, 101] })
  for (const version of [1, 2, 3, 4]) expect(parseSave({ version, done: [1, 2], album: [a] }).album).toHaveLength(1)
})
