import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as RPE } from 'react'
import { COSMETICS, COSMETIC, KIND_NAMES, THEME_NAMES, TONES, type Tone, type Topper } from '../data/cosmetics'
import type { Level } from '../data/levels'
import { compartmentLabel } from '../engine/rules'
import { clueName, TRAIT_NAMES, type Clue, type Size, type Spec } from '../engine/design'
import { LETTERS, lines, scope, slips } from '../engine/notes'
import { BAY_NAMES, puzzle } from '../engine/studio'
import { Thumb, type SampleView } from './Stage'

/** Mặt của một ô trong mẫu: chỉ nói điều luật của màn đòi hỏi. */
export interface Face {
  look: 'that' | 'bong' | 'mau' | 'loai' | 'bo' | 'loai-mau' | 'vung' | 'chu' | 'soi' | 'chon'
  model?: string; tone?: Tone; sign?: string
  /** Dấu hiệu thứ hai, ghi nhỏ ở góc. */
  also?: string
  text: string
  /** Lời ngắn in dưới ô, khi lời đầy đủ quá dài. */
  brief?: string
  /** Danh sách cần có, để vẽ thành hình. */
  need?: { n: number; name: string; clues: Clue[] }[]
  /** Danh sách này đã ghi ở tầng trên. */
  again?: boolean
  /** Tên phiếu P1, P2… khi phiếu trải qua nhiều tầng. */
  slip?: string
  /** Dấu hiệu riêng của ô, đứng cạnh chữ cái hoặc số soi gương. */
  plus?: Clue[]
  /** Số ô liền nhau cùng một ngăn. */
  span?: number
  /** Phần còn lại của tờ phiếu bị món bày sẵn chia đôi trên cùng một tầng. */
  rest?: boolean
}
export interface Sheet {
  rule: string; note: string; faces: Face[]
  /** Luật riêng của từng khoang, và lời nhắc của từng tầng theo thứ tự khoang rồi tầng. */
  parts?: { rule: string; note: string }[]; hints?: string[][]
}

