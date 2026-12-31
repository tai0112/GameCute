import {Cottage,useJournal} from "./Cottage"
import './duo.css'
import {isDuo,duo,together} from '../../shared/duo'
import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import qrcode from 'qrcode-generator'
import { shoppingRules, type ShoppingRule, BADGES, COLORS, dataVersion, isRace, levelsOf, MODES, NAME_MAX, SEATS, type Badge, type Mode } from '../../shared/protocol'
import { encodeLook, readLook } from '../../shared/look'
import { createParty } from '../art/lazy'
import { DollShot } from '../art/pictures'
import { Princess } from '../art/Princess'
import { Views, ViewSwitch } from '../ui/Views'
import { LOOKS } from '../data/fashion'
import { CHAPTERS, TIER_NAMES } from '../data/chapters'
import { about, baysOf, CAP, SIZES } from '../engine/studio'
import { fairOf, tierName, tierOf } from '../../shared/market'
import { findLan, Net, session, type Lan, type NetState } from '../net/client'
import { Btn, Confirm } from '../ui/common'
import { getSave, go, useSave } from '../ui/store'
import { isShop, shift } from '../../shared/shops'
const Counter = lazy(() => import('./Counter').then((m) => ({ default: m.Counter })))
const Market = lazy(() => import('./Market').then((m) => ({ default: m.Market })))
const Match = lazy(() => import('./Match').then((m) => ({ default: m.Match })))
import './studio.css'
import './online.css'

