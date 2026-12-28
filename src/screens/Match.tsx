import { useEffect, useMemo, useRef, useState } from 'react'
import { CosmeticIcon } from '../art/Cosmetic'
import { COSMETIC } from '../data/cosmetics'
import { BADGES, COLORS, isRace, itemsOf, MODES, puzzle, type Reason } from '../../shared/protocol'
import { placed } from '../../shared/table'
import { CAP, nameOf } from '../engine/studio'
import type { Net, NetState } from '../net/client'
import { play } from '../ui/audio'
import { Btn, Confirm, Dialog } from '../ui/common'
import { Stage, Tray, type StageApi } from '../ui/Stage'
import { useSave } from '../ui/store'

const clock = (ms: number, fine = false) => {
  const t = Math.max(0, ms)
  return `${Math.floor(t / 60_000)}:${fine ? ((t % 60_000) / 1000).toFixed(2).padStart(5, '0').replace('.', ',') : String(Math.floor((t % 60_000) / 1000)).padStart(2, '0')}`
}
/** Vẽ lại theo nhịp riêng để phần còn lại của màn hình không phải vẽ theo. */
function useBeat(ms: number, on = true) {
  const [, set] = useState(0)
  useEffect(() => { if (!on) return; const t = setInterval(() => set((n) => n + 1), ms); return () => clearInterval(t) }, [ms, on])
}
function Timer({ net, start, end, done }: { net: Net; start: number | null; end: number | null; done: number | null }) {
  useBeat(200, done === null)
  const now = net.now()
  const ms = done ?? (start === null ? 0 : end !== null ? Math.ceil((end - Math.max(now, start)) / 1000) * 1000 : now - start)
  return <time className="timer" data-hurry={(done === null && end !== null && now > start! && ms <= 15_000) || undefined}>{clock(ms)}</time>
}
function Countdown({ net, start }: { net: Net; start: number | null }) {
  const [, wake] = useState(0)
  const left = start === null ? null : start - net.now()
  useEffect(() => { if (left === null || left < -700) return; const t = setTimeout(() => wake((n) => n + 1), 80); return () => clearTimeout(t) })
  const n = left === null ? null : Math.ceil(left / 1000)
  const beep = n !== null && n <= 3 && n >= 0 ? n : null
  useEffect(() => { if (beep !== null) play(beep ? 'tap' : 'win') }, [beep])
  if (left === null || left < -700) return null
  return <div className="count3" role="status" key={beep}><i aria-hidden="true">🐱</i><b>{n! > 3 ? 'Chuẩn bị nhé' : n! > 0 ? n : 'Xếp thôi!'}</b></div>
}

