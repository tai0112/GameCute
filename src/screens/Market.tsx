import './refresh.css'
import { MarketPad } from './MarketPad'
import {coldItem} from '../../shared/market'
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createMarket } from '../art/lazy'
import { draftShape } from '../art/draft'
import { GOODS } from '../art/goods'
import type { Market as Scene, Pick as Hit, Sign, Walker } from '../art/Market3D'
import type { Load } from '../art/doll'
import { thumbSheet } from '../art/thumbs'
import { coupons, dish, eventZone, mass, mealZones, quote, reward, saving, spent, subtotal, PICK_MS, strategic, stars, tripScore, type Fair, receiptQuiz, fairOf, matched, money, priceOf, PRODUCT, tierName, unitsOf, ZONES, type Place, type ZoneId } from '../../shared/market'
import { readLook } from '../../shared/look'
import { COLORS } from '../../shared/protocol'
import type { Net, NetState } from '../net/client'
import { play } from '../ui/audio'
import { shoppingRules } from '../../shared/protocol'
import { Confirm, Dialog } from '../ui/common'
import { hands } from '../ui/hands'
import { useTaste } from '../ui/Pinned'
import { marketCoins } from '../data/shop'
import { getSave, update, useSave } from '../ui/store'
import { failed } from '../ui/view'
import { GridTool, Layered, useLayers, ViewSwitch } from '../ui/Views'
import { FairMap, type Fair2 } from './Fair2'
import { Countdown, Results, Rivals, Stats, Timer, useBeat, useLight } from './MatchParts'

/** Món trong giỏ vẽ giản lược theo dáng và màu thật của hàng. */
const LOAD = (sku: string): Load => { const p = PRODUCT.get(sku)!; return { color: p.color, geo: (['bottle', 'can', 'cup', 'candle'] as string[]).includes(p.look) ? 'tube' : (['carton', 'cheese', 'cake', 'tissue', 'soap', 'tote'] as string[]).includes(p.look) ? 'box' : p.look === 'carrot' ? 'cone' : p.look === 'banana' ? 'pill' : 'ball' } }
const PLAIN: Load[] = [{ color: '#e9b26b', geo: 'pill' }, { color: '#e8475c', geo: 'ball' }, { color: '#9fc8f5', geo: 'box' }, { color: '#ff9a3c', geo: 'ball' }, { color: '#a9d98a', geo: 'tube' }]
const worn = new Map<string, ReturnType<typeof readLook>>()
const outfitOf = (look: string) => { let o = worn.get(look); if (!o) { if (worn.size > 24) worn.clear(); worn.set(look, (o = readLook(look))) } return o }
const nameOf = (p: Place) => (p === 'quay' ? 'quầy thu ngân' : p === 'cua' ? 'cửa vào' : `khu ${ZONES[p].name}`)
const useGoods = thumbSheet(() => GOODS)
const Pic = ({ sku, size = 60 }: { sku: string; size?: number }) => { const src = useGoods()?.get(sku); return src ? <img className="thumb" src={src} alt="" width={size} height={size} draggable={false} /> : <GoodIcon sku={sku} size={size} /> }
const GoodIcon = memo(({ sku, size }: { sku: string; size: number }) => { const g = GOODS.get(sku)!, k = Math.max(g.h, g.w) * 1.1; return <svg className="thumb" viewBox={`${-k / 2} ${-(g.h + k) / 2} ${k} ${k}`} width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: draftShape('hang:' + sku, g) }} /> })

/** Góc xem của từng phiên chợ, giữ khi ghé qua bản 2D rồi quay lại. */
let seen: { id: string; aim: Scene['orbit']['goal']; fit: boolean } | null = null
/** Cảnh chợ 3D. Mở và đóng theo lựa chọn hình ảnh, không đụng tới phòng hay lệnh đã gửi. */
function Solid({ id, net, scene, tap, to, go, ready }: { id: string; net: Net; scene: React.RefObject<Scene | null>; tap: React.RefObject<(x: number, y: number) => void>; to: Place; go: (z: Place) => void; ready: () => void }) {
  const box = useRef<HTMLDivElement>(null), [spots, setSpots] = useState<Sign[]>([]), told = useRef(ready)
  told.current = ready
  useLayoutEffect(() => {
    let timer = 0, off = () => {}
    try {
      const mk = createMarket(box.current!, net.now, { onDraw: () => told.current(), onLost: () => { clearTimeout(timer); timer = window.setTimeout(failed, 3000) }, onSigns: setSpots })
      scene.current = mk
      mk.canvas.tabIndex = 0; mk.canvas.setAttribute('role', 'application'); mk.canvas.setAttribute('aria-label', 'Chợ của Mochi. Kéo hoặc dùng phím mũi tên để xoay, chạm quầy để đi tới.')
      off = hands(mk.canvas, mk, (x, y) => tap.current(x, y))
      Object.assign(mk.canvas, { stats: mk.stats, market: mk })
    } catch { failed(); return }
    return () => { clearTimeout(timer); off(); const mk = scene.current; if (mk) { seen = { id, aim: { ...mk.orbit.goal }, fit: mk.fitted() }; mk.dispose() } scene.current = null }
  }, [net])
  // Chợ bày xong ở lớp cha rồi mới đặt lại góc cũ.
  useEffect(() => { const mk = scene.current; if (mk && seen?.id === id) { Object.assign(mk.orbit.goal, seen.aim); if (seen.fit) mk.fit(); else mk.clamp(); mk.orbit.snap(); mk.wake() } }, [])
  return <><div className="ground" ref={box} />{spots.map(({ zone: z, x, y, brief }) => <button key={z} className="sign" data-brief={brief || undefined} title={z === 'quay' ? 'Quầy thu ngân' : ZONES[z as ZoneId].name} style={{ left: x, top: y, '--z': z === 'quay' ? '#ffabc4' : ZONES[z as ZoneId].color } as React.CSSProperties} aria-pressed={to === z} onClick={() => go(z)}><span>{z === 'quay' ? '🐱' : ZONES[z as ZoneId].icon}<em>{z === 'quay' ? ' Quầy' : ` ${ZONES[z as ZoneId].name}`}</em></span></button>)}</>
}

