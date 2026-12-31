import { useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as RPE, type ReactNode, type Ref } from 'react'
import { COSMETIC, KIND_NAMES, type Kind } from '../data/cosmetics'
import { onPage, pageCount, settle, swipeDirection, turn, type Pages } from '../engine/pages'
import type { Good } from './Stage'
import { play } from './audio'

/** Bề ngang nhỏ nhất của thẻ, kể cả khe. */
const CARD = 74
const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().trim()
export interface Browse {
  slide: (dx: number) => void
  release: (dx: number, elapsed: number) => void
  cancel: () => void
}
interface Props {
  calm: boolean
  box: Ref<HTMLElement>
  goods: Good[]; heldModel: string | null; gone: string | null; drop: boolean; locked?: boolean
  /** Đổi thì lật giỏ về trang đầu. */
  fresh: string
  thumb: (model: string) => ReactNode
  top?: ReactNode; empty?: ReactNode
  onDown: (e: RPE, g: Good, browse?: Browse) => void; onTap: (e: { detail: number }, g: Good) => void; onBlank: () => void
  /** Soi món đang chọn. */
  onLook?: () => void
}
/** Giỏ chia trang. Vuốt ngang trên thẻ hoặc trên dải trang để duyệt, kéo thẻ lên kệ để đặt. */
export function Basket(p: Props) {
  const area = useRef<HTMLDivElement>(null), searchBox = useRef<HTMLInputElement>(null)
  const [size, setSize] = useState<'thu' | 'vua' | 'mo'>('vua'), [kind, setKind] = useState<Kind | ''>(''), [fit, setFit] = useState({ cols: 5, rows: 1, side: false })
  const [searching, setSearching] = useState(false), [query, setQuery] = useState('')
  const [mem, setMem] = useState<{ key: string; pages: Pages | null }>({ key: '', pages: null })
  useEffect(() => { setQuery(''); setSearching(false) }, [p.fresh])
  useEffect(() => { if (searching) searchBox.current?.focus() }, [searching])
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
  }, [size, searching])
  const kinds = useMemo(() => (p.top ? [] : (Object.keys(KIND_NAMES) as Kind[]).filter((k) => p.goods.some((g) => COSMETIC.get(g.model)?.kind === k))), [p.top, p.goods])
  const only = kind && kinds.includes(kind) ? kind : ''
  const q = norm(query)
  const { models, at } = useMemo(() => {
    const l = p.goods.filter((g) => (!only || COSMETIC.get(g.model)?.kind === only) && (!q || norm(g.name).includes(q)))
    return { models: l.map((g) => g.model), at: new Map(l.map((g) => [g.model, g])) }
  }, [p.goods, only, q])
  const key = `${p.fresh}|${only}|${q}`
  const pages = settle(mem.key === key ? mem.pages : null, models, fit.cols * fit.rows), count = pageCount(pages)
  // Ghi nhớ trang ngay lúc vẽ để lần sau so với đúng trang đang thấy.
  if (mem.key !== key || mem.pages !== pages) setMem({ key, pages })
  // Move a single composited track. Pointer motion never updates React state.
  const track = useRef<HTMLDivElement>(null)
  const motion = useRef({ dx: 0, frame: 0, width: 0, animation: null as Animation | null, enter: 0, speed: 0 })
  const state = motion.current
  const reduced = p.calm || typeof matchMedia === "undefined" || matchMedia('(prefers-reduced-motion: reduce)').matches
  const translate = (x: number) => `translate3d(${x}px,0,0)`
  function reset() {
    cancelAnimationFrame(state.frame)
    state.animation?.cancel()
    state.animation = null
    state.dx = state.frame = state.width = 0
    if (track.current) track.current.style.transform = ''
  }
  function glide(x: number, speed = 0) {
    reset()
    if (!track.current || !x || reduced) return
    track.current.style.transform = translate(x)
    const anim = track.current.animate([{ transform: translate(x) }, { transform: translate(0) }],
      { duration: Math.min(240, 120 + Math.abs(x) / (2.8 + speed)), easing: 'cubic-bezier(.22,.82,.26,1)' })
    state.animation = anim
    anim.onfinish = anim.oncancel = () => { if (state.animation === anim) { state.animation = null; if (track.current) track.current.style.transform = '' } }
  }
  useLayoutEffect(() => {
    glide(state.enter, state.speed)
    state.speed = 0
    state.enter = 0
    return reset
  }, [pages, key, reduced])
  function flip(dir: 1 | -1) {
    const next = turn(pages, models, dir)
    if (next === pages) { state.speed = 0; glide(state.dx); return }
    state.enter = dir * (state.width || area.current?.clientWidth || 0) + state.dx
    play('tap')
    setMem({ key, pages: next })
  }
  const browse: Browse = {
    slide(dx) {
      if (reduced || !track.current) return
      if (!state.width) {
        reset()
        state.width = track.current.clientWidth
      }
      const edge = dx > 0 ? pages.page === 0 : pages.page === count - 1
      state.dx = Math.sign(dx) * (edge ? Math.min(36, Math.abs(dx) * 0.22) : Math.min(Math.abs(dx), state.width))
      if (!state.frame) state.frame = requestAnimationFrame(() => {
        state.frame = 0
        if (track.current) track.current.style.transform = translate(state.dx)
      })
    },
    release(dx, elapsed) {
      const dir = swipeDirection(dx, elapsed)
      if (dir) { state.speed = Math.min(3, Math.abs(dx) / Math.max(16, elapsed)); flip(dir) }
      else glide(state.dx)
    },
    cancel: () => glide(state.dx),
  }
  // Chạm ngay sau một lượt vuốt thì trình duyệt không phát click, nên ngón tay được nhận lúc nhấc lên.
  const hot = useRef(0), press = (f: () => void) => ({ onPointerUp: (e: RPE) => { if (e.pointerType !== 'touch') return; hot.current = performance.now(); f() }, onClick: () => { if (performance.now() - hot.current > 700) f() } })
  const grow = (up: boolean) => setSize(up ? 'mo' : 'vua')

  /** Dải giữa: vuốt ngang đổi trang, vuốt dọc mở hoặc thu giỏ. Khóa trục sau 6px để vuốt mượt. */
  function swipe(e: RPE) {
    if (!e.isPrimary || e.button) return
    const start = e.timeStamp
    const x = e.clientX, y = e.clientY, id = e.pointerId, el = e.currentTarget
    let axis: 'x' | 'y' | null = null
    try { el.setPointerCapture(id) } catch { /* Con trỏ vừa nhấc. */ }
    const move = (m: Event) => {
      const q = m as PointerEvent
      if (q.pointerId !== id) return
      const dx = q.clientX - x, dy = q.clientY - y
      if (!axis && Math.hypot(dx, dy) >= 6) axis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y'
      if (axis === 'x') browse.slide(dx)
    }
    const end = (m: Event) => {
      const q = m as PointerEvent
      if (q.pointerId !== id) return
      el.removeEventListener('pointermove', move); el.removeEventListener('lostpointercapture', end)
      el.removeEventListener('pointerup', end); el.removeEventListener('pointercancel', end)
      const dx = q.clientX - x, dy = q.clientY - y
      if (q.type === 'pointerup' && axis === 'x') browse.release(dx, q.timeStamp - start)
      else { browse.cancel(); if (q.type === 'pointerup' && Math.abs(dy) >= 24 && !fit.side) grow(dy < 0) }
    }
    el.addEventListener('pointermove', move); el.addEventListener('lostpointercapture', end)
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end)
  }
  const rolled = useRef({ time: -Infinity, delta: 0, last: -Infinity })
  function preview(dir: 1 | -1) {
    const next = turn(pages, models, dir)
    if (reduced || next === pages) return null
    return <div className="bagPreview bagGrid" inert aria-hidden="true" style={{ left: dir * 100 + '%', gridTemplateColumns: `repeat(${fit.cols}, minmax(0, 1fr))` }}>
      {onPage(next).map(m => {
        const g = at.get(m)
        return g && <button className="bagCard" key={m} tabIndex={-1} aria-pressed={p.heldModel === m}>
          <span className="goodsArt">{p.thumb(m)}</span><span className="goodsName">{g.name}</span>
          {(g.n ?? 0) > 1 && <small>×{g.n}</small>}{g.tag}
        </button>
      })}
    </div>
  }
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
          {p.goods.length > 0 && (
            <button type="button" className="findBtn" aria-label="Tìm sản phẩm" title="Tìm sản phẩm" aria-pressed={searching} onClick={() => { play('tap'); setSearching((v) => { if (v) setQuery(''); return !v }) }}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.4" /><path d="M16 16l4.5 4.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
            </button>
          )}
          {kinds.length > 1 && (count > 1 || only) && <select aria-label="Lọc loại" value={only} onChange={(e) => setKind(e.target.value as Kind | '')}><option value="">Mọi loại</option>{kinds.map((k) => <option key={k} value={k}>{KIND_NAMES[k]}</option>)}</select>}
          {p.onLook && <button aria-label="Soi món đang chọn" title="Soi món đang chọn" onClick={p.onLook}>🔍</button>}
        </div>
        {searching && (
          <div className="bagSearch">
            <input ref={searchBox} type="search" value={query} placeholder="Tìm tên sản phẩm…" aria-label="Tìm tên sản phẩm" onChange={(e) => setQuery(e.target.value)} />
            {query && <button type="button" aria-label="Xóa tìm kiếm" onClick={() => { setQuery(''); searchBox.current?.focus() }}>×</button>}
          </div>
        )}
        <div className="bagWindow"><div className="bagTrack" ref={track}>
        {preview(-1)}
        <div className="goods3 bagGrid" ref={area} style={{ gridTemplateColumns: `repeat(${fit.cols}, minmax(0, 1fr))` }} onClick={(e) => { if (e.target === e.currentTarget || (e.target as HTMLElement).tagName === 'I') p.onBlank() }}
          onWheel={(e) => {
            if (e.ctrlKey || count < 2) return
            const now = performance.now(), w = rolled.current
            const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
            if (now - w.last > 100 || w.delta * d < 0) w.delta = 0
            w.last = now
            if (now - w.time < 210) return
            w.delta += d * (e.deltaMode ? 24 : 1)
            if (Math.abs(w.delta) < 18) return
            w.time = now; w.delta = 0; flip(d > 0 ? 1 : -1)
          }}>
          {p.goods.length ? (models.length ? cards.map((m) => {
            const g = at.get(m)
            return g ? (
              <button className="bagCard" key={m} data-model={m} aria-label={g.name} title={g.name} aria-pressed={p.heldModel === m} data-gone={(p.gone === m && g.n === 1) || undefined}
                onPointerDown={(e) => { if (!e.isPrimary || e.button || p.locked) return; p.onDown(e, g, count > 1 ? browse : undefined) }} onContextMenu={(e) => e.preventDefault()} onClick={(e) => p.onTap(e, g)}>
                <span className="goodsArt">{p.thumb(m)}</span>
                <span className="goodsName">{g.name}</span>
                {(g.n ?? 0) > 1 && <small>×{g.n}</small>}{g.tag}
              </button>
            ) : <i key={m} aria-hidden="true" />
          }) : <p className="empty">Không tìm thấy sản phẩm “{query.trim()}”.</p>) : p.empty ?? <p>Giỏ đã trống. Bấm Kiểm tra khi bé thấy ổn nhé.</p>}
          {models.length > 0 && Array.from({ length: blanks }, (_, k) => <i key={'trong' + k} aria-hidden="true" />)}
        </div>
        {preview(1)}
        </div></div>
      </div>
    </footer>
  )
}
