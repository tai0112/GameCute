import {duo,isDuo,together,decor,prize} from '../../shared/duo'
import { useEffect, useState, type CSSProperties, type RefObject } from 'react'
import { isShop, shift } from '../../shared/shops'
import { spent, saving, subtotal, strategic, fairOf, audit, matched, money, priceOf, PRODUCT } from '../../shared/market'
import { BADGES, COLORS, following, isRace } from '../../shared/protocol'
import { puzzle } from '../engine/studio'
import type { Net, NetState } from '../net/client'
import type { Stats as Stats3D } from '../art/three'
import { play } from '../ui/audio'
import { Btn, Dialog } from '../ui/common'

export const clock = (ms: number, fine = false) => {
  const t = Math.max(0, ms)
  return `${Math.floor(t / 60_000)}:${fine ? ((t % 60_000) / 1000).toFixed(2).padStart(5, '0').replace('.', ',') : String(Math.floor((t % 60_000) / 1000)).padStart(2, '0')}`
}
/** Vẽ lại theo nhịp riêng để phần còn lại của màn hình không phải vẽ theo. */
export function useBeat(ms: number, on = true) {
  const [, set] = useState(0)
  useEffect(() => { if (!on) return; const t = setInterval(() => set((n) => n + 1), ms); return () => clearInterval(t) }, [ms, on])
}
export function Timer({ net, start, end, done }: { net: Net; start: number | null; end: number | null; done: number | null }) {
  useBeat(200, done === null)
  const now = net.now()
  const ms = done ?? (start === null ? 0 : end !== null ? Math.ceil((end - Math.max(now, start)) / 1000) * 1000 : now - start)
  return <time className="timer" data-hurry={(done === null && end !== null && now > start! && ms <= 15_000) || undefined}>{clock(ms)}</time>
}
export function Countdown({ net, start, go = 'Xếp thôi!' }: { net: Net; start: number | null; go?: string }) {
  const [, wake] = useState(0)
  const left = start === null ? null : start - net.now()
  useEffect(() => { if (left === null || left < -700) return; const t = setTimeout(() => wake((n) => n + 1), 80); return () => clearTimeout(t) })
  const n = left === null ? null : Math.ceil(left / 1000)
  const beep = n !== null && n <= 3 && n >= 0 ? n : null
  useEffect(() => { if (beep !== null) play(beep ? 'tap' : 'win') }, [beep])
  if (left === null || left < -700) return null
  return <div className="count3" role="status" key={beep}><i aria-hidden="true">🐱</i><b>{n! > 3 ? 'Chuẩn bị nhé' : n! > 0 ? n : go}</b></div>
}

/** Tiến độ mọi người. Số món đã đặt không nói đúng hay sai. */
export function Rivals({ s }: { s: NetState }) {
  const m = s.match!, room = s.room!, race = isRace(m.mode)
  return (
    <ul className="rivals" aria-label="Tiến độ">
      {m.progress.map((p) => {
        const who = room.seats.find((x) => x.seat === p.seat), full = Math.max(1, m.mode === 'coop' || m.mode === 'free' ? m.board.length : p.total)
        const text = p.finished !== null && race ? 'Xong!' : isShop(m.mode) ? `★ ${p.count}` : m.mode === 'blitz' ? `★${p.bank} +${p.count}` : race ? `${p.count}/${p.total}` : p.count
        return (
          <li key={p.seat} style={{ '--c': COLORS[p.seat].hex } as CSSProperties} data-me={p.seat === s.seat || undefined} data-off={!who?.online || who.left || undefined} title={who?.name}>
            <span><i aria-hidden="true">{who ? BADGES[who.badge].icon : '·'}</i><b>{COLORS[p.seat].mark} {room.config.rule==='team'?(m.progress.indexOf(p)%2?'🌸':'🍓'):''}{who?.name ?? 'Đã rời'}</b><em>{text}</em></span>
            <u><s style={{ width: `${(p.count / full) * 100}%` }} /></u>
          </li>
        )
      })}
    </ul>
  )
}
/** Hóa đơn đối chiếu: danh sách, số cần, số trong giỏ và tiền. */
function Receipt({ s }: { s: NetState }) {
  const shop = s.match?.shop
  if (!shop) return null
  const { fair, cart } = shop, bill = audit(fair, cart), extra = Object.keys(cart).filter((k) => !fair.list.some((l) => l.sku === k))
  const row = (sku: string, need: number) => { const p = PRODUCT.get(sku)!, n = cart[sku] ?? 0; return <tr key={sku} data-ok={n === need || undefined}><td>{n === need ? '✓' : '✗'} {p.name} <small>{p.size}</small></td><td>{n}/{need}</td><td>{money(shop.mission?subtotal(shop.mission,sku):p.price*n)}</td></tr> }
  return (
    <details className="receipt"><summary>Hóa đơn của bé · {matched(fair.list, cart)}/{fair.list.reduce((n, l) => n + l.qty, 0)} món đúng</summary>
      <table><tbody>{fair.list.map((l) => row(l.sku, l.qty))}{extra.map((k) => row(k, 0))} {!!shop.mission&&saving(shop.mission)>0&&<tr><th>Mã giảm</th><td/><td>−{money(saving(shop.mission))}</td></tr>}<tr><th>Tổng</th><td /><th>{money(shop.mission?spent(shop.mission)-saving(shop.mission):priceOf(cart))}</th></tr><tr><th>Ví</th><td /><th>{money(fair.budget)}</th></tr></tbody></table>
      {bill.issues.length > 0 && <ul className="tips">{bill.issues.map((x) => <li key={x}>{x}</li>)}</ul>}
    </details>
  )
}

