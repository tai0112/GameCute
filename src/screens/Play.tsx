import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { CosmeticArt, CosmeticIcon } from '../art/Cosmetic'
import { MochiIcon } from '../art/Room'
import { ShelfFrame, ShelfPicture } from '../art/Shelf'
import { INK } from '../art/base'
import { COSMETIC } from '../data/cosmetics'
import { LEVEL, LEVELS } from '../data/levels'
import { LEVEL_REWARDS } from '../data/rewards'
import { cells, check, compartmentLabel, hint, pieces, type Placement } from '../engine/rules'
import { CLEAR, INNER, LIP, shelfHeight, slotX, surface, tierAt, W, X0 } from '../engine/shelf'
import { play } from '../ui/audio'
import { Btn, Dialog, keepPhoto, RewardList } from '../ui/common'
import { getSave, go, update, useSave } from '../ui/store'
import { inside, onKey, toSvg, useDrag, type Point } from '../ui/useDrag'
import { levelLayout } from './Levels'

export function Play({ id }: { id: number }) {
  const level = LEVEL.get(id)!
  const list = useMemo(() => pieces(level), [level])
  const all = useMemo(() => cells(level), [level])
  const save = useSave()
  const [placement, setPlacement] = useState<Placement>(() => getSave().drafts[id] ?? {})
  const [selected, setSelected] = useState<string | null>(null)
  const [msg, setMsg] = useState(level.note)
  const [glow, setGlow] = useState<string | null>(null), [asked, ask] = useState(false)
  const [past, setPast] = useState<Placement[]>([])
  /** Món vừa đổi chỗ và quãng đường còn lại, để trượt tiếp từ chỗ đang thấy. */
  const [slides, slide] = useState<{ n: number; from: Record<string, Point> }>({ n: 0, from: {} })
  const guide = level.rule === 'exact' ? level.guide : null
  const [sample, setSample] = useState(false)
  const [win, setWin] = useState<{ first: boolean } | null>(null)
  const [locked, setLocked] = useState(false)
  const svg = useRef<SVGSVGElement>(null)
  const tray = useRef<HTMLDivElement>(null)
  const rows = level.solution.length
  const model = (p: string) => list.find((x) => x.id === p)!.model
  const nameOf = (p: string) => COSMETIC.get(model(p))!.name
  const at = new Map(Object.entries(placement).map(([p, c]) => [c, p]))

  useEffect(() => { update({ lastLevel: id }) }, [id])

  // Gợi ý vị trí tự tắt sau hai giây.
  useEffect(() => { if (!glow) return; const t = setTimeout(() => { setGlow(null); setMsg(level.note) }, 2000); return () => clearTimeout(t) }, [glow, level])
  const spot = (cell: string): Point => { const c = all.find((x) => x.id === cell)!; return { x: slotX(level.solution[c.row].length, c.col), y: surface(c.row) } }
  /** Ghi cách xếp mới. from là chỗ đang thấy của từng món vừa đổi, tính theo tọa độ kệ. */
  const commit = (next: Placement, from: Record<string, Point> = {}, undoing = false) => {
    const moved: Record<string, Point> = {}
    for (const p of list) if (next[p.id] && next[p.id] !== placement[p.id]) {
      const a = from[p.id] ?? (placement[p.id] ? spot(placement[p.id]) : { x: W / 2, y: shelfHeight(rows) + 60 }), b = spot(next[p.id])
      moved[p.id] = { x: a.x - b.x, y: a.y - b.y }
    }
    slide({ n: slides.n + 1, from: moved })
    if (!undoing) setPast((l) => [...l.slice(-99), placement])
    setPlacement(next); setSelected(null); setGlow(null); setMsg(level.note)
    update((s) => ({ drafts: { ...s.drafts, [id]: next } }))
  }
  const undo = () => { const last = past.at(-1); if (last) { setPast(past.slice(0, -1)); play('back'); commit(last, {}, true) } }
  const finish = () => {
    const next = placement, r = check(level, next)
    setSelected(null); setGlow(null)
    if (!r.ok) { play('tap'); setMsg(`Đúng ${r.right} món, còn ${r.total - r.right} món sai hoặc thiếu.`); return }
    const first = !getSave().done.includes(id)
    update((s) => { const { [id]: _, ...drafts } = s.drafts; return { drafts, done: first ? [...s.done, id] : s.done } })
    if (first) keepPhoto({ type: 'shelf', title: level.title, layout: levelLayout(level, next) })
    setLocked(true)
    setMsg('Đẹp quá! Mochi thích lắm!')
    setTimeout(() => { play('win'); setWin({ first }) }, 550)
  }
  const place = (piece: string, cell: string, from?: Point) => {
    const owner = at.get(cell), old = placement[piece]
    if (owner === piece) {
      // Thả lại đúng chỗ cũ vẫn hạ xuống và nảy nhẹ như lần đầu.
      if (from) { const b = spot(cell); slide({ n: slides.n + 1, from: { [piece]: { x: from.x - b.x, y: from.y - b.y } } }); play('place') }
      return
    }
    play('place')
    const next = { ...placement, [piece]: cell }
    // Đổi chỗ khi cả hai đã ở trên kệ; đặt từ giỏ thì món cũ về giỏ.
    if (owner) { if (old) next[owner] = old; else delete next[owner] }
    commit(next, from ? { [piece]: from } : {})
  }
  const stash = (piece: string) => { const { [piece]: _, ...rest } = placement; play('back'); commit(rest) }

  /** Ô gần điểm đáy món đang kéo nhất. */
  const cellAt = (p: Point) => {
    const q = toSvg(svg.current, p)
    const row = tierAt(q.x, q.y, rows)
    if (row === null) return null
    const n = level.solution[row].length
    return all.find((c) => c.row === row && c.col === Math.min(n - 1, Math.max(0, Math.floor(((q.x - X0) / INNER) * n))))!
  }
  const home = (d: { payload: string; at: Point }) => {
    play('back')
    const cell = placement[d.payload]
    if (cell) { const a = toSvg(svg.current, d.at), b = spot(cell); slide({ n: slides.n + 1, from: { [d.payload]: { x: a.x - b.x, y: a.y - b.y } } }) }
  }
  const { drag, start } = useDrag<string>({
    onLift: () => { play('lift'); setSelected(null) },
    onDrop: (d) => {
      const c = cellAt(d.at)
      if (inside(tray.current, d.pointer) && placement[d.payload]) stash(d.payload)
      else if (c) place(d.payload, c.id, toSvg(svg.current, d.at))
      else home(d)
    },
    onCancel: () => play('back'),
    onTap: (p) => {
      // Đang cầm món khác mà chạm món trên kệ: đổi chỗ hoặc thay, giống như khi kéo.
      if (selected && selected !== p && placement[p]) { place(selected, placement[p]); return }
      play(selected === p ? 'tap' : 'lift'); setSelected((s) => (s === p ? null : p))
    },
  })
  const target = drag && cellAt(drag.at)
  const ghostCell = target
  const scale = drag ? toSvg(svg.current, drag.at).scale : 1
  const start2 = (e: React.PointerEvent, piece: string) => { if (!locked) start(e, piece) }

  const askHint = () => {
    const h = hint(level, placement, selected)
    if (!h) { setMsg('Mọi món đều hợp chỗ rồi. Bấm Kiểm tra nhé.'); return }
    if (!asked) { ask(true); setMsg(h.text); return }
    setGlow(h.cell); setMsg(h.exactText)
  }
  const compartments = useMemo(() => {
    if (level.rule !== 'zones') return []
    const out: { row: number; from: number; to: number; n: number; label: string }[] = []
    for (const c of all) {
      const label = compartmentLabel(level, c), last = out.at(-1)
      if (last && last.row === c.row && last.label === label) last.to = c.col
      else out.push({ row: c.row, from: c.col, to: c.col, n: level.solution[c.row].length, label })
    }
    return out
  }, [level, all])
  const waiting = list.filter((p) => !placement[p.id])
  const demo = id === 1 && !save.done.includes(1) && !Object.keys(placement).length && !drag && !selected
  const next = LEVELS.find((l) => l.id === id + 1)

  return (
    <main className="page play">
      <header className="bar">
        <Btn icon="back" label="Chọn màn" bare onClick={() => go('man')} />
        <h1><small>Màn {String(id).padStart(2, '0')}</small> {level.title}</h1>
        {guide && <Btn icon="photo" label="Xem mẫu" onClick={() => setSample(true)} />}
        <Btn icon="undo" label="Hoàn tác" bare disabled={locked || !past.length} onClick={undo} />
        <Btn icon="hint" label="Gợi ý" bare disabled={locked} onClick={askHint} />
      </header>
      <div className="say"><MochiIcon pose={locked ? 'clap' : 'sit'} /><p aria-live="polite">{msg}</p><span className="grow" /><Btn kind="main" label="Kiểm tra" disabled={locked} onClick={finish} /></div>
      <div className="stage">
        <svg ref={svg} viewBox={`0 0 ${W} ${shelfHeight(rows)}`} className="shelf">
          <ShelfFrame style={level.shelf} rows={rows} />
          {compartments.map((c) => {
            const cw = INNER / c.n, x = X0 + c.from * cw, w = (c.to - c.from + 1) * cw
            return <g key={`${c.row}-${c.from}`}>{c.from > 0 && <path d={`M${x} ${surface(c.row) - CLEAR + 2} V${surface(c.row) + LIP - 1}`} stroke={INK} strokeWidth={2.2} />}<text x={x + w / 2} y={surface(c.row) + 14.500} textAnchor="middle" fontWeight={700} fontSize={Math.min(13, w / (c.label.length * 0.56))} fill="#50334B">{c.label}</text></g>
          })}
          {all.map((c) => {
            const n = level.solution[c.row].length, cw = INNER / n, x = slotX(n, c.col), y = surface(c.row)
            const lit = glow === c.id, over = ghostCell?.id === c.id
            const tap = () => { if (selected && !locked) place(selected, c.id) }
            return (
              <g key={c.id} role="button" tabIndex={at.has(c.id) ? -1 : 0} aria-label={`Tầng ${c.row + 1}, ô ${c.col + 1}${compartmentLabel(level, c) ? `, ${compartmentLabel(level, c)}` : ''}`} data-cell={c.id} className="cell" onClick={tap} onKeyDown={onKey(tap)}>
                <rect x={x - cw / 2 + 3} y={y - CLEAR + 3} width={cw - 6} height={CLEAR - 5} rx={9} fill={lit ? '#FFE08A' : '#FFF'} opacity={lit ? 0.75 : over ? 0.55 : 0.001} className={lit ? 'pulse' : ''} />
                {!at.has(c.id) && <path d={`M${x - 15} ${y - 4} H${x + 15}`} stroke="#D9A9BD" strokeWidth={3} strokeLinecap="round" strokeDasharray="1 7" />}
              </g>
            )
          })}
          {ghostCell && drag && <g transform={`translate(${slotX(level.solution[ghostCell.row].length, ghostCell.col)} ${surface(ghostCell.row)})`} pointerEvents="none"><rect x={-COSMETIC.get(model(drag.payload))!.w / 2 - 3} y={-COSMETIC.get(model(drag.payload))!.h - 3} width={COSMETIC.get(model(drag.payload))!.w + 6} height={COSMETIC.get(model(drag.payload))!.h + 3} rx={12} fill={INK} opacity={0.18} data-shade /></g>}
          {list.filter((p) => placement[p.id]).map((p) => {
            const c = all.find((x) => x.id === placement[p.id])!, n = level.solution[c.row].length, m = COSMETIC.get(p.model)!
            const pick = () => { if (locked) return; if (selected && selected !== p.id) { place(selected, placement[p.id]); return } setSelected((s) => (s === p.id ? null : p.id)) }
            return (
              <g key={p.id} transform={`translate(${slotX(n, c.col)} ${surface(c.row)})`} visibility={drag?.payload === p.id ? 'hidden' : undefined} role="button" tabIndex={0} aria-label={`${m.name}, tầng ${c.row + 1}, ô ${c.col + 1}`} aria-pressed={selected === p.id} className="thing" data-piece={p.model} onPointerDown={(e) => start2(e, p.id)} onKeyDown={onKey(pick)}>
                <rect x={-Math.min(INNER / n, 60) / 2} y={-CLEAR + 4} width={Math.min(INNER / n, 60)} height={CLEAR} fill="transparent" />
                {selected === p.id && <ellipse cy={-2} rx={m.w / 2 + 7} ry={8} fill="#FFE08A" stroke={INK} strokeWidth={1.6} />}
                <Slide n={slides.n} from={slides.from[p.id]} up={selected === p.id} calm={save.settings.calm}><CosmeticArt model={p.model} /></Slide>
              </g>
            )
          })}
        </svg>
        {demo && <div className="demo" aria-hidden="true"><svg viewBox="0 0 40 48"><path d="M14 44 Q4 32 5 26 Q8 22 13 28 V7 Q13 3 17 3 Q21 3 21 7 V20 Q26 17 28 21 Q33 19 34 24 Q38 24 37 31 Q37 40 31 45Z" fill="#FFE2D2" stroke={INK} strokeWidth="2.200" strokeLinejoin="round" /></svg></div>}
      </div>
      <div className="tray" ref={tray} aria-label="Giỏ đồ">
        {selected && placement[selected] && <Btn label={`Cất “${nameOf(selected)}” vào giỏ`} onClick={() => stash(selected)} />}
        <div className="goods">
          {waiting.map((p) => (
            <button type="button" key={p.id} className="good" data-piece={p.model} aria-pressed={selected === p.id} style={{ opacity: drag?.payload === p.id ? 0.25 : 1 }} onPointerDown={(e) => start2(e, p.id)} onKeyDown={onKey(() => setSelected((s) => (s === p.id ? null : p.id)))}>
              <CosmeticIcon model={p.model} /><span>{COSMETIC.get(p.model)!.name}</span>
            </button>
          ))}
          {!waiting.length && <p className="empty">{locked ? 'Kệ xong rồi!' : 'Giỏ đã trống. Bấm Kiểm tra khi bạn thấy ổn nhé.'}</p>}
        </div>
      </div>
      {drag && <Ghost model={model(drag.payload)} at={drag.at} scale={scale} />}
      {sample && guide && (
        <Dialog title={guide === 'outline' ? 'Ảnh bóng mẫu' : 'Ảnh mẫu'} onClose={() => setSample(false)}>
          <div className="photo">{guide === 'photo' ? <ShelfPicture layout={levelLayout(level)} /> : (
            <svg viewBox={`0 0 ${W} ${shelfHeight(rows)}`} role="img" aria-label="Bóng các món trên kệ"><ShelfFrame style={level.shelf} rows={rows} />{all.map((c) => <g key={c.id} transform={`translate(${slotX(level.solution[c.row].length, c.col)} ${surface(c.row)})`}><CosmeticArt model={level.solution[c.row][c.col]} shadow /></g>)}</svg>)}</div>
          <p>{level.note}</p>
          <div className="row end"><Btn label="Xếp thôi" kind="main" onClick={() => setSample(false)} /></div>
        </Dialog>
      )}
      {win && (
        <Dialog title="Xếp xong rồi!" onClose={() => go('man')}>
          <div className="flash photo"><ShelfPicture layout={levelLayout(level, placement)} /><MochiIcon pose="clap" /></div>
          {win.first ? <><p>Quà cho bạn đây. Ảnh kệ đã nằm trong album.</p><RewardList reward={LEVEL_REWARDS[id]} /></> : <p>Bạn đã nhận quà của màn này rồi.</p>}
          <div className="row end">
            <Btn label="Mang sang góc trang trí" onClick={() => { const l = levelLayout(level, placement); update((s) => ({ layouts: [l, ...s.layouts], favorite: s.favorite ?? l.id })); go(`trang-tri/${l.id}`) }} />
            {next ? <Btn icon="play" kind="main" label="Màn tiếp theo" onClick={() => go(`man/${next.id}`)} /> : <Btn kind="main" label="Về phòng" onClick={() => go('')} />}
          </div>
        </Dialog>
      )}
    </main>
  )
}

