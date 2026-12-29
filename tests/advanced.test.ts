import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { CHAPTERS, chapterOf } from '../src/data/chapters'
import { COSMETIC } from '../src/data/cosmetics'
import { STAGES } from '../src/data/stages'
import { dice, layout, meets, clues, type Link } from '../src/engine/design'
import { feastCode, feastOf, FEAST_ALL, prizeLine } from '../src/engine/feast'
import { lines, slips, tierNotes, winNotes } from '../src/engine/notes'
import { studioPlan } from '../src/engine/plan'
import { newSave, parseSave } from '../src/engine/save'
import { about, blank, grade, LAST, nameOf, OLD, puzzle, readStudio, type Board } from '../src/engine/studio'
import { studioSheet } from '../src/ui/Pinned'
import { levelsFor } from '../shared/protocol'

const NEW = Array.from({ length: 120 }, (_, i) => 111 + i)
function solved(n: number): Board {
  const g = puzzle(n), board = [...g.start], used = new Set(board.filter((x) => x !== null))
  g.target.forEach((m, i) => { if (board[i] === null) { const item = g.bag.findIndex((x, k) => x === m && !used.has(k)); used.add(item); board[i] = item } })
  return board
}
/** Đổi tên màu, loại, nắp, bộ theo thứ tự xuất hiện: hai bố cục chỉ khác màu nền hay khác món thì ra cùng một chuỗi. */
function bare(n: number) {
  const seen = new Map<string, string>(), name = (kind: string, v: string) => { const k = kind + v; if (!seen.has(k)) seen.set(k, `${kind}${[...seen.keys()].filter((x) => x.startsWith(kind)).length}`); return seen.get(k)! }
  const word = (w: string) => w.split('+').map((p) => (/^[hdtkxn]$/.test(p) ? name('màu', p) : /^[SPMNODEAK]$/.test(p) ? name('loại', p) : p[0] === '^' ? name('nắp', p) : p[0] === '@' ? name('bộ', p) : p)).sort().join('+')
  return JSON.stringify(STAGES[n - 1].bays.map((b) => [b.rows.map((r) => r.split(' ').map((w) => w.replace(/[^[\]!|,:]+/g, word)).join(' ')), b.same, b.also, b.shade]))
}
const pools = (n: number) => [...new Set(puzzle(n).cells!.flatMap((c) => c.links))].filter((l): l is Extract<Link, { t: 'pool' }> => l.t === 'pool')

