import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createMarket, type Market as Scene, type Sign, type Walker } from '../art/Market3D'
import type { Load } from '../art/doll'
import { useGoods } from '../art/thumbs'
import { fairOf, matched, money, priceOf, PRODUCT, tierName, unitsOf, ZONES, type Place, type ZoneId } from '../../shared/market'
import { readLook } from '../../shared/look'
import { COLORS } from '../../shared/protocol'
import type { Net, NetState } from '../net/client'
import { play } from '../ui/audio'
import { Confirm, Dialog } from '../ui/common'
import { hands } from '../ui/hands'
import { useTaste } from '../ui/Pinned'
import { getSave, update, useSave } from '../ui/store'
import { Countdown, Results, Rivals, Stats, Timer, useBeat, useLight } from './MatchParts'

/** Món trong giỏ vẽ giản lược theo dáng và màu thật của hàng. */
const LOAD = (sku: string): Load => { const p = PRODUCT.get(sku)!; return { color: p.color, geo: (['bottle', 'can', 'cup', 'candle'] as string[]).includes(p.look) ? 'tube' : (['carton', 'cheese', 'cake', 'tissue', 'soap', 'tote'] as string[]).includes(p.look) ? 'box' : p.look === 'carrot' ? 'cone' : p.look === 'banana' ? 'pill' : 'ball' } }
const PLAIN: Load[] = [{ color: '#e9b26b', geo: 'pill' }, { color: '#e8475c', geo: 'ball' }, { color: '#9fc8f5', geo: 'box' }, { color: '#ff9a3c', geo: 'ball' }, { color: '#a9d98a', geo: 'tube' }]
const worn = new Map<string, ReturnType<typeof readLook>>()
const outfitOf = (look: string) => { let o = worn.get(look); if (!o) { if (worn.size > 24) worn.clear(); worn.set(look, (o = readLook(look))) } return o }
const nameOf = (p: Place) => (p === 'quay' ? 'quầy thu ngân' : p === 'cua' ? 'cửa vào' : `khu ${ZONES[p].name}`)
const Pic = ({ sku, size = 60 }: { sku: string; size?: number }) => { const src = useGoods()?.get(sku); return src ? <img className="thumb" src={src} alt="" width={size} height={size} draggable={false} /> : <i className="thumb blank" style={{ width: size, height: size }} aria-hidden="true">{ZONES[PRODUCT.get(sku)!.zone].icon}</i> }