export function Match({ net, s, onQuit }: { net: Net; s: NetState; onQuit: () => void }) {
  const { settings } = useSave()
  const room = s.room!, m = s.match!, race = isRace(m.mode), free = m.mode === 'free', host = room.host === s.seat
  const [flat, setFlat] = useState(false), [focus, setFocus] = useState(0), [angle, turn] = useState(0)
  const [chosen, choose] = useState(''), [source, lift] = useState(-1), [assist, guide] = useState(false)
  const [msg, say] = useState(''), [sheet, setSheet] = useState<'sample' | 'stats' | 'quit' | 'finish' | null>(null)
  const [light, setLight] = useState(() => { try { return localStorage.getItem('bbisummer-nhe') === '1' } catch { return false } })
  const [ready, setReady] = useState('')
  const stage = useRef<StageApi>(null), resp = useRef<number[]>([])
  const view = useMemo(() => net.view()!, [net, s.table, s.pending, s.seat])
  const items = itemsOf(m.level), g = m.level ? puzzle(m.level) : null
  // Cảnh giữ nguyên suốt ván, kể cả khi đua 90 giây đổi kệ.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const scene = useMemo(() => ({ size: free || m.mode === 'blitz' ? m.size : Math.ceil(m.board.length / CAP), chapter: m.level ? Math.floor((m.level - 1) / 10) : 0 }), [m.id])
  const key = `${scene.size}:${scene.chapter}:${flat}`
  const board = useMemo(() => view.table.board.map((i) => (i === null ? null : items[i])), [view, items])
  const bag = useMemo(() => { const used = new Set(view.table.board); return items.filter((_, i) => !used.has(i)) }, [view, items])
  // Kệ chung không tự chọn hộ món khác, tránh đặt nhầm khi món đang cầm vừa bị lấy mất.
  const model = source >= 0 ? board[source] : bag.includes(chosen) ? chosen : race ? (bag[0] ?? null) : null
  const fits = board.flatMap((id, i) => (!id && model && (!g || g.fits(i, model)) ? [i] : []))
  const nameOfSeat = (seat?: number) => { const p = room.seats.find((x) => x.seat === seat); return p ? (p.seat === s.seat ? 'Bạn' : `Bạn ${p.name}`) : 'Một bạn khác' }

  useEffect(() => { choose(''); lift(-1); guide(false); setFocus(0); turn(0); say(m.round ? `Kệ số ${m.round + 1}: ${puzzle(m.level).rule.toLowerCase()}` : ''); setSheet(null) }, [m.id, m.round, m.level])
  const me = room.seats.find((x) => x.seat === s.seat)
  useEffect(() => { if (room.phase === 'loading' && s.link === 'on' && ready === key && !me?.loaded) net.loaded(m.id) }, [room.phase, s.link, ready, key, me?.loaded, m.id, net])
  const won = m.result?.won
  useEffect(() => { if (won !== undefined) play(won ? 'win' : 'back') }, [won, m.id])

  const explain = (reason: Reason, by?: number, cell?: number) => {
    const who = by === s.seat ? 'Bạn' : nameOfSeat(by)
    return reason === 'item' ? `${who} vừa đặt món này rồi.` : reason === 'cell' ? `${who} vừa dùng ô này rồi.` : reason === 'moved' ? `${who} vừa di chuyển món này.`
      : reason === 'wrong' ? `Ô này cần ${g && cell !== undefined ? g.label(g.target[cell]) : 'món khác'}. Món đã về giỏ.` : reason === 'locked' ? 'Món này đã ở đúng chỗ.' : reason === 'late' ? 'Hết giờ rồi.' : reason === 'early' ? 'Đợi đếm ngược xong nhé!' : 'Chưa đặt được món này.'
  }
  /** Lấy bản sao còn trống của mẫu; mỗi ghế ưu tiên một bản khác nhau để đỡ tranh. */
  const copy = (id: string) => { const b = net.view()?.table.board ?? [], list = items.flatMap((x, i) => (x === id && !b.includes(i) ? [i] : [])); return list[s.seat % list.length] }
  const retried = useRef(new Set<string>())
  useEffect(() => {
    net.onRefused = (r) => {
      const cell = r.act.kind === 'store' ? r.act.from : r.act.to
      if (r.reason === 'item' && r.act.kind === 'place') {
        // Còn bản sao khác cùng mẫu thì đặt luôn bản đó.
        const other = copy(items[r.act.item]), k = `${m.id}:${r.act.item}:${cell}`
        if (other !== undefined && !retried.current.has(k)) { retried.current.add(k); if (net.act({ kind: 'place', item: other, to: cell }).ok) return }
      }
      say(explain(r.reason, r.by, cell)); play('back')
    }
    return () => { net.onRefused = () => {} }
  })
  function send(act: Parameters<Net['act']>[0], cell: number) {
    const t0 = window.event?.timeStamp || performance.now()
    const r = net.act(act)
    if (!r.ok) { say(explain(r.reason, r.by, cell)); play('back'); return }
    lift(-1); guide(false); say(''); play('place')
    requestAnimationFrame(() => requestAnimationFrame((t) => { resp.current.push(t - t0); if (resp.current.length > 500) resp.current.shift() }))
  }
  function act(i: number, id = model) {
    if (i === -1) { net.love(); play('tap'); return }
    if (i >= board.length || m.result) return
    if (!flat && focus === -1) { setFocus(Math.floor(i / CAP)); return }
    const there = view.table.board[i]
    if (there !== null) {
      if (!free) { say(`${COSMETIC.get(items[there])!.name} đã ở đúng chỗ.`); return }
      if (source >= 0 && source !== i) { const item = view.table.board[source]; if (item !== null) send({ kind: 'move', item, from: source, to: i, other: there }, i); return }
      if (source === i) { lift(-1); say(''); return }
      lift(i); choose(''); say('Chọn ô để di chuyển hoặc đổi chỗ.'); play('lift')
      return
    }
    if (source >= 0) { const item = view.table.board[source]; if (item !== null) send({ kind: 'move', item, from: source, to: i, other: null }, i); else lift(-1); return }
    if (!id) { say('Chọn mỹ phẩm trong giỏ trước nhé!'); return }
    const item = copy(id)
    if (item === undefined) { say('Món này vừa hết trong giỏ.'); play('back'); return }
    send({ kind: 'place', item, to: i }, i)
  }
  // Món đang cầm hoặc đang nhấc bị bạn khác lấy mất: nói rõ ai thay vì im lặng.
  const held = useRef({ chosen, source })
  held.current = { chosen, source }
  useEffect(() => {
    net.onPatch = (p) => {
      if (p.by === s.seat) return
      const { chosen: c, source: from } = held.current
      if (from >= 0 && p.changes.some(([i]) => i === from)) { lift(-1); say(`${nameOfSeat(p.by)} vừa di chuyển món này.`) }
      else if (c && p.changes.some(([, i]) => i !== null && items[i] === c) && copy(c) === undefined) { choose(''); say(`${nameOfSeat(p.by)} vừa đặt món này rồi.`) }
    }
    return () => { net.onPatch = () => {} }
  })

  const total = m.board.length, mine = m.progress.find((p) => p.seat === s.seat)
  const line = msg || (model ? COSMETIC.get(model)!.name + (g ? ` · ${g.label(model)}` : '') : 'Chọn một món rồi chạm lên kệ')
  const where = (i: number) => stage.current?.locate(i)
  const done = mine?.finished !== null && mine?.finished !== undefined
  return (
    <main className="studio net" data-mode={m.mode}>
      <header>
        <button aria-label="Rời phòng" onClick={() => setSheet('quit')}>‹</button>
        <ul className="rivals" aria-label="Tiến độ">
          {m.progress.map((p) => {
            const who = room.seats.find((x) => x.seat === p.seat)
            const full = m.mode === 'blitz' ? Math.max(1, ...m.progress.map((x) => x.count)) : p.total
            return (
              <li key={p.seat} style={{ '--c': COLORS[p.seat].hex } as React.CSSProperties} data-me={p.seat === s.seat || undefined} data-off={!who?.online || who.left || undefined} title={who?.name}>
                <span><i aria-hidden="true">{who ? BADGES[who.badge].icon : '·'}</i><b>{COLORS[p.seat].mark} {who?.name ?? 'Đã rời'}</b><em>{p.finished !== null && race ? 'Xong!' : race && m.mode === 'race' ? `${p.count}/${p.total}` : p.count}</em></span>
                <u><s style={{ width: `${(p.count / full) * 100}%` }} /></u>
              </li>
            )
          })}
        </ul>
        {free ? null : <Timer net={net} start={m.start} end={m.end} done={m.result ? m.result.time : null} />}
      </header>
      <Stage
        api={stage} board={board} size={scene.size} chapter={scene.chapter} focus={focus} onFocus={setFocus} angle={angle} onTurn={turn} calm={settings.calm} light={light} zoom
        marks={free ? (model ? fits : []) : assist && !race ? fits : []} shelfHint={race ? [] : fits} wait={view.wait} pet={s.pets} flat={flat} onFlat={setFlat} onCell={act} onReady={() => setReady(key)}
      >
        {g && <button className="flatSwitch sample" onClick={() => setSheet('sample')}>Xem mẫu</button>}
        <div className="fx" aria-hidden="true">
          {s.marks.map((k) => { const at = where(k.cell); return at && <span key={k.id} className="pawmark" style={{ left: at.x, top: at.y, color: COLORS[k.seat].hex }}>🐾<b>{COLORS[k.seat].mark}</b></span> })}
          {s.hearts.map((k) => <span key={k.id} className="love" style={{ left: `calc(50% + ${(k.cell - 2) * 22}px)`, color: COLORS[k.seat].hex }}>♥<b>{COLORS[k.seat].mark}</b></span>)}
        </div>
        {room.phase === 'loading' && <div className="count3" role="status"><i aria-hidden="true">🐱</i><b>Đang chuẩn bị phòng</b><small>{room.seats.filter((x) => !x.loaded).map((x) => x.name).join(', ')}</small></div>}
        {m.start !== null && !m.result && <Countdown key={m.id} net={net} start={m.start} />}
      </Stage>
      <section aria-live="polite" className="sayline">
        <span><small>{MODES[m.mode].name}{g ? ` · ${g.rule} · ${placed(view.table)}/${total}` : ` · ${placed(view.table)}/${total}`}</small><b>{done && !m.result ? 'Bạn về đích rồi! Đợi các bạn nhé.' : line}</b></span>
        {source >= 0 && <button onClick={() => { const item = view.table.board[source]; if (item !== null) send({ kind: 'store', item, from: source }, source) }}>Cất đi</button>}
        {!race && !free && !m.result && <button onClick={() => { if (!model) say('Chọn mỹ phẩm trong giỏ trước nhé!'); else if (fits.length) { guide(true); setFocus(Math.floor(fits[0] / CAP)); say('Chạm ô xanh để đặt đồ nhé!') } }}>Gợi ý</button>}
        {free && host && !m.result && source < 0 && <button onClick={() => setSheet('finish')}>Hoàn tất</button>}
        <button aria-label="Gửi tim cho cả phòng" onClick={() => { net.love(); play('tap') }}>♥</button>
        <button aria-label="Tùy chọn và số đo" onClick={() => setSheet('stats')}>⋯</button>
      </section>
      <Tray bag={m.result ? [] : bag} model={model} onSelect={(id) => { choose(id); lift(-1); say(''); play('lift') }} onDrop={(x, y, id) => { const i = stage.current?.pick(x, y); if (i !== undefined && i >= 0) act(i, id) }} empty={<p>{m.result ? 'Ván đã kết thúc.' : 'Giỏ đã trống.'}</p>} />
      {m.result && <Results net={net} s={s} onQuit={onQuit} />}
      {sheet === 'sample' && g && (
        <Dialog title={`${g.rule} · Màn ${m.level}`} onClose={() => setSheet(null)}>
          <p>Đây là một cách xếp đúng, ai trong phòng cũng xem được như nhau.</p>
          {Array.from({ length: Math.ceil(total / CAP) }, (_, k) => <div key={k} className="studioSample"><h3>Kệ {k + 1}</h3><div className="flat">{g.target.slice(k * CAP, k * CAP + CAP).map((id, i) => <span key={i} title={g.label(id)}><CosmeticIcon model={id} size={0.54} /><small>{g.label(id)}</small></span>)}</div></div>)}
        </Dialog>
      )}
      {sheet === 'quit' && <Confirm title="Rời phòng?" text={m.result ? 'Bạn có thể vào lại bằng mã phòng.' : 'Ván đang chơi. Rời bây giờ thì bạn không vào lại ván này được.'} yes="Rời phòng" onYes={onQuit} onClose={() => setSheet(null)} />}
      {sheet === 'finish' && <Confirm title="Phòng đã xinh rồi?" text="Cả nhóm sẽ dừng trang trí và xem thành quả." yes="Hoàn tất" onYes={net.finish} onClose={() => setSheet(null)} />}
      {sheet === 'stats' && <Stats net={net} stage={stage} resp={resp} light={light} onLight={(v) => { setLight(v); try { localStorage.setItem('bbisummer-nhe', v ? '1' : '0') } catch { /* Chỉ mất lựa chọn khi tải lại. */ } }} info={`${m.progress.length} người, ${placed(view.table)}/${total} món`} onEnd={host && !race && !free && !m.result ? () => setSheet('finish') : undefined} onClose={() => setSheet(null)} />}
    </main>
  )
}

