import { clueName, TRAIT_NAMES, type Clue, type Link, type Spec, type Trait } from './design'
import { BAY_NAMES, puzzle, type Puzzle } from './studio'

/** Ghi chú viết thẳng từ luật chấm, dùng chung cho chơi một mình, chơi mạng và tài liệu, nên lời và cách chấm luôn khớp nhau. */
type Pool = Extract<Link, { t: 'pool' }>
type Same = Extract<Link, { t: 'same' }>
export const LETTERS = 'ABCDEFGHI'
const list = (a: (string | number)[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} và ${a.at(-1)}`)
const uniq = <T,>(a: T[]) => [...new Set(a)]
const low = (s: string) => s[0].toLowerCase() + s.slice(1)

/** Các dòng của phiếu, gộp món giống nhau. */
export const lines = (need: Clue[][]) => {
  const n = new Map<string, { n: number; name: string; clues: Clue[] }>()
  for (const c of need) { const name = c.map(clueName).join(' ') || 'Tùy chọn', x = n.get(name); if (x) x.n++; else n.set(name, { n: 1, name, clues: c }) }
  return [...n.values()]
}
/** Phiếu trải qua nhiều tầng hoặc nhiều khoang có tên P1, P2…, theo thứ tự gặp trên tủ. */
export function slips(cells: Spec[]): Map<Link, string> {
  const out = new Map<Link, string>()
  for (const c of cells) for (const l of c.links) if (l.t === 'pool' && !out.has(l) && l.cells.some((i) => cells[i].row !== cells[l.cells[0]].row || cells[i].bay !== cells[l.cells[0]].bay)) out.set(l, `P${out.size + 1}`)
  return out
}
/** Phiếu này phủ những đâu: “tầng 1 và 2” hoặc “tầng 1 của khoang Nơ và Tim”. */
export function scope(l: Pool, cells: Spec[]): string {
  const bays = uniq(l.cells.map((i) => cells[i].bay)), rows = uniq(l.cells.map((i) => cells[i].row + 1)).sort()
  return `tầng ${list(rows)}${bays.length > 1 ? ` của khoang ${list(bays.map((b) => BAY_NAMES[b]))}` : ''}`
}
const from = (l: Same, cells: Spec[], bay: number) => { const s = cells[l.cells[0]]; return `tầng ${s.row + 1}${s.bay === bay ? '' : ` của khoang ${BAY_NAMES[s.bay]}`}` }

/** Lời dặn cho một tầng, đủ mọi điều luật đang chấm ở tầng đó. */
export function tierNotes(g: Puzzle, bay: number, row: number): string[] {
  const all = g.cells
  if (!all) return []
  const cells = all.filter((c) => c.bay === bay && c.row === row), links = uniq(cells.flatMap((c) => c.links)), out: string[] = [], names = slips(all)
  const cols = (f: (c: Spec) => boolean) => cells.filter(f).map((c) => c.col + 1)
  const given = cols((c) => c.given)
  if (given.length) out.push(`Ô ${list(given)} đã bày sẵn, cứ để yên và dùng làm mốc.`)
  if (cells.some((c) => c.exact && !c.given)) out.push(cells.some((c) => c.shade) ? 'Tìm món có dáng giống bóng mẫu. Nhìn thân và nắp chai.' : 'So từng ô với ảnh mẫu, để ý cả thân và nắp.')

  const mirror = links.find((l): l is Same => l.t === 'same' && !!l.like && l.cells[1] !== undefined && cells.some((c) => all[l.cells[1]] === c))
  if (mirror) {
    const what = TRAIT_NAMES[mirror.on], where = from(mirror, all, bay)
    out.push(mirror.like!.flip
      ? `Soi gương theo ${what} với ${where}. So ô ngoài cùng bên trái với ô ngoài cùng bên phải ở tầng mẫu, rồi đi dần vào trong.`
      : `Bắt chước ${what} của ${where}. Ô 1 so với ô 1, ô 2 so với ô 2, tính từ trái sang phải.`)
  }
  const pools = links.filter((l): l is Pool => l.t === 'pool')
  const free = cells.filter((c) => !c.given && !c.exact && !pools.some((p) => c.links.includes(p))), told = free.filter((c) => c.clues.length)
  if (told.length) {
    const traits = (c: Spec) => c.clues.map((x) => TRAIT_NAMES[x.on]).join(' và '), kinds = uniq(told.map(traits)), names2 = uniq(told.map((c) => c.clues.map(clueName).join(' + ')))
    if (told.length === free.length && !mirror && names2.length === 1 && told.length > 1) out.push(told[0].clues.length > 1 ? `Món nào ở tầng này cũng phải đủ cả ${list(told[0].clues.map((x) => low(clueName(x))))}.` : `Cả tầng: ${told[0].clues.map(clueName)[0]}.`)
    else if (told.length === free.length && !mirror && kinds.length === 1) out.push(told[0].clues.length > 1 ? `Món đặt vào mỗi ô phải khớp cả ${traits(told[0])} ghi trên ô.` : `Mỗi ô đúng ${kinds[0]} ghi trên mẫu. Các đặc điểm khác tùy bạn.`)
    else for (const name of names2) { const at = told.filter((c) => c.clues.map(clueName).join(' + ') === name); out.push(`Ô ${list(at.map((c) => c.col + 1))}${mirror || at[0].links.some((l) => l.t === 'same' && l.tag) ? ' còn' : ''} cần ${at[0].clues.length > 1 ? `đủ cả ${list(at[0].clues.map((x) => low(clueName(x))))}` : low(name)}.`) }
  }
  const pairs = links.filter((l): l is Same => l.t === 'same' && !!l.tag)
  if (pairs.length) {
    const on = uniq(pairs.map((l) => l.on)), far = uniq(pairs.flatMap((l) => l.cells.filter((i) => all[i].row !== row).map((i) => all[i].row + 1))).sort()
    out.push(`Các ô có cùng chữ cái phải ${on.map((t) => `cùng ${TRAIT_NAMES[t]}`).join(' và ')}. ${on.length === 1 && on[0] === 'tone' ? 'Ví dụ, nếu một ô A là màu hồng, ô A còn lại cũng phải màu hồng.' : 'So các ô A với nhau trước, sau đó tới các ô B.'}`)
    if (far.length) out.push(`Chữ ở tầng này còn nối với tầng ${list(far)}.`)
  }
  for (const p of pools) {
    const mine = p.cells.filter((i) => all[i].bay === bay && all[i].row === row).map((i) => all[i].col + 1), wide = names.get(p), need = lines(p.need).map((x) => `${x.n} ${x.name}`).join(', ')
    const at = mine.length === cells.length ? '' : ` cho ô ${mine.length > 2 ? `${mine[0]} đến ${mine.at(-1)}` : list(mine)}`
    out.push(wide
      ? `Phiếu ${wide}${at}, chung ${scope(p, all)}: ${need}. Lấy đủ số món ghi trên phiếu, đếm tổng ở mọi nơi phiếu phủ.`
      : `Phiếu của riêng tầng này${at}: ${need}. Lấy đủ số món ghi trên phiếu. Các ô chung phiếu được đổi chỗ cho nhau.`)
    if (p.cells.some((i) => all[i].given)) out.push('Món bày sẵn đã được tính vào phiếu.')
  }
  const slope = links.find((l) => l.t === 'up' || l.t === 'down'), side = (t: Link['t']) => links.filter((l) => l.t === t).map((l) => TRAIT_NAMES[(l as { on: Trait }).on])
  const apart = side('apart'), diff = side('diff'), whole = links.filter((l): l is Same => l.t === 'same' && !!l.whole).map((l) => TRAIT_NAMES[l.on])
  if (slope) out.push(`Xếp từ trái sang phải, ${slope.t === 'up' ? 'thấp đến cao' : 'cao đến thấp'}. Hai món cùng cỡ có thể đứng cạnh nhau${apart.length ? `, miễn khác ${list(apart)}` : diff.length ? `, miễn không trùng ${list(diff)}` : ''}.`)
  if (whole.length) out.push(`Các món trong tầng phải cùng ${list(whole)}. ${given.length ? 'Nhìn món bày sẵn để biết.' : 'Bạn có thể tự chọn đặc điểm chung.'}`)
  if (diff.length) out.push(`Trong tầng, mỗi món phải khác ${list(diff)} với tất cả các món còn lại.`)
  if (apart.length) out.push(`Hai món đứng cạnh nhau phải khác ${list(apart)}. Những món cách nhau có thể trùng.`)
  return out.length ? out : ['Tầng này bày món nào cũng được.']
}
/** Khi nào thắng: cùng một cách nói cho mọi màn, chỉ khác theo món dư, món bày sẵn và số khoang. */
export function winNotes(g: Puzzle): string[] {
  const given = g.start.filter((x) => x !== null).length, all = g.cells
  return [
    `Đặt đủ ${g.target.length - given} món rồi bấm Kiểm tra.`,
    ...(given ? [`${given} món đã bày sẵn cũng được tính, bạn không phải đặt lại.`] : []),
    ...(g.extra ? [`Giỏ có ${g.extra} món dư. Bạn cứ để chúng lại trong giỏ.`] : []),
    ...(all?.some((c) => !c.exact) ? ['Món nào đúng luật cũng được nhận, không cần giống một đáp án có sẵn.'] : []),
    `Chưa đúng thì bạn sẽ thấy tổng số món đúng và số món sai hoặc thiếu${g.parts.length > 1 ? ', cùng tên những khoang đã xong' : ''}. Sửa rồi kiểm tra lại, bao nhiêu lần cũng được.`,
  ]
}
/** Bản ghi đủ của một màn, dùng để xuất tài liệu. */
export const sheetOf = (level: number) => { const g = puzzle(level); return g.lines.map((l, b) => l.map((_, r) => tierNotes(g, b, r))) }
