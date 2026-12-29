import { describe, expect, it } from 'vitest'
import { COSMETIC } from '../src/data/cosmetics'
import { FAIRS } from '../shared/fairs'
import { makeFair, PRODUCT, tierOf } from '../shared/market'
import { levelsFor } from '../shared/protocol'
import { newTable } from '../shared/table'
import { LEVELS } from '../src/data/levels'
import { STAGES } from '../src/data/stages'
import { dice, fill, layout, marks } from '../src/engine/design'
import { LEVEL_LOOK, studioPlan } from '../src/engine/plan'
import { newSave, parseSave } from '../src/engine/save'
import { blank, CAP, grade, hintCell, LAST, partAt, puzzle, readStudio, type Board } from '../src/engine/studio'

/** Bàn đầy theo lời giải đã kiểm chứng, giữ nguyên các món bày sẵn. */
function solved(n: number): Board {
  const g = puzzle(n), board = [...g.start], used = new Set(board.filter((x) => x !== null))
  g.target.forEach((m, i) => { if (board[i] === null) { const item = g.bag.findIndex((x, k) => x === m && !used.has(k)); used.add(item); board[i] = item } })
  return board
}
const ALL = STAGES.map((d, k) => ({ n: k + 1, d, title: d.title }))

describe('bộ 230 màn Studio', () => {
  it('đủ mã, tên không trùng, mỗi chương đúng cơ cấu 2 mở, 3 biến thể, 2 nhiều lời giải, 1 thư giãn, 1 kết hợp, 1 hoàn thiện', () => {
    expect(STAGES).toHaveLength(LAST); expect(new Set(STAGES.map((d) => d.title)).size).toBe(LAST)
    const orders = Array.from({ length: 10 }, (_, c) => STAGES.slice(c * 10, c * 10 + 10).map((d) => d.role))
    for (const o of orders) expect([...o].sort()).toEqual(['bien', 'bien', 'bien', 'hop', 'ket', 'mo', 'mo', 'nghi', 'nhieu', 'nhieu'])
    expect(new Set(orders.map((o) => o.join())).size).toBeGreaterThan(4)
    for (const from of [100, 105]) expect(STAGES.slice(from, from + 5).map((d) => d.role)).toEqual(['mo', 'bien', 'hop', 'nhieu', 'ket'])
    expect([101, 105, 106, 110, 220, 229, 230].map((n) => puzzle(n).target.length)).toEqual([96, 96, 144, 144, 96, 144, 144])
  })
  it('không cặp màn nào cùng bố cục; hai màn liền nhau khác luật hoặc khác dáng tủ, không chỉ đổi màu hay xáo món', () => {
    const plain = (rows: string[]) => rows.map((r) => r.replace(/\b[hdtkxn]\b/g, 'màu').replace(/\b[SPMNODEAK]\b/g, 'loại').replace(/\^\w+/g, 'nắp').replace(/@\w+/g, 'bộ')).join('/')
    const shape = STAGES.map((d) => JSON.stringify(d.bays.map((b) => [plain(b.rows), b.same, b.shade, b.split])))
    expect(new Set(STAGES.map((d) => JSON.stringify(d.bays.map((b) => [b.rows, b.same, b.shade])))).size).toBe(LAST)
    for (let i = 1; i < LAST; i++) expect(shape[i], `màn ${i} và ${i + 1}`).not.toBe(shape[i - 1])
  })
  it('mỗi khoang không quá 4 tầng và 24 ô, phòng cỡ nào cũng có đề vừa', () => {
    for (const { n } of ALL) { const g = puzzle(n); expect(g.parts.every((p) => p.n <= CAP)).toBe(true); expect(g.lines.every((l) => l.length <= 4 && l.every((c) => c >= 1 && c <= 6))).toBe(true); expect(studioPlan(n, 0).lines).toEqual(g.lines) }
    expect(levelsFor(1).every((n) => puzzle(n).target.length <= CAP)).toBe(true)
  })
})
describe.each(ALL)('S$n $title', ({ n, d }) => {
  const g = puzzle(n), full = solved(n)
  it('có lời giải, sai bị từ chối, món dư được để lại', () => {
    expect(grade(n, full)).toMatchObject({ ok: true, right: g.target.length, parts: g.parts.map((_, k) => k) })
    expect(g.bag).toHaveLength(g.target.length + (d.extra ?? 0)); expect(g.bag.every((m) => COSMETIC.has(m))).toBe(true)
    expect(grade(n, blank(n, 1)).ok).toBe(false)
    expect(grade(n, full.map((x, i) => (i ? x : null))).ok).toBe(false)
    // Phải có ít nhất một bàn đầy nhưng sai.
    const rand = dice(n); let wrong = 0
    for (let k = 0; k < 400 && !wrong; k++) { const a = rand(full.length), b = rand(full.length), t = [...full], out = g.bag.findIndex((_, i) => !full.includes(i)); if (k % 2 && out >= 0) t[a] = out; else [t[a], t[b]] = [t[b], t[a]]; if (!grade(n, t).ok) wrong++ }
    expect(wrong).toBe(1)
  })
  it('bản nháp giữ nguyên cả món sai; dấu khoang xong chỉ giữ khi còn đúng', () => {
    const turned = [...full.slice(1), full[0]]
    expect(readStudio({ drafts: { [n]: turned } }).drafts[n]).toEqual(turned)
    const s = readStudio({ drafts: { [n]: full }, parts: { [n]: [0, 9] }, sealed: [n] })
    expect(s.parts[n]).toEqual([0]); expect(s.sealed).toEqual([n])
    expect(newTable(n, 1).board).toEqual(g.start)
  })
  it('gợi ý luôn dẫn tới bàn hoàn chỉnh', () => {
    const board = [...g.start]
    for (let k = 0; k < full.length * 3 && !grade(n, board).ok; k++) {
      const item = g.bag.findIndex((m, i) => !board.includes(i) && hintCell(n, board, m) !== undefined)
      expect(item, `còn ${board.filter((x) => x === null).length} ô`).toBeGreaterThanOrEqual(0)
      board[hintCell(n, board, g.bag[item])!] = item
    }
    expect(grade(n, board).ok).toBe(true)
  })
})
it('màn nhiều lời giải và thư giãn nhận ít nhất 20 cách xếp khác lời giải mẫu', () => {
  for (const { n, d } of ALL.filter((x) => x.d.role === 'nhieu' || x.d.role === 'nghi')) {
    const rand = dice(n * 3), found = new Set<string>(); let at = solved(n)
    for (let k = 0; k < 6000 && found.size < 20; k++) {
      const next = [...at], g = puzzle(n)
      // Hoán vị hai ô, đảo cả tầng, hoặc đổi hai tầng cùng số ô.
      const rows = layout(d).cells.reduce<number[][]>((r, c, i) => { if (!c.col) r.push([]); r.at(-1)!.push(i); return r }, []), a = rows[rand(rows.length)], b = rows[rand(rows.length)]
      if (k % 3 === 0) { const x = rand(g.target.length), y = rand(g.target.length); [next[x], next[y]] = [next[y], next[x]] } else if (k % 3 === 1) a.forEach((c, i) => { next[c] = at[a[a.length - 1 - i]] }); else if (a.length === b.length) a.forEach((c, i) => { next[c] = at[b[i]]; next[b[i]] = at[c] })
      // Đổi trọn hai nhóm cùng chữ, khi nhóm phải giống nhau nhiều hơn một điều.
      if (k % 2) { const l = layout(d).links.filter((x) => x.t === 'same' && x.cells.length === 2), p = l[rand(l.length || 1)], q = l[rand(l.length || 1)]; if (d.bays.some((x) => x.also) && p) { next.splice(0, next.length, ...at); p.cells.forEach((c, i) => { next[c] = at[q.cells[i]]; next[q.cells[i]] = at[c] }) } }
      if (grade(n, next).ok) { at = next; found.add(next.map((x) => g.bag[x!]).join()) }
    }
    expect(found.size, `màn ${n}`).toBeGreaterThanOrEqual(20)
  }
})
it('mỗi loại luật: đúng thì nhận, sai thì chỉ đúng ô phạm luật bị trừ', () => {
  const test = (rows: string[], same: 'tone' | 'kind' | 'topper' | undefined, good: string[], bad: string[], right: number) => { const l = layout({ title: '', role: 'mo', bays: [{ rule: '', note: '', rows, same }] }), t = fill(l, 1); expect(marks(l, t, good).every(Boolean)).toBe(true); expect(marks(l, t, bad).filter(Boolean)).toHaveLength(right) }
  test(['h k'], undefined, ['son-tho', 'son-banh'], ['son-banh', 'son-banh'], 1)
  test(['1 1'], 'kind', ['son-tho', 'son-la'], ['son-tho', 'ke-tim'], 0)
  test(['h k', '< 0 tone'], undefined, ['son-tho', 'son-banh', 'phan-banh', 'phan-tim'], ['son-tho', 'son-banh', 'phan-tim', 'phan-banh'], 0)
  test(['? ? ? | up'], undefined, ['mat-tim', 'son-tho', 'ke-tim'], ['ke-tim', 'mat-tim', 'son-tho'], 2)
  test(['? ? ? | diff tone'], undefined, ['son-tho', 'son-la', 'son-tim'], ['son-tho', 'phan-tim', 'son-tim'], 2)
  test(['? ? ? | apart tone'], undefined, ['son-tho', 'son-la', 'phan-tim'], ['son-tho', 'phan-tim', 'son-la'], 2)
  test(['[S S N]'], undefined, ['nuochoa-no', 'son-tho', 'son-la'], ['nuochoa-no', 'nuochoa-la', 'son-la'], 2)
  test(['? ? ? | all tone'], undefined, ['son-tho', 'phan-tim', 'mat-tim'], ['son-tho', 'phan-tim', 'son-la'], 2)
})
it('đổi một món chỉ bỏ dấu khoang chứa món đó', () => { expect([0, 23, 24, 95].map((i) => partAt(101, i))).toEqual([0, 0, 1, 3]) })