/**
 * Món trên kệ: trượt từ chỗ vừa thả về đúng chỗ rồi nảy nhẹ. Chạy theo số lượt đổi chỗ,
 * nên vẽ lại hay nạp bản lưu không làm hiệu ứng chạy lại, còn nhấc lần thứ mười vẫn như lần đầu.
 */
export function Slide({ n, from, up, calm, children }: { n: number; from?: Point; up: boolean; calm: boolean; children: React.ReactNode }) {
  const g = useRef<SVGGElement>(null), seen = useRef(n)
  useLayoutEffect(() => {
    if (seen.current === n) return
    seen.current = n
    if (!from || !g.current) return
    const far = Math.hypot(from.x, from.y), ms = far > 90 ? 260 : 170, rise = far > 90 ? -26 : 0
    g.current.animate(calm ? [{ opacity: 0.6 }, { opacity: 1 }] : [
      { transform: `translate(${from.x}px,${from.y}px) scale(1.06)`, easing: 'cubic-bezier(.2,.7,.3,1)' },
      ...(rise ? [{ transform: `translate(${from.x * 0.4}px,${from.y * 0.4 + rise}px) scale(1.05)`, offset: 0.4 }] : []),
      { transform: 'translate(0,0) scale(1)', offset: ms / (ms + 100), easing: 'ease-out' }, { transform: 'scale(1.06,.93)', offset: (ms + 45) / (ms + 100) }, { transform: 'none' },
    ], { duration: calm ? 120 : ms + 100 })
  }, [n, from, calm])
  return <g ref={g} className="slide" style={{ transform: up ? 'translateY(-7px) scale(1.06)' : 'none' }}>{children}</g>
}

export function Ghost({ model, at, scale }: { model: string; at: Point; scale: number }) {
  const m = COSMETIC.get(model)!
  return <div className="ghost" style={{ transform: `translate(${at.x}px, ${at.y}px)` }}><svg width={1} height={1} overflow="visible"><g transform={`scale(${scale * 1.08})`}><ellipse cy={2} rx={m.w / 2} ry={5} fill={INK} opacity={0.2} /><CosmeticArt model={model} /></g></svg></div>
}
