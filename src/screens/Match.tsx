import { useEffect, useMemo, useRef, useState } from 'react'
import { COSMETIC } from '../data/cosmetics'
import { COLORS, isRace, MODES, type Action, type Reason } from '../../shared/protocol'
import { inverse, placed } from '../../shared/table'
import { BAY_NAMES, copyOf, hintCell, modelOf, partAt, puzzle } from '../engine/studio'
import type { Net, NetState } from '../net/client'
import { play } from '../ui/audio'
import { Confirm, unfold } from '../ui/common'
import { HowTo, Sample } from '../ui/guide'
import { Pinned, studioSheet } from '../ui/Pinned'
import { studioPlan } from '../engine/plan'
import { ViewSwitch } from '../ui/Views'
import { Stage, stillHeld, useBoard, type Held, type StageApi } from '../ui/Stage'
import { useSave } from '../ui/store'
import { Countdown, Results, Rivals, Stats, Timer, useLight } from './MatchParts'

export function Match({ net, s, onQuit, onRest }: { net: Net; s: NetState; onRest: () => void; onQuit: () => void }) {
  const { settings } = useSave()
  const room = s.room!, m = s.match!, race = isRace(m.mode), free = m.mode === 'free', host = room.host === s.seat
  const [held, hold] = useState<Held | null>(null), [past, setPast] = useState<Action[]>([])
  const [asked, ask] = useState<number | null>(null), [hint, point] = useState<number | null>(null)
  const [msg, say] = useState(''), [sheet, setSheet] = useState<'sample' | 'stats' | 'quit' | 'finish' | 'howto' | null>(null)
  const [light, setLight] = useLight(), [ready, setReady] = useState(false)
  const stage = useRef<StageApi>(null), resp = useRef<number[]>([])
  const view = useMemo(() => net.view()!, [net, s.table, s.pending, s.seat])
  const { level, board } = view.table, g = level ? puzzle(level) : null
  const now = stillHeld(held, level, board, s.seat), model = now ? modelOf(level, now.id) : null
  const mine = m.progress.find((p) => p.seat === s.seat), done = mine?.finished != null, locked = !!m.result || done
  const nameOfSeat = (seat?: number) => { const p = room.seats.find((x) => x.seat === seat); return p ? (p.seat === s.seat ? 'Bé' : `Bé ${p.name}`) : 'Một bé khác' }

  useEffect(() => { hold(null); setPast([]); ask(null); point(null); say(m.round ? `Kệ số ${m.round + 1}: ${puzzle(m.level).title}` : ''); setSheet(null) }, [m.id, m.round, m.level])
  const me = room.seats.find((x) => x.seat === s.seat)
  useEffect(() => { if (room.phase === 'loading' && s.link === 'on' && ready && !me?.loaded) net.loaded(m.id) }, [room.phase, s.link, ready, me?.loaded, m.id, net])
  const won = m.result?.won
  useEffect(() => { if (won !== undefined) play(won ? 'win' : 'back') }, [won, m.id])
  useEffect(() => { if (hint === null) return; const t = setTimeout(() => { point(null); say('') }, 2000); return () => clearTimeout(t) }, [hint])
  // Kiểm tra chỉ báo tổng số, không chỉ vị trí nào.
  useEffect(() => { const r = s.graded; if (r && !r.ok) say(`${r.by === s.seat ? '' : `${nameOfSeat(r.by)} kiểm tra: `}${r.parts?.length && (g?.parts.length ?? 0) > 1 ? `Khoang ${r.parts.map((k) => BAY_NAMES[k]).join(', ')} xong rồi! ` : ''}${r.by === s.seat ? 'Đúng' : 'đúng'} ${r.right} món, còn ${r.total - r.right} món sai hoặc thiếu.`) }, [s.graded?.n])

  const explain = (reason: Reason, by?: number) => {
    const who = nameOfSeat(by)
    return reason === 'item' ? `${who} vừa đặt món này rồi.` : reason === 'cell' ? `${who} vừa dùng chỗ này rồi.` : reason === 'moved' ? `${who} vừa di chuyển món này.` : reason === 'late' ? 'Hết giờ rồi.' : reason === 'early' ? 'Đợi đếm ngược xong nhé!' : 'Chưa đặt được món này.'
  }
  const retried = useRef(new Set<string>())
  useEffect(() => {
    net.onRefused = (r) => {
      const a = r.act
      setPast((p) => p.filter((x) => x !== a))
      if (r.reason === 'item' && a.kind === 'place') {
        // Còn bản sao khác cùng mẫu thì đặt luôn bản đó.
        const t = net.view()?.table, other = t && copyOf(t.level, modelOf(t.level, a.item), t.board, s.seat), k = `${m.id}:${a.item}:${a.to}`
        if (other !== undefined && !retried.current.has(k)) { retried.current.add(k); if (net.act({ ...a, item: other }).ok) return }
      }
      say(explain(r.reason, r.by)); play('back')
    }
    // Món đang cầm bị bạn khác lấy mất: nói rõ ai thay vì im lặng.
    net.onPatch = (p) => {
      if (p.by === s.seat || !held) return
      const t = net.view()?.table
      if (t && !stillHeld(held, t.level, t.board, s.seat)) { hold(null); say(`${nameOfSeat(p.by)} vừa ${held.from === null ? 'đặt' : 'di chuyển'} món này rồi.`) }
    }
    return () => { net.onRefused = () => {}; net.onPatch = () => {} }
  })
  function act(a: Action, undoing = false) {
    const t0 = window.event?.timeStamp || performance.now(), r = net.act(a)
    if (!r.ok) { say(undoing ? `${nameOfSeat(r.by)} vừa thay đổi chỗ này nên mình không hoàn tác được.` : explain(r.reason, r.by)); play('back'); return false }
    if (!undoing) setPast((p) => [...p.slice(-99), a])
    point(null); say(''); play(a.kind === 'store' ? 'back' : 'place')
    requestAnimationFrame(() => requestAnimationFrame((t) => { resp.current.push(t - t0); if (resp.current.length > 500) resp.current.shift() }))
    return true
  }
  function undo() { const a = past.at(-1); if (a) { hold(null); setPast((p) => p.slice(0, -1)); act(inverse(a), true) } }
  function help() {
    if (!g) return
    const bay = Math.max(0, stage.current?.at() ?? 0)
    if (asked !== bay || !model) {
      ask(bay)
      if (g.cells) setSheet('sample')
      else say(g.parts[bay].note)
      return
    }
    const i = hintCell(level, board, model)
    if (i === undefined) { say(g!.extra ? 'Món này không cần tới, cứ để lại trong giỏ.' : 'Các vị trí hợp với món này đã đủ rồi.'); return }
    stage.current?.bay(partAt(level, i)); point(i); say(`${COSMETIC.get(model)!.name} hợp với vị trí đang sáng.`)
  }
  const plan = useMemo(() => studioPlan(level, board.length), [level, board.length]), table = useBoard(level, board, act, s.seat)
  // Tim của bất kỳ ai chỉ làm Mochi giật tai và ngẩng lên tại chỗ.
  useEffect(() => { if (s.pets) stage.current?.cheer() }, [s.pets])
  const love = () => { net.love(); play('tap') }
  const total = board.length, count = placed(view.table), checking = s.pending.some((p) => p.op.act.kind === 'check')
  const line = done && !m.result ? 'Bé về đích rồi! Đợi các bé khác nhé.' : msg || (model ? `${COSMETIC.get(model)!.name}${g && g.rule !== 'Đúng mẫu' ? ` · ${g.label(model)}` : ''}. Chạm chỗ trống để đặt.` : count === total && g ? 'Tủ đầy rồi. Bấm Kiểm tra nhé.' : !count ? 'Kéo thẳng món lên kệ' : g ? 'Xếp theo bảng Mẫu nhé' : 'Bày thế nào cũng được')
  const mau = useMemo(() => (level ? studioSheet(level) : null), [level])
  return (
    <main className="studio net" data-mode={m.mode}>
      <header>
        <button aria-label="Rời phòng" onClick={() => setSheet('quit')}>‹</button>
        {m.start !== null && !m.result && <button className="restRound" onClick={onRest}>Về phòng</button>}
        <Rivals s={s} />
        {!free && <Timer net={net} start={m.start} end={m.end} done={m.result ? m.result.time : null} />}
        <ViewSwitch />
      </header>
      <Stage
        api={stage} plan={plan} {...table} still epoch={`${m.id}:${s.epoch}`} held={now} onHeld={(h) => { hold(h); if (h) { say(''); point(null) } }} locked={locked}
        sample={mau ? (v) => <Pinned sheet={mau} v={v} id={`${m.id}:${m.round}`} onBig={() => setSheet('sample')} /> : undefined}
        hint={hint} wait={view.wait} calm={settings.calm} light={light} onReady={() => setReady(true)} empty={m.result ? <p>Ván đã kết thúc.</p> : undefined}
        line={
          <section className="sayline">
            <span aria-live="polite" title="Chạm để đọc hết" onClick={unfold}><small>{MODES[m.mode].name}{g && ` · ${g.title}`} · <strong>{count}/{total}</strong></small><b>{line}</b></span>
            {!locked && <button aria-label="Hoàn tác" disabled={!past.length} onClick={undo}>↶</button>}
            {!locked && now?.from != null && <button onClick={() => { act({ kind: 'store', item: now.id, from: now.from! }); hold(null) }}>Cất đi</button>}
            {!locked && !race && !free && now?.from == null && <button onClick={help}>Gợi ý</button>}
            {!locked && g && <button className="go" disabled={checking} onClick={() => { hold(null); net.check() }}>Kiểm tra</button>}
            {free && host && !m.result && now?.from == null && <button className="go" onClick={() => setSheet('finish')}>Hoàn tất</button>}
          </section>
        }
      >
        <div className="corner">
          <button aria-label="Gửi tim cho cả phòng" onClick={love}>♥</button>
          <button aria-label="Tùy chọn và số đo" onClick={() => setSheet('stats')}>⋯</button>
        </div>
        <div className="fx" aria-hidden="true">
          {s.marks.map((k) => { const at = stage.current?.locate(k.cell); return at && <span key={k.id} className="pawmark" style={{ left: at.x, top: at.y, color: COLORS[k.seat].hex }}>🐾<b>{COLORS[k.seat].mark}</b></span> })}
          {s.hearts.map((k) => <span key={k.id} className="love" style={{ left: `calc(50% + ${(k.cell - 2) * 22}px)`, color: COLORS[k.seat].hex }}>♥<b>{COLORS[k.seat].mark}</b></span>)}
        </div>
        {room.phase === 'loading' && <div className="count3" role="status"><i aria-hidden="true">🐱</i><b>Đang chuẩn bị phòng</b><small>{room.seats.filter((x) => !x.loaded).map((x) => x.name).join(', ')}</small></div>}
        {m.start !== null && !m.result && <Countdown key={m.id} net={net} start={m.start} />}
      </Stage>
      {m.result && <Results net={net} s={s} onQuit={onQuit} />}
      {sheet === 'sample' && g && <Sample level={level} board={board} firstBay={stage.current?.at()} onGo={(b) => stage.current?.bay(b)} onClose={() => setSheet(null)} />}
      {sheet === 'howto' && <HowTo race={race} onClose={() => setSheet(null)} />}
      {sheet === 'quit' && <Confirm title="Rời phòng?" text={m.result ? 'Bé có thể vào lại bằng mã phòng.' : 'Ván đang chơi. Rời bây giờ thì bé không vào lại ván này được.'} yes="Rời phòng" onYes={onQuit} onClose={() => setSheet(null)} />}
      {sheet === 'finish' && <Confirm title={free ? 'Phòng đã xinh rồi?' : 'Kết thúc ván này?'} text={free ? 'Cả nhóm sẽ dừng trang trí và xem thành quả.' : 'Cả nhóm sẽ dừng xếp ở đây.'} yes="Hoàn tất" onYes={net.finish} onClose={() => setSheet(null)} />}
      {sheet === 'stats' && <Stats net={net} stage={stage} resp={resp} light={light} onLight={setLight} info={`${m.progress.length} người, ${count}/${total} món`} onGuide={() => setSheet('howto')} onEnd={host && !race && !free && !m.result ? () => setSheet('finish') : undefined} onClose={() => setSheet(null)} />}
    </main>
  )
}