describe('20 màn Xếp theo mẫu', () => {
  it('mỗi màn có tủ riêng; ván dở của màn đổi đề chuyển sang đề cũ', () => {
    expect(LEVEL_LOOK).toHaveLength(LEVELS.length)
    for (let i = 1; i < 20; i++) expect(LEVEL_LOOK[i]).not.toBe(LEVEL_LOOK[i - 1])
    const s = parseSave({ ...newSave(), version: 3, done: [1, 2], drafts: { 1: { 'm0-0': '0-1' }, 2: { 'm0-0': '0-1' }, 16: {} } })
    expect(s.drafts).toEqual({ 1001: { 'm0-0': '0-1' }, 2: { 'm0-0': '0-1' } }); expect(s.done).toEqual([1, 2])
    expect(parseSave(JSON.parse(JSON.stringify(s))).drafts).toEqual(s.drafts)
  })
})
describe('30 màn Đi chợ', () => {
  it('đủ mã, tên và luật chọn hàng không trùng', () => {
    expect(FAIRS).toHaveLength(30); expect(new Set(FAIRS.map((f) => f.title)).size).toBe(30)
    expect(new Set(FAIRS.map((f) => JSON.stringify([f.must, f.size, f.max, f.bulk, f.same, f.flag, f.deco]))).size).toBe(30)
  })
  it.each(FAIRS.map((f, k) => [k + 1, f.title, f] as const))('C%i %s: 40 ván đúng kịch bản', (level, _, f) => {
    for (let seed = 1; seed <= 40; seed++) {
      const g = makeFair(level, seed * 991), sku = g.list.map((l) => PRODUCT.get(l.sku)!), t = tierOf(level)
      for (const m of f.must ?? []) { const [family, k] = m.split(':'); expect(sku.some((p) => p.family === family && (k === undefined || p.step === +k))).toBe(true) }
      if (f.bulk) expect(g.list.every((l) => l.qty >= 2)).toBe(true)
      if (f.size === 'nho') expect(sku.filter((p) => p.step === 0).length).toBeGreaterThanOrEqual(t.lines - 1)
      if (f.size === 'lon') expect(sku.filter((p) => p.step === 2).length).toBeGreaterThanOrEqual(t.lines - 1)
      if (f.same) expect(sku.some((p) => Object.values(g.shelves).flat().some((x) => { const q = PRODUCT.get(x)!; return q.price === p.price && q.family !== p.family }))).toBe(true)
    }
  })
})
