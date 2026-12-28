import { useLayoutEffect, useRef, useState, type PointerEvent as RPE, type ReactNode, type Ref } from 'react'
import { COSMETIC, KIND_NAMES, type Kind } from '../data/cosmetics'
import { onPage, pageCount, settle, turn, type Pages } from '../engine/pages'
import type { Good } from './Stage'
import { play } from './audio'

/** Bề ngang nhỏ nhất của thẻ, kể cả khe. */
const CARD = 74
interface Props {
  box: Ref<HTMLElement>
  goods: Good[]; heldModel: string | null; gone: string | null; drop: boolean; locked?: boolean
  /** Đổi thì lật giỏ về trang đầu. */
  fresh: string
  thumb: (model: string) => ReactNode
  top?: ReactNode; empty?: ReactNode
  onDown: (e: RPE, g: Good, flip?: (dir: 1 | -1) => void) => void; onTap: (e: { detail: number }, g: Good) => void; onBlank: () => void
  /** Soi món đang chọn. */
  onLook?: () => void
}
/** Giỏ chia trang. Vuốt ngang trên thẻ hoặc trên dải trang để duyệt, kéo thẻ lên kệ để đặt. */
export function Basket(p: Props) {
  const area = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<'thu' | 'vua' | 'mo'>('vua'), [kind, setKind] = useState<Kind | ''>(''), [fit, setFit] = useState({ cols: 5, rows: 1, side: false })
  const [mem, setMem] = useState<{ key: string; pages: Pages | null }>({ key: '', pages: null })
  useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    const read = () => {
      const side = matchMedia('(min-width: 560px) and (min-aspect-ratio: 1/1)').matches, w = el.clientWidth - 12, h = el.clientHeight - 12
      if (w < 40) return
      const next = { cols: Math.max(2, Math.floor((w + 5) / CARD)), rows: side ? Math.max(1, Math.floor((h + 8) / ((parseFloat(getComputedStyle(el).gridAutoRows) || 75) + 5))) : size === 'mo' ? 2 : 1, side }
      setFit((f) => (f.cols === next.cols && f.rows === next.rows && f.side === next.side ? f : next))
    }
    read()
    const o = new ResizeObserver(read); o.observe(el)
    return () => o.disconnect()
  }, [size])
  const kinds = p.top ? [] : (Object.keys(KIND_NAMES) as Kind[]).filter((k) => p.goods.some((g) => COSMETIC.get(g.model)?.kind === k))
  const only = kind && kinds.includes(kind) ? kind : ''
  const list = only ? p.goods.filter((g) => COSMETIC.get(g.model)?.kind === only) : p.goods, models = list.map((g) => g.model), key = `${p.fresh}|${only}`
  const pages = settle(mem.key === key ? mem.pages : null, models, fit.cols * fit.rows), count = pageCount(pages), at = new Map(list.map((g) => [g.model, g]))
  // Ghi nhớ trang ngay lúc vẽ để lần sau so với đúng trang đang thấy.
  if (mem.key !== key || mem.pages !== pages) setMem({ key, pages })
  const flip = (dir: 1 | -1) => { const next = turn(pages, models, dir); if (next !== pages) { play('tap'); setMem({ key, pages: next }) } }
  // Chạm ngay sau một lượt vuốt thì trình duyệt không phát click, nên ngón tay được nhận lúc nhấc lên.
  const hot = useRef(0), press = (f: () => void) => ({ onPointerUp: (e: RPE) => { if (e.pointerType !== 'touch') return; hot.current = performance.now(); f() }, onClick: () => { if (performance.now() - hot.current > 700) f() } })
  const grow = (up: boolean) => setSize(up ? 'mo' : 'vua')

  /** Dải giữa: vuốt ngang đổi trang, vuốt dọc mở hoặc thu giỏ. */
  function swipe(e: RPE) {
    const x = e.clientX, y = e.clientY, id = e.pointerId, el = e.currentTarget
    try { el.setPointerCapture(id) } catch { /* Con trỏ vừa nhấc. */ }
    const end = (m: Event) => {
      const q = m as PointerEvent
      if (q.pointerId !== id) return
      el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end)
      const dx = q.clientX - x, dy = q.clientY - y
      if (q.type !== 'pointerup' || Math.max(Math.abs(dx), Math.abs(dy)) < 24) return
      if (Math.abs(dx) > Math.abs(dy)) flip(dx < 0 ? 1 : -1); else if (!fit.side) grow(dy < 0)
    }
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end)
  }
  const rolled = useRef(0)
  const cards = onPage(pages), blanks = Math.max(0, fit.cols * fit.rows - cards.length)
  return (
    <footer ref={p.box} data-size={size} data-drop={p.drop || undefined} aria-label="Giỏ đồ">
      <button aria-label={size === 'thu' ? 'Hiện giỏ' : 'Thu giỏ'} className="fold" onClick={() => setSize(size === 'thu' ? 'vua' : 'thu')}>{size === 'thu' ? 'Giỏ' : '»'}</button>
      <div className="bagbody">
        {p.top}
        <div className="pager">
          <button className="up" aria-label={size === 'mo' ? 'Thu giỏ về cỡ thường' : 'Mở rộng giỏ'} {...press(() => grow(size !== 'mo'))}>{size === 'mo' ? '⌄' : '⌃'}</button>
          <button aria-label="Trang trước" disabled={pages.page === 0} {...press(() => flip(-1))}>‹</button>
          <div className="strip" onPointerDown={swipe}><i aria-hidden="true" /><span aria-live="polite">Trang {pages.page + 1}/{count}</span></div>
          <button aria-label="Trang sau" disabled={pages.page >= count - 1} {...press(() => flip(1))}>›</button>
          {kinds.length > 1 && (count > 1 || only) && <select aria-label="Lọc loại" value={only} onChange={(e) => setKind(e.target.value as Kind | '')}><option value="">Mọi loại</option>{kinds.map((k) => <option key={k} value={k}>{KIND_NAMES[k]}</option>)}</select>}
          {p.onLook && <button aria-label="Soi món đang chọn" title="Soi món đang chọn" onClick={p.onLook}>🔍</button>}
        </div>
        <div className="goods3" ref={area} style={{ gridTemplateColumns: `repeat(${fit.cols}, minmax(0, 1fr))` }} onClick={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).tagName === 'I') p.onBlank() }}
          onWheel={(e) => { const now = performance.now(), d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; if (Math.abs(d) < 8 || now - rolled.current < 260) return; rolled.current = now; flip(d > 0 ? 1 : -1) }}>
          {p.goods.length ? cards.map((m) => {
            const g = at.get(m)
            return g ? (
              <button key={m} data-model={m} aria-label={g.name} title={g.name} aria-pressed={p.heldModel === m} data-gone={(p.gone === m && g.n === 1) || undefined}
                onPointerDown={(e) => { if (!e.isPrimary || e.button || p.locked) return; p.onDown(e, g, count > 1 && e.pointerType !== 'mouse' ? flip : undefined) }} onContextMenu={(e) => e.preventDefault()} onClick={(e) => p.onTap(e, g)}>
                <span className="goodsArt">{p.thumb(m)}</span>
                <span className="goodsName">{g.name}</span>
                {(g.n ?? 0) > 1 && <small>×{g.n}</small>}{g.tag}
              </button>
            ) : <i key={m} aria-hidden="true" />
          }) : p.empty ?? <p>Giỏ đã trống. Bấm Kiểm tra khi bạn thấy ổn nhé.</p>}
          {p.goods.length > 0 && Array.from({ length: blanks }, (_, k) => <i key={'trong' + k} aria-hidden="true" />)}
        </div>
      </div>
    </footer>
  )
}