export function Results({ net, s, onQuit }: { net: Net; s: NetState; onQuit: () => void }) {
  const r = s.match!.result!, room = s.room!, me = room.seats.find((x) => x.seat === s.seat), host = room.host === s.seat, race = isRace(r.mode)
  const first = r.ranks.filter((x) => x.rank === 1)
  const [hide, setHide] = useState(false)
  const teamWinners = new Set(first.map(x=>s.match!.progress.findIndex(p=>p.seat===x.seat)%2))
  const title = isDuo(r.mode)&&!r.won?'Hết giờ, mình thử lại nhé!':isDuo(r.mode)&&together(r.mode)?'Hai bé phối hợp thật ăn ý!':room.config.rule==='team' && first.length ? teamWinners.size===2?'Hai đội hòa nhau!':teamWinners.has(0)?'🍓 Đội Dâu thắng!':'🌸 Đội Hoa thắng!' : isShop(r.mode) && !r.won ? 'Hết giờ, chưa có đơn đúng' : !race ? (r.mode === 'free' ? 'Căn phòng xinh quá!' : r.won ? 'Cả nhóm xếp xong rồi!' : 'Tạm dừng ở đây nhé') : first.length > 1 ? `Đồng hạng: ${first.map((x) => x.name).join(', ')}` : first[0]?.seat === s.seat ? 'Bé thắng rồi!' : first[0] ? `${first[0].name} thắng ván này` : 'Hết giờ rồi, ván này chưa ai thắng'
  const next = following(r, room.config.size)
  const players = room.seats.filter(x => !x.left)
  const votes = players.filter(x => x.next)
  const waiting = players.filter(x => me?.next ? !x.next : !x.ready)
  if (hide) return <button className="showresult" onClick={() => setHide(false)}>Xem kết quả</button>
  return (
    <div className="results" role="dialog" aria-label="Kết quả"><div className="card">
      <h2>{title}</h2>
      {r.won&&(first.some(x=>x.seat===s.seat)||!race)&&<p>Quà nhà chung · {decor[prize(r.mode)]} Mở Nhà chung trong phòng chờ để trang trí.</p>}
      {s.match?.pair?.history.map(([a,b],k)=><p key={k}>{duo[s.match!.pair!.series[k]].name} · {a} — {b}</p>)}
      {next && <div className="nextRound">
        <Btn kind="main" pressed={!!me?.next} disabled={s.link !== 'on'} label={me?.next ? 'Đã chọn · Bấm để hủy' : next <= r.level ? 'Chơi từ màn đầu' : 'Màn tiếp theo'} onClick={() => net.nextLevel(s.match!.id, !me?.next)} />
        <strong>Màn {next} · {isDuo(r.mode)?r.mode==='cup'?2*next+1+' vòng':duo[r.mode].name:isShop(r.mode) ? shift(next) : r.mode === 'market' ? fairOf(next).title : puzzle(next).title}</strong>
        <small>{votes.length}/{players.length} bé chọn màn này · Cả nhóm chọn cùng màn để bắt đầu.</small>
      </div>}
      {r.mode === 'coop' && <p>{s.match!.level ? `Màn ${s.match!.level} · ${puzzle(s.match!.level).title} · ` : ''}{clock(r.time, true)}</p>}
      <ol>
        {r.ranks.map((x) => (
          <li key={x.seat} data-me={x.seat === s.seat || undefined}>
            {race && <b className="rank">{x.rank ?? '–'}</b>}<i aria-hidden="true">{BADGES[x.badge].icon}</i>
            <span><b>{room.config.rule==='team'?(s.match!.progress.findIndex(p=>p.seat===x.seat)%2?'🌸 ':'🍓 '):''}{x.name}</b><small style={{ color: COLORS[x.seat].hex }}>{COLORS[x.seat].mark} {strategic(room.config.rule) ? x.time===null?'Chưa thanh toán':x.count+' điểm' : x.rank === null && race && !isShop(r.mode) ? 'đã rời ván' : isShop(r.mode) || r.mode === 'blitz' ? `${x.count} điểm` : `${x.count} món ${race ? 'đúng' : ''}${x.time !== null ? ` · ${clock(x.time, true)}` : ''}`}</small></span>
          </li>
        ))}
      </ol>
      {strategic(room.config.rule)&&s.match!.shop&&<p>Đường của bé · {Math.round(s.match!.shop.distance??0)} bước · {s.match!.shop.returns??0} lần trả hàng. Mỗi bước trừ 1 điểm, mỗi lần trả trừ 5.</p>}
      <Receipt s={s} />
      {r.record && <p className="record">{r.record.fresh ? 'Kỷ lục mới của phòng: ' : 'Kỷ lục phòng: '}{r.record.text}</p>}
      <p role="status">{room.seats.filter((x) => !x.left).length < 2 ? 'Cần thêm một bé để chơi lại.' : me?.ready || me?.next ? `Đang chờ ${waiting.map((x) => x.name).join(', ')}` : ''}</p>
      <div className="row end">
        <Btn label="Về sảnh" onClick={onQuit} />
        <Btn label={isDuo(r.mode)?'Xem lại':isShop(r.mode) ? 'Xem quầy' : r.mode === 'market' ? 'Xem chợ' : 'Xem tủ'} onClick={() => setHide(true)} />
        {host && <Btn label="Đổi màn" onClick={net.lobby} />}
        <Btn kind={next ? '' : 'main'} pressed={me?.ready} label={me?.ready ? 'Đã chọn chơi lại' : 'Chơi lại'} onClick={() => net.ready(!me?.ready)} />
      </div>
      {!host && <p><small>Muốn chọn màn khác thì nhờ chủ phòng nhé.</small></p>}
    </div></div>
  )
}

