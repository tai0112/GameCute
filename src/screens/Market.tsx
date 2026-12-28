import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createMarket, type Market as Scene } from '../art/Market3D'
import { useGoods } from '../art/thumbs'
import { matched, money, priceOf, PRODUCT, tierName, unitsOf, ZONES, type Place, type ZoneId } from '../../shared/market'
import { COLORS } from '../../shared/protocol'
import type { Net, NetState } from '../net/client'
import { play } from '../ui/audio'
import { Confirm, Dialog } from '../ui/common'
import { useSave } from '../ui/store'
import { Countdown, Results, Rivals, Stats, Timer, useBeat, useLight } from './MatchParts'

const nameOf = (p: Place) => (p === 'quay' ? 'quầy thu ngân' : p === 'cua' ? 'cửa vào' : `khu ${ZONES[p].name}`)
const Pic = ({ sku, size = 60 }: { sku: string; size?: number }) => { const src = useGoods()?.get(sku); return src ? <img className="thumb" src={src} alt="" width={size} height={size} draggable={false} /> : <i className="thumb blank" style={{ width: size, height: size }} aria-hidden="true">{ZONES[PRODUCT.get(sku)!.zone].icon}</i> }

export function Market({ net, s, onQuit }: { net: Net; s: NetState; onQuit: () => void }) {
  const { settings } = useSave()
  const m = s.match!, room = s.room!
  const shop = useMemo(() => net.shop()!, [net, s.match, s.pending, s.trips, s.seat]), { fair, cart, trip } = shop
  const [flat, setFlat] = useState(false), [ready, setReady] = useState(''), [light, setLight] = useLight()
  const [msg, say] = useState(''), [sheet, setSheet] = useState<'quit' | 'stats' | 'howto' | null>(null), [panel, open] = useState<'list' | 'cart' | null>(null), [shut, close] = useState<ZoneId | null>(null)
  const [spots, setSpots] = useState<Partial<Record<Place, { x: number; y: number }>>>({})
  const canvas = useRef<HTMLCanvasElement>(null), scene = useRef<Scene | null>(null), live = useRef(fair), resp = useRef<number[]>([])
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
    let timer = 0
    try {
      const mk = createMarket(canvas.current!, net.now, {
        onDraw: () => setReady(key),
        onLost: () => { clearTimeout(timer); timer = window.setTimeout(() => setFlat(true), 3000) },
        onLayout: () => { const f = live.current; setSpots(Object.fromEntries([...f.zones, 'quay' as const].map((z) => [z, scene.current?.locate(z) ?? mk.locate(z)]))) },
      })
      scene.current = mk
      Object.assign(canvas.current!, { stats: mk.stats })
    } catch { setFlat(true); return }
    return () => { clearTimeout(timer); scene.current?.dispose(); scene.current = null }
  }, [flat, net])
  // Chỉ bày lại hàng khi có sơ đồ mới, không theo từng gói tiến độ.
  useLayoutEffect(() => { scene.current?.lay(live.current) }, [m.id, flat])
  useLayoutEffect(() => {
    scene.current?.set(m.progress.flatMap((p) => { const t = p.seat === s.seat ? trip : s.trips[p.seat], who = room.seats.find((x) => x.seat === p.seat); return t && !who?.left ? [{ seat: p.seat, color: COLORS[p.seat].hex, trip: t, me: p.seat === s.seat }] : [] }), settings.calm, light)
  })
  useEffect(() => { if (room.phase === 'loading' && s.link === 'on' && ready === key && !me?.loaded) net.loaded(m.id) }, [room.phase, s.link, ready, key, me?.loaded, m.id, net])
  useEffect(() => { say(''); setSheet(null); open(null) }, [m.id])
  const won = m.result ? m.result.ranks[0]?.rank === 1 : undefined
  useEffect(() => { if (won !== undefined) { play(won ? 'win' : 'back'); if (won) scene.current?.cheer() } }, [won, m.id])
  useEffect(() => { if (s.pets) scene.current?.cheer() }, [s.pets])
  useEffect(() => {
    net.onRefused = (r) => { play('back'); say(r.reason === 'away' ? 'Bạn cần đi tới đúng khu trước nhé.' : r.reason === 'full' ? 'Giỏ đã đầy 40 món.' : r.reason === 'stale' ? 'Giỏ vừa thay đổi. Bạn xem lại rồi bấm Thanh toán nhé.' : r.reason === 'late' ? 'Ván đã kết thúc.' : r.reason === 'early' ? 'Đợi đếm ngược xong nhé!' : 'Chưa làm được, bạn thử lại nhé.') }
    return () => { net.onRefused = () => {} }
  }, [net])
  useEffect(() => { if (s.issues) { open(null); play('back') } }, [s.issues])

  const buy = (a: Parameters<Net['buy']>[0]) => {
    const t0 = window.event?.timeStamp || performance.now()
    net.buy(a); say('')
    play(a.kind === 'take' ? 'place' : a.kind === 'drop' ? 'back' : 'tap')
    requestAnimationFrame(() => requestAnimationFrame((t) => { resp.current.push(t - t0); if (resp.current.length > 500) resp.current.shift() }))
  }
  const go = (to: Place) => { if (m.result) return; if (to === trip.to && !walking) { close(null); return } buy({ kind: 'go', to }) }
  const total = priceOf(cart), left = fair.budget - total, need = fair.list.reduce((n, l) => n + l.qty, 0), got = matched(fair.list, cart), units = unitsOf(cart)
  const loose = units >= need && got < need
  const line = s.paying ? 'Đang gửi hóa đơn…' : s.issues ? 'Chưa đúng rồi, bạn xem lại nhé:' : msg || (walking ? `Đang đi tới ${nameOf(trip.to)}…` : loose ? 'Giỏ đủ số lượng rồi nhưng chưa khớp. Bạn kiểm tra lại nhãn nhé!' : got === need && units === need ? 'Đủ đồ rồi! Về quầy thanh toán thôi.' : here === 'quay' ? 'Đã tới quầy. Kiểm tra giỏ rồi thanh toán.' : here === 'cua' ? 'Chạm một khu để đi tới đó.' : 'Chạm món để bỏ vào giỏ.')
  const zone = here && here !== 'quay' && here !== 'cua' && here !== shut ? here : null
  const minus = (sku: string) => <button className="minus" aria-label={`Trả một ${PRODUCT.get(sku)!.name} ${PRODUCT.get(sku)!.size}`} disabled={!cart[sku] || !!m.result} onClick={() => buy({ kind: 'drop', sku })}>−</button>

  const list = (
    <ul className="lines">{fair.list.map((l) => { const p = PRODUCT.get(l.sku)!, n = cart[l.sku] ?? 0; return (
      <li key={l.sku} data-ok={n === l.qty || undefined} data-over={n > l.qty || undefined}><Pic sku={l.sku} size={44} /><span><b>{p.name}</b><small>{p.size} · {ZONES[p.zone].icon} {ZONES[p.zone].name}</small></span><em>{n > l.qty ? `Dư ${n - l.qty}` : `${n === l.qty ? '✓ ' : ''}${n}/${l.qty}`}</em></li>) })}</ul>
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
      <div className="bazaar" data-zone={zone ? true : undefined}>
        {flat ? (
          <div className="zonegrid">{fair.zones.map((z) => <button key={z} aria-pressed={trip.to === z} onClick={() => go(z)}><i aria-hidden="true">{ZONES[z].icon}</i>{ZONES[z].name}</button>)}<button className="wide" aria-pressed={trip.to === 'quay'} onClick={() => go('quay')}>🐱 Quầy thu ngân</button></div>
        ) : (
          <>
            <canvas ref={canvas} aria-label="Chợ của Mochi nhìn từ trên cao" />
            {[...fair.zones, 'quay' as const].map((z) => spots[z] && <button key={z} className="sign" style={{ left: spots[z]!.x, top: spots[z]!.y, '--z': z === 'quay' ? '#ffabc4' : ZONES[z].color } as React.CSSProperties} aria-pressed={trip.to === z} onClick={() => go(z)}><span>{z === 'quay' ? '🐱 Quầy' : `${ZONES[z].icon} ${ZONES[z].name}`}</span></button>)}
          </>
        )}
        <div className="corner"><button aria-label="Cách chơi" onClick={() => setSheet('howto')}>?</button><button aria-label="Gửi tim cho cả phòng" onClick={() => { net.love(); play('tap') }}>♥</button><button aria-label="Tùy chọn và số đo" onClick={() => setSheet('stats')}>⋯</button></div>
        <div className="viewTools"><button onClick={() => setFlat(!flat)}>{flat ? 'Xem 3D' : 'Lưới'}</button></div>
        {!flat && !zone && !m.result && <nav className="zonebar" aria-label="Các khu">{fair.zones.map((z) => <button key={z} style={{ '--z': ZONES[z].color } as React.CSSProperties} aria-pressed={trip.to === z} onClick={() => go(z)}>{ZONES[z].icon}<small>{ZONES[z].name}</small></button>)}</nav>}
        <div className="fx" aria-hidden="true">{s.hearts.map((k) => <span key={k.id} className="love" style={{ left: `calc(50% + ${(k.cell - 2) * 22}px)`, color: COLORS[k.seat].hex }}>♥<b>{COLORS[k.seat].mark}</b></span>)}</div>
        {room.phase === 'loading' && <div className="count3" role="status"><i aria-hidden="true">🐱</i><b>Đang bày hàng</b><small>{room.seats.filter((x) => !x.loaded).map((x) => x.name).join(', ')}</small></div>}
        {m.start !== null && !m.result && <Countdown key={m.id} net={net} start={m.start} go="Đi chợ thôi!" />}
      </div>
      <section className="sayline"><span aria-live="polite"><small>{tierName(fair.level)} · Màn {fair.level}</small><b>{line}</b></span>{walking && <Steps net={net} from={trip.start} to={trip.end} />}</section>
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
        <li>Chạm một khu để đi tới. Tới nơi thì quầy hàng mở ra.</li><li>Chạm món để lấy một đơn vị, bấm − để trả lại ở bất kỳ đâu.</li><li>Nhìn kỹ tên và quy cách: cùng là sữa dâu nhưng 180 ml khác 250 ml.</li><li>Ví vừa đủ cho đúng danh sách. Về quầy rồi bấm Thanh toán.</li><li>Hóa đơn đúng đầu tiên tới máy chủ là thắng. Đồng hồ vẫn chạy khi bạn đọc bảng này.</li></ol></Dialog>}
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