/** Mỗi màu có một ký hiệu riêng, để không cần phân biệt màu vẫn chơi được. */
export const TONE_SIGN: Record<Tone, string> = { hong: '♥', do: '●', tim: '★', kem: '◆', xanh: '▲', nau: '■' }
const THEME_SIGN = { dau: '🍓', banh: '🐰' }
const TOPPER_SIGN: Record<Topper, string> = { tho: '🐇', no: '🎀', tim: '💗', tron: '🔮', la: '🍃', banh: '🧁', sao: '⭐', mu: '👑' }
const SIZE_SIGN: Record<Size, string> = { thap: '▂', vua: '▅', cao: '█' }
const signOf = (c: Clue) => c.on === 'tone' ? TONE_SIGN[c.is as Tone] : c.on === 'topper' ? TOPPER_SIGN[c.is as Topper] : c.on === 'theme' ? THEME_SIGN[c.is as 'dau'] : c.on === 'co' ? SIZE_SIGN[c.is as Size] : ''
const cap = (t: string) => t[0].toUpperCase() + t.slice(1)
/** Mặt của một ô theo luật, không bao giờ để lộ món cụ thể trong lời giải mẫu. */
function faceOf(s: Spec, target: string, mark?: boolean): Face {
  if (s.given) return { look: 'that', model: target, text: `${COSMETIC.get(target)!.name}, đã bày sẵn` }
  if (s.exact) return s.shade ? { look: 'bong', model: target, text: 'Đoán theo bóng' } : { look: 'that', model: target, text: COSMETIC.get(target)!.name }
  const kind = s.clues.find((c) => c.on === 'kind'), tone = s.clues.find((c) => c.on === 'tone'), rest = s.clues.filter((c) => c !== kind && c !== tone), text = s.clues.map(clueName).join(' · '), hue = tone?.is as Tone | undefined
  const tags = s.links.filter((l) => l.t === 'same' && l.tag) as { on: 'tone'; tag: string }[]
  if (tags.length && s.clues.length) return { look: 'chu', sign: LETTERS[+tags[0].tag - 1], plus: s.clues, text: `Cùng ${tags.map((l) => TRAIT_NAMES[l.on]).join(' và ')} ${LETTERS[+tags[0].tag - 1]} · ${text}`, brief: text }
  // Mẫu bằng ký hiệu: không tô màu, chỉ ghi dấu. Chạm vào ô vẫn đọc được tên màu.
  if (mark && tone && !rest.length) return { look: kind ? 'loai-mau' : 'bo', model: kind && COSMETICS.find((c) => c.kind === kind.is)!.id, sign: TONE_SIGN[hue!], also: kind ? TONE_SIGN[hue!] : undefined, text, brief: kind ? `${TONE_SIGN[hue!]} ${clueName(kind)}` : 'Màu' }
  if (mark && tone) return { look: 'bo', sign: TONE_SIGN[hue!], also: rest.map(signOf).join(''), text, brief: rest.map(clueName).join(' ') }
  // Hình của một loại luôn là món đầu danh mục, không phải món trong lời giải.
  if (kind) return { look: s.clues.length > 1 ? 'loai-mau' : 'loai', model: COSMETICS.find((c) => c.kind === kind.is)!.id, tone: hue, also: [...rest, ...(tone ? [tone] : [])].map(signOf).join(''), text }
  if (rest.length) return { look: 'bo', sign: signOf(rest[0]), tone: hue, also: [...rest.slice(1), ...(tone ? [tone] : [])].map(signOf).join(''), text }
  if (tone) return { look: 'mau', tone: hue, text }
  const pair = s.links.find((l) => l.t === 'same' && l.tag), row = s.links[0]
  if (pair?.t === 'same') return { look: 'chu', sign: LETTERS[+pair.tag! - 1], text: `Cùng ${tags.map((l) => TRAIT_NAMES[l.on]).join(' và ')} ${LETTERS[+pair.tag! - 1]}`, brief: cap(tags.map((l) => TRAIT_NAMES[l.on]).join(', ')) }
  if (!row) return { look: 'chon', sign: '?', text: 'Tự chọn' }
  if (row.t === 'up' || row.t === 'down') { const k = row.cells.length, i = s.col / Math.max(1, k - 1), up = row.t === 'up' ? i : 1 - i, [low, high] = k > 4 ? ['Thấp', 'Cao'] : ['Thấp nhất', 'Cao nhất']; return { look: 'chon', sign: up < 0.34 ? '▂' : up < 0.67 ? '▅' : '█', brief: s.col === 0 ? (row.t === 'up' ? low : high) : s.col === k - 1 ? (row.t === 'up' ? high : low) : '→', text: row.t === 'up' ? 'Không thấp hơn món bên trái' : 'Không cao hơn món bên trái' } }
  return { look: 'chon', sign: row.t === 'same' ? '=' : '≠', brief: row.t === 'same' ? `Cùng ${TRAIT_NAMES[row.on]}` : `Khác ${TRAIT_NAMES[(row as { on: 'tone' }).on]}`, text: row.t === 'same' ? `Cả tầng cùng ${TRAIT_NAMES[row.on]}` : row.t === 'diff' ? `Khác ${TRAIT_NAMES[row.on]} cả tầng` : `Khác ${TRAIT_NAMES[(row as { on: 'tone' }).on]} ô bên cạnh` }
}
export function studioSheet(level: number): Sheet {
  const g = puzzle(level)
  if (!g.cells) return { rule: g.rule, note: g.parts[0].note, faces: g.target.map((id): Face => {
    const m = COSMETIC.get(id)!
    if (g.rule === 'Theo màu') return { look: 'mau', tone: m.tone, text: TONES[m.tone].name }
    if (g.rule === 'Theo loại') return { look: 'loai', model: id, text: KIND_NAMES[m.kind] }
    if (g.rule === 'Theo bộ') return { look: 'bo', sign: THEME_SIGN[m.theme], text: THEME_NAMES[m.theme] }
    if (g.rule === 'Loại và màu') return { look: 'loai-mau', model: id, tone: m.tone, also: TONE_SIGN[m.tone], text: `${KIND_NAMES[m.kind]} · ${TONES[m.tone].name}` }
    return { look: 'that', model: id, text: m.name }
  }) }
  const cells = g.cells, names = slips(cells), faces = cells.map((s, i) => faceOf(s, g.target[i], g.parts[s.bay].mark)), heard = g.lines.map((l) => l.map(() => new Set<string>()))
  cells.forEach((s, i) => {
    const said: string[] = []
    for (const l of s.links) {
      if (l.t === 'pool') {
        const slip = names.get(l)
        if (slip) said.push(`Phiếu ${slip} chung ${scope(l, cells)}`)
        if (s.given) continue
        // Các ô liền nhau của cùng một danh sách gộp thành một nhãn. Món bày sẵn giữ hình thật và ngắt nhãn.
        const next = (j: number) => cells[j] && !cells[j].given && cells[j].row === s.row && cells[j].bay === s.bay && cells[j].links.includes(l)
        let span = 0
        if (!next(i - 1)) for (span = 1; next(i + span); span++);
        const need = lines(l.need), head = l.cells.find((c) => !cells[c].given)
        faces[i] = { look: 'vung', need, slip, again: head !== i && span > 0 && !(cells[head!].row === s.row && cells[head!].bay === s.bay), rest: head !== i && span > 0 && cells[head!].row === s.row && cells[head!].bay === s.bay, text: `${slip ? `Phiếu ${slip}: ` : ''}${need.map((x) => `${x.n} ${x.name}`).join(' · ')}`, span }
      } else if (l.t === 'same' && l.like && l.cells[1] === i) {
        const from = cells[l.cells[0]], there = from.bay === s.bay ? '' : `, khoang ${BAY_NAMES[from.bay]}`
        const own = s.clues.map(clueName).join(' · ')
        faces[i] = { look: 'soi', sign: `${from.col + 1}`, also: l.like.flip ? '⇄' : '⇅', plus: s.clues.length ? s.clues : undefined, brief: cap(TRAIT_NAMES[l.on]) + (own && ` + ${own}`), text: `Cùng ${TRAIT_NAMES[l.on]} với chỗ ${from.col + 1} tầng ${from.row + 1}${there}${own && ` · ${own}`}` }
        said.push(`${l.like.flip ? 'Soi gương' : 'Giống'} tầng ${from.row + 1}${there} theo ${TRAIT_NAMES[l.on]}`)
      } else if (l.t === 'up') said.push('Thấp tới cao')
      else if (l.t === 'down') said.push('Cao xuống thấp')
      else if (l.t === 'same' && l.whole) said.push(`Cùng một ${TRAIT_NAMES[l.on]}`)
      else if (l.t === 'diff') said.push(`Không trùng ${TRAIT_NAMES[l.on]}`)
      else if (l.t === 'apart') said.push(`Cạnh nhau khác ${TRAIT_NAMES[l.on]}`)
    }
    for (const t of said) heard[s.bay][s.row].add(t)
  })
  return { rule: g.rule, note: g.parts[0].note, faces, parts: g.parts, hints: heard.map((l) => l.map((t) => [...t].join('. '))) }
}
export function levelSheet(level: Level): Sheet {
  if (level.rule === 'exact') {
    const shade = level.guide === 'outline'
    // Bóng thì không kèm tên, kẻo đọc tên là biết ngay món.
    return { rule: shade ? 'Ảnh bóng' : 'Đúng mẫu', note: level.note, faces: level.solution.flat().map((id) => (shade ? { look: 'bong', model: id, text: 'Đoán theo bóng' } : { look: 'that', model: id, text: COSMETIC.get(id)!.name })) }
  }
  return { rule: 'Theo ngăn', note: level.note, faces: level.solution.flatMap((r, row) => {
    const names = r.map((_, col) => compartmentLabel(level, { id: '', row, col }))
    return names.map((text, i): Face => ({ look: 'vung', text, span: names[i - 1] === text ? 0 : (names.slice(i).findIndex((t) => t !== text) + 1 || names.length - i + 1) - 1 }))
  }) }
}