export function Qr({ text }: { text: string }) {
  const [d, n] = useMemo(() => {
    const q = qrcode(0, 'M')
    q.addData(text); q.make()
    const n = q.getModuleCount()
    let d = ''
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`
    return [d, n] as const
  }, [text])
  return <svg className="qr" viewBox={`-3 -3 ${n + 6} ${n + 6}`} role="img" aria-label={`Mã QR của ${text}`} shapeRendering="crispEdges"><rect x="-3" y="-3" width={n + 6} height={n + 6} fill="#fff" /><path d={d} fill="#2d1828" /></svg>
}
const local = () => ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const IP_KEY = 'bbisummer-dia-chi'
/** Địa chỉ mà máy khác mở được. Trang mở bằng localhost phải đổi sang IP của mạng nội bộ. */
function useBase(lan: Lan | null | undefined) {
  const [picked, pick] = useState(() => { try { return localStorage.getItem(IP_KEY) } catch { return null } })
  const list = lan?.addresses ?? []
  const best = list.find((a) => a.pick) ?? list.find((a) => a.ip === picked) ?? list[0]
  const choose = (ip: string) => { pick(ip); try { localStorage.setItem(IP_KEY, ip) } catch { /* Chỉ mất lựa chọn khi tải lại. */ } }
  return { base: local() ? (best ? `http://${best.ip}:${lan!.port}` : '') : location.origin, ip: best?.ip, list, choose }
}
type Base = ReturnType<typeof useBase>
const Bar = ({ title, back }: { title: string; back: () => void }) => <header className="bar"><Btn icon="back" label="Quay lại" bare onClick={back} /><h1>{title}</h1><ViewSwitch /></header>
const Address = ({ url }: { url: string }) => <output className="address" aria-label="Địa chỉ để mở trên máy khác">{url}</output>

export default function Online({ page, code }: { page: string; code?: string }) {
  const [lan, setLan] = useState<Lan | null | undefined>()
  useEffect(() => { let live = true; void findLan().then((l) => { if (live) setLan(l) }); return () => { live = false } }, [])
  const base = useBase(lan)
  if (lan === undefined) return <main className="page"><p className="empty" role="status">Đang tìm máy chủ trong Wi-Fi…</p></main>
  if (!lan) return <NoLan />
  if (lan.data !== dataVersion()) return <main className="page"><Bar title="Chơi cùng nhau" back={() => go('')} /><div className="scroll"><p>Game trên máy này khác phiên bản với máy chủ.</p><Btn kind="main" label="Tải lại trang" onClick={() => location.reload()} /></div></main>
  if (page === 'may-chu') return <HostPage base={base} />
  return <Session code={code && /^\d{6}$/.test(code) ? code : ''} base={base} />
}

function NoLan() {
  return (
    <main className="page"><Bar title="Chơi cùng nhau" back={() => go('')} />
      <div className="scroll guide">
        <p>Chơi cùng nhau cần một máy tính trong nhà chạy dịch vụ game. Trang bé đang mở là bản chơi đơn nên chưa có dịch vụ đó.</p>
        <ol>
          <li>Trên máy tính, mở thư mục game và chạy <code>npm run lan</code>.</li>
          <li>Nối iPhone, iPad vào cùng Wi-Fi với máy tính.</li>
          <li>Quét mã QR hiện ra trên máy tính bằng ứng dụng Camera.</li>
        </ol>
        <p>Các màn chơi đơn vẫn chơi bình thường ở đây.</p>
        <Btn kind="main" label="Về phòng" onClick={() => go('')} />
      </div>
    </main>
  )
}

function HostPage({ base }: { base: Base }) {
  return (
    <main className="page"><Bar title="Mời cả nhà cùng chơi" back={() => go('')} />
      <div className="scroll hostpage">
        {base.base ? <section className="card center"><Qr text={`${base.base}/`} /><p>Mở Camera trên iPhone hoặc iPad rồi quét mã, hoặc gõ địa chỉ này vào Safari:</p><Address url={`${base.base}/`} /></section>
          : <section className="card"><p>Máy này chưa nối mạng nội bộ. Bé nối Wi-Fi rồi tải lại trang nhé.</p></section>}
        <section className="card">
          {base.list.length > 1 && <><h2>Địa chỉ của máy này</h2><p>Quét xong không mở được? Chọn địa chỉ khác, ưu tiên dòng ghi Wi-Fi.</p>
            <div className="ips">{base.list.map((a) => <label key={a.ip}><input type="radio" name="ip" checked={a.ip === base.ip} onChange={() => base.choose(a.ip)} /><span><b>{a.ip}</b><small>{a.name} · {a.note}</small></span></label>)}</div></>}
          <h2>Nếu máy khác không vào được</h2>
          <ul className="tips">
            <li>Hai máy phải cùng một Wi-Fi, không dùng Wi-Fi khách.</li>
            <li>Khi Windows hỏi, cho phép Node.js trên mạng riêng (Private).</li>
            <li>Tắt VPN trên điện thoại và giữ máy tính không ngủ.</li>
          </ul>
          <Btn kind="main" label="Chơi trên máy này" onClick={() => go('choi-chung')} />
        </section>
      </div>
    </main>
  )
}

const NAME_KEY = 'bbisummer-ten', LOOK_KEY = 'bbisummer-dang'
/** Dáng đã chọn để chơi cùng bạn; chưa chọn thì mặc đúng bộ trong tủ đồ. */
const chosen = () => { try { return localStorage.getItem(LOOK_KEY) ?? 'toi' } catch { return 'toi' } }
const lookOf = (id: string) => encodeLook(LOOKS.find((l) => l.id === id)?.outfit ?? getSave().outfit)
function LookPicker({ onPick }: { onPick?: (look: string) => void }) {
  const { outfit } = useSave(), [now, set] = useState(chosen)
  return (
    <div className="looks" role="group" aria-label="Dáng nhân vật">{[{ id: 'toi', name: 'Đang mặc', outfit }, ...LOOKS].map((l) => (
      <button type="button" key={l.id} data-look={l.id} aria-pressed={now === l.id} onClick={() => { set(l.id); try { localStorage.setItem(LOOK_KEY, l.id) } catch { /* Chỉ mất lựa chọn khi tải lại. */ } onPick?.(lookOf(l.id)) }}><DollShot outfit={l.outfit} backdrop="dau" /><span>{l.name}</span></button>))}</div>
  )
}
/** Cả nhóm đứng cạnh nhau, theo chế độ hình của riêng máy này. */
function Party({ s }: { s: NetState }) {
  const { settings } = useSave(), { seats } = s.room!
  return <div className="party"><Views calm={settings.calm} solid={(ready, fail) => <Party3 s={s} ready={ready} fail={fail} />} plane={() => (
    <div className="party2d" role="img" aria-label="Các bé trong phòng">{seats.map((x) => <figure key={x.seat} data-ready={x.ready || undefined} data-off={!x.online || undefined}><svg viewBox="0 0 240 372"><ellipse cx="120" cy="358" rx="66" ry="11" fill={COLORS[x.seat].hex} opacity=".5" /><Princess outfit={readLook(x.look)} /></svg><figcaption style={{ color: COLORS[x.seat].hex }}>{COLORS[x.seat].mark} {x.name}</figcaption></figure>)}</div>)} /></div>
}
function Party3({ s, ready, fail }: { s: NetState; ready: () => void; fail: () => void }) {
  const box = useRef<HTMLDivElement>(null), tags = useRef<HTMLDivElement>(null), stage = useRef<ReturnType<typeof createParty> | null>(null), { settings } = useSave(), { seats } = s.room!
  useLayoutEffect(() => {
    let drop = () => {}
    try {
      const p = createParty(box.current!, (x, y) => { [...(tags.current?.children ?? [])].forEach((el) => { (el as HTMLElement).style.transform = `translate(-50%,0) translate(${x[Number((el as HTMLElement).dataset.seat)].toFixed(1)}px,${y.toFixed(1)}px)` }) }, fail)
      stage.current = p; ready(); p.canvas.setAttribute('role', 'img'); p.canvas.setAttribute('aria-label', 'Các bé trong phòng. Kéo ngang để xoay cả nhóm.')
      // Kéo ngang để xoay; kéo dọc vẫn cuộn trang như thường.
      const move = (e: PointerEvent) => { if (e.buttons) { p.orbit.turn(e.movementX, 0); p.wake() } }, up = () => { p.orbit.let(true); p.wake() }
      p.canvas.addEventListener('pointermove', move); addEventListener('pointerup', up)
      drop = () => { p.canvas.removeEventListener('pointermove', move); removeEventListener('pointerup', up); p.dispose(); stage.current = null }
    } catch { fail() }
    return () => drop()
  }, [])
  useLayoutEffect(() => { stage.current?.set(seats.map((x) => ({ seat: x.seat, look: x.look ?? '', outfit: readLook(x.look), color: COLORS[x.seat].hex, ready: x.ready, online: x.online })), settings.calm) })
  return <div className="party3" ref={box}><div ref={tags}>{seats.map((x) => <b key={x.seat} data-seat={x.seat} style={{ color: COLORS[x.seat].hex }}>{COLORS[x.seat].mark} {x.name}</b>)}</div></div>
}
function Session({ code, base }: { code: string; base: Base }) {
  const [net] = useState(() => new Net())
  useEffect(() => {
    // Quét mã phòng khác thì bỏ ghế cũ của tab này.
    if (code && session.read()?.code !== code) session.write(null)
    net.open()
    return () => net.close()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ mở một lần khi vào sảnh
  }, [net])
  const s = useSyncExternalStore(net.subscribe, net.get)
  const [waiting, wait] = useState(''), [ask, confirmStop] = useState(false)
  useJournal(s)
  const inside = s.room?.code
  useEffect(() => { if (inside && inside !== code) history.replaceState(null, '', `#/phong/${inside}`) }, [inside, code])
  const quit = () => { net.leave(); history.replaceState(null, '', '#/choi-chung'); dispatchEvent(new HashChangeEvent('hashchange')) }
  if (!s.room) return <Entry net={net} s={s} code={code} />
  const match = s.match
  const rest = () => { if (match) { wait(match.id); confirmStop(false) } }
  if (match && waiting === match.id && !match.result && s.room.phase !== 'lobby') return (
    <main className="page"><Bar title={`Phòng ${s.room.code}`} back={() => wait('')} />
      <div className="scroll lobby"><section className="card center">
        <h2>Bé đang ở phòng chờ</h2>
        <p>Ván vẫn chạy. Bé có thể vào lại bất cứ lúc nào trước khi hết giờ.</p>
        <p>{s.room.seats.map(p => p.name).join(' · ')}</p>
        {s.link !== 'on' && <p role="alert">Đang kết nối lại…</p>}
        <Btn kind="main" label="Vào lại ván" onClick={() => wait('')} />
        {s.room.host === s.seat && <Btn label="Dừng ván cho cả phòng" onClick={() => confirmStop(true)} />}
        <Btn label="Rời phòng" onClick={quit} />
      </section></div>
      {ask && <Confirm title="Dừng ván cho cả phòng?" text="Ván này sẽ không tính điểm. Mọi người giữ nguyên ghế và mã phòng." yes="Dừng ván" onYes={() => net.stopRound(match.id)} onClose={() => confirmStop(false)} />}
    </main>
  )
  return (
    <>
      {s.match && s.room.phase !== 'lobby' && s.table ? <Suspense fallback={<main className="pageLoading" role="status"><span>Đang mở ván…</span></main>}>{isShop(s.match.mode) ? <Counter key={s.match.id} net={net} s={s} onRest={rest} onQuit={quit} /> : s.match.mode === 'market' ? <Market net={net} s={s} onRest={rest} onQuit={quit} /> : <Match net={net} s={s} onRest={rest} onQuit={quit} />}</Suspense> : <Lobby net={net} s={s} base={base} onQuit={quit} />}
      {s.link !== 'on' && <p className="netline" role="status">Mất kết nối. Đang nối lại, ghế của bé được giữ 30 giây…</p>}
    </>
  )
}

function Entry({ net, s, code }: { net: Net; s: NetState; code: string }) {
  const [me, setMe] = useState<{ name: string; badge: Badge }>(() => {
    try { const v = JSON.parse(localStorage.getItem(NAME_KEY) ?? '{}'); return { name: typeof v.name === 'string' ? v.name.slice(0, NAME_MAX) : getSave().princess.slice(0, NAME_MAX), badge: Object.hasOwn(BADGES, v.badge) ? v.badge : 'tho' } } catch { return { name: '', badge: 'tho' } }
  })
  const [typed, setTyped] = useState(code), [busy, setBusy] = useState(false)
  useEffect(() => { if (code) setTyped(code) }, [code])
  const on = s.link === 'on', name = me.name.trim() || BADGES[me.badge].name + ' nhỏ'
  const run = async (f: () => Promise<boolean>) => {
    setBusy(true)
    try { localStorage.setItem(NAME_KEY, JSON.stringify(me)) } catch { /* Lần sau gõ lại tên. */ }
    await f(); setBusy(false)
  }
  return (
    <main className="page"><Bar title="Chơi cùng nhau" back={() => go('')} />
      <div className="scroll entry">
        {s.error && <p className="note" role="alert">{s.error}</p>}
        <section className="card">
          <label className="field"><span>Biệt danh</span><input value={me.name} maxLength={NAME_MAX} placeholder={BADGES[me.badge].name + ' nhỏ'} autoComplete="off" onChange={(e) => setMe({ ...me, name: e.target.value })} /></label>
          <div className="badges" role="group" aria-label="Huy hiệu">{(Object.keys(BADGES) as Badge[]).map((b) => <button key={b} type="button" aria-pressed={me.badge === b} onClick={() => setMe({ ...me, badge: b })}><i aria-hidden="true">{BADGES[b].icon}</i>{BADGES[b].name}</button>)}</div>
          <p>Nhân vật của bé</p><LookPicker />
        </section>
        <form className="card" onSubmit={(e) => { e.preventDefault(); if (on && !busy && typed.length === 6) void run(() => net.join(typed, name, me.badge, lookOf(chosen()))) }}>
          <label className="field"><span>Mã phòng sáu số</span><input className="code" inputMode="numeric" autoComplete="off" value={typed} placeholder="000000" onChange={(e) => { net.clearError(); setTyped(e.target.value.replace(/\D/g, '').slice(0, 6)) }} /></label>
          <button type="submit" className={`btn ${code ? 'main' : ''}`} disabled={!on || busy || typed.length !== 6}>Vào phòng</button>
        </form>
        <section className="card"><p>Chưa có phòng? Tạo phòng rồi mời người chơi khác quét mã.</p><Btn kind={code ? '' : 'main'} label="Tạo phòng" disabled={!on || busy} onClick={() => void run(() => net.create(name, me.badge, lookOf(chosen())))} /></section>
        {!on && <p role="status">Đang nối với máy chủ…</p>}
      </div>
    </main>
  )
}

const aisles: {name:string;rules:ShoppingRule[]}[]=[
  {name:'Tốc độ',rules:['classic','rush','order','math']},
  {name:'Chi tiêu',rules:['plan','sale','voucher','flux','meal']},
  {name:'Quan sát',rules:['memory','mochi','recipe','weigh']},
  {name:'Chiến thuật',rules:['green','limited','secret','night','team']}
]
function Lobby({ net, s, base, onQuit }: { net: Net; s: NetState; base: Base; onQuit: () => void }) {
  const room = s.room!, c = room.config, me = room.seats.find((x) => x.seat === s.seat), host = room.host === s.seat
  const url = base.base && `${base.base}/#/phong/${room.code}`
  const current=c.rule??'classic'
  const [category,chooseGroup]=useState(0)
  useEffect(()=>{chooseGroup(Math.max(0,aisles.findIndex(g=>g.rules.includes(current))))},[current,c.mode])
  const [filter, setFilter] = useState(() => { try { return sessionStorage.getItem('bbisummer-loc') || 'all' } catch { return 'all' } })
  const choose = (k: string) => { setFilter(k); try { sessionStorage.setItem('bbisummer-loc', k) } catch { /* bỏ qua */ } }
  const duoMode=isDuo(c.mode)
  const wrongSize=duoMode&&room.seats.length!==2
  const uneven=c.rule==='team'&&room.seats.length===3
  const waiting = room.seats.filter((x) => !x.ready)
  return (
    <main className="page"><Bar title={`Phòng ${room.code.slice(0, 3)} ${room.code.slice(3)}`} back={onQuit} />
      <div className="scroll lobby">
        {(room.notice || s.error) && <p className="note" role="alert">{room.notice || s.error}</p>}
        <section className="card center invite">
          {url && <Qr text={url} />}
          <div><p>Quét mã để vào phòng, hoặc nhập</p><b className="bigcode">{room.code}</b>{url && <Address url={url} />}</div>
        </section>
        <section className="card">
          <h2>{room.seats.length}/{SEATS} bé</h2>
          <Party s={s} />
          <ul className="seats">
            {Array.from({ length: SEATS }, (_, i) => {
              const p = room.seats.find((x) => x.seat === i)
              return p ? (
                <li key={i} style={{ borderColor: COLORS[i].hex }} data-ready={p.ready || undefined}><i aria-hidden="true">{BADGES[p.badge].icon}</i><span><b>{p.name}{p.seat === s.seat && ' (bé)'}</b>{room.host === i && <small>Chủ phòng</small>}<small style={{ color: COLORS[i].hex }}>{COLORS[i].mark} {!p.online ? 'mất kết nối' : p.ready ? 'sẵn sàng' : 'đang chờ'}</small></span></li>
              ) : <li key={i} className="free"><span>Ghế trống</span></li>
            })}
          </ul>
          <LookPicker onPick={net.look} />
          <Cottage s={s} net={net}/>
        </section>
        <section className="card">
          <h2>Cách chơi</h2>
          {!host && <p>Chủ phòng chọn cách chơi.</p>}
          <div className="gameFilters">{[['all','Tất cả'],['coop','Chơi đôi'],['vs','Đấu đôi'],['shop','Cửa hàng'],['base','Kệ & chợ']].map(([k,n])=><button aria-pressed={filter===k} key={k} onClick={()=>choose(k)}>{n}</button>)}</div>
          <p>Đang chọn · <b>{MODES[c.mode].name}</b></p>
          <div className="modes gameModes" role="group" aria-label="Cách chơi">{(Object.keys(MODES) as Mode[]).filter(m=>filter==='all'||filter===(isDuo(m)?together(m)?'coop':'vs':isShop(m)?'shop':'base')).map((m) => <button type="button" key={m} aria-pressed={c.mode === m} disabled={!host} onClick={() => net.config({ mode: m })}><b>{isDuo(m)&&duo[m].icon+' '}{MODES[m].name}</b><small>{MODES[m].text}</small></button>)}</div>
          {c.mode === 'market' && <div className="rulePicker">
            <h3>Luật đi chợ · {shoppingRules[current].name}</h3>
            <div className="ruleTabs">{aisles.map((g,i)=><button key={g.name} type="button" aria-pressed={category===i} onClick={()=>chooseGroup(i)}>{g.name} <small>{g.rules.length}</small></button>)}</div>
            <div className="modes" role="group" aria-label="Luật đi chợ">
              {aisles[category].rules.map(rule=><button key={rule} disabled={!host} aria-pressed={current===rule} onClick={()=>net.config({rule})}><b>{current===rule?'✓ ':''}{shoppingRules[rule].name}</b><small>{shoppingRules[rule].text}</small></button>)}
            </div>
            {current==='team'&&<p>{room.seats.map((x,i)=>(i%2?'🌸 ':'🍓 ')+x.name).join(' · ')}</p>}
          </div>}
          <div className="picks">
            {!isShop(c.mode) && c.mode !== 'market' && <label className="field"><span>Cỡ phòng</span><select value={c.size} disabled={!host} onChange={(e) => net.config({ size: +e.target.value })}>{SIZES.map((t, i) => <option key={t.name} value={i + 1}>{t.name} · {baysOf(i + 1) * CAP} ô</option>)}</select></label>}
            {c.mode !== 'free' && <label className="field"><span>{c.mode === 'blitz' ? 'Kệ đầu tiên' : 'Màn'}</span><select value={c.level} disabled={!host} onChange={(e) => net.config({ level: +e.target.value })}><option value={0}>Bốc thăm</option>{isShop(c.mode) ? levelsOf(c.mode,c.size).map(n=><option key={n} value={n}>{c.mode==='cup'?(n*2+1)+' vòng':'Màn '+n+(duoMode?'':' · '+shift(n))}</option>) : c.mode === 'market' ? levelsOf(c.mode, c.size).map((n) => <option key={n} value={n}>Màn {n} · {fairOf(n).title} · {tierName(n)}{['recipe','meal','weigh','plan'].includes(current)?'':', '+tierOf(n).lines+' dòng'}</option>)
              : CHAPTERS.map((ch) => { const l = levelsOf(c.mode, c.size).filter((n) => n >= ch.from && n <= ch.to); return l.length > 0 && <optgroup key={ch.from} label={ch.tier === 'dau' ? ch.name : `${ch.name} · ${TIER_NAMES[ch.tier]}`}>{l.map((n) => <option key={n} value={n}>Màn {n} · {about(n).title} · {about(n).cells} món</option>)}</optgroup> })}</select></label>}
          </div>
          {duoMode?<p>{c.mode==='cup'?'Cúp hai người · 45 giây mỗi vòng':'Hai người · 2 phút · '+MODES[c.mode].text}</p>:isShop(c.mode) ? <p>Cả phòng nhận cùng chuỗi đơn trong 90 giây. Mỗi đơn đúng được 1 điểm. Nhiều điểm nhất sẽ thắng!</p> : c.mode === 'market' ? <p>{shoppingRules[c.rule??'classic'].text} Bé tự chọn gian hàng trên bản đồ.</p> : isRace(c.mode) && <p>Mọi người cùng đề, cùng giỏ. Xếp xong thì bấm Kiểm tra, sai vẫn được sửa. Gợi ý tắt khi thi đấu.</p>}
        </section>
      </div>
      <div className="readybar">
        <p role="status">{wrongSize?'Trò này cần đúng 2 bé.':uneven?'Cần bé thứ 4 để chia đều hai đội.':room.seats.length < 2 ? 'Cần ít nhất hai bé để bắt đầu.' : waiting.length ? `Đang chờ ${waiting.map((x) => x.name).join(', ')}` : 'Bắt đầu thôi!'}</p>
        <Btn kind={me?.ready ? '' : 'main'} pressed={me?.ready} label={me?.ready ? 'Đã sẵn sàng' : 'Sẵn sàng'} disabled={wrongSize || uneven || s.link !== 'on'} onClick={() => net.ready(!me?.ready)} />
      </div>
    </main>
  )
}
