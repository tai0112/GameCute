import { useEffect, useMemo, useRef, useState } from 'react'
import { COSMETIC } from '../data/cosmetics'
import { studioCoins } from '../data/shop'
import { about, BAY_NAMES, blank, CAP, cellsOf, grade, hintCell, LAST, MAX, modelOf, nameOf, OLD, partAt, puzzle, SIZES, baysOf, type Board } from '../engine/studio'
import type { Action } from '../../shared/protocol'
import { apply, inverse, judge } from '../../shared/table'
import { getSave, go, update, useSave } from '../ui/store'
import { HowTo, Sample } from '../ui/guide'
import { Booth } from '../ui/Booth'
import { unfold } from '../ui/common'
import { prizeLine } from '../engine/feast'
import { Chapters } from '../ui/Chapters'
import { More } from '../ui/More'
import { Pinned, studioSheet } from '../ui/Pinned'
import { studioPlan } from '../engine/plan'
import { ViewSwitch } from '../ui/Views'
import { Stage, stillHeld, useBoard, type Held, type StageApi } from '../ui/Stage'
import { CHAPTERS, chapterOf, TIER_NAMES } from '../data/chapters'
import { play } from '../ui/audio'
import './studio.css'

const SEEN = 'bbisummer-huong-dan'
const seen = () => { try { return localStorage.getItem(SEEN) === '1' } catch { return false } }
export default function Studio() {
  const { studio: s, settings, princess } = useSave()
  const save = (patch: Partial<typeof s>) => update((all) => ({ studio: { ...all.studio, ...patch } }))
  const [free, setFree] = useState(false)
  const [sheet, setSheet] = useState<'sample' | 'howto' | 'chapters' | null>(() => (seen() || s.stars.length ? null : 'howto'))
  const [msg, say] = useState(''), [held, hold] = useState<Held | null>(null)
  const [past, setPast] = useState<Action[]>([]), [round, again] = useState(0)
  const [asked, ask] = useState<number | null>(null), [hint, point] = useState<number | null>(null)
  const [shooting, shoot] = useState(false)
  const stage = useRef<StageApi>(null)
  // Ván dở từ bản trước chơi tiếp bằng đúng đề cũ; chơi lại hoặc bỏ dở thì sang đề mới.
  const level = free ? 0 : s.drafts[OLD + s.level] ? OLD + s.level : s.level, g = level ? puzzle(level) : null, cells = cellsOf(level, s.size)
  const board = useMemo<Board>(() => (free ? s.free.slice(0, cells) : (s.drafts[level] ?? blank(level, s.size))), [free, s.free, s.drafts, level, cells])
  const done = !free && s.sealed.includes(level), count = board.filter((x) => x !== null).length
  const plan = useMemo(() => studioPlan(level, cells), [level, cells])
  const now = stillHeld(held, level, board), model = now ? modelOf(level, now.id) : null

  useEffect(() => { hold(null); setPast([]); say(''); ask(null); point(null) }, [level, cells, round])
  // Gợi ý vị trí tự tắt sau hai giây.
  useEffect(() => { if (hint === null) return; const t = setTimeout(() => { point(null); say('') }, 2000); return () => clearTimeout(t) }, [hint])

  function write(next: Board) {
    if (free) save({ free: [...next, ...getSave().studio.free.slice(next.length)] })
    else {
      const now = getSave().studio, was = now.drafts[level] ?? blank(level, 0), touched = new Set(next.flatMap((x, i) => (x === was[i] ? [] : [partAt(level, i)])))
      save({ drafts: { ...now.drafts, [level]: next }, sealed: now.sealed.filter((n) => n !== level), parts: { ...now.parts, [level]: (now.parts[level] ?? []).filter((b) => !touched.has(b)) } })
    }
  }
  function act(a: Action, undoing = false) {
    if (done) return false
    const t = { level, board, owners: [], rev: 0 }, v = judge(t, a, 0)
    if (!v.ok) return false
    write(apply(t, v.changes, 1).board)
    setPast((p) => (undoing ? p.slice(0, -1) : [...p.slice(-99), a]))
    say(''); point(null); play(a.kind === 'store' ? 'back' : 'place')
    return true
  }
  function undo() { const a = past.at(-1); if (a) { hold(null); if (!act(inverse(a), true)) setPast((p) => p.slice(0, -1)) } }
  function check() {
    const r = grade(level, board)
    hold(null)
    save({ parts: { ...s.parts, [level]: r.parts } })
    if (!r.ok) { say(`${g!.parts.length > 1 && r.parts.length ? `Khoang ${r.parts.map((k) => BAY_NAMES[k]).join(', ')} xong rồi! ` : ''}Đúng ${r.right} món, còn ${r.total - r.right} món sai hoặc thiếu.`); play('tap'); return }
    if (done) return
    const first = !s.stars.includes(g!.level)
    const earned = studioCoins(g!.level, cells, first)
    update((x) => ({
      coins: x.coins + earned,
      studio: { ...x.studio, sealed: [...x.studio.sealed, level], stars: first ? [...x.studio.stars, g!.level] : x.studio.stars },
    }))
    say(`Tủ xinh quá! Bé nhận được +${earned} 🪙 xu!`)
    play('win'); stage.current?.party()
  }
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
  /** Chơi lại luôn dùng đề mới. Sao đã có vẫn giữ. */
  function fresh() { const { [level]: _, ...drafts } = s.drafts, { [level]: __, ...parts } = s.parts; save({ drafts, parts, sealed: s.sealed.filter((n) => n !== level) }); again(round + 1) }
  const table = useBoard(level, board, act)
  const title = done ? `Tủ xinh quá! ${prizeLine(g!.level, s.stars).replace('Mây', () => princess)}` : msg || (model ? `${COSMETIC.get(model)!.name}${g?.label(model) && g.rule !== 'Đúng mẫu' ? ` · ${g.label(model)}` : ''}. Chạm chỗ trống để đặt.` : count === cells && !free ? 'Tủ đầy rồi. Bấm Kiểm tra nhé.' : free ? (count ? 'Bày thế nào cũng được' : 'Kéo thẳng món lên kệ') : count === g!.start.filter((x) => x !== null).length ? (level > OLD ? 'Kéo thẳng món lên kệ' : g!.guide ? g!.guide.goal : g!.level % 10 === 1 ? chapterOf(g!.level).story : g!.parts[0].note) : g!.extra ? `Xếp theo bảng Mẫu. Giỏ có ${g!.extra} món dư.` : 'Xếp theo bảng Mẫu nhé')
  const sheet3 = useMemo(() => (level ? studioSheet(level) : null), [level])
  const next = () => save({ level: s.level === LAST ? 1 : s.level + 1 })
  if (shooting && done) return <Booth level={level} board={board} onClose={() => shoot(false)} />
  return (
    <main className="studio solo">
      <header>
        <button onClick={() => go('')} aria-label="Về phòng">‹</button>
        {free ? (
          <select aria-label="Cỡ phòng" value={s.size} onChange={(e) => save({ size: +e.target.value })}>{SIZES.map((t, i) => <option key={t.name} value={i + 1}>{t.name} · {baysOf(i + 1) * CAP} ô</option>)}</select>
        ) : (
          <select aria-label="Chọn màn" value={s.level} onChange={(e) => save({ level: +e.target.value })}>
            {CHAPTERS.map((c) => (
              <optgroup key={c.from} label={c.tier === 'dau' ? c.name : `${c.name} · ${TIER_NAMES[c.tier]}`}>{Array.from({ length: 10 }, (_, j) => c.from + j).map((n) => <option key={n} value={n}>{s.stars.includes(n) ? '★ ' : ''}Màn {n} · {about(n).title.replace('Mây', () => princess)}{n > MAX ? ` · ${about(n).cells} món` : ''}</option>)}</optgroup>
            ))}
          </select>
        )}
        <strong className="tally" aria-label={`Đã đặt ${count} trên ${cells}`}>{count}/{cells}</strong>
        <ViewSwitch />
        <More>
          <div className="seg2"><button aria-pressed={!free} onClick={() => setFree(false)}>Thử thách</button><button aria-pressed={free} onClick={() => setFree(true)}>Tự do</button></div>
          {!free && <button onClick={() => setSheet('chapters')}>Chọn chương</button>}
          <button onClick={() => setSheet('howto')}>Cách xếp</button>
          {level > OLD && <button onClick={fresh}>Đổi sang đề mới</button>}
          <span className="hearts" aria-label={`Mochi đã tặng ${s.hearts} tim`}>♥ {s.hearts}</span>
        </More>
      </header>
      <Stage
        api={stage} plan={plan} {...table} ok={!free && level ? s.parts[level] : undefined} epoch={`${level}:${cells}:${round}`} held={now} onHeld={(h) => { hold(h); if (h) { say(''); point(null) } }} locked={done}
        sample={sheet3 ? (v) => <Pinned sheet={sheet3} v={v} id={`${level}`} onBig={() => setSheet('sample')} ok={done ? undefined : s.parts[level]} /> : undefined}
        hint={hint} calm={settings.calm}
        line={
          <section className="sayline">
            <span aria-live="polite" title="Chạm để đọc hết" onClick={unfold}><small>{free ? `Phòng của ${princess}` : level > OLD ? `${g!.rule} · ván đang dở, đề cũ` : `${nameOf(g!.level)} · ${g!.title.replace('Mây', () => princess)}`}</small><b>{title}</b></span>
            {!done && <button aria-label="Hoàn tác" disabled={!past.length} onClick={undo}>↶</button>}
            {!done && now?.from != null && <button onClick={() => { act({ kind: 'store', item: now.id, from: now.from! }); hold(null) }}>Cất đi</button>}
            {!done && !free && now?.from == null && <button onClick={help}>Gợi ý</button>}
            {!done && !free && <button className="go" onClick={check}>Kiểm tra</button>}
          </section>
        }
        foot={done ? (
          <footer className="after">
            <button onClick={fresh}>Chơi lại</button>
            {<button onClick={() => shoot(true)}>Chụp ảnh</button>}
            <button aria-pressed="true" onClick={next}>{s.level === LAST ? 'Về màn 1' : 'Màn tiếp theo'}</button>
          </footer>
        ) : undefined}
      />
      {sheet === 'sample' && g && <Sample level={level} board={board} firstBay={stage.current?.at()} ok={s.parts[level]} onGo={(b) => stage.current?.bay(b)} onClose={() => setSheet(null)} />}
      {sheet === 'chapters' && <Chapters level={s.level} stars={s.stars} onPick={(n) => { save({ level: n }); setSheet(null) }} onClose={() => setSheet(null)} />}
      {sheet === 'howto' && <HowTo onClose={() => { setSheet(null); try { localStorage.setItem(SEEN, '1') } catch { /* Lần sau hiện lại cũng không sao. */ } }} />}
    </main>
  )
}
