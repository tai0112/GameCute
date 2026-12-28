import { useEffect, useRef, useState, useSyncExternalStore, type PointerEvent as RPE } from 'react'
import { COSMETIC, KIND_NAMES, THEME_NAMES, TONES, type Tone } from '../data/cosmetics'
import type { Level } from '../data/levels'
import { compartmentLabel } from '../engine/rules'
import { BAY_NAMES, puzzle } from '../engine/studio'
import { Thumb, type SampleView } from './Stage'

/** Mặt của một ô trong mẫu: chỉ nói điều luật của màn đòi hỏi. */
export interface Face {
  look: 'that' | 'bong' | 'mau' | 'loai' | 'bo' | 'loai-mau' | 'vung'
  model?: string; tone?: Tone; sign?: string
  text: string
  /** Số ô liền nhau cùng một ngăn. */
  span?: number
}
export interface Sheet { rule: string; note: string; faces: Face[] }

/** Mỗi màu có một ký hiệu riêng, để không cần phân biệt màu vẫn chơi được. */
export const TONE_SIGN: Record<Tone, string> = { hong: '♥', do: '●', tim: '★', kem: '◆', xanh: '▲', nau: '■' }
const THEME_SIGN = { dau: '🍓', banh: '🐰' }
export function studioSheet(level: number, note: string): Sheet {
  const g = puzzle(level)
  return { rule: g.rule, note, faces: g.target.map((id): Face => {
    const m = COSMETIC.get(id)!
    if (g.rule === 'Theo màu') return { look: 'mau', tone: m.tone, text: TONES[m.tone].name }
    if (g.rule === 'Theo loại') return { look: 'loai', model: id, text: KIND_NAMES[m.kind] }
    if (g.rule === 'Theo bộ') return { look: 'bo', sign: THEME_SIGN[m.theme], text: THEME_NAMES[m.theme] }
    if (g.rule === 'Loại và màu') return { look: 'loai-mau', model: id, tone: m.tone, text: `${KIND_NAMES[m.kind]} · ${TONES[m.tone].name}` }
    return { look: 'that', model: id, text: m.name }
  }) }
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

const Cell = ({ f, onClick, on, tiny }: { f: Face; onClick?: () => void; on?: boolean; tiny?: boolean }) => {
  const inner = f.look === 'vung' ? <span className="cond">{f.text.split(' · ').map((t) => <b key={t}>{t}</b>)}{!tiny && <small>{f.span} chỗ</small>}</span>
    : <><span className="pic" style={f.tone && f.look !== 'loai' ? { background: TONES[f.tone].hex } : undefined}>{f.model ? <Thumb model={f.model} size={0.5} /> : <i>{f.sign ?? TONE_SIGN[f.tone!]}</i>}{f.look === 'loai-mau' && !tiny && <em>{TONE_SIGN[f.tone!]}</em>}</span>{!tiny && f.look !== 'that' && f.look !== 'bong' && <small>{f.text}</small>}</>
  const style = f.look === 'vung' ? { gridColumn: `span ${f.span}` } : undefined
  return tiny ? <span className="face" data-look={f.look} style={style}>{inner}</span> : <button className="face" data-look={f.look} style={style} aria-label={f.look === 'vung' ? `Ngăn ${f.text}, ${f.span} chỗ` : f.text} aria-expanded={on} onClick={onClick}>{inner}</button>
}

/** Mẫu ghim cạnh tủ. Chỉ để nhìn: không đánh dấu ô trên tủ, không đổi theo món đang cầm và không chấm đúng sai. */
export function Pinned({ sheet, v, id, onBig }: { sheet: Sheet; v: SampleView; /** Đổi màn thì bỏ ghim tầng. */ id: string; onBig: () => void }) {
  const wide = useWide(), [t, set] = useTaste(), [lock, pin] = useState<number | null>(null), [peek, show] = useState<number | null>(null), hop = useRef(false)
  const b = v.bays[v.bay], tiers = b.lines.length, tier = Math.min(tiers - 1, lock ?? v.tier), whole = wide || t.big, many = v.bays.length > 1
  useEffect(() => { pin(null); show(null) }, [id, v.bay])
  useEffect(() => { show(null) }, [tier, whole, t.shut])
  useEffect(() => { if (peek === null) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') show(null) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [peek])
  const start = (bay: typeof b, k: number) => bay.from + bay.lines.slice(0, k).reduce((a, n) => a + n, 0)
  const row = (bay: typeof b, k: number, tiny = false) => (
    <div className="line" key={k} style={{ gridTemplateColumns: `repeat(${bay.lines[k]}, minmax(0, 1fr))` }}>
      {sheet.faces.slice(start(bay, k), start(bay, k) + bay.lines[k]).map((f, c) => { const i = start(bay, k) + c; return f.span === 0 ? null : <Cell key={i} f={f} tiny={tiny} on={peek === i} onClick={() => { if (hop.current) { hop.current = false; return } show(peek === i ? null : i) }} /> })}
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
      if (to >= 0 && to < tiers) pin(to)
    }
    addEventListener('pointerup', end); addEventListener('pointercancel', end)
  }
  const where = `${many && !v.all ? ` · ${BAY_NAMES[v.bay]}` : ''}`, seen = peek === null ? null : sheet.faces[peek]
  if (t.shut) return <section className="pinned" data-shut aria-label="Mẫu"><button onClick={() => set({ shut: false })}>Mẫu{where}</button></section>
  const minis = v.all && many
  return (
    <section className="pinned" aria-label="Mẫu" data-whole={whole || minis || undefined} data-side={t.right ? 'phai' : 'trai'}>
      {whole || minis ? <>
        <header><b>Mẫu{where}<small>{sheet.rule}{!v.all && many ? ` · đã đặt ${b.full}/${b.n}` : ''}</small></b>
          {wide ? <button aria-label={t.right ? 'Chuyển mẫu sang trái' : 'Chuyển mẫu sang phải'} title="Đổi bên" onClick={() => set({ right: !t.right })}>⇄</button> : !minis && <button aria-label="Chỉ hiện một tầng" onClick={() => set({ big: false })}>▴</button>}
          <button aria-label="Xem ảnh lớn" title="Ảnh lớn" onClick={onBig}>⤢</button>
          <button aria-label="Thu gọn mẫu" onClick={() => set({ shut: true })}>×</button></header>
        {minis ? <div className="minis">{v.bays.map((x, k) => <button key={k} aria-label={`Mẫu khoang ${BAY_NAMES[k]}, đã đặt ${x.full} trên ${x.n}`} onClick={() => v.go(k)}><span>{x.lines.map((_, r) => row(x, r, true))}</span><b>{BAY_NAMES[k]}</b></button>)}</div>
          : <div className="rows">{b.lines.map((_, k) => <div className="tierRow" key={k} data-on={(tiers > 1 && tier === k) || undefined}>{tiers > 1 && (wide ? <i aria-hidden="true">{k + 1}</i> : <button className="num" aria-label={`Ghim tầng ${k + 1}`} aria-pressed={lock === k} onClick={() => { pin(k); set({ big: false }) }}>{k + 1}</button>)}{row(b, k)}</div>)}</div>}
        {wide && <p>{sheet.note}</p>}
      </> : <>
        {tiers > 1 && <button className="num" aria-label={`Đang xem tầng ${tier + 1} trên ${tiers}, bấm để ghim tầng kế tiếp`} aria-pressed={lock !== null} onClick={() => pin((tier + 1) % tiers)}><small>Tầng</small>{tier + 1}/{tiers}</button>}
        <div className="one" onPointerDown={swipe}><small className="cap">Mẫu{where}{tiers > 1 && ` · Tầng ${tier + 1}/${tiers}`} · {sheet.rule}</small>{row(b, tier)}</div>
        <button aria-label="Xem trọn khoang mẫu" onClick={() => set({ big: true })}>▾</button>
      </>}
      {seen && <div className="peek" role="status"><Cell f={seen} tiny /><b>{seen.text}</b><button aria-label="Đóng phóng to" onClick={() => show(null)}>×</button></div>}
    </section>
  )
}