describe('110 đề đang có', () => {
  it('không đổi một món nào trong lời giải, giỏ và món bày sẵn', () => {
    const now = Array.from({ length: 110 }, (_, i) => { const g = puzzle(i + 1); return createHash('sha1').update(JSON.stringify([g.target, g.bag, g.start])).digest('hex').slice(0, 8) })
    expect(now).toEqual(JSON.parse(readFileSync('tests/de-cu.json', 'utf8')))
  })
  it('mã đề cũ chỉ có nghĩa tới 1110; bản nháp 1111 trở lên bị bỏ, không đọc nhầm thành màn mới', () => {
    const old = puzzle(OLD + 6).target.map((_, i) => (i ? null : 5)) as Board
    const s = readStudio({ drafts: { [OLD + 6]: old, [OLD + 111]: [1, 2], [OLD + 230]: [1], 111: solved(111) } })
    expect(Object.keys(s.drafts).map(Number)).toEqual([111, OLD + 6])
    // Bản lưu từ trước khi có đề hiện hành không thể có màn 111, nên chỉ 1–110 bị chuyển sang mã cũ.
    expect(Object.keys(readStudio({ drafts: { 6: old, 111: solved(111) } }, true).drafts).map(Number)).toEqual([111, OLD + 6])
  })
})
describe('danh mục chương', () => {
  it('23 chương liền nhau phủ đủ 1–230, 12 chương mới có tủ và nền riêng', () => {
    expect(LAST).toBe(230); expect(STAGES).toHaveLength(230); expect(CHAPTERS.flatMap((c) => Array.from({ length: c.to - c.from + 1 }, (_, k) => c.from + k))).toEqual(Array.from({ length: 230 }, (_, i) => i + 1))
    expect([110, 111, 120, 121, 220, 221, 230].map(nameOf)).toEqual(['Tủ lớn', 'Tiệm Nơ Đôi', 'Tiệm Nơ Đôi', 'Hồ Gương', 'Nhà Kính XL', 'Dạ Hội XXL', 'Dạ Hội XXL'])
    expect(new Set(CHAPTERS.map((c) => c.look)).size).toBe(23); expect(new Set(CHAPTERS.map((c) => studioPlan(c.from, 0).accent)).size).toBe(23)
  })
  it('độ khó theo số món phải đặt, bàn đầu chương nhỏ nhất chương hoặc gần vậy', () => {
    const RANGE = { kho: [8, 36], ratkho: [18, 60], chuyengia: [30, 96] } as Record<string, number[]>
    for (const n of NEW) {
      const a = about(n), put = a.cells - a.given, [low, high] = RANGE[chapterOf(n).tier]
      expect(a.bays).toBeLessThanOrEqual(6); expect(a.cells).toBeLessThanOrEqual(144)
      if (n === 229 || n === 230) { expect(a.cells).toBe(144); continue }
      expect(put, `màn ${n}`).toBeLessThanOrEqual(high)
      if (n % 10 !== 1) expect(put, `màn ${n}`).toBeGreaterThanOrEqual(low)
      else expect(put).toBeLessThanOrEqual(Math.min(...Array.from({ length: 9 }, (_, k) => about(n + 1 + k)).map((x) => x.cells - x.given)) + 2)
    }
  })
  it('không màn nào trùng bố cục khi bỏ qua tên màu, loại và nắp', () => {
    const had = new Map<string, number>()
    for (let n = 1; n <= 230; n++) { const k = bare(n); if (n > 110) expect(had.get(k), `màn ${n} trùng màn ${had.get(k)}`).toBeUndefined(); had.set(k, n) }
  })
  it('lọc theo cỡ phòng: không màn nào nhiều khoang hơn phòng', () => {
    for (const [size, bays] of [[1, 1], [2, 2], [3, 3], [4, 4], [5, 6]]) { const l = levelsFor(size); expect(l.every((n) => puzzle(n).lines.length <= bays)).toBe(true); expect(l.includes(111)).toBe(true); expect(l.includes(230)).toBe(size === 5); expect(l.includes(220)).toBe(size >= 4) }
  })
})
describe('cú pháp mới', () => {
  const d = (rows: string[], more = {}) => layout({ title: '', role: 'mo', bays: [{ rule: '', note: '', rows, ...more }] })
  it('tầng soi, chép chỉ được trỏ tới tầng đã có, và phải đủ dấu hiệu cho từng ô', () => {
    expect(() => d(['= 1 tone', 'h k'])).toThrow('chưa có'); expect(() => d(['h k', '= 0 tone : ?'])).toThrow('dấu hiệu')
    expect(d(['h k', '< 0 tone : ? ^no']).cells[3].clues).toEqual([{ on: 'topper', is: 'no' }])
  })
  it('chữ thường chỉ chung trong khoang, chữ hoa chung cả tủ', () => {
    const l = layout({ title: '', role: 'mo', bays: [{ rule: '', note: '', rows: ['[a: S] [Q: N]'] }, { rule: '', note: '', rows: ['[a: P] [Q: O]'] }] })
    expect(l.links.map((k) => k.cells)).toEqual([[0], [2], [1, 3]])
  })
})
describe.each(NEW.map((n) => [n, STAGES[n - 1].title] as const))('S%i %s', (n) => {
  const g = puzzle(n), full = solved(n), rows = g.lines.flatMap((l, b) => l.map((_, r) => [b, r] as const))
  it('ghi chú đủ mục tiêu, bắt đầu, ví dụ, từng tầng và khi nào thắng', () => {
    for (const t of [g.guide!.goal, g.guide!.start, g.guide!.example]) { expect(t.length).toBeGreaterThan(20); expect(t.length).toBeLessThan(175) }
    for (const p of g.parts) expect(p.note.length).toBeGreaterThan(8)
    const win = winNotes(g).join(' '), given = g.start.filter((x) => x !== null).length
    expect(win).toContain(`Đặt đủ ${g.target.length - given} món`); expect(win.includes('món dư')).toBe(g.extra > 0); expect(win.includes('đã bày sẵn')).toBe(given > 0)
    const all = g.cells!
    for (const [b, r] of rows) {
      const say = tierNotes(g, b, r).join(' '), mine = all.filter((c) => c.bay === b && c.row === r), links = new Set(mine.flatMap((c) => c.links))
      for (const l of links) {
        if (l.t === 'up') expect(say).toContain('thấp đến cao'); if (l.t === 'down') expect(say).toContain('cao đến thấp')
        if (l.t === 'apart') expect(say).toMatch(/đứng cạnh nhau phải khác/); if (l.t === 'diff') expect(say).toMatch(/với tất cả các món còn lại/)
        if (l.t === 'same' && l.like && mine.includes(all[l.cells[1]])) { expect(say).toContain(`${l.like.flip ? 'Soi gương' : 'Bắt chước'}`); expect(say).toContain(`tầng ${l.like.row + 1}`) }
        if (l.t === 'same' && l.tag) expect(say).toContain('cùng chữ cái')
        if (l.t === 'pool') for (const x of lines(l.need)) expect(say).toContain(`${x.n} ${x.name}`)
      }
      // Ô bóng: lời ghi chú không được đọc tên món trong lời giải.
      if (mine.some((c) => c.exact && c.shade)) for (const c of mine) expect(say).not.toContain(COSMETIC.get(g.target[all.indexOf(c)])!.name)
    }
    if (g.cells!.some((c) => c.exact && c.shade)) for (const [i, c] of all.entries()) if (c.exact && c.shade && !c.given) { const name = COSMETIC.get(g.target[i])!.name; expect(`${g.guide!.goal} ${g.guide!.start} ${g.guide!.example}`).not.toContain(name); expect(studioSheet(n).faces[i].text).not.toContain(name) }
  })
  it('mặt mẫu, số nhóm, chiều soi và tổng phiếu khớp luật chấm', () => {
    const { faces } = studioSheet(n), all = g.cells!, names = slips(all)
    all.forEach((c, i) => {
      const like = c.links.find((l) => l.t === 'same' && l.like && l.cells[1] === i)
      if (like?.t === 'same') {
        const from = all[like.cells[0]], width = all.filter((x) => x.bay === c.bay && x.row === c.row).length
        expect(from.col).toBe(like.like!.flip ? width - 1 - c.col : c.col)
        expect(faces[i]).toMatchObject({ look: 'soi', sign: `${from.col + 1}`, also: like.like!.flip ? '⇄' : '⇅' }); expect(like.cells[0]).toBeLessThan(i)
      }
      if (c.given) expect(faces[i]).toMatchObject({ look: 'that', model: g.target[i] })
    })
    for (const p of pools(n)) {
      expect(p.need).toHaveLength(p.cells.length)
      const open = p.cells.filter((i) => !all[i].given), shown = open.map((i) => faces[i])
      expect(shown.every((f) => f.look === 'vung' && f.slip === names.get(p))).toBe(true)
      expect(shown.reduce((a, f) => a + f.span!, 0)).toBe(open.length)
      expect(shown[0].need!.reduce((a, x) => a + x.n, 0)).toBe(p.cells.length)
    }
  })
  it('hoán đổi hợp lệ được nhận, hoán đổi làm hỏng luật bị từ chối', () => {
    const all = g.cells!, rand = dice(n)
    // Đổi chỗ hai món cùng phiếu, kể cả khác tầng hay khác khoang: chỉ hỏng khi còn luật khác hoặc có tầng soi theo.
    for (const p of pools(n)) { const l = p.cells.filter((i) => !all[i].given && all[i].links.length === 1); if (l.length > 1) { const a = l[0], b = l.at(-1)!, t = [...full]; [t[a], t[b]] = [t[b], t[a]]; expect(grade(n, t).ok, `phiếu ở ô ${a}, ${b}`).toBe(true) } }
    let wrong = 0
    for (let k = 0; k < 600 && !wrong; k++) { const a = rand(full.length), b = rand(full.length), t = [...full]; [t[a], t[b]] = [t[b], t[a]]; if (!grade(n, t).ok) wrong++ }
    expect(wrong).toBe(1)
  })
  if (puzzle(n).extra) it('món dư không cản hoàn thành; món gây nhầm không hợp ô nào', () => {
    expect(grade(n, full).ok).toBe(true); expect(g.bag.length - full.filter((x) => x !== null).length).toBe(g.extra)
    const rest = g.bag.filter((_, i) => !full.includes(i))
    for (const t of STAGES[n - 1].tempt ?? []) { const m = rest.find((id) => meets(COSMETIC.get(id)!, clues(t))); expect(m, t).toBeDefined(); const item = g.bag.indexOf(m!); expect(g.cells!.every((c, i) => { if (c.given || (!c.clues.length && !c.exact)) return true; const b = [...full]; b[i] = item; return !grade(n, b).ok })).toBe(true) }
  })
})
describe('luật thật của các màn đại diện', () => {
  const put = (n: number, f: (b: Board) => void) => { const b = solved(n); f(b); return grade(n, b) }
  it('126: tầng 1 khoang Tim soi từ ngoài vào, chỉ cần màu', () => {
    const g = puzzle(126), tone = (i: number) => COSMETIC.get(g.target[i])!.tone
    expect([8, 9, 10, 11].map(tone)).toEqual([3, 2, 1, 0].map(tone)); expect(put(126, (b) => { [b[8], b[11]] = [b[11], b[8]] }).ok).toBe(false)
  })
  it('152: phiếu đếm tổng hai tầng, đổi món giữa tầng 1 và 2 vẫn đúng, lấy thừa một loại thì sai', () => {
    expect(put(152, (b) => { [b[0], b[11]] = [b[11], b[0]] }).ok).toBe(true)
    const g = puzzle(152), kind = (i: number) => COSMETIC.get(g.target[i])!.kind, a = [...Array(12).keys()].find((i) => kind(i) === 'son')!, c = [12, 13, 14, 15, 16, 17].find((i) => kind(i) !== 'son')!
    expect(put(152, (b) => { [b[a], b[c]] = [b[c], b[a]] }).ok).toBe(false)
  })
  it('157: món bày sẵn được tính vào phiếu', () => { const p = pools(157)[0], g = puzzle(157); expect(p.cells.filter((i) => g.cells![i].given)).toHaveLength(4); expect(tierNotes(g, 0, 0).join(' ')).toContain('Món bày sẵn đã được tính vào phiếu') })
  it('138: hai món cùng cỡ đứng cạnh nhau được nếu khác màu', () => { expect(tierNotes(puzzle(138), 0, 0)[0]).toBe('Xếp từ trái sang phải, thấp đến cao. Hai món cùng cỡ có thể đứng cạnh nhau, miễn khác màu.') })
  it('161: đặt 8 trong 12 là thắng', () => { expect(solved(161).filter((x) => x !== null)).toHaveLength(8); expect(puzzle(161).bag).toHaveLength(12); expect(grade(161, blank(161, 1)).ok).toBe(false) })
  it('230: sáu chặng có tên, chốt từng chặng', () => {
    const g = puzzle(230), b = solved(230).map((x, i) => (i < 24 ? x : g.start[i]))
    expect(new Set(g.parts.map((p) => p.name)).size).toBe(6); expect(grade(230, b).parts).toEqual([0]); expect(puzzle(220).parts.every((p) => p.name)).toBe(true)
  })
})
describe('phần thưởng', () => {
  const run = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, k) => from + k)
  it('mã Studio mới không đụng mã đi chợ; mã cũ giữ nguyên', () => {
    expect(run(1, 110).map((n) => feastCode('s', n))).toEqual(run(101, 210)); expect(run(1, 30).map((n) => feastCode('c', n))).toEqual(run(301, 330))
    expect(feastOf({ done: [], fairs: [], studio: { stars: run(201, 229) } })).toEqual([410, 411])
  })
  it('đủ mười màn mới có kỷ vật, đúng một lần dù chơi lại hay tải lại', () => {
    const at = (stars: number[]) => feastOf({ done: [], fairs: [], studio: { stars } })
    expect(at(run(111, 119))).toEqual([]); expect(at(run(111, 120))).toEqual([401]); expect(at([...run(111, 120), 111, 120])).toEqual([401])
    const s = parseSave(JSON.parse(JSON.stringify({ ...newSave(), done: [1], fairs: [1], studio: { ...newSave().studio, stars: [1, ...run(111, 120)] } })))
    expect(feastOf(s)).toEqual([1, 101, 301, 401]); expect(feastOf(parseSave(JSON.parse(JSON.stringify(s))))).toEqual([1, 101, 301, 401])
    expect(FEAST_ALL).toBe(172)
    expect(prizeLine(6, [])).toContain('lá cờ hoa'); expect(prizeLine(113, [111, 112])).toContain('3/10'); expect(prizeLine(120, run(111, 119))).toContain('chiếc nơ đôi')
  })
})
