import { useMemo, useState } from 'react'
import { nameOf, puzzle, type Board } from '../engine/studio'
import { Btn, PhotoDialog, snapNow, standing, type Snap } from './common'
import { useOwnedOutfit } from './outfit'
import { Scene } from './Scene'
import { getSave } from './store'
import { play } from './audio'
import './booth.css'

/** Góc chụp: chiếc tủ vừa xếp xong đứng trong phòng cùng Mây và Mochi. Xoay chọn góc rồi chụp. */
export function Booth({ level, board, onClose, onFail }: { level: number; board: Board; onClose: () => void; onFail: () => void }) {
  const outfit = useOwnedOutfit(), g = puzzle(level), show = useMemo(() => standing(level, board), [level, board]), [snap, set] = useState<Snap | null>(null), [note, say] = useState('Xoay phòng chọn góc đẹp rồi bấm Chụp nhé.')
  return (
    <main className="booth">
      <Scene base="phong" plain label={`Tủ ${g.title} cùng Mây và Mochi. Phím mũi tên để xoay.`} calm={getSave().settings.calm} onFail={onFail} show={{ ...show, epoch: `chup:${level}`, pose: 1, still: true, outfit }} />
      <header><Btn icon="back" label="Quay lại màn" bare onClick={onClose} /><h1>{g.title}<small>{nameOf(g.level)}</small></h1></header>
      <footer><p role="status">{note}</p><Btn icon="camera" kind="main" label="Chụp" onClick={() => { const s = snapNow('phong', 1); if (s) { play('win'); set(s) } else say('Chưa chụp được. Bạn thử lại nhé.') }} /></footer>
      {snap && <PhotoDialog snap={snap} shot={{ type: 'man', title: g.title, level, board, outfit }} onClose={() => set(null)} />}
    </main>
  )
}
