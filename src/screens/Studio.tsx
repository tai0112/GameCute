import { useEffect, useMemo, useRef, useState } from 'react'
import { COSMETIC } from '../data/cosmetics'
import { CAP, cellsOf, grade, hintCell, LAST, MAX, modelOf, nameOf, puzzle, SIZES, baysOf, type Board } from '../engine/studio'
import type { Action } from '../../shared/protocol'
import { apply, inverse, judge } from '../../shared/table'
import { getSave, go, update, useSave } from '../ui/store'
import { HowTo, RULE_TEXT, Sample } from '../ui/guide'
import { More } from '../ui/More'
import { Pinned, studioSheet } from '../ui/Pinned'
import { studioPlan } from '../engine/plan'
import { Stage, stillHeld, useBoard, type Held, type StageApi } from '../ui/Stage'
import { play } from '../ui/audio'
import './studio.css'

const SEEN = 'bbisummer-huong-dan'
const seen = () => { try { return localStorage.getItem(SEEN) === '1' } catch { return false } }
export default function Studio() {
  const { studio: s, settings } = useSave()
  const save = (patch: Partial<typeof s>) => update((all) => ({ studio: { ...all.studio, ...patch } }))
  const [free, setFree] = useState(false)
  const [sheet, setSheet] = useState<'sample' | 'howto' | null>(() => (seen() || s.stars.length ? null : 'howto'))
  const [msg, say] = useState(''), [held, hold] = useState<Held | null>(null), [flat, setFlat] = useState(false)
  const [past, setPast] = useState<Action[]>([]), [round, again] = useState(0)
  const [asked, ask] = useState(false), [hint, point] = useState<number | null>(null)
  const stage = useRef<StageApi>(null)
  const level = free ? 0 : s.level, g = level ? puzzle(level) : null, cells = cellsOf(level, s.size)
  const board = useMemo<Board>(() => (free ? s.free.slice(0, cells) : (s.drafts[level] ?? Array<null>(cells).fill(null))), [free, s.free, s.drafts, level, cells])
  const done = !free && s.sealed.includes(level), count = board.filter((x) => x !== null).length
  const plan = useMemo(() => studioPlan(level, cells), [level, cells])
  const now = stillHeld(held, level, board), model = now ? modelOf(level, now.id) : null

  useEffect(() => { hold(null); setPast([]); say(''); ask(false); point(null) }, [level, cells, round])
  // Gợi ý vị trí tự tắt sau hai giây.
  useEffect(() => { if (hint === null) return; const t = setTimeout(() => { point(null); say('') }, 2000); return () => clearTimeout(t) }, [hint])

  function write(next: Board) {
    if (free) save({ free: [...next, ...getSave().studio.free.slice(next.length)] })
    else save({ drafts: { ...getSave().studio.drafts, [level]: next }, sealed: getSave().studio.sealed.filter((n) => n !== level) })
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
    if (!r.ok) { say(`Đúng ${r.right} món, còn ${r.total - r.right} món sai hoặc thiếu.`); play('tap'); return }
    if (done) return
    save({ sealed: [...s.sealed, level], stars: s.stars.includes(level) ? s.stars : [...s.stars, level] })
    play('win')
  }
  function help() {
    if (!asked) { ask(true); say(RULE_TEXT[g!.rule]); return }
    if (!model) { say('Chọn một món trước, rồi bấm Gợi ý để xem một vị trí.'); return }
    const i = hintCell(level, board, model)
    if (i === undefined) { say('Các vị trí hợp với món này đã đủ rồi.'); return }
    stage.current?.bay(Math.floor(i / CAP)); point(i); say(`${COSMETIC.get(model)!.name} hợp với vị trí đang sáng.`)
  }
  const table = useBoard(level, board, act)
  const title = done ? 'Tủ xinh quá! Bạn đã hoàn thành màn này.' : msg || (model ? `${COSMETIC.get(model)!.name}${g && g.rule !== 'Đúng mẫu' ? ` · ${g.label(model)}` : ''}. Chạm chỗ trống để đặt.` : count === cells && !free ? 'Tủ đầy rồi. Bấm Kiểm tra nhé.' : !count ? 'Kéo thẳng món lên kệ' : free ? 'Bày thế nào cũng được' : 'Xếp theo bảng Mẫu nhé')
  const sheet3 = useMemo(() => (level ? studioSheet(level, RULE_TEXT[puzzle(level).rule]) : null), [level])
  const next = () => save({ level: s.level === MAX || s.level === LAST ? 1 : s.level + 1 })
  return (
    <main className="studio solo">
      <header>
        <button onClick={() => go('')} aria-label="Về phòng">‹</button>
        {free ? (
          <select aria-label="Cỡ phòng" value={s.size} onChange={(e) => save({ size: +e.target.value })}>{SIZES.map((t, i) => <option key={t.name} value={i + 1}>{t.name} · {baysOf(i + 1) * CAP} ô</option>)}</select>
        ) : (
          <select aria-label="Chọn màn" value={s.level} onChange={(e) => save({ level: +e.target.value })}>
            {[['100 màn', 1, MAX], ['Tủ lớn, tùy chọn', MAX + 1, LAST]].map(([name, a, b]) => (
              <optgroup key={name} label={name as string}>{Array.from({ length: +b - +a + 1 }, (_, j) => +a + j).map((n) => <option key={n} value={n}>{s.stars.includes(n) ? '★ ' : ''}Màn {n} · {nameOf(n)}{n > MAX ? ` · ${puzzle(n).target.length} món` : ''}</option>)}</optgroup>
            ))}
          </select>
        )}
        <strong className="tally" aria-label={`Đã đặt ${count} trên ${cells}`}>{count}/{cells}</strong>
        <More>
          <div className="seg2"><button aria-pressed={!free} onClick={() => setFree(false)}>Thử thách</button><button aria-pressed={free} onClick={() => setFree(true)}>Tự do</button></div>
          <button onClick={() => setSheet('howto')}>Cách xếp</button>
          <span className="hearts" aria-label={`Mochi đã tặng ${s.hearts} tim`}>♥ {s.hearts}</span>
        </More>
      </header>
      <Stage
        api={stage} plan={plan} {...table} epoch={`${level}:${cells}:${round}`} held={now} onHeld={(h) => { hold(h); if (h) { say(''); point(null) } }} locked={done}
        sample={sheet3 ? (v) => <Pinned sheet={sheet3} v={v} id={`${level}`} onBig={() => setSheet('sample')} /> : undefined}
        hint={hint} calm={settings.calm} flat={flat} onFlat={setFlat}
        line={
          <section className="sayline">
            <span aria-live="polite"><small>{free ? 'Phòng của Mây' : g!.rule}</small><b>{title}</b></span>
            {!done && <button aria-label="Hoàn tác" disabled={!past.length} onClick={undo}>↶</button>}
            {!done && now?.from != null && <button onClick={() => { act({ kind: 'store', item: now.id, from: now.from! }); hold(null) }}>Cất đi</button>}
            {!done && !free && now?.from == null && <button onClick={help}>Gợi ý</button>}
            {!done && !free && <button className="go" onClick={check}>Kiểm tra</button>}
          </section>
        }
        foot={done ? (
          <footer className="after">
            <button onClick={() => { const { [level]: _, ...drafts } = s.drafts; save({ drafts, sealed: s.sealed.filter((n) => n !== level) }); again(round + 1) }}>Chơi lại</button>
            <button aria-pressed="true" onClick={next}>{s.level === MAX || s.level === LAST ? 'Về màn 1' : 'Màn tiếp theo'}</button>
          </footer>
        ) : undefined}
      />
      {sheet === 'sample' && g && <Sample level={level} board={board} onClose={() => setSheet(null)} />}
      {sheet === 'howto' && <HowTo onClose={() => { setSheet(null); try { localStorage.setItem(SEEN, '1') } catch { /* Lần sau hiện lại cũng không sao. */ } }} />}
    </main>
  )
}
