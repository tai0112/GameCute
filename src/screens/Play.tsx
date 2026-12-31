import { useEffect, useMemo, useRef, useState } from 'react'
import { PlanShot, ShelfShot } from '../art/pictures'
import { MochiIcon } from '../art/Room'
import type { Item } from '../art/world'
import { COSMETIC } from '../data/cosmetics'
import { LEVEL, LEVELS } from '../data/levels'
import { LEVEL_REWARDS } from '../data/rewards'
import { playCoins } from '../data/shop'
import { INSIDE, levelPlan, SHELF, TIER, type Plan } from '../engine/plan'
import { OLD } from '../engine/studio'
import { cells, check, hint, pieces, type Placement } from '../engine/rules'
import { play } from '../ui/audio'
import { feastName } from '../engine/feast'
import { Btn, Dialog, keepPhoto, RewardList, snapNow, unfold } from '../ui/common'
import { Stage, type Good, type Held, type StageApi, type Target } from '../ui/Stage'
import { ViewSwitch } from '../ui/Views'
import { levelSheet, Pinned } from '../ui/Pinned'
import { getSave, go, update, useSave } from '../ui/store'
import { levelLayout } from './Levels'
import './studio.css'

/** Màn theo mẫu trên tủ 3D. Luật, gợi ý và quà không đổi; ở đây chỉ đổi mã món sang mã ô của tủ. */
export function Play({ id }: { id: number }) {
  // Ván dở của đề bản trước được chơi nốt bằng đúng đề đó.
  const [no] = useState(() => (getSave().drafts[OLD + id] ? OLD + id : id)), level = LEVEL.get(no)!
  const list = useMemo(() => pieces(level), [level])
  const all = useMemo(() => cells(level), [level])
  const save = useSave()
  const [placement, setPlacement] = useState<Placement>(() => getSave().drafts[no] ?? {})
  const [held, hold] = useState<Held | null>(null)
  const [msg, setMsg] = useState(level.note.replace('Mây', () => save.princess))
  const [glow, setGlow] = useState<string | null>(null), [asked, ask] = useState(false)
  const [past, setPast] = useState<Placement[]>([])
  const guide = level.rule === 'exact' ? level.guide : null
  const [sample, setSample] = useState(false)
  const stage = useRef<StageApi>(null)
  const [win, setWin] = useState<{ first: boolean; earned: number } | null>(null)
  const [locked, setLocked] = useState(false)
  const rows = level.solution.length, sheet = useMemo(() => levelSheet(level), [level])

  // Mã số của món là thứ tự trong danh sách bản sao, nên hai món cùng mẫu vẫn là hai món khác nhau.
  const cellNo = useMemo(() => new Map(all.map((c, i) => [c.id, i])), [all])
  const plan = useMemo<Plan>(() => ({ ...levelPlan(level), room: getSave().room }), [level])
  const items = useMemo<Item[]>(() => list.flatMap((p, i) => (placement[p.id] ? [{ id: i, model: p.model, cell: cellNo.get(placement[p.id])! }] : [])), [list, placement, cellNo])
  const goods = useMemo<Good[]>(() => { const m = new Map<string, Good>(); list.forEach((p, i) => { if (placement[p.id]) return; const g = m.get(p.model); if (g) g.n!++; else m.set(p.model, { id: i, model: p.model, name: COSMETIC.get(p.model)!.name, n: 1 }) }); return [...m.values()] }, [list, placement])
  const nameOf = (n: number) => COSMETIC.get(list[n].model)!.name

  useEffect(() => { update({ lastLevel: id }) }, [id])
  // Gợi ý vị trí tự tắt sau hai giây.
  useEffect(() => { if (!glow) return; const t = setTimeout(() => { setGlow(null); setMsg(level.note.replace('Mây', () => save.princess)) }, 2000); return () => clearTimeout(t) }, [glow, level, save.princess])
  const commit = (next: Placement, undoing = false) => {
    if (!undoing) setPast((l) => [...l.slice(-99), placement])
    setPlacement(next); hold(null); setGlow(null); setMsg(level.note.replace('Mây', () => save.princess))
    update((s) => ({ drafts: { ...s.drafts, [no]: next } }))
  }
  const undo = () => { const last = past.at(-1); if (last) { setPast(past.slice(0, -1)); play('back'); commit(last, true) } }
  const finish = () => {
    const r = check(level, placement)
    hold(null); setGlow(null)
    if (!r.ok) { play('tap'); setMsg(`Đúng ${r.right} món, còn ${r.total - r.right} món sai hoặc thiếu.`); return }
    const first = !getSave().done.includes(id)
    const earned = playCoins(id, first)
    update((s) => { const { [no]: _, ...drafts } = s.drafts; return { drafts, done: first ? [...s.done, id] : s.done, coins: s.coins + earned } })
    if (first) keepPhoto({ type: 'shelf', title: level.title.replace('Mây', () => save.princess), layout: levelLayout(level, placement) }, snapNow('tu'))
    setLocked(true); setMsg(`Đẹp quá! Bé nhận được +${earned} xu!`)
    stage.current?.party()
    setTimeout(() => { play('win'); setWin({ first, earned }) }, 700)
  }
  function send(h: Held, to: Target): boolean {
    const piece = list[h.id].id, old = placement[piece]
    if (to === 'bag') { if (!old) return false; const { [piece]: _, ...rest } = placement; play('back'); commit(rest); return true }
    if (typeof to !== 'number' || all[to].id === old) return false
    const cell = all[to].id, owner = Object.keys(placement).find((p) => placement[p] === cell), next = { ...placement, [piece]: cell }
    // Đổi chỗ khi cả hai đã ở trên kệ; đặt từ giỏ thì món cũ về giỏ.
    if (owner) { if (old) next[owner] = old; else delete next[owner] }
    play('place'); commit(next); return true
  }
  const askHint = () => {
    const h = hint(level, placement, held ? list[held.id].id : null)
    if (!h) { setMsg('Mọi món đều hợp chỗ rồi. Bấm Kiểm tra nhé.'); return }
    if (!asked) { ask(true); setMsg(h.text); return }
    setGlow(h.cell); setMsg(h.exactText)
  }
  const pins = useMemo(() => (plan.labels ?? []).map((l) => ({ id: `${l.tier}-${l.from}`, front: true, wide: ((l.to - l.from + 1) / l.of) * INSIDE, at: [((l.from + l.to + 1) / 2 / l.of - 0.5) * INSIDE, (rows - 1 - l.tier) * TIER - SHELF / 2, 0.74] as [number, number, number], node: <span>{l.text}</span> })), [plan, rows])
  const next = LEVELS.find((l) => l.id === id + 1)
  const wanted = useMemo<Item[]>(() => all.map((c, i) => ({ id: i, model: level.solution[c.row][c.col], cell: i })), [all, level])

  return (
    <main className="studio solo oldplay">
      <header>
        <Btn icon="back" label="Chọn màn" bare onClick={() => go('man')} />
        <h1><small>Màn {String(id).padStart(2, '0')}</small> {level.title.replace('Mây', () => save.princess)}</h1>
        <strong className="tally" aria-label={`Đã đặt ${items.length} trên ${all.length}`}>{items.length}/{all.length}</strong>
        <ViewSwitch />
      </header>
      <Stage api={stage} plan={plan} items={items} goods={goods} epoch={`man:${no}`} held={held} onHeld={hold} modelOf={(n) => list[n].model} nameOf={nameOf} send={send} locked={locked} hint={glow ? cellNo.get(glow)! : null} calm={save.settings.calm} pins={pins}
        sample={(v) => <Pinned sheet={sheet} v={v} id={`man${id}`} onBig={() => setSample(true)} />}
        empty={<p className="empty">{locked ? 'Kệ xong rồi!' : 'Giỏ đã trống. Bấm Kiểm tra khi bé thấy ổn nhé.'}</p>}
        line={
          <section className="sayline">
            <span aria-live="polite" title="Chạm để đọc hết" onClick={unfold}><small>{sheet.rule}</small><b>{held ? `${nameOf(held.id)}. Chạm chỗ trống để đặt.` : msg}</b></span>
            <Btn icon="undo" label="Hoàn tác" bare disabled={locked || !past.length} onClick={undo} />
            {held?.from != null && <button onClick={() => send(held, 'bag')}>Cất đi</button>}
            {held?.from == null && <Btn icon="hint" label="Gợi ý" bare disabled={locked} onClick={askHint} />}
            <button className="go" disabled={locked} onClick={finish}>Kiểm tra</button>
          </section>
        } />
      {sample && (
        <Dialog title={guide === 'outline' ? 'Ảnh bóng mẫu' : guide ? 'Ảnh mẫu' : 'Nhãn từng ngăn'} onClose={() => setSample(false)}>
          {guide ? <div className="photo"><PlanShot plan={plan} items={wanted} outline={guide === 'outline'} alt={guide === 'outline' ? 'Bóng các món trên kệ' : 'Ảnh mẫu của kệ'} /></div> : <ul className="tips">{level.rule === 'zones' && level.zones.map((z) => <li key={z.label}><b>{z.label}</b>: {z.cells.reduce((n, [, a, b]) => n + b - a + 1, 0)} chỗ, {[...new Set(z.cells.map(([r]) => `tầng ${r + 1}`))].join(' và ')}.</li>)}</ul>}
          <p>{level.note.replace('Mây', () => save.princess)}</p>
          <div className="row end"><Btn label="Xếp thôi" kind="main" onClick={() => setSample(false)} /></div>
        </Dialog>
      )}
      {win && (
        <Dialog title="Xếp xong rồi!" onClose={() => go('man')}>
          <div className="flash photo"><ShelfShot big layout={levelLayout(level, placement)} /><MochiIcon pose="clap" /></div>
          <div className="coinBadge">🪙 +{win.earned} xu thưởng!</div>
          {win.first ? <><p>Quà cho bé đây. Ảnh kệ đã nằm trong album. Phòng tiệc của {save.princess} có thêm một {feastName(id)}!</p><RewardList reward={LEVEL_REWARDS[id]} /></> : <p>Bé đã nhận quà của màn này rồi, vẫn được tặng thêm xu chơi lại nhé!</p>}
          <div className="row end">
            <Btn label="Mang sang góc trang trí" onClick={() => { const l = levelLayout(level, placement); update((s) => ({ layouts: [l, ...s.layouts], favorite: s.favorite ?? l.id })); go(`trang-tri/${l.id}`) }} />
            {next ? <Btn icon="play" kind="main" label="Màn tiếp theo" onClick={() => go(`man/${next.id}`)} /> : <Btn kind="main" label="Về phòng" onClick={() => go('')} />}
          </div>
        </Dialog>
      )}
    </main>
  )
}
