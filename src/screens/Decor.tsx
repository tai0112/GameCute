import { useEffect, useRef, useState } from 'react'
import { CosmeticArt, CosmeticIcon } from '../art/Cosmetic'
import { ShelfFrame, ShelfPicture, StickerArt, WallPattern } from '../art/Shelf'
import { INK } from '../art/base'
import { COSMETIC, COSMETICS, KIND_NAMES, THEME_NAMES, TONES } from '../data/cosmetics'
import { SHELVES, STICKERS, WALLS, type ShelfStyle, type StickerKind, type Wall } from '../data/shelves'
import { uid, type Layout } from '../engine/save'
import { CLEAR, INNER, placeFree, shelfHeight, spread, surface, tierAt, toX, W, X0 } from '../engine/shelf'
import { play } from '../ui/audio'
import { Btn, Confirm, Dialog, PhotoDialog } from '../ui/common'
import { getSave, go, update, useOwned, useSave } from '../ui/store'
import { inside, onKey, toSvg, useDrag, type Drag, type Point } from '../ui/useDrag'
import { Ghost, Slide } from './Play'

type Load = { t: 'item'; model: string; uid?: string } | { t: 'sticker'; kind: StickerKind; uid?: string }
const blank = (n: number): Layout => ({ id: uid(), name: `Kệ của Mây ${n}`, shelf: 'keo', rows: 3, wall: 'kem', even: false, items: [], stickers: [], borrowed: [] })

/** Chọn bố cục theo đường dẫn, rồi tới kệ yêu thích; tạo kệ trống cho người mới. */
export function DecorRoute({ id }: { id?: string }) {
  const { layouts, favorite } = useSave()
  const layout = layouts.find((l) => l.id === id) ?? layouts.find((l) => l.id === favorite) ?? layouts[0]
  useEffect(() => { if (!getSave().layouts.length) { const l = blank(1); update({ layouts: [l], favorite: l.id }) } }, [layouts.length])
  return layout ? <Decor key={layout.id} layout={layout} /> : null
}