export function Market({ net, s, onQuit }: { net: Net; s: NetState; onQuit: () => void }) {
  const { settings } = useSave()
  const m = s.match!, room = s.room!
  const shop = useMemo(() => net.shop()!, [net, s.match, s.pending, s.trips, s.seat]), { fair, cart, trip } = shop
  const [flat, setFlat] = useState(false), [ready, setReady] = useState(''), [light, setLight] = useLight()
  const [msg, say] = useState(''), [sheet, setSheet] = useState<'quit' | 'stats' | 'howto' | null>(null), [panel, open] = useState<'list' | 'cart' | null>(null), [shut, close] = useState<ZoneId | null>(null)
  const [spots, setSpots] = useState<Sign[]>([])
  const box = useRef<HTMLDivElement>(null), scene = useRef<Scene | null>(null), live = useRef(fair), resp = useRef<number[]>([]), tapped = useRef<(x: number, y: number) => void>(() => {})
  live.current = fair
  const stage = useRef<{ stats: () => ReturnType<Scene['stats']> | null }>({ stats: () => scene.current?.stats() ?? null })
  const key = flat ? 'luoi' : '3d', me = room.seats.find((x) => x.seat === s.seat)
  const now = net.now(), walking = trip.end > now, here = walking ? null : trip.to
  // Vẽ lại đúng lúc tới nơi để mở quầy hàng.
  const [step, arrive] = useState(0)
  useEffect(() => { if (!walking) return; const t = setTimeout(() => arrive((n) => n + 1), trip.end - net.now() + 15); return () => clearTimeout(t) }, [trip.end, walking, net, step])
  useEffect(() => { close(null) }, [trip.to, trip.start])

  useLayoutEffect(() => {
    if (flat) { setReady(key); return }
    let timer = 0, off = () => {}
    try {
      const mk = createMarket(box.current!, net.now, {
        onDraw: () => setReady(key),
        onLost: () => { clearTimeout(timer); timer = window.setTimeout(() => setFlat(true), 3000) },
        onSigns: setSpots,
      })
      scene.current = mk
      mk.canvas.tabIndex = 0; mk.canvas.setAttribute('role', 'application'); mk.canvas.setAttribute('aria-label', 'Chợ của Mochi. Kéo hoặc dùng phím mũi tên để xoay, chạm quầy để đi tới.')
      off = hands(mk.canvas, mk, (x, y) => tapped.current(x, y))
      Object.assign(mk.canvas, { stats: mk.stats, market: mk })
    } catch { setFlat(true); return }
    return () => { clearTimeout(timer); off(); scene.current?.dispose(); scene.current = null }
  }, [flat, net])
  // Chỉ bày lại hàng khi có sơ đồ mới, không theo từng gói tiến độ.
  useLayoutEffect(() => { scene.current?.lay(live.current) }, [m.id, flat])
  const sure = m.shop!.cart, first = m.result?.ranks[0]?.rank === 1 ? m.result.ranks[0].seat : -1
  useLayoutEffect(() => {
    scene.current?.set(m.progress.flatMap((p): Walker[] => {
      const mine = p.seat === s.seat, t = mine ? trip : s.trips[p.seat], who = room.seats.find((x) => x.seat === p.seat)
      if (!t || who?.left) return []
      // Giỏ của mình đầy theo món máy chủ đã xác nhận; giỏ bạn khác chỉ biết số món đúng nên dùng màu chung.
      const load = mine ? Object.entries(sure).flatMap(([sku, n]) => Array.from({ length: n }, () => LOAD(sku))) : Array.from({ length: p.count }, (_, i) => PLAIN[i % PLAIN.length])
      return [{ seat: p.seat, color: COLORS[p.seat].hex, trip: t, me: mine, look: who?.look ?? '', outfit: outfitOf(who?.look ?? ''), load: load.slice(0, 11), mood: p.finished !== null || p.seat === first ? 1 : t.to === 'quay' ? 3 : 0, wave: p.seat === first || (!m.result && p.finished !== null) }]
    }), settings.calm, light, trip.to)
  })
  useEffect(() => { if (room.phase === 'loading' && s.link === 'on' && ready === key && !me?.loaded) net.loaded(m.id) }, [room.phase, s.link, ready, key, me?.loaded, m.id, net])
  useEffect(() => { say(''); setSheet(null); open(null) }, [m.id])
  const paid = m.progress.some((p) => p.seat === s.seat && p.finished !== null) ? m.level : 0
  useEffect(() => { if (paid && !getSave().fairs.includes(paid)) update((x) => ({ fairs: [...x.fairs, paid] })) }, [paid])
  const won = m.result ? m.result.ranks[0]?.rank === 1 : undefined
  useEffect(() => { if (won !== undefined) { play(won ? 'win' : 'back'); if (won) scene.current?.cheer() } }, [won, m.id])
  useEffect(() => { if (s.pets) scene.current?.cheer() }, [s.pets])
  useEffect(() => {
    net.onRefused = (r) => { play('back'); say(r.reason === 'away' ? 'Bạn cần đi tới đúng khu trước nhé.' : r.reason === 'full' ? 'Giỏ đã đầy 40 món.' : r.reason === 'stale' ? 'Giỏ vừa thay đổi. Bạn xem lại rồi bấm Thanh toán nhé.' : r.reason === 'late' ? 'Ván đã kết thúc.' : r.reason === 'early' ? 'Đợi đếm ngược xong nhé!' : 'Chưa làm được, bạn thử lại nhé.') }
    return () => { net.onRefused = () => {} }
  }, [net])
  useEffect(() => { if (s.issues) { open(null); play('back'); scene.current?.puzzled(s.seat) } }, [s.issues, s.seat])
  // Bạn khác vừa lấy đúng thêm món thì nhân vật của bạn ấy với tay.
  const counts = useRef<Record<number, number>>({})
  useEffect(() => { for (const p of m.progress) { if (p.seat !== s.seat && p.count > (counts.current[p.seat] ?? 0)) scene.current?.reach(p.seat); counts.current[p.seat] = p.count } }, [m.progress, s.seat])

  const buy = (a: Parameters<Net['buy']>[0]) => {
    const t0 = window.event?.timeStamp || performance.now()
    net.buy(a); say('')
    if (a.kind === 'take') scene.current?.reach(s.seat, a.sku)
    play(a.kind === 'take' ? 'place' : a.kind === 'drop' ? 'back' : 'tap')
    requestAnimationFrame(() => requestAnimationFrame((t) => { resp.current.push(t - t0); if (resp.current.length > 500) resp.current.shift() }))
  }
  const go = (to: Place) => { if (m.result) return; if (to === trip.to && !walking) { close(null); return } buy({ kind: 'go', to }) }
  tapped.current = (x, y) => { const h = scene.current?.pick(x, y); if (!h || m.result) return; if (h.t === 'meo') { scene.current!.cheer(); play('tap') } else if (h.t === 'mon' && h.zone === here) buy({ kind: 'take', sku: h.sku }); else go(h.zone === undefined ? 'quay' : h.zone) }
  const total = priceOf(cart), left = fair.budget - total, need = fair.list.reduce((n, l) => n + l.qty, 0), got = matched(fair.list, cart), units = unitsOf(cart)
  const loose = units >= need && got < need
  const line = s.paying ? 'Đang gửi hóa đơn…' : s.issues ? 'Chưa đúng rồi, bạn xem lại nhé:' : msg || (walking ? `Đang đi tới ${nameOf(trip.to)}…` : loose ? 'Giỏ đủ số lượng rồi nhưng chưa khớp. Bạn kiểm tra lại nhãn nhé!' : got === need && units === need ? 'Đủ đồ rồi! Về quầy thanh toán thôi.' : here === 'quay' ? 'Đã tới quầy. Kiểm tra giỏ rồi thanh toán.' : here === 'cua' ? `${fairOf(fair.level).note} Chạm một khu để đi tới đó.` : 'Chạm món để bỏ vào giỏ.')
  const zone = here && here !== 'quay' && here !== 'cua' && here !== shut ? here : null
  const minus = (sku: string) => <button className="minus" aria-label={`Trả một ${PRODUCT.get(sku)!.name} ${PRODUCT.get(sku)!.size}`} disabled={!cart[sku] || !!m.result} onClick={() => buy({ kind: 'drop', sku })}>−</button>

  // Khu đang đứng lên đầu, các dòng còn lại giữ nguyên thứ tự.
  const at = here && here !== 'quay' && here !== 'cua' ? here : null, wants = at ? [...fair.list].sort((a, b) => +(PRODUCT.get(b.sku)!.zone === at) - +(PRODUCT.get(a.sku)!.zone === at)) : fair.list
  const [taste, setTaste] = useTaste()
  const list = (
    <ul className="lines">{wants.map((l) => { const p = PRODUCT.get(l.sku)!, n = cart[l.sku] ?? 0; return (
      <li key={l.sku} data-here={p.zone === at || undefined} data-ok={n === l.qty || undefined} data-over={n > l.qty || undefined}><Pic sku={l.sku} size={44} /><span><b>{p.name}</b><small>{p.size} · {ZONES[p.zone].icon} {ZONES[p.zone].name}</small></span><em>{n > l.qty ? `Dư ${n - l.qty}` : `${n === l.qty ? '✓ ' : ''}${n}/${l.qty}`}</em></li>) })}</ul>
  )
  const basket = (
    <ul className="lines cart">{Object.entries(cart).map(([sku, n]) => { const p = PRODUCT.get(sku)!; return (
      <li key={sku}><Pic sku={sku} size={44} /><span><b>{p.name}</b><small>{p.size} · {money(p.price)} × {n}</small></span><em>{money(p.price * n)}</em>{minus(sku)}</li>) })}{!units && <li className="none">Giỏ còn trống.</li>}</ul>
  )
  return (
    <main className="studio net market" data-mode="market">
      <header>
        <button aria-label="Rời phòng" onClick={() => setSheet('quit')}>‹</button>
        <Rivals s={s} />
        <Timer net={net} start={m.start} end={m.end} done={m.result ? m.result.time : null} />
      </header>
      <div className="wallet" aria-label="Ví tiền"><span>Ví <b>{money(fair.budget)}</b></span><span>Tạm tính <b>{money(total)}</b></span><span data-short={left < 0 || undefined}>{left < 0 ? '⚠ Thiếu' : 'Còn'} <b>{money(Math.abs(left))}</b></span></div>
      <section className="wants" aria-label="Danh sách ghim" data-shut={taste.shut || undefined}>
        {!taste.shut && <ul>{wants.map((l) => { const p = PRODUCT.get(l.sku)!, n = cart[l.sku] ?? 0; return <li key={l.sku} data-here={p.zone === at || undefined} data-ok={n === l.qty || undefined} data-over={n > l.qty || undefined}><Pic sku={l.sku} size={34} /><span><b>{p.name}</b><small>{p.size} · {ZONES[p.zone].icon}</small></span><em>{n > l.qty ? `Dư ${n - l.qty}` : `${n}/${l.qty}`}</em></li> })}</ul>}
        <button aria-label={taste.shut ? 'Ghim danh sách' : 'Thu danh sách ghim'} onClick={() => setTaste({ shut: !taste.shut })}>{taste.shut ? 'Ghim danh sách' : '×'}</button>
      </section>
      <div className="bazaar" data-zone={zone ? true : undefined}>
        {flat ? (
          <div className="zonegrid">{fair.zones.map((z) => <button key={z} aria-pressed={trip.to === z} onClick={() => go(z)}><i aria-hidden="true">{ZONES[z].icon}</i>{ZONES[z].name}</button>)}<button className="wide" aria-pressed={trip.to === 'quay'} onClick={() => go('quay')}>🐱 Quầy thu ngân</button></div>
        ) : (
          <>
            <div className="ground" ref={box} />
            {spots.map(({ zone: z, x, y, brief }) => <button key={z} className="sign" data-brief={brief || undefined} title={z === 'quay' ? 'Quầy thu ngân' : ZONES[z as ZoneId].name} style={{ left: x, top: y, '--z': z === 'quay' ? '#ffabc4' : ZONES[z as ZoneId].color } as React.CSSProperties} aria-pressed={trip.to === z} onClick={() => go(z)}><span>{z === 'quay' ? '🐱' : ZONES[z as ZoneId].icon}<em>{z === 'quay' ? ' Quầy' : ` ${ZONES[z as ZoneId].name}`}</em></span></button>)}
          </>
        )}
        <div className="corner"><button aria-label="Cách chơi" onClick={() => setSheet('howto')}>?</button><button aria-label="Gửi tim cho cả phòng" onClick={() => { net.love(); play('tap') }}>♥</button><button aria-label="Tùy chọn và số đo" onClick={() => setSheet('stats')}>⋯</button></div>
        <div className="viewTools">{!flat && <><button aria-label="Xoay trái" onClick={() => scene.current?.rotate(-Math.PI / 4)}>⟲</button><button aria-label="Xoay phải" onClick={() => scene.current?.rotate(Math.PI / 4)}>⟳</button><button aria-label="Về góc chính" onClick={() => scene.current?.front()}>⌂</button></>}<button onClick={() => setFlat(!flat)}>{flat ? 'Xem 3D' : 'Lưới'}</button></div>
        {!flat && !zone && !m.result && <nav className="zonebar" aria-label="Các khu">{fair.zones.map((z) => <button key={z} style={{ '--z': ZONES[z].color } as React.CSSProperties} aria-pressed={trip.to === z} onClick={() => go(z)}>{ZONES[z].icon}<small>{ZONES[z].name}</small></button>)}</nav>}
        <div className="fx" aria-hidden="true">{s.hearts.map((k) => <span key={k.id} className="love" style={{ left: `calc(50% + ${(k.cell - 2) * 22}px)`, color: COLORS[k.seat].hex }}>♥<b>{COLORS[k.seat].mark}</b></span>)}</div>
        {room.phase === 'loading' && <div className="count3" role="status"><i aria-hidden="true">🐱</i><b>Đang bày hàng</b><small>{room.seats.filter((x) => !x.loaded).map((x) => x.name).join(', ')}</small></div>}
        {m.start !== null && !m.result && <Countdown key={m.id} net={net} start={m.start} go="Đi chợ thôi!" />}
      </div>
      <section className="sayline"><span aria-live="polite"><small>{tierName(fair.level)} · Màn {fair.level} · {fairOf(fair.level).title}</small><b>{line}</b></span>{walking && <Steps net={net} from={trip.start} to={trip.end} />}</section>
      {s.issues && <ul className="issues" role="alert">{s.issues.map((x) => <li key={x}>{x}</li>)}</ul>}
      {zone && !m.result && (
        <section className="shelfcards" aria-label={ZONES[zone].name}>
          <h2><span>{ZONES[zone].icon} {ZONES[zone].name}</span>{fair.zones.filter((z) => z !== zone).map((z) => <button key={z} className="chip" aria-label={`Đi tới khu ${ZONES[z].name}`} title={ZONES[z].name} onClick={() => go(z)}>{ZONES[z].icon}</button>)}<button aria-label="Đóng quầy hàng" onClick={() => close(zone)}>×</button></h2>
          <ul>{fair.shelves[zone]!.map((sku) => { const p = PRODUCT.get(sku)!, n = cart[sku] ?? 0; return (
            <li key={sku}><button className="pickup" onClick={() => buy({ kind: 'take', sku })} aria-label={`Lấy ${p.name} ${p.size}, ${money(p.price)}`}><Pic sku={sku} size={58} /><b>{p.name}</b><span>{p.size}</span><em>{money(p.price)}</em></button>{n > 0 && <div className="qty"><b aria-label={`Trong giỏ có ${n}`}>×{n}</b>{minus(sku)}</div>}</li>) })}</ul>
        </section>
      )}
      <aside className="papers" data-open={panel ?? undefined}>
        <div className="paper list"><h2>Danh sách · {got}/{need}</h2>{list}</div>
        <div className="paper basket"><h2>Giỏ của bạn · {units} món</h2>{basket}</div>
      </aside>
      <nav className="shopbar">
        <button className="tab" aria-expanded={panel === 'list'} onClick={() => open(panel === 'list' ? null : 'list')}>Danh sách <b>{got}/{need}</b></button>
        <button className="tab" aria-expanded={panel === 'cart'} onClick={() => open(panel === 'cart' ? null : 'cart')}>Giỏ <b>{units}</b></button>
        {here === 'quay' ? <button className="go pay" disabled={s.paying || !!m.result} onClick={() => buy({ kind: 'pay' })}>Thanh toán</button> : <button className="pay" aria-pressed={trip.to === 'quay'} disabled={!!m.result} onClick={() => go('quay')}>Về quầy</button>}
      </nav>
      {m.result && <Results net={net} s={s} onQuit={onQuit} />}
      {sheet === 'howto' && <Dialog title="Đi chợ cùng Mochi" onClose={() => setSheet(null)}><ol className="tips">
        <li>Chạm một khu để đi tới. Tới nơi thì quầy hàng mở ra.</li><li>Kéo để xoay chợ, hai ngón để dời và phóng.</li><li>Chạm món trên quầy hoặc trên thẻ để lấy một đơn vị, bấm − để trả lại ở bất kỳ đâu.</li><li>Nhìn kỹ tên và quy cách: cùng là sữa dâu nhưng 180 ml khác 250 ml.</li><li>Ví vừa đủ cho đúng danh sách. Về quầy rồi bấm Thanh toán.</li><li>Hóa đơn đúng đầu tiên tới máy chủ là thắng. Đồng hồ vẫn chạy khi bạn đọc bảng này.</li></ol></Dialog>}
      {sheet === 'quit' && <Confirm title="Rời phòng?" text={m.result ? 'Bạn có thể vào lại bằng mã phòng.' : 'Ván đang chơi. Rời bây giờ thì bạn không vào lại ván này được.'} yes="Rời phòng" onYes={onQuit} onClose={() => setSheet(null)} />}
      {sheet === 'stats' && <Stats net={net} stage={stage} resp={resp} light={light} onLight={setLight} info={`đi chợ, ${m.progress.length} người, ${fair.zones.length * fair.shelves[fair.zones[0]]!.length} mặt hàng`} onClose={() => setSheet(null)} />}
    </main>
  )
}
/** Thanh đi đường: cùng thời gian cho cả 3D, lưới và chế độ giảm chuyển động. */
function Steps({ net, from, to }: { net: Net; from: number; to: number }) {
  useBeat(120)
  const now = net.now()
  return <span className="steps"><i style={{ width: `${Math.min(100, ((now - from) / Math.max(1, to - from)) * 100)}%` }} /><b>{Math.max(0, (to - now) / 1000).toFixed(1).replace('.', ',')} giây</b></span>
}