export function Stats({ net, stage, resp, light, onLight, info, onEnd, onGuide, onClose }: { net: Net; stage: RefObject<{ stats: () => Stats3D | null } | null>; resp: RefObject<number[]>; light: boolean; onLight: (v: boolean) => void; info: string; onEnd?: () => void; onGuide?: () => void; onClose: () => void }) {
  useBeat(1000)
  const n = net.stats(), g = stage.current?.stats(), r = [...resp.current].sort((a, b) => a - b), at = (q: number) => r[Math.min(r.length - 1, Math.floor(r.length * q))] ?? 0
  const text = [
    `Khung hình: p50 ${g?.p50.toFixed(1) ?? '–'} ms, p95 ${g?.p95.toFixed(1) ?? '–'} ms, ${g?.slow ?? 0}/${g?.frames ?? 0} khung chậm hơn 34 ms, nấc nhẹ ${g?.level ?? '–'}`,
    `Phản hồi trên máy: p50 ${at(0.5).toFixed(0)} ms, p95 ${at(0.95).toFixed(0)} ms (${r.length} lần)`,
    `Máy chủ xác nhận: p50 ${n.ack50.toFixed(0)} ms, p95 ${n.ack95.toFixed(0)} ms (${n.acks} lần)`,
    `Đồng bộ lại: ${n.resyncs} lần`,
    `Ván: ${info}. Màn hình ${innerWidth}×${innerHeight} @${devicePixelRatio}`,
    navigator.userAgent,
  ].join('\n')
  return (
    <Dialog title="Tùy chọn và số đo" onClose={onClose}>
      <label className="switch"><span>Chế độ nhẹ (30 khung hình mỗi giây)</span><input type="checkbox" role="switch" checked={light} onChange={() => onLight(!light)} /></label>
      {onGuide && <Btn label="Cách xếp" onClick={onGuide} />}
      {onEnd && <Btn label="Kết thúc ván" onClick={onEnd} />}
      <h3>Số đo trên máy này</h3>
      <textarea className="measure" readOnly rows={9} value={text} onFocus={(e) => e.currentTarget.select()} aria-label="Số đo để sao chép" />
    </Dialog>
  )
}

/** Chế độ nhẹ nhớ theo máy, không nằm trong bản lưu. */
export function useLight() {
  const [light, set] = useState(() => { try { return localStorage.getItem('bbisummer-nhe') === '1' } catch { return false } })
  return [light, (v: boolean) => { set(v); try { localStorage.setItem('bbisummer-nhe', v ? '1' : '0') } catch { /* Chỉ mất lựa chọn khi tải lại. */ } }] as const
}