function Decor({ layout }: { layout: Layout }) {
  const save = useSave()
  const owned = useOwned()
  const [past, setPast] = useState<Layout[]>([])
  const [future, setFuture] = useState<Layout[]>([])
  const [sel, setSel] = useState<Load | null>(null)
  const [msg, setMsg] = useState('')
  const [slides, slide] = useState<{ n: number; id: string; from: Point }>({ n: 0, id: '', from: { x: 0, y: 0 } })
  const [tab, setTab] = useState<'item' | 'sticker'>('item')
  const [filter, setFilter] = useState({ kind: '', tone: '', theme: '' })
  const [open, setOpen] = useState<'look' | 'list' | 'clear' | 'photo' | null>(null)
  const svg = useRef<SVGSVGElement>(null)
  const tray = useRef<HTMLDivElement>(null)

  const write = (l: Layout) => update((s) => ({ layouts: s.layouts.map((x) => (x.id === l.id ? l : x)) }))
  const commit = (patch: Partial<Layout>) => { setPast((p) => [...p.slice(-49), layout]); setFuture([]); write({ ...layout, ...patch }); setMsg('') }
  const undo = () => { const l = past.at(-1); if (l) { setPast(past.slice(0, -1)); setFuture([layout, ...future]); write({ ...l, name: layout.name }); setSel(null) } }
  const redo = () => { const l = future[0]; if (l) { setFuture(future.slice(1)); setPast([...past, layout]); write({ ...l, name: layout.name }); setSel(null) } }

  const isBorrowed = (m: string) => !owned.cosmetics.has(m) && layout.borrowed.includes(m)
  const goods = COSMETICS.filter((c) => (owned.cosmetics.has(c.id) || layout.borrowed.includes(c.id)) && (!filter.kind || c.kind === filter.kind) && (!filter.tone || c.tone === filter.tone) && (!filter.theme || c.theme === filter.theme))

  const put = (load: Load, x: number, y: number) => {
    const id = load.uid ?? uid()
    if (load.t === 'sticker') {
      if (x < 0 || x > W || y < 0 || y > shelfHeight(layout.rows)) { play('back'); return }
      commit({ stickers: [...layout.stickers.filter((s) => s.uid !== id), { uid: id, kind: load.kind, x, y }] })
    } else {
      const tier = tierAt(x, y, layout.rows)
      if (tier === null) { play('back'); return }
      const items = placeFree(layout.items, { uid: id, model: load.model, tier }, x, layout.even)
      if (!items) { play('back'); setMsg('Chỗ này chật quá. Thử một khoảng trống khác nhé.'); return }
      // Món vừa rời đi để lại khoảng trống, chia đều lại tầng cũ.
      const from = layout.items.find((i) => i.uid === id)?.tier
      commit({ items: layout.even && from !== undefined && from !== tier ? spread(items, from) : items })
    }
    setSel(null); play('place')
    // Trượt tiếp từ đúng điểm thả, lần nào cũng vậy.
    slide({ n: slides.n + 1, id, from: { x, y } })
  }
  const remove = (load: Load) => {
    const items = layout.items.filter((i) => i.uid !== load.uid)
    const tier = layout.items.find((i) => i.uid === load.uid)?.tier
    commit({ items: layout.even && tier !== undefined ? spread(items, tier) : items, stickers: layout.stickers.filter((s) => s.uid !== load.uid) }); setSel(null); play('back')
  }
  const same = (a: Load | null, b: Load) => !!a && a.t === b.t && a.uid === b.uid && (a.t === 'item' ? a.model === (b as typeof a).model : a.kind === (b as typeof a).kind)
  const pick = (l: Load) => { play('tap'); setSel((s) => (same(s, l) ? null : l)) }
  const { drag, start } = useDrag<Load>({
    onLift: () => { play('lift'); setSel(null) },
    onDrop: (d: Drag<Load>) => {
      if (inside(tray.current, d.pointer)) { if (d.payload.uid) remove(d.payload); return }
      const q = toSvg(svg.current, d.at)
      put(d.payload, q.x, q.y)
    },
    onTap: pick,
  })
  const q = drag && toSvg(svg.current, drag.at)
  const tier = q && drag.payload.t === 'item' ? tierAt(q.x, q.y, layout.rows) : null
  const preview = q && tier !== null && drag.payload.t === 'item' ? placeFree(layout.items, { uid: drag.payload.uid ?? '?', model: drag.payload.model, tier }, q.x, layout.even)?.find((i) => i.uid === ((drag.payload as Load).uid ?? '?')) : null
  const tapShelf = (e: React.MouseEvent) => { if (sel) { const p = toSvg(svg.current, { x: e.clientX, y: e.clientY }); const t = tierAt(p.x, p.y + 30, layout.rows); put(sel, p.x, sel.t === 'item' && t !== null ? surface(t) : p.y) } }
  const hide = (id: string) => (drag?.payload.uid === id ? 0.2 : 1)
  const add = (l: Layout) => { update((s) => ({ layouts: [l, ...s.layouts] })); go(`trang-tri/${l.id}`) }

  return (
    <main className="page play">
      <header className="bar">
        <Btn icon="back" label="Về phòng" bare onClick={() => go('')} />
        <input className="name" aria-label="Tên kệ" value={layout.name} maxLength={40} onChange={(e) => write({ ...layout, name: e.target.value })} />
        <Btn icon="undo" label="Hoàn tác" bare disabled={!past.length} onClick={undo} /><Btn icon="redo" label="Làm lại" bare disabled={!future.length} onClick={redo} />
      </header>
      <div className="tools">
        <Btn icon="heart" label={save.favorite === layout.id ? 'Đang ở phòng chính' : 'Bày ở phòng chính'} pressed={save.favorite === layout.id} onClick={() => update({ favorite: layout.id })} />
        <Btn label="Kệ và tường" onClick={() => setOpen('look')} />
        <Btn label="Căn đều" pressed={layout.even} onClick={() => commit({ even: !layout.even, items: layout.even ? layout.items : [0, 1, 2].reduce((a, t) => spread(a, t), layout.items) })} />
        <Btn icon="camera" label="Chụp" onClick={() => setOpen('photo')} />
        <Btn icon="copy" label={`Các kệ (${save.layouts.length})`} onClick={() => setOpen('list')} />
        <Btn icon="trash" label="Dọn kệ" disabled={!layout.items.length && !layout.stickers.length} onClick={() => setOpen('clear')} />
      </div>
      <div className="stage" style={{ background: WALLS[layout.wall].bg }}>
        <svg ref={svg} viewBox={`0 0 ${W} ${shelfHeight(layout.rows)}`} className="shelf" onClick={tapShelf}>
          <ShelfFrame style={layout.shelf} rows={layout.rows} />
          {sel?.t === 'item' && Array.from({ length: layout.rows }, (_, t) => {
            // Bàn phím không có tọa độ nên thử từ trái sang phải tới khi có chỗ.
            const enter = () => { for (let x = X0; x <= X0 + INNER; x += 12) if (placeFree(layout.items, { uid: sel.uid ?? '?', model: sel.model, tier: t }, x, layout.even)) { put(sel, x, surface(t)); return } setMsg('Tầng này đã đầy.') }
            return <rect key={t} role="button" tabIndex={0} aria-label={`Đặt vào tầng ${t + 1}`} onKeyDown={onKey(enter)} x={X0 - 4} y={surface(t) - CLEAR + 4} width={INNER + 8} height={CLEAR - 6} rx={9} fill="#FFE08A" opacity={0.35} className="cell" />
          })}
          {preview && drag?.payload.t === 'item' && <g transform={`translate(${toX(preview.u)} ${surface(preview.tier)})`} opacity={0.42}><CosmeticArt model={drag.payload.model} /></g>}
          {layout.items.map((i) => {
            const load: Load = { t: 'item', model: i.model, uid: i.uid }, m = COSMETIC.get(i.model)!
            return (
              <g key={i.uid} transform={`translate(${toX(i.u)} ${surface(i.tier)})`} visibility={drag?.payload.uid === i.uid ? 'hidden' : undefined} className="thing" role="button" tabIndex={0} aria-label={`${m.name}, tầng ${i.tier + 1}`} aria-pressed={sel?.uid === i.uid} data-placed={i.model} onPointerDown={(e) => start(e, load)} onClick={(e) => e.stopPropagation()} onKeyDown={onKey(() => pick(load))}>
                <rect x={-m.w / 2} y={-m.h} width={m.w} height={m.h} fill="transparent" />
                {sel?.uid === i.uid && <ellipse cy={-2} rx={m.w / 2 + 6} ry={8} fill="#FFE08A" stroke={INK} strokeWidth={1.6} />}
                <Slide n={slides.n} from={slides.id === i.uid ? { x: slides.from.x - toX(i.u), y: slides.from.y - surface(i.tier) } : undefined} up={sel?.uid === i.uid} calm={save.settings.calm}><CosmeticArt model={i.model} /></Slide>
              </g>
            )
          })}
          {layout.stickers.map((s) => {
            const load: Load = { t: 'sticker', kind: s.kind, uid: s.uid }
            return <g key={s.uid} transform={`translate(${s.x} ${s.y})`} opacity={hide(s.uid)} className="thing" role="button" tabIndex={0} aria-label={STICKERS[s.kind]} aria-pressed={sel?.uid === s.uid} onPointerDown={(e) => start(e, load, { x: 0, y: 0 })} onClick={(e) => e.stopPropagation()} onKeyDown={onKey(() => pick(load))}>{sel?.uid === s.uid && <circle r={30} fill="#FFE08A" opacity={0.6} />}<StickerArt kind={s.kind} /></g>
          })}
        </svg>
      </div>
      <div className="tray" ref={tray}>
        <div className="filters">
          <div className="seg"><button type="button" aria-pressed={tab === 'item'} onClick={() => setTab('item')}>Mỹ phẩm</button><button type="button" aria-pressed={tab === 'sticker'} onClick={() => setTab('sticker')}>Trang trí</button></div>
          {tab === 'item' && ([['kind', 'Mọi loại', KIND_NAMES], ['tone', 'Mọi màu', Object.fromEntries(Object.entries(TONES).map(([k, v]) => [k, v.name]))], ['theme', 'Mọi bộ', THEME_NAMES]] as const).map(([k, all, names]) => (
            <select key={k} aria-label={all} value={filter[k]} onChange={(e) => setFilter({ ...filter, [k]: e.target.value })}><option value="">{all}</option>{Object.entries(names).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
          ))}
        </div>
        {sel?.uid && <Btn label="Cất món đang chọn" onClick={() => remove(sel)} />}
        <p className="hintline" aria-live="polite">{msg || (sel ? 'Chạm vào kệ để đặt món đang chọn.' : 'Kéo lên kệ, hoặc chạm món rồi chạm kệ.')}</p>
        <div className="goods">
          {tab === 'item' ? goods.map((c) => {
            const load: Load = { t: 'item', model: c.id }
            return <button type="button" key={c.id} className="good" data-model={c.id} aria-pressed={same(sel, load)} onPointerDown={(e) => start(e, load)} onKeyDown={onKey(() => pick(load))}><CosmeticIcon model={c.id} /><span>{c.name}</span>{isBorrowed(c.id) && <em title="Chỉ dùng trong kệ này">Mượn</em>}</button>
          }) : (Object.keys(STICKERS) as StickerKind[]).map((k) => {
            const load: Load = { t: 'sticker', kind: k }
            return <button type="button" key={k} className="good" aria-pressed={same(sel, load)} onPointerDown={(e) => start(e, load, { x: 0, y: 0 })} onKeyDown={onKey(() => { play('tap'); put(load, 180, 30) })}><svg viewBox="-60 -34 120 68" width="76" height="62" aria-hidden="true"><StickerArt kind={k} /></svg><span>{STICKERS[k]}</span></button>
          })}
          {tab === 'item' && !goods.length && <p className="empty">Chưa có món nào hợp bộ lọc này.</p>}
        </div>
      </div>
      {drag && q && (drag.payload.t === 'item' ? <Ghost model={drag.payload.model} at={drag.at} scale={q.scale} /> : <div className="ghost" style={{ transform: `translate(${drag.at.x}px, ${drag.at.y}px)` }}><svg width={1} height={1} overflow="visible"><g transform={`scale(${q.scale})`}><StickerArt kind={drag.payload.kind} /></g></svg></div>)}

      {open === 'photo' && <PhotoDialog shot={{ type: 'shelf', title: layout.name, layout }} onClose={() => setOpen(null)} />}
      {open === 'clear' && <Confirm title="Dọn cả kệ?" text="Mọi món đồ và hình trang trí sẽ được cất đi. Bạn vẫn có thể bấm Hoàn tác." yes="Dọn kệ" onYes={() => { commit({ items: [], stickers: [] }); setSel(null) }} onClose={() => setOpen(null)} />}
      {open === 'look' && (
        <Dialog title="Kệ và tường" onClose={() => setOpen(null)}>
          <h3>Kiểu kệ</h3>
          <div className="choices">{(Object.keys(SHELVES) as ShelfStyle[]).map((s) => { const has = owned.shelves.has(s) || layout.shelf === s; return <button type="button" key={s} disabled={!has} aria-pressed={layout.shelf === s} onClick={() => commit({ shelf: s })}><svg viewBox="0 0 360 306"><ShelfFrame style={s} rows={2} /></svg>{SHELVES[s].name}{!has && <small>Quà màn {s === 'laudai' ? 5 : 15}</small>}</button> })}</div>
          <h3>Giấy dán tường</h3>
          <div className="choices">{(Object.keys(WALLS) as Wall[]).map((w) => <button type="button" key={w} aria-pressed={layout.wall === w} onClick={() => commit({ wall: w })}><svg viewBox="0 0 120 70"><WallPattern wall={w} w={120} h={70} /></svg>{WALLS[w].name}</button>)}</div>
        </Dialog>
      )}
      {open === 'list' && <LayoutList current={layout} onClose={() => setOpen(null)} onAdd={add} />}
    </main>
  )
}

function LayoutList({ current, onClose, onAdd }: { current: Layout; onClose: () => void; onAdd: (l: Layout) => void }) {
  const { layouts, favorite } = useSave()
  const [del, setDel] = useState<Layout | null>(null)
  return (
    <Dialog title="Các kệ đã lưu" onClose={onClose} wide>
      <div className="row"><Btn icon="plus" kind="main" label="Kệ mới" onClick={() => onAdd(blank(layouts.length + 1))} /><Btn icon="copy" label="Nhân bản kệ này" onClick={() => onAdd({ ...current, id: uid(), name: `${current.name.slice(0, 30)} (bản sao)` })} /></div>
      <ul className="cards">
        {layouts.map((l) => (
          <li key={l.id}><button type="button" aria-pressed={l.id === current.id} onClick={() => { go(`trang-tri/${l.id}`); onClose() }}><ShelfPicture layout={l} /><span>{l.name}</span></button>
            {favorite === l.id ? <small>Đang ở phòng chính</small> : <Btn icon="trash" label={`Xóa ${l.name}`} bare onClick={() => setDel(l)} />}</li>
        ))}
      </ul>
      {del && <Confirm title="Xóa kệ này?" text={`“${del.name}” sẽ bị xóa khỏi máy.`} yes="Xóa kệ" onYes={() => update((s) => ({ layouts: s.layouts.filter((x) => x.id !== del.id) }))} onClose={() => setDel(null)} />}
    </Dialog>
  )
}