const KEY = 'bbisummer-mau'
interface Taste { shut: boolean; big: boolean; right: boolean }
const taste = (): Taste => { try { return { shut: false, big: false, right: false, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return { shut: false, big: false, right: false } } }
/** Ghi nhớ theo thiết bị cách người chơi bày bảng ghim. */
export function useTaste() {
  const [t, set] = useState(taste)
  return [t, (p: Partial<Taste>) => { const n = { ...taste(), ...p }; set(n); try { localStorage.setItem(KEY, JSON.stringify(n)) } catch { /* Lần sau về mặc định cũng không sao. */ } }] as const
}
const WIDE = '(min-width: 560px) and (min-aspect-ratio: 1/1)'
export const useWide = () => useSyncExternalStore((f) => { const m = matchMedia(WIDE); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, () => matchMedia(WIDE).matches)

const hueOf = (l: Clue[]) => { const t = l.find((c) => c.on === 'tone'); return t && { background: TONES[t.is as Tone].hex } }
export const Cell = ({ f, onClick, on, tiny, still, whole }: { whole?: boolean; f: Face; onClick?: () => void; on?: boolean; tiny?: boolean; /** Chỉ để xem, không bấm được. */ still?: boolean }) => {
  const inner = f.look === 'vung' ? <span className="cond" data-thin={(f.span! < 3 && ((f.need?.length ?? 0) > 2 || f.need?.some((x) => x.clues.length > 1))) || undefined}>{f.slip && <b className="slip">{f.slip}</b>}{f.rest ? <b>← chung</b> : f.again && whole ? <b>{f.slip ? '↑ như trên' : '↑ Chung phiếu trên'}</b> : f.need ? f.need.map((x) => <b key={x.name}>{x.n}{x.clues.map((c) => { const kind = c.on === 'kind' && COSMETICS.find((m) => m.kind === c.is); return kind ? <u key={c.on}><Thumb model={kind.id} size={0.4} /></u> : <i key={c.on} style={c.on === 'tone' ? { background: TONES[c.is as Tone].hex } : undefined}>{signOf(c)}</i> })}{!tiny && <span>{x.name}</span>}</b>) : f.text.split(' · ').map((t) => <b key={t}>{t}</b>)}{!tiny && <small>{f.span} chỗ</small>}</span>
    : <><span className="pic" style={f.tone && f.look !== 'loai' ? { background: TONES[f.tone].hex } : undefined}>{f.model ? <Thumb model={f.model} size={0.5} /> : <i>{f.sign ?? TONE_SIGN[f.tone!]}</i>}{f.also && !tiny && <em>{f.also}</em>}{f.plus && <s aria-hidden="true" style={hueOf(f.plus)}>{f.plus.map((c) => { const kind = c.on === 'kind' && COSMETICS.find((m) => m.kind === c.is); return kind ? <Thumb key={c.on} model={kind.id} size={0.28} /> : signOf(c) })}</s>}</span>{!tiny && f.look !== 'that' && f.look !== 'bong' && <small>{f.brief ?? f.text}</small>}</>
  const style = f.look === 'vung' ? { gridColumn: `span ${f.span}` } : undefined
  return tiny || still ? <span className="face" data-look={f.look} style={style}>{inner}</span> : <button className="face" data-look={f.look} style={style} aria-label={f.look === 'vung' ? `Ngăn ${f.text}, ${f.span} chỗ` : f.text} aria-expanded={on} onClick={onClick}>{inner}</button>
}

/** Mẫu ghim cạnh tủ. Chỉ để nhìn: không đánh dấu ô trên tủ, không đổi theo món đang cầm và không chấm đúng sai. */
export function Pinned({ sheet, v, id, onBig, ok }: { sheet: Sheet; v: SampleView; /** Đổi màn thì bỏ ghim tầng. */ id: string; onBig: () => void; /** Khoang đã kiểm tra đúng trọn vẹn. */ ok?: number[] }) {
  const wide = useWide(), [t, set] = useTaste(), [lock, pin] = useState<number | null>(null), [peek, show] = useState<number | null>(null), hop = useRef(false)
  const b = v.bays[v.bay], tiers = b.lines.length, tier = Math.min(tiers - 1, lock ?? v.tier), whole = wide || t.big, many = v.bays.length > 1
  useEffect(() => { pin(null); show(null) }, [id, v.bay])
  useEffect(() => { show(null) }, [tier, whole, t.shut])
  useEffect(() => { if (peek === null) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') show(null) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [peek])
  /** Ghim một tầng, và đưa tầng đó vào khung nếu tủ đang bị cắt. */
  const see = (k: number) => { pin(k); v.see(k) }
  const part = sheet.parts?.[v.bay] ?? sheet, hint = sheet.hints?.[v.bay] ?? [], fine = many && ok?.includes(v.bay)
  const start = (bay: typeof b, k: number) => bay.from + bay.lines.slice(0, k).reduce((a, n) => a + n, 0)
  const row = (bay: typeof b, k: number, tiny = false) => (
    <div className="line" key={k} style={{ gridTemplateColumns: `repeat(${bay.lines[k]}, minmax(0, 1fr))` }}>
      {sheet.faces.slice(start(bay, k), start(bay, k) + bay.lines[k]).map((f, c) => { const i = start(bay, k) + c; return f.span === 0 ? null : <Cell key={i} f={f} tiny={tiny} whole={whole} on={peek === i} onClick={() => { if (hop.current) { hop.current = false; return } show(peek === i ? null : i) }} /> })}
    </div>
  )
  /** Vuốt ngang trên dải để đổi tầng. Cử chỉ dừng ở đây, không lan sang tủ. */
  function swipe(e: RPE) {
    if (whole) return
    const x = e.clientX, y = e.clientY, n = e.pointerId; hop.current = false
    const end = (m: PointerEvent) => {
      if (m.pointerId !== n) return
      removeEventListener('pointerup', end); removeEventListener('pointercancel', end)
      const dx = m.clientX - x, dy = m.clientY - y
      if (m.type !== 'pointerup' || Math.max(Math.abs(dx), Math.abs(dy)) < 28) return
      hop.current = true; setTimeout(() => { hop.current = false }, 60)
      const to = tier + ((Math.abs(dx) > Math.abs(dy) ? dx : dy) < 0 ? 1 : -1)
      if (to >= 0 && to < tiers) see(to)
    }
    addEventListener('pointerup', end); addEventListener('pointercancel', end)
  }
  const where = `${many && !v.all ? ` · ${BAY_NAMES[v.bay]}` : ''}`, seen = peek === null ? null : sheet.faces[peek]
  if (t.shut) return <section className="pinned" data-shut aria-label="Mẫu"><button onClick={() => set({ shut: false })}>Mẫu{where}</button></section>
  const minis = v.all && many
  return (
    <section className="pinned" aria-label="Mẫu" data-whole={whole || minis || undefined} data-side={t.right ? 'phai' : 'trai'}>
      {whole || minis ? <>
        <header><b>Mẫu{where}<small>{minis ? sheet.rule : part.rule}{fine ? ' · đã xong ✓' : !v.all && many ? ` · đã đặt ${b.full}/${b.n}` : ''}</small></b>
          {wide ? <button aria-label={t.right ? 'Chuyển mẫu sang trái' : 'Chuyển mẫu sang phải'} title="Đổi bên" onClick={() => set({ right: !t.right })}>⇄</button> : !minis && <button aria-label="Chỉ hiện một tầng" onClick={() => set({ big: false })}>▴</button>}
          <button className={sheet.parts ? 'rulesButton' : undefined} aria-label={sheet.parts ? 'Xem luật từng tầng' : 'Xem ảnh lớn'} title="Xem luật và ảnh lớn" onClick={onBig}>{sheet.parts ? 'Luật' : '⤢'}</button>
          <button aria-label="Thu gọn mẫu" onClick={() => set({ shut: true })}>×</button></header>
        {minis ? <div className="minis">{v.bays.map((x, k) => <button key={k} aria-label={`Mẫu khoang ${BAY_NAMES[k]}, đã đặt ${x.full} trên ${x.n}`} onClick={() => v.go(k)}><span>{x.lines.map((_, r) => row(x, r, true))}</span><b>{BAY_NAMES[k]}{ok?.includes(k) && ' ✓'}</b></button>)}</div>
          : <div className="rows">{b.lines.map((_, k) => <div className="tierRow" key={k} data-on={(tiers > 1 && tier === k) || undefined}>{tiers > 1 && (wide ? <i aria-hidden="true">{k + 1}</i> : <button className="num" aria-label={`Ghim tầng ${k + 1}`} aria-pressed={lock === k} onClick={() => { see(k); set({ big: false }) }}>{k + 1}</button>)}<div className="tierBody">{row(b, k)}{hint[k] && <small className="hint">{hint[k]}</small>}</div></div>)}</div>}
        {wide && !minis && <p>{part.note}</p>}
      </> : <>
        {tiers > 1 && <button className="num" aria-label={`Đang xem tầng ${tier + 1} trên ${tiers}, bấm để ghim tầng kế tiếp`} aria-pressed={lock !== null} onClick={() => see((tier + 1) % tiers)}><small>Tầng</small>{tier + 1}/{tiers}</button>}
        <div className="one" onPointerDown={swipe}><small className="cap">Mẫu{where}{tiers > 1 && ` · Tầng ${tier + 1}`} · {hint[tier] || part.rule}{fine && ' ✓'}</small>{row(b, tier)}</div>
        {sheet.parts && <button className="rulesButton" aria-label="Xem luật từng tầng" onClick={onBig}>Luật</button>}
        <button aria-label="Xem trọn khoang mẫu" onClick={() => set({ big: true })}>▾</button>
      </>}
      {seen && <div className="peek" role="status"><Cell f={seen} tiny /><b>{seen.text}</b><button aria-label="Đóng phóng to" onClick={() => show(null)}>×</button></div>}
    </section>
  )
}
