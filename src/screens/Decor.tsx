import { useEffect, useMemo, useState } from 'react'
import { ShelfShot } from '../art/pictures'
import { ShelfFrame, WallPattern } from '../art/Shelf'
import type { Item, Spot } from '../art/world'
import { shapeOf } from '../art/models'
import { COSMETIC, COSMETICS, KIND_NAMES, THEME_NAMES, TONES } from '../data/cosmetics'
import { SHELVES, STICKERS, WALLS, type ShelfStyle, type StickerKind, type Wall } from '../data/shelves'
import { decorItems, decorPlan, itemSpot, numOf, stickerSpot, uidOf } from '../engine/decor'
import { looseY, svgX, svgY, TIER } from '../engine/plan'
import { uid, type Layout } from '../engine/save'
import { INNER, placeFree, spread, surface, widthOf, X0 } from '../engine/shelf'
import { play } from '../ui/audio'
import { Btn, Confirm, Dialog, PhotoDialog, useSnap } from '../ui/common'
import { ViewSwitch } from '../ui/Views'
import { Stage, Thumb, type Good, type Held, type Target } from '../ui/Stage'
import { getSave, go, update, useOwned, useSave } from '../ui/store'
import './studio.css'

const blank = (n: number): Layout => ({ id: uid(), name: `Kệ của ${getSave().princess} ${n}`, shelf: 'keo', rows: 3, wall: 'kem', even: false, items: [], stickers: [], borrowed: [] })

/** Chọn bố cục theo đường dẫn, rồi tới kệ yêu thích; tạo kệ trống cho người mới. */
export function DecorRoute({ id }: { id?: string }) {
  const { layouts, favorite } = useSave()
  const layout = layouts.find((l) => l.id === id) ?? layouts.find((l) => l.id === favorite) ?? layouts[0]
  useEffect(() => { if (!getSave().layouts.length) { const l = blank(1); update({ layouts: [l], favorite: l.id }) } }, [layouts.length])
  return layout ? <Decor key={layout.id} layout={layout} /> : null
}

/** Mã món trong giỏ: mỗi lần lấy ra là một món mới, nên mã đổi sau mỗi lần đặt. */
const bagId = (model: string, turn: string) => numOf(`moi:${model}:${turn}`)