export function Market({ net, s, onQuit, onRest }: { net: Net; s: NetState; onRest: () => void; onQuit: () => void }) {
  const { settings } = useSave()
  const m = s.match!, room = s.room!, rule = room.config.rule ?? 'classic'
  const shop = useMemo(() => net.shop()!, [net, s.match, s.pending, s.trips, s.seat]), { fair, cart, trip } = shop
  const l = useLayers(settings.calm, true), flat = l.top === 'luoi', solid = l.top === '3d' || l.next === '3d' || l.trail === '3d', [ready, setReady] = useState(l.top !== '3d'), [light, setLight] = useLight()
  const v=shop.mission
  const [weigh,setWeigh]=useState(''),[grams,setGrams]=useState(0)
  const [steps,setSteps]=useState<number[]>([])
  const [tools,toggleTools]=useState(false)
  const [checkout,showCheckout]=useState(false)
  const elapsed=m.start===null?0:Math.max(0,net.now()-m.start)
  const active=room.phase==='playing'&&!m.result&&!shop.paid
  useBeat(500,!!active && (rule==='fresh'||rule==='sale'||rule==='night'||rule==='memory'&&elapsed<15500))
  const studying=rule==='memory'&&active&&elapsed<15000
  const covered=rule==='memory'&&!m.result&&!studying
  const event=active && (rule==='sale'||rule==='night')?eventZone(fair,rule,elapsed):null
  const [msg, say] = useState(''), [sheet, setSheet] = useState<'quiz' | 'quit' | 'stats' | 'howto' | null>(null), [panel, open] = useState<'list' | 'cart' | null>(null), [shut, close] = useState<ZoneId | null>(null)
  const scene = useRef<Scene | null>(null), map = useRef<Fair2>(null), live = useRef(fair), resp = useRef<number[]>([]), tapped = useRef<(x: number, y: number) => void>(() => {})
  live.current = fair
  /** Báo cho cảnh đang mở, 3D hoặc bản đồ 2D. */
  const stir = (f: (q: Fair2) => void) => { if (scene.current) f(scene.current); if (map.current) f(map.current) }
  const stage = useRef<{ stats: () => ReturnType<Scene['stats']> | null }>({ stats: () => scene.current?.stats() ?? null })
  const me = room.seats.find((x) => x.seat === s.seat)
  const now = net.now(), walking = trip.end > now, here = walking ? null : trip.to
  // Vẽ lại đúng lúc tới nơi để mở quầy hàng.
  const [step, arrive] = useState(0)
  useEffect(() => { if (!walking) return; const t = setTimeout(() => arrive((n) => n + 1), trip.end - net.now() + 15); return () => clearTimeout(t) }, [trip.end, walking, net, step])
  useEffect(() => { close(null); toggleTools(false) }, [trip.to, trip.start])

  // Chỉ bày lại hàng khi có sơ đồ mới, không theo từng gói tiến độ.
  useLayoutEffect(() => { scene.current?.lay(live.current) }, [m.id, solid])
  useEffect(() => { if (l.top !== '3d') setReady(true) }, [l.top])
  const sure = m.shop!.cart
  const folk = m.progress.flatMap((p): Walker[] => {
      const mine = p.seat === s.seat, t = mine ? trip : s.trips[p.seat], who = room.seats.find((x) => x.seat === p.seat)
      if (!t || who?.left) return []
      // Giỏ của mình đầy theo món máy chủ đã xác nhận; giỏ bạn khác chỉ biết số món đúng nên dùng màu chung.
      const load = mine ? Object.entries(sure).flatMap(([sku, n]) => Array.from({ length: n }, () => LOAD(sku))) : Array.from({ length: p.count }, (_, i) => PLAIN[i % PLAIN.length])
      const leader=m.result?.ranks.some(r=>r.seat===p.seat&&r.rank===1)??false
      return [{ seat: p.seat, color: COLORS[p.seat].hex, trip: t, me: mine, look: who?.look ?? '', outfit: outfitOf(who?.look ?? ''), load: load.slice(0, 11), mood: p.finished !== null || leader ? 1 : t.to === 'quay' ? 3 : 0, wave: leader || (!m.result && p.finished !== null) }]
    })
  useLayoutEffect(() => { scene.current?.set(folk, settings.calm, light, trip.to) })
  useEffect(() => { if (room.phase === 'loading' && s.link === 'on' && ready && !me?.loaded) net.loaded(m.id) }, [room.phase, s.link, ready, me?.loaded, m.id, net])
  useEffect(() => { say(''); setSheet(null); open(null);setWeigh('');showCheckout(false);setSteps([]) }, [m.id])
  useEffect(()=>{
    const wide=matchMedia('(min-width:560px) and (min-aspect-ratio:1/1)')
    const syncPanel=()=>{ if(wide.matches) open(null) }
    wide.addEventListener('change',syncPanel)
    return ()=>wide.removeEventListener('change',syncPanel)
  },[])
  const paid = shop.paid || m.progress.some((p) => p.seat === s.seat && p.finished !== null) ? fair.level : 0
  const rewarded = useRef<string>('')
  useEffect(() => {
    if (!paid || rewarded.current === m.id) return
    rewarded.current = m.id
    const first = !getSave().fairs.includes(paid)
    const earned = marketCoins(paid, first)
    update((x) => ({ fairs: first ? [...x.fairs, paid] : x.fairs, coins: x.coins + earned }))
  }, [paid, m.id])
  const won = m.result ? m.result.ranks.some(r=>r.seat===s.seat&&r.rank===1) : undefined
  useEffect(() => { if (won !== undefined) { play(won ? 'win' : 'back'); if (won) stir((q) => q.cheer()) } }, [won, m.id])
  useEffect(() => { if (s.pets) stir((q) => q.cheer()) }, [s.pets])
  useEffect(() => {
    net.onRefused = (r) => { play('back'); say(r.reason==='scale'?'Cân chưa đúng số gam nhé!':r.reason==='bag'?'Giỏ mang 3 món. Về quầy để gửi hàng đúng nhé!':r.reason==='locked'?'Món này đã gửi rồi.':r.reason==='order'&&rule==='team'?'Đội đã đủ món này hoặc món ngoài danh sách.':r.reason==='order'&&rule==='limited'?'Trả món dư hoặc nhầm trước khi gửi nhé!':r.reason === 'pace' ? 'Bé chờ một nhịp nhé!' : r.reason === 'order' ? 'Lấy đúng dòng tiếp theo. Khi trả, chọn món cuối cùng đã lấy.' : r.reason === 'budget' ? 'Ví không đủ. Bé trả bớt món trong giỏ nhé.' : r.reason === 'away' ? 'Bé cần đi tới đúng khu trước nhé.' : r.reason === 'full' ? 'Giỏ đã đầy 40 món.' : r.reason === 'stale' ? 'Giỏ vừa thay đổi. Bé xem lại rồi bấm Thanh toán nhé.' : r.reason === 'late' ? 'Ván đã kết thúc.' : r.reason === 'early' ? 'Đợi đếm ngược xong nhé!' : 'Chưa làm được, bé thử lại nhé.') }
    return () => { net.onRefused = () => {} }
  }, [net,rule])
  useEffect(() => { if (s.issues) { open(null); play('back'); stir((q) => q.puzzled(s.seat)) } }, [s.issues, s.seat])
  // Bạn khác vừa lấy đúng thêm món thì nhân vật của bạn ấy với tay.
  const counts = useRef<Record<number, number>>({})
  useEffect(() => { for (const p of m.progress) { if (p.seat !== s.seat && p.count > (counts.current[p.seat] ?? 0)) stir((q) => q.reach(p.seat)); counts.current[p.seat] = p.count } }, [m.progress, s.seat])

  const drag=useRef<{sku:string;x:number;y:number}|null>(null)
  const suppress=useRef(0)
  const ghost=useRef<HTMLDivElement>(null)
  function labelPrice(sku:string){
    const unit=PRODUCT.get(sku)!.size.match(/(\d+) (g|kg|ml|l)$/)
    if(!unit)return ''
    return money(Math.round(price(sku)*(['kg','l'].includes(unit[2])?1:1000)/Number(unit[1])))+(['kg','g'].includes(unit[2])?'/kg':'/lít')
  }
  const [cooling,cool]=useState(false)
  useEffect(()=>{if(!cooling)return;const timer=setTimeout(()=>cool(false),PICK_MS);return ()=>clearTimeout(timer)},[cooling])
  const buy = (a: Parameters<Net['buy']>[0]) => {
    const t0 = window.event?.timeStamp || performance.now()
    if(studying||shop.paid || s.paying || ((rule==='plan'||rule==='meal') && !fair.list.length && a.kind!=='plan'))return
    if(a.kind==='take'&&rule==='weigh'&&mass(a.sku)>0&&a.grams===undefined){
      setWeigh(a.sku);setGrams(0);return
    }
    if(net.buy(a)===false)return
    if(a.kind==='take')cool(true)
    say('')
    if (a.kind === 'take') stir((q) => q.reach(s.seat, a.sku))
    play(a.kind === 'take' ? 'place' : a.kind === 'drop' ? 'back' : 'tap')
    requestAnimationFrame(() => requestAnimationFrame((t) => { resp.current.push(t - t0); if (resp.current.length > 500) resp.current.shift() }))
  }
  const go = (to: Place) => { if (m.result || walking || shop.paid) return; open(null); if (to === trip.to && !walking) { close(null); return } buy({ kind: 'go', to }) }
  const touch = (h: Hit) => { if (!h || m.result) return; if (h.t === 'meo') { stir((q) => q.cheer()); play('tap') } else if (h.t === 'mon' && h.zone === here) buy({ kind: 'take', sku: h.sku }); else go(h.zone === undefined ? 'quay' : h.zone) }
  tapped.current = (x, y) => touch(scene.current?.pick(x, y) ?? null)
  const total = v?spent(v)-saving(v):priceOf(cart), left = fair.budget - total, need = fair.list.reduce((n, l) => n + l.qty, 0), got = matched(fair.list, cart), units = unitsOf(cart)
  const [amount, setAmount] = useState('')
  const [retry, setRetry] = useState(false)
  const quiz = receiptQuiz(fair)
  const next = fair.list.find(l => (cart[l.sku] ?? 0) < l.qty)
  const loose = units >= need && got < need
  const selecting=rule==='plan'||rule==='meal', planning=selecting&&!fair.list.length
  const scored=strategic(rule)
  const score=v?.points??Math.max(1,tripScore(fair,selecting,shop.distance??0,shop.returns??0)+(v?reward(fair,v):0))
  const price=(sku:string)=>v?quote(fair,v.rule,sku,units,elapsed):PRODUCT.get(sku)!.price
  const stored=v?unitsOf(v.stored):0
  const clue=rule==='mochi'
  const cold=rule==='fresh'?coldItem(fair):undefined
  const missionText=cold&&v?(v.chilledAt===undefined?'❄️ Lấy cuối · '+PRODUCT.get(cold)!.name+' '+PRODUCT.get(cold)!.size:elapsed-v.chilledAt>35000?'Đã hết thưởng lạnh · Vẫn thanh toán được':'❄️ Về quầy trong '+Math.ceil((35000-elapsed+v.chilledAt)/1000)+' giây · +40') :event?(rule==='night'?'🏮 +4 điểm':'🏷️ −30%')+' · '+ZONES[event.zone].name+' · '+event.seconds+'s':
    v?.secret?(v.first?(v.first===v.secret?'💌 +30 điểm':'💌 Đã lỡ thưởng'):'💌 Lấy trước '+PRODUCT.get(v.secret)!.name+' '+PRODUCT.get(v.secret)!.size):
    v?.team!==undefined?(v.team?'🌸 Đội Hoa':'🍓 Đội Dâu')+' · Chung giỏ và ví':
    rule==='limited'?'🧺 Mang '+(units-stored)+'/3 · Đã gửi '+stored:
    rule==='recipe'?'🍳 '+dish(fair).title:covered?'🧠 Phiếu đã úp':clue?'🐱 Mochi nhờ bé tìm hình':rule==='flux'?'📈 Giá đổi theo số món trong giỏ':''
  const detail=(sku:string)=>{open(null);const p=PRODUCT.get(sku)!;say((clue?'Mochi':p.name)+' · '+p.size+' · '+money(price(sku))+' · Khu '+ZONES[p.zone].name)}
  const line = shop.paid ? 'Đã thanh toán! Bé chờ các bé khác hoàn tất nhé.' : planning ? 'Bé chọn một món ở mỗi khu trước khi đi nhé!' : s.paying ? 'Đang gửi hóa đơn…' : s.issues ? 'Chưa đúng rồi, bé xem lại nhé:' : msg || (walking ? trip.manual ? "Thả gần kệ để xem hàng" : `Đang đi tới ${nameOf(trip.to)}…` : loose ? 'Giỏ đủ số lượng rồi nhưng chưa khớp. Bé kiểm tra lại nhãn nhé!' : got === need && units === need ? 'Đủ đồ rồi! Về quầy thanh toán thôi.' : here === 'quay' ? 'Đã tới quầy. Kiểm tra giỏ rồi thanh toán.' : here === 'cua' ? flat ? 'Chọn khu bé muốn tới' : 'Kéo cần ✿ hoặc dùng WASD · Thả gần kệ để mua' : 'Vuốt xem hàng · Chạm để lấy')
  const zone = !shop.paid && here && here !== 'quay' && here !== 'cua' && here !== shut ? here : null
  const minus = (sku: string) => <button className="minus" aria-label={`Trả một ${PRODUCT.get(sku)!.name} ${PRODUCT.get(sku)!.size}`} disabled={!cart[sku] || !!m.result || shop.paid || cart[sku]<=(v?.stored[sku]??0)} onClick={() => buy({ kind: 'drop', sku })}>−</button>

  // Giữ nguyên thứ tự để bé tự tìm đường.
  const at = here && here !== 'quay' && here !== 'cua' ? here : null, wants = covered?[]:fair.list
  const [taste, setTaste] = useTaste()
  const cartReady = need > 0 && got === need && units === need
  const canGuide = !covered && !clue && !planning && !studying
  const statusFor = (sku:string, count:number) => {
    if (!canGuide) return ''
    const target = wants.find(item => item.sku === sku)?.qty ?? 0
    if (count > target) return 'Dư ' + (count-target)
    if (!target) return ''
    return count === target ? '✓ Đủ' : 'Cần thêm ' + (target-count)
  }
  const list = (
    <ul className="lines">{wants.map((l) => { const p = PRODUCT.get(l.sku)!, n = cart[l.sku] ?? 0; return (
      <li key={l.sku} data-next={rule === 'order' && next === l || undefined} data-here={p.zone === at || undefined} data-ok={n === l.qty || undefined} data-over={n > l.qty || undefined}><button className="routeTo" onClick={() => detail(l.sku)} aria-label={clue?'Mochi · '+p.size:`Xem giá ${p.name} ở ${ZONES[p.zone].name}`}><Pic sku={l.sku} size={44} /><span><b>{cold===l.sku?'❄️ ':''}{clue?'🐾':p.name}</b><small>{p.size} · {ZONES[p.zone].icon} {ZONES[p.zone].name}</small></span><em>{n > l.qty ? `Dư ${n - l.qty}` : `${n === l.qty ? '✓ ' : ''}${n}/${l.qty}`}</em></button></li>) })}</ul>
  )
  const basket = (
    <ul className="lines cart">{Object.entries(cart).map(([sku, n]) => { const p = PRODUCT.get(sku)!; return (
      <li key={sku}><Pic sku={sku} size={44} /><span><b>{p.name}</b>{canGuide && <small className="cartNote">{statusFor(sku,n)}</small>}<small>{p.size} · {v?'× '+n:money(p.price)+' × '+n}{v?.stored[sku]?' · Gửi '+v.stored[sku]:''}</small></span><em>{money(v?subtotal(v,sku):p.price*n)}</em>{minus(sku)}</li>) })}{!units && <li className="none">Chạm vào gian hàng rồi chọn món để thêm vào giỏ.</li>}</ul>
  )
  return (
    <main className="studio net market" data-rule={rule} data-mode="market">
      <header>
        <button aria-label="Rời phòng" onClick={() => setSheet('quit')}>‹</button>
        {m.start !== null && !m.result && <button className="restRound" onClick={onRest}>Về phòng</button>}
        <Rivals s={s} />
        <Timer net={net} start={m.start} end={m.end} done={m.result ? m.result.time : null} />
        <ViewSwitch />
      </header>
      <div className="wallet" aria-label="Ví tiền">{missionText&&<b className="eventPill">{missionText}</b>}<span>Ví <b>{money(fair.budget)}</b></span><span>Tạm tính <b>{money(total)}</b></span><span data-short={left < 0 || undefined}>{left < 0 ? '⚠ Thiếu' : 'Còn'} <b>{money(Math.abs(left))}</b></span></div>
      {!covered && !planning && <section className="wants" aria-label="Danh sách ghim" data-shut={taste.shut || undefined}>
        {!taste.shut && <ul>{wants.map((l) => { const p = PRODUCT.get(l.sku)!, n = cart[l.sku] ?? 0; return <li key={l.sku} data-next={rule === 'order' && next === l || undefined} data-here={p.zone === at || undefined} data-ok={n === l.qty || undefined} data-over={n > l.qty || undefined}><button className="routeTo" onClick={() => detail(l.sku)}><Pic sku={l.sku} size={34} /><span><b>{cold===l.sku?'❄️ ':''}{clue?'🐾':p.name}</b><small>{p.size} · {ZONES[p.zone].icon}</small></span><em>{n > l.qty ? `Dư ${n - l.qty}` : `${n}/${l.qty}`}</em></button></li> })}</ul>}
        <button aria-label={taste.shut ? 'Ghim danh sách' : 'Thu danh sách ghim'} onClick={() => setTaste({ shut: !taste.shut })}>{taste.shut ? 'Ghim danh sách' : '×'}</button>
      </section>}
      <div className="bazaar" data-tools={tools||undefined} data-zone={zone ? true : undefined}>
        {l.top==='3d' && !tools && <button className="mapToggle mapFront" aria-label="Đặt lại góc nhìn" onClick={()=>scene.current?.front()}>⌖</button>}
        <button className="mapToggle" aria-expanded={tools} aria-label="Công cụ bản đồ" onClick={()=>toggleTools(!tools)}>{tools?'×':'☰'}</button>
        <Layered l={l} draw={(k) => k === 'luoi' ? (
          <div className="zonegrid">{fair.zones.map((z) => <button key={z} aria-pressed={trip.to === z} onClick={() => go(z)}><i aria-hidden="true">{ZONES[z].icon}</i>{ZONES[z].name}</button>)}<button className="wide" aria-pressed={trip.to === 'quay'} onClick={() => go('quay')}>🐱 Quầy thu ngân</button></div>
        ) : k === '2d' ? <FairMap api={map} fair={fair} walkers={folk} now={net.now} calm={settings.calm} target={trip.to} onPick={touch} />
          : <Solid key={m.id} id={m.id} net={net} scene={scene} tap={tapped} to={trip.to} go={go} ready={() => { setReady(true); l.ready() }} />} />
        {active && !flat && !studying && !planning && !sheet && !panel && !weigh && !checkout && !tools && !s.paying && s.link==='on' &&
          <MarketPad net={net} id={m.id} yaw={()=>l.top==='3d' ? scene.current?.orbit.now.yaw??0 : 0}/>}
        <div className="corner"><button aria-label="Cách chơi" onClick={() => setSheet('howto')}>?</button><button aria-label="Gửi tim cho cả phòng" onClick={() => { net.love(); play('tap') }}>♥</button><button aria-label="Tùy chọn và số đo" onClick={() => setSheet('stats')}>⋯</button></div>
        <div className="viewTools">{l.top === '3d' && <><button aria-label="Xoay trái" onClick={() => scene.current?.rotate(-Math.PI / 4)}>⟲</button><button aria-label="Xoay phải" onClick={() => scene.current?.rotate(Math.PI / 4)}>⟳</button><button aria-label="Về góc chính" onClick={() => scene.current?.front()}>⌂</button></>}<GridTool /></div>
        {!scored && !flat && !zone && !m.result && <nav className="zonebar" aria-label="Các khu">{fair.zones.map((z) => <button key={z} style={{ '--z': ZONES[z].color } as React.CSSProperties} aria-pressed={trip.to === z} onClick={() => go(z)}>{ZONES[z].icon}<small>{ZONES[z].name}</small></button>)}</nav>}
        <div className="fx" aria-hidden="true">{s.hearts.map((k) => <span key={k.id} className="love" style={{ left: `calc(50% + ${(k.cell - 2) * 22}px)`, color: COLORS[k.seat].hex }}>♥<b>{COLORS[k.seat].mark}</b></span>)}</div>
        {room.phase === 'loading' && <div className="count3" role="status"><i aria-hidden="true">🐱</i><b>Đang bày hàng</b><small>{room.seats.filter((x) => !x.loaded).map((x) => x.name).join(', ')}</small></div>}
        {m.start !== null && !m.result && <Countdown key={m.id} net={net} start={m.start} go="Đi chợ thôi!" />}
      </div>
      <section className="sayline">{scored&&<strong className="routeScore">{Math.round(shop.distance??0)} bước · {shop.returns??0} trả {rule!=='team'&&'· '+score+' điểm'}</strong>}<span aria-live="polite"><small>{shoppingRules[rule].name} · {tierName(fair.level)} · Màn {fair.level} · {fairOf(fair.level).title}</small><b>{rule === 'order' && next && !msg && !walking && !s.issues ? `Tiếp theo · ${PRODUCT.get(next.sku)!.name} · ${PRODUCT.get(next.sku)!.size} × ${next.qty - (cart[next.sku] ?? 0)}` : line}</b></span>{walking && !trip.manual && <Steps net={net} from={trip.start} to={trip.end} />}</section>
      {s.issues && <ul className="issues" role="alert">{s.issues.map((x) => <li key={x}>{x}</li>)}</ul>}
      {zone && !m.result && (
        <section className="shelfcards" aria-label={ZONES[zone].name}>
          <h2><span>{ZONES[zone].icon} {ZONES[zone].name}</span>{!scored && fair.zones.filter((z) => z !== zone).map((z) => <button key={z} className="chip" aria-label={`Đi tới khu ${ZONES[z].name}`} title={ZONES[z].name} onClick={() => go(z)}>{ZONES[z].icon}</button>)}<button aria-label="Đóng quầy hàng" onClick={() => close(zone)}>{"Bản đồ"}</button></h2>
          <ul key={zone}>{fair.shelves[zone]!.map((sku) => { const p = PRODUCT.get(sku)!, n = cart[sku] ?? 0, hint = statusFor(sku,n); return (
            <li key={sku} data-hint={hint || undefined}><button className="pickup" onPointerDown={e=>{
              if(!e.isPrimary||e.button!==0)return
              drag.current={sku,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId)
            }} onPointerMove={e=>{
              const g=ghost.current,d=drag.current
              if(!g||!d||!e.currentTarget.hasPointerCapture(e.pointerId)||Math.hypot(e.clientX-d.x,e.clientY-d.y)<12)return
              g.hidden=false;g.textContent='🛍️ '+p.name;g.style.transform='translate3d('+Math.max(0,Math.min(innerWidth-150,e.clientX-55))+'px,'+(e.clientY-54)+'px,0)'
            }} onPointerCancel={()=>{drag.current=null;if(ghost.current)ghost.current.hidden=true}}
            onPointerUp={e=>{
              const g=ghost.current
              if(drag.current&&g&&!g.hidden){
                suppress.current=performance.now()+350;g.hidden=true
                if(document.elementFromPoint(e.clientX,e.clientY)?.closest('.basket,.basketTab,.dropBasket'))buy({kind:'take',sku})
                else say('Thả vào giỏ hoặc chạm món để lấy nhé!')
              }
              drag.current=null
            }} disabled={cooling||!!studying} onClick={e=>{if(!e.detail||performance.now()>suppress.current)buy({kind:'take',sku})}} aria-label={`Lấy ${p.name} ${p.size}, ${money(price(sku))}`}><span className="dragProduct"><Pic sku={sku} size={58} /></span><b>{cold===sku?'❄️ ':''}{p.name}</b><span>{p.size}</span><em>{money(price(sku))}</em>{labelPrice(sku)&&<small className="unitPrice">{labelPrice(sku)}</small>}{hint && <small>{hint}</small>}</button>{n > 0 && <div className="qty"><b aria-label={`Trong giỏ có ${n}`}>×{n}</b>{minus(sku)}</div>}</li>) })}</ul>
        </section>
      )}
      <div hidden ref={ghost} className="bagGhost" aria-hidden="true"/>
      {panel && <button className="paperShade"  aria-label="Đóng bảng" onClick={()=>open(null)} />}
      <aside className="papers"  data-open={panel ?? undefined}>
        <div className="paper list"><h2>{clue?"🐱 Mochi":"Danh sách"} · {got}/{need}</h2>{!!need && !covered && <progress aria-label="Tiến độ mua hàng" value={got} max={need}/>}{covered?'Bé nhớ lại phiếu nhé!':list}</div>
        <div className="paper basket"><div className="dropBasket">🧺 Thả món vào đây</div><h2>{rule==='team'?'Giỏ chung':'Giỏ của bé'} · {units} món</h2>{basket}</div>
      </aside>
      <nav className="shopbar" data-ready={cartReady || undefined}>
        <button className="tab" aria-expanded={panel === 'list'} onClick={() => open(panel === 'list' ? null : 'list')}>Danh sách <b>{got}/{need}</b></button>
        <button className="tab basketTab" aria-expanded={panel === 'cart'} onClick={() => open(panel === 'cart' ? null : 'cart')}>Giỏ <b>{units}</b></button>
        {rule==='limited'&&here==='quay'&&!shop.paid&&units>stored&&got<need&&<button onClick={()=>buy({kind:'stash'})}>Gửi hàng</button>}
        {shop.paid?<b>Đã chốt · {score} điểm</b>:here === 'quay' ? <button className="go pay" disabled={s.paying || !!m.result} onClick={() => {
          if((rule==='recipe'||rule==='voucher')&&got===need&&units===need){setSteps([]);showCheckout(true);return}
          if (rule !== 'math' || got !== need || units !== need) return buy({ kind: 'pay' })
          setAmount(''); setRetry(false); setSheet('quiz')
        }}>{rule === 'math' ? 'Tính tiền' : 'Thanh toán'}</button> : <button className="pay" aria-pressed={trip.to === 'quay'} disabled={!!m.result} onClick={() => go('quay')}>{walking && trip.to==='quay'?'Đang tới…':'Về quầy'}</button>}
      </nav>
      {planning && !m.result && room.phase==='playing' && <Planner key={m.id} meal={rule==='meal'} fair={rule==='meal'?{...fair,zones:mealZones(fair)}:fair} busy={!!s.pending.length||s.link!=='on'} onRest={onRest} net={net} end={m.end} commit={skus=>buy({kind:'plan',skus})}/>}
      {studying&&<Dialog title={'Nhớ trong '+Math.ceil((15000-elapsed)/1000)+' giây'} onClose={()=>{}}>
        <p>Hết giờ phiếu tự úp và bé bắt đầu đi mua. Mỗi lần thử sai mất 5 điểm.</p>
        <div className="memoryCards">{fair.list.map(l=><div key={l.sku}><Pic sku={l.sku} size={42}/><b>{PRODUCT.get(l.sku)!.name} ×{l.qty}</b><small>{PRODUCT.get(l.sku)!.size}</small></div>)}</div>
      </Dialog>}
      {weigh&&active&&<Dialog title={'⚖️ '+PRODUCT.get(weigh)!.name} onClose={()=>setWeigh('')}>
        <div className="missionButtons">
          <Pic sku={weigh}/><b>Mỗi gói cần {mass(weigh)} g · Cân được {grams} g</b>
          <progress value={grams} max={mass(weigh)}/>
          <div>{[-100,-50,50,100,500].map(n=><button key={n} onClick={()=>setGrams(g=>Math.min(3000,Math.max(0,g+n)))}>{n>0?'+':''}{n} g</button>)}</div>
          <button onClick={()=>setGrams(0)}>Đặt lại cân</button>
          <button className="go" disabled={grams!==mass(weigh)} onClick={()=>{buy({kind:'take',sku:weigh,grams});setWeigh('')}}>Đóng gói</button>
        </div>
      </Dialog>}
      {checkout&&active&&v&&<Dialog title={rule==='voucher'?'Chọn mã để thanh toán':dish(fair).title} onClose={()=>showCheckout(false)}>
        <div className="missionButtons">{rule==='voucher'?<>
          <b>Hóa đơn {money(total)} · Chọn 1 mã</b>
          {coupons(v).map((c,i)=><button key={i} disabled={!c.value} onClick={()=>{buy({kind:'pay',voucher:i});showCheckout(false)}}>{c.title} · {c.value?'Còn '+money(total-c.value):'Chưa đủ'}</button>)}
        </>:<>
          <b>Bé chọn các bước theo thứ tự chế biến nhé!</b>
          {(fair.seed%2?[1,2,0]:[2,0,1]).map(i=><button key={i} disabled={steps.includes(i)} onClick={()=>setSteps([...steps,i])}>{steps.includes(i)?(steps.indexOf(i)+1)+'. ':''}{dish(fair).steps[i]}</button>)}
          <button onClick={()=>setSteps([])}>Xếp lại</button>
          <button className="go" disabled={steps.length!==3} onClick={()=>{buy({kind:'pay',steps});showCheckout(false)}}>Hoàn tất và thanh toán</button>
        </>}</div>
      </Dialog>}
      {m.result && <Results net={net} s={s} onQuit={onQuit} />}
      {sheet === 'quiz' && !m.result && <Dialog title="Hóa đơn bí mật" onClose={() => setSheet(null)}>
        <form style={{ display: 'grid', gap: 12 }} onSubmit={e => {
          e.preventDefault()
          const answer = Number(amount)
          if (answer !== quiz.answer) { setRetry(true); play('back'); return }
          setSheet(null); buy({ kind: 'pay', answer })
        }}>
          <b>Bé chỉ tính tổng {quiz.rows.length} dòng dưới đây nhé!</b>
          {quiz.rows.map(({ sku, qty }) => {
            const p = PRODUCT.get(sku)!
            return <div key={sku} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Pic sku={sku} size={40} /><span>{p.name} · {p.size}<br /><b>{qty} × {money(p.price)}</b></span>
            </div>
          })}
          <label>Tổng tiền (đồng)
            <input autoFocus required inputMode="numeric" placeholder="Nhập số tiền" style={{ display: 'block', width: '100%', fontSize: 18, padding: 10 }}
              value={amount ? Number(amount).toLocaleString('vi-VN') : ''} onChange={e => { setAmount(e.target.value.replace(/[^0-9]/g, '').slice(0, 9)); setRetry(false) }} />
          </label>
          {retry && <b role="alert">Chưa đúng rồi. Bé nhân số lượng với giá từng món rồi cộng lại nhé!</b>}
          <button className="go" disabled={!amount || s.paying}>Thanh toán</button>
        </form>
      </Dialog>}
      {sheet === 'howto' && <Dialog title="Đi chợ cùng Mochi" onClose={() => setSheet(null)}><ol className="tips">
        <li>{shoppingRules[rule].text}</li><li>Kéo cần ✿ hoặc giữ WASD, phím mũi tên để đi. Thả gần kệ để xem hàng. Bé cũng có thể chạm biển khu để đi tới đó.</li><li>Kéo để xoay chợ, hai ngón để dời và phóng.</li><li>Chạm món hoặc kéo hình sản phẩm vào giỏ. Vuốt phần tên để xem thêm món. Bấm − để trả lại.</li><li>Nhìn kỹ tên và quy cách: cùng là sữa dâu nhưng 180 ml khác 250 ml.</li><li>{selecting?'Được phép dư tiền. Bé mua đúng các món đã chốt.':v?'Giá thực trả được ghi trong giỏ.':'Ví vừa đủ cho đúng danh sách.'} Về quầy để thanh toán.</li><li>{scored?'Mua đúng được 200 điểm. Mỗi bước trừ 1, mỗi lần trả trừ 5. '+(selecting?'Mỗi sao cộng 10. ':'')+'Cả phòng có 5 phút, ai nhiều điểm nhất thắng. Bằng điểm cùng hạng.':'Hóa đơn đúng đầu tiên tới máy chủ là thắng.'} Đồng hồ vẫn chạy khi bé đọc bảng này.</li></ol></Dialog>}
      {sheet === 'quit' && <Confirm title="Rời phòng?" text={m.result ? 'Bé có thể vào lại bằng mã phòng.' : 'Ván đang chơi. Rời bây giờ thì bé không vào lại ván này được.'} yes="Rời phòng" onYes={onQuit} onClose={() => setSheet(null)} />}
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

function Planner({fair,busy,onRest,commit,net,end,meal}:{meal:boolean;fair:Fair;busy:boolean;onRest:()=>void;commit:(skus:string[])=>void;net:Net;end:number|null}){
  const [draft,setDraft]=useState<Partial<Record<ZoneId,string>>>({})
  const picks=fair.zones.flatMap(z=>draft[z]?[draft[z]!]:[])
  const left=fair.budget-picks.reduce((n,k)=>n+PRODUCT.get(k)!.price,0)
  const bonus=picks.reduce((n,k)=>n+stars(fair,k)*10,0)
  const minimum=fair.zones.reduce((n,z)=>n+(draft[z]?0:Math.min(...fair.shelves[z]!.map(k=>PRODUCT.get(k)!.price))),0)
  return <Dialog wide title={meal?'Bữa ăn cân bằng':'Ví nhỏ thông minh'} onClose={onRest}>
    <div className="marketPlan">
      <div className="planSummary">
        <Timer net={net} start={0} end={end} done={null}/>
        <b>Ví {money(fair.budget)} · {picks.length}/{fair.zones.length} khu</b>
        <strong role="status">{left<minimum?'Cần giảm '+money(minimum-left):'Còn '+money(left)} · +{bonus} điểm</strong>
        <button className="go" disabled={busy||left<0||picks.length!==fair.zones.length} onClick={()=>commit(picks)}>Chốt và đi chợ</button>
      </div>
      <p>Mỗi khu chọn 1 món. Chạm lại để bỏ chọn. Bé có thể dư tiền. Sau khi chốt, hãy mua đúng danh sách và tới quầy.</p>
      <p>200 điểm + 10 mỗi ★ − 1 mỗi bước − 5 mỗi lần trả hàng. Điểm cao nhất thắng, không thưởng về sớm.</p>
      {fair.zones.map(z=><div key={z}><h3>{ZONES[z].icon} {ZONES[z].name} {draft[z]?'✓':''}</h3>
        <div className="planOptions">{fair.shelves[z]!.map(k=>{
          const p=PRODUCT.get(k)!,chosen=draft[z]===k
          return <button key={k} disabled={busy} aria-pressed={chosen} onClick={()=>setDraft(d=>({...d,[z]:chosen?undefined:k}))}>
            <Pic sku={k} size={42}/><b>{p.name}</b><small>{p.size}</small><span>{money(p.price)} · {stars(fair,k)}★</span>
          </button>
        })}</div>
      </div>)}
    </div>
  </Dialog>
}
