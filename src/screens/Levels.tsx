import { useMemo, useState } from 'react'
import { PlanShot } from '../art/pictures'
import type { Item } from '../art/world'
import { levelPlan } from '../engine/plan'
import { LAST } from '../engine/studio'
import { CasePicture } from '../art/Case'
import { enterStudio, Views, ViewSwitch } from '../ui/Views'
import { CHAPTERS, LEVELS, type Level } from '../data/levels'
import { uid, type Layout } from '../engine/save'
import { slotX, toU } from '../engine/shelf'
import { cellId, type Placement, pieces } from '../engine/rules'
import { Btn, Icon } from '../ui/common'
import { Scene } from '../ui/Scene'
import { go, useSave } from '../ui/store'

/** Chuyển cách xếp của màn thành bố cục tự do; đồ mượn được giữ lại trong bản sao. */
export function levelLayout(level: Level, placement?: Placement): Layout {
  const model = new Map(pieces(level).map((p) => [p.id, p.model]))
  const at = placement ? new Map(Object.entries(placement).map(([p, c]) => [c, model.get(p)!])) : null
  const models = level.solution.flatMap((r, row) => r.map((m, col) => ({ row, col, n: r.length, model: at ? at.get(cellId(row, col)) : m })))
  return {
    id: uid(), name: level.title, shelf: level.shelf, rows: level.solution.length, wall: level.id > 10 ? 'kem' : 'dau', even: false, stickers: [],
    items: models.filter((m) => m.model).map((m) => ({ uid: cellId(m.row, m.col), model: m.model!, tier: m.row, u: toU(slotX(m.n, m.col)) })),
    borrowed: [...new Set(level.solution.flat())],
  }
}
/** Đồ bày đúng theo lời giải, chỉ dùng cho màn đã qua. */
const solved = (l: Level): Item[] => l.solution.flat().map((model, i) => ({ id: i, model, cell: i }))
export function Levels() {
  const { done, settings, room, princess } = useSave(), next = LEVELS.find((l) => !done.includes(l.id))?.id ?? LEVELS.length
  const [sel, pick] = useState(next), level = LEVELS[sel - 1], ok = done.includes(sel)
  // Màn chưa qua chỉ bày tủ trống, không lộ lời giải.
  const plan = useMemo(() => ({ ...levelPlan(level), room }), [level, room]), items = useMemo(() => (ok ? solved(level) : []), [level, ok])
  return (
    <main className="page">
      <header className="bar"><Btn icon="back" label="Về phòng" bare onClick={() => go('')} /><h1>Xếp theo mẫu</h1><span className="count">{done.length}/{LEVELS.length}</span><ViewSwitch /></header>
      <div className="scroll">
        <section className="preview" aria-label="Xem trước màn">
          <div><Views calm={settings.calm} plane={() => <CasePicture plan={plan} items={items} title={`Tủ của màn ${sel}`} />} solid={(ready, fail) => <Scene base="tu" plain label={`Tủ của màn ${sel} trong 3D, kéo để xoay`} calm={settings.calm} onReady={ready} onFail={fail} show={{ plan, items, epoch: `chon:${sel}`, still: true, whole: true }} />} /></div>
          <div className="row"><Btn label="‹" disabled={sel <= 1} onClick={() => pick(sel - 1)} /><b>Màn {sel} · {level.title.replace('Mây', () => princess)}{ok && ' ✓'}</b><Btn label="›" disabled={sel >= next} onClick={() => pick(sel + 1)} /><Btn icon="play" kind="main" label={ok ? 'Chơi lại' : 'Chơi'} onClick={() => go(`man/${sel}`)} /></div>
        </section>
        <div className="row" style={{ marginBottom: 12 }}><Btn kind="soft" label={`Phòng 2D · ${LAST} màn`} onClick={() => enterStudio('2d')} /><Btn kind="soft" label={`Phòng 3D · ${LAST} màn`} onClick={() => enterStudio('3d')} /></div>
        {CHAPTERS.map((c, i) => (
          <section key={c.name}>
            <h2>Chương {i + 1}: {c.name}</h2><p>{c.desc}</p>
            <ol className="levels" start={c.from}>
              {LEVELS.filter((l) => l.id >= c.from && l.id <= c.to).map((l) => {
                const ok = done.includes(l.id), open = ok || l.id === 1 || done.includes(l.id - 1)
                return (
                  <li key={l.id}><button type="button" className={ok ? 'done' : ''} disabled={!open} onClick={() => go(`man/${l.id}`)}>
                    <PlanShot plan={levelPlan(l)} items={ok ? solved(l) : []} alt="" plain />
                    <span><b>{String(l.id).padStart(2, '0')}</b> {l.title.replace('Mây', () => princess)}</span>{ok ? <i><Icon name="check" /><span className="sr">Đã xong</span></i> : !open && <i><Icon name="lock" /><span className="sr">Chưa mở</span></i>}
                  </button></li>
                )
              })}
            </ol>
          </section>
        ))}
      </div>
    </main>
  )
}