function Results({ net, s, onQuit }: { net: Net; s: NetState; onQuit: () => void }) {
  const r = s.match!.result!, room = s.room!, me = room.seats.find((x) => x.seat === s.seat), host = room.host === s.seat, race = isRace(r.mode)
  const first = r.ranks.filter((x) => x.rank === 1)
  const [hide, setHide] = useState(false)
  const title = !race ? (r.mode === 'free' ? 'Căn phòng xinh quá!' : r.won ? 'Cả nhóm xếp xong rồi!' : 'Tạm dừng ở đây nhé') : first.length > 1 ? `Đồng hạng: ${first.map((x) => x.name).join(', ')}` : first[0]?.seat === s.seat ? 'Bạn thắng rồi!' : `${first[0]?.name ?? 'Không ai'} thắng ván này`
  const waiting = room.seats.filter((x) => !x.left && !x.ready)
  if (hide) return <button className="showresult" onClick={() => setHide(false)}>Xem kết quả</button>
  return (
    <div className="results" role="dialog" aria-label="Kết quả"><div className="card">
      <h2>{title}</h2>
      {r.mode === 'coop' && <p>{s.match!.level ? `Màn ${s.match!.level} · ${nameOf(s.match!.level)} · ` : ''}{clock(r.time, true)}</p>}
      <ol>
        {r.ranks.map((x) => (
          <li key={x.seat} data-me={x.seat === s.seat || undefined}>
            {race && <b className="rank">{x.rank ?? '–'}</b>}<i aria-hidden="true">{BADGES[x.badge].icon}</i>
            <span><b>{x.name}</b><small style={{ color: COLORS[x.seat].hex }}>{COLORS[x.seat].mark} {x.rank === null && race ? 'đã rời ván' : r.mode === 'blitz' ? `${x.count} điểm` : `${x.count} món${x.time !== null ? ` · ${clock(x.time, true)}` : ''}`}</small></span>
          </li>
        ))}
      </ol>
      {r.record && <p className="record">{r.record.fresh ? 'Kỷ lục mới của phòng: ' : 'Kỷ lục phòng: '}{r.record.text}</p>}
      <p role="status">{room.seats.filter((x) => !x.left).length < 2 ? 'Cần thêm một bạn để chơi lại.' : me?.ready ? `Đang chờ ${waiting.map((x) => x.name).join(', ')}` : ''}</p>
      <div className="row end">
        <Btn label="Về sảnh" onClick={onQuit} />
        <Btn label="Xem kệ" onClick={() => setHide(true)} />
        {host && <Btn label="Đổi màn" onClick={net.lobby} />}
        <Btn kind="main" pressed={me?.ready} label={me?.ready ? 'Đã chọn chơi lại' : 'Chơi lại'} onClick={() => net.ready(!me?.ready)} />
      </div>
      {!host && <p><small>Muốn đổi màn thì nhờ chủ phòng nhé.</small></p>}
    </div></div>
  )
}

function Stats({ net, stage, resp, light, onLight, info, onEnd, onClose }: { net: Net; stage: React.RefObject<StageApi | null>; resp: React.RefObject<number[]>; light: boolean; onLight: (v: boolean) => void; info: string; onEnd?: () => void; onClose: () => void }) {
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
      {onEnd && <Btn label="Kết thúc ván" onClick={onEnd} />}
      <h3>Số đo trên máy này</h3>
      <textarea className="measure" readOnly rows={9} value={text} onFocus={(e) => e.currentTarget.select()} aria-label="Số đo để sao chép" />
    </Dialog>
  )
}