function Decor({ layout }: { layout: Layout }) {
  const save = useSave()
  const owned = useOwned()
  const [past, setPast] = useState<Layout[]>([])
  const [future, setFuture] = useState<Layout[]>([])
  const [held, hold] = useState<Held | null>(null), [turn, nextTurn] = useState(uid)
  const [msg, setMsg] = useState(''), [snap, take] = useSnap('tu')
  const [tab, setTab] = useState<'item' | 'sticker'>('item')
  const [filter, setFilter] = useState({ kind: '', tone: '', theme: '' })
  const [open, setOpen] = useState<'look' | 'list' | 'clear' | 'photo' | null>(null)

  const write = (l: Layout, defer = false) => update((s) => ({ layouts: s.layouts.map((x) => (x.id === l.id ? l : x)) }), defer)
  const commit = (patch: Partial<Layout>) => { setPast((p) => [...p.slice(-49), layout]); setFuture([]); write({ ...layout, ...patch }); setMsg('') }
  const undo = () => { const l = past.at(-1); if (l) { setPast(past.slice(0, -1)); setFuture([layout, ...future]); write({ ...l, name: layout.name }); hold(null) } }
  const redo = () => { const l = future[0]; if (l) { setFuture(future.slice(1)); setPast([...past, layout]); write({ ...l, name: layout.name }); hold(null) } }

  const list = useMemo(() => COSMETICS.filter((c) => (owned.cosmetics.has(c.id) || layout.borrowed.includes(c.id)) && (!filter.kind || c.kind === filter.kind) && (!filter.tone || c.tone === filter.tone) && (!filter.theme || c.theme === filter.theme)), [owned.cosmetics, layout.borrowed, filter])
  const goods = useMemo<Good[]>(() => (tab === 'item'
    ? list.map((c) => ({ id: bagId(c.id, turn), model: c.id, name: c.name, tag: !owned.cosmetics.has(c.id) && layout.borrowed.includes(c.id) ? <em title="Chỉ dùng trong kệ này">Mượn</em> : undefined }))
    : (Object.keys(STICKERS) as StickerKind[]).map((k) => ({ id: bagId('st:' + k, turn), model: 'st:' + k, name: STICKERS[k] }))), [tab, list, turn, owned.cosmetics, layout.borrowed])
  const plan = useMemo(() => decorPlan(layout, save.room), [layout.shelf, layout.rows, layout.wall, save.room]), items = useMemo(() => decorItems(layout), [layout])
  const itemByUid = useMemo(() => new Map(layout.items.map((i) => [i.uid, i])), [layout.items])
  const stickerByUid = useMemo(() => new Map(layout.stickers.map((s) => [s.uid, s])), [layout.stickers])
  const itemById = useMemo(() => new Map(items.map((x) => [x.id, x])), [items])
  const modelOf = (n: number) => { const u = uidOf(n); const it = itemByUid.get(u); if (it) return it.model; const st = stickerByUid.get(u); return st ? 'st:' + st.kind : u.split(':').slice(1, -1).join(':') }
  const nameOf = (n: number) => { const m = modelOf(n); return m.startsWith('st:') ? STICKERS[m.slice(3) as StickerKind] : COSMETIC.get(m)!.name }

  /** Kết quả nếu thả món này ở đây; null nếu ngoài tủ hoặc quá chật. */
  function landing(n: number, model: string, to: { x: number; y: number; back: boolean }): { patch: Partial<Layout>; spot: Spot } | null {
    const u = uidOf(n)
    if (model.startsWith('st:')) {
      const q = shapeOf(model), top = layout.rows * TIER
      if (Math.abs(to.x) > 3.4 || to.y < -1.2 || to.y > top + 1.2) return null
      const s = { uid: u, kind: model.slice(3) as StickerKind, x: svgX(to.x), y: svgY(to.y + q.h / 2, layout.rows), ...(to.back && { back: true }) }
      return { patch: { stickers: [...layout.stickers.filter((x) => x.uid !== u), s] }, spot: stickerSpot(s, layout.rows) }
    }
    if (Math.abs(to.x) > 3.3 || to.y < -0.7 || to.y > layout.rows * TIER + 0.4) return null
    const tier = Math.max(0, Math.min(layout.rows - 1, layout.rows - 1 - Math.floor((to.y + 0.5) / TIER))), old = layout.items.find((i) => i.uid === u)
    const all = placeFree(layout.items, { uid: u, model, tier, ...(old?.r && { r: old.r }) }, svgX(to.x), layout.even), me = all?.find((i) => i.uid === u)
    if (!all || !me) return null
    // Món vừa rời đi để lại khoảng trống, chia đều lại tầng cũ.
    return { patch: { items: layout.even && old && old.tier !== tier ? spread(all, old.tier) : all }, spot: itemSpot(me, layout.rows, widthOf(model)) }
  }
  function send(h: Held, to: Target): boolean {
    if (to === 'bag') {
      const u = uidOf(h.id), items = layout.items.filter((i) => i.uid !== u), tier = layout.items.find((i) => i.uid === u)?.tier
      commit({ items: layout.even && tier !== undefined ? spread(items, tier) : items, stickers: layout.stickers.filter((s) => s.uid !== u) }); hold(null); play('back'); return true
    }
    if (typeof to === 'number') return false
    const l = landing(h.id, modelOf(h.id), to)
    if (!l) { play('back'); setMsg('Chỗ này chật quá. Thử một khoảng trống khác nhé.'); return false }
    commit(l.patch); hold(null); play('place')
    if (h.from === null) nextTurn(uid())
    return true
  }
  /** Đặt vào chỗ trống đầu tiên của tầng, cho bàn phím và lưới. */
  function fill(tier: number) {
    if (!held) return
    const y = looseY(surface(tier), layout.rows)
    for (let x = X0; x <= X0 + INNER; x += 12) if (landing(held.id, modelOf(held.id), { x: (x - 180) / 52, y, back: false })) { send(held, { x: (x - 180) / 52, y, back: false }); return }
    setMsg('Tầng này đã đầy.')
  }
  const mine = held?.from != null ? layout.items.find((i) => i.uid === uidOf(held.id)) : undefined
  const twist = (by: number) => { if (mine) { commit({ items: layout.items.map((i) => (i.uid === mine.uid ? { ...i, r: Math.round((((i.r ?? 0) + by) % (Math.PI * 2)) * 1000) / 1000 } : i)) }); play('tap') } }
  const add = (l: Layout) => { update((s) => ({ layouts: [l, ...s.layouts] })); go(`trang-tri/${l.id}`) }
  const face = (x: Item) => <button key={x.id} className="flatItem" aria-label={`${nameOf(x.id)}`} aria-pressed={held?.id === x.id} onClick={() => hold(held?.id === x.id ? null : { id: x.id, from: 0 })}><Thumb model={x.model} size={0.6} /></button>

  return (
    <main className="studio solo oldplay">
      <header>
        <Btn icon="back" label="Về phòng" bare onClick={() => go('')} />
        <input className="name" aria-label="Tên kệ" value={layout.name} maxLength={40} onChange={(e) => write({ ...layout, name: e.target.value }, true)} />
        <Btn icon="undo" label="Hoàn tác" bare disabled={!past.length} onClick={undo} /><Btn icon="redo" label="Làm lại" bare disabled={!future.length} onClick={redo} />
        <ViewSwitch />
      </header>
      <Stage plan={plan} items={items} goods={goods} epoch={`ke:${layout.id}`} held={held} onHeld={hold} modelOf={modelOf} nameOf={nameOf} send={send} snap={(n, model, to) => landing(n, model, to)?.spot ?? null} calm={save.settings.calm}
        empty={<p className="empty">Chưa có món nào hợp bộ lọc này.</p>}
        grid={<div className="flat">{Array.from({ length: layout.rows }, (_, t) => <section key={t} className="flatTier"><h3>Tầng {t + 1}</h3>{layout.items.filter((i) => i.tier === t).sort((a, b) => a.u - b.u).map((i) => face(itemById.get(numOf(i.uid))!))}<button disabled={!held} onClick={() => fill(t)} aria-label={`Đặt vào tầng ${t + 1}`}>+</button></section>)}<section className="flatTier"><h3>Hình dán</h3>{layout.stickers.map((s) => face(itemById.get(numOf(s.uid))!))}</section></div>}
        shelfTop={
          <div className="filters">
            <div className="seg"><button type="button" aria-pressed={tab === 'item'} onClick={() => setTab('item')}>Mỹ phẩm</button><button type="button" aria-pressed={tab === 'sticker'} onClick={() => setTab('sticker')}>Trang trí</button></div>
            {tab === 'item' && ([['kind', 'Mọi loại', KIND_NAMES], ['tone', 'Mọi màu', Object.fromEntries(Object.entries(TONES).map(([k, v]) => [k, v.name]))], ['theme', 'Mọi bộ', THEME_NAMES]] as const).map(([k, all, names]) => (
              <select key={k} aria-label={all} value={filter[k]} onChange={(e) => setFilter({ ...filter, [k]: e.target.value })}><option value="">{all}</option>{Object.entries(names).map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
            ))}
          </div>
        }
        line={
          <section className="sayline wrapline">
            <span aria-live="polite"><small>{layout.items.length} món · {layout.stickers.length} hình dán</small><b>{msg || (held ? `${nameOf(held.id)}: chạm kệ để đặt.` : 'Kéo lên kệ, hoặc chạm món rồi chạm kệ.')}</b></span>
            {mine && <><button aria-label="Xoay món sang trái" onClick={() => twist(-Math.PI / 4)}>⟲</button><button aria-label="Xoay món sang phải" onClick={() => twist(Math.PI / 4)}>⟳</button></>}
            {held?.from != null && <button onClick={() => send(held, 'bag')}>Cất đi</button>}
          </section>
        }>
        <div className="corner decorTools">
          <Btn icon="heart" label={save.favorite === layout.id ? 'Đang ở phòng chính' : 'Bày ở phòng chính'} bare pressed={save.favorite === layout.id} onClick={() => update({ favorite: layout.id })} />
          <Btn icon="camera" label="Chụp" bare onClick={() => { take(); setOpen('photo') }} />
          <Btn icon="copy" label={`Các kệ (${save.layouts.length})`} bare onClick={() => setOpen('list')} />
          <Btn icon="trash" label="Dọn kệ" bare disabled={!layout.items.length && !layout.stickers.length} onClick={() => setOpen('clear')} />
          <Btn label="Kệ và tường" onClick={() => setOpen('look')} />
          <Btn label="Căn đều" pressed={layout.even} onClick={() => commit({ even: !layout.even, items: layout.even ? layout.items : [0, 1, 2].reduce((a, t) => spread(a, t), layout.items) })} />
        </div>
      </Stage>

      {open === 'photo' && <PhotoDialog snap={snap} shot={{ type: 'shelf', title: layout.name, layout }} onClose={() => setOpen(null)} />}
      {open === 'clear' && <Confirm title="Dọn cả kệ?" text="Mọi món đồ và hình trang trí sẽ được cất đi. Bé vẫn có thể bấm Hoàn tác." yes="Dọn kệ" onYes={() => { commit({ items: [], stickers: [] }); hold(null) }} onClose={() => setOpen(null)} />}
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
          <li key={l.id}><button type="button" aria-pressed={l.id === current.id} onClick={() => { go(`trang-tri/${l.id}`); onClose() }}><ShelfShot layout={l} /><span>{l.name}</span></button>
            {favorite === l.id ? <small>Đang ở phòng chính</small> : <Btn icon="trash" label={`Xóa ${l.name}`} bare onClick={() => setDel(l)} />}</li>
        ))}
      </ul>
      {del && <Confirm title="Xóa kệ này?" text={`“${del.name}” sẽ bị xóa khỏi máy.`} yes="Xóa kệ" onYes={() => update((s) => ({ layouts: s.layouts.filter((x) => x.id !== del.id) }))} onClose={() => setDel(null)} />}
    </Dialog>
  )
}
