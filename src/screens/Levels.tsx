import { ShelfContents } from '../art/Shelf'
import { CHAPTERS, LEVELS, type Level } from '../data/levels'
import { uid, type Layout } from '../engine/save'
import { shelfHeight, slotX, toU } from '../engine/shelf'
import { cellId, type Placement, pieces } from '../engine/rules'
import { Btn, Icon } from '../ui/common'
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
export function Levels() {
  const { done } = useSave()
  return (
    <main className="page">
      <header className="bar"><Btn icon="back" label="Về phòng" bare onClick={() => go('')} /><h1>Xếp theo mẫu</h1><span className="count">{done.length}/{LEVELS.length}</span></header>
      <div className="scroll">
        <Btn kind="soft" label="100 màn mới · Phòng 3D" onClick={() => go('studio')} />
        {CHAPTERS.map((c, i) => (
          <section key={c.name}>
            <h2>Chương {i + 1}: {c.name}</h2><p>{c.desc}</p>
            <ol className="levels" start={c.from}>
              {LEVELS.filter((l) => l.id >= c.from && l.id <= c.to).map((l) => {
                const ok = done.includes(l.id), open = ok || l.id === 1 || done.includes(l.id - 1)
                return (
                  <li key={l.id}><button type="button" className={ok ? 'done' : ''} disabled={!open} onClick={() => go(`man/${l.id}`)}>
                    <svg viewBox={`0 0 360 ${shelfHeight(3)}`} aria-hidden="true"><g transform={`translate(0 ${(3 - l.solution.length) * 59})`}><ShelfContents layout={ok ? levelLayout(l) : { shelf: l.shelf, rows: l.solution.length, items: [], stickers: [] }} /></g></svg>
                    <span><b>{String(l.id).padStart(2, '0')}</b> {l.title}</span>{ok ? <i><Icon name="check" /><span className="sr">Đã xong</span></i> : !open && <i><Icon name="lock" /><span className="sr">Chưa mở</span></i>}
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
