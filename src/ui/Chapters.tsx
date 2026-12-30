import { useState } from 'react'
import { CHAPTERS, TIER_NAMES } from '../data/chapters'
import { about } from '../engine/studio'
import { useSave } from './store'
import { Btn, Dialog } from './common'

/** Chọn chương rồi chọn màn. Đọc được mục tiêu trước khi vào chơi, và màn nào cũng vào được ngay. */
export function Chapters({ level, stars, onPick, onClose }: { level: number; stars: number[]; onPick: (n: number) => void; onClose: () => void }) {
  const { princess } = useSave()
  const [open, show] = useState(() => Math.floor((level - 1) / 10)), c = CHAPTERS[open], had = new Set(stars)
  const won = (from: number) => Array.from({ length: 10 }, (_, k) => from + k).filter((n) => had.has(n)).length
  return (
    <Dialog title="Chọn chương" onClose={onClose} wide>
      <div className="chapters" role="group" aria-label="Các chương">
        {CHAPTERS.map((x, i) => <button key={x.from} type="button" data-tier={x.tier} aria-pressed={i === open} onClick={() => show(i)}><b>{x.name}</b><small>{x.from}–{x.to} · {TIER_NAMES[x.tier]}</small><small>★ {won(x.from)}/10</small></button>)}
      </div>
      <h3>{c.name} · {TIER_NAMES[c.tier]}</h3>
      <p>{c.story.replace('Mây', () => princess)}{c.prize && ` Xong đủ 10 màn thì kệ kỷ vật có thêm ${c.prize}.`}</p>
      <ol className="chapterLevels" start={c.from}>
        {Array.from({ length: 10 }, (_, k) => c.from + k).map((n) => { const a = about(n); return (
          <li key={n} data-now={n === level || undefined}>
            <span><b>{had.has(n) ? '★ ' : ''}Màn {n} · {a.title.replace('Mây', () => princess)}</b><small>{a.cells - a.given} món phải đặt{a.given ? `, ${a.given} món có sẵn` : ''}{a.extra ? `, dư ${a.extra}` : ''} · {a.bays} khoang</small><small>{a.goal}</small></span>
            <Btn kind="soft" label="Chơi" onClick={() => onPick(n)} />
          </li>) })}
      </ol>
    </Dialog>
  )
}
