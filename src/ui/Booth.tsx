import { useMemo, useState } from 'react'
import { nameOf, puzzle, type Board } from '../engine/studio'
import { Btn, PhotoDialog, snapNow, standing, type Snap } from './common'
import { useOwnedOutfit } from './outfit'
import { Scene } from './Scene'
import { Views, ViewSwitch } from './Views'
import { useView } from './view'
import { CasePicture } from '../art/Case'
import { getSave } from './store'
import { play } from './audio'
import './booth.css'

/** Góc chụp: chiếc tủ vừa xếp xong đứng trong phòng cùng ${getSave().princess} và Mochi. Xoay chọn góc rồi chụp. */
export function Booth({ level, board, onClose }: { level: number; board: Board; onClose: () => void }) {
  const outfit = useOwnedOutfit(), g = puzzle(level), show = useMemo(() => standing(level, board), [level, board]), [shot, set] = useState<{ snap?: Snap } | null>(null), [note, say] = useState(''), { pic } = useView()
  return (
    <main className="booth">
      <Views calm={getSave().settings.calm} plane={() => <CasePicture plan={show.plan} items={show.items} title={`Tủ ${g.title} cùng ${getSave().princess} và Mochi`} beside={outfit} />} solid={(ready, fail) => <Scene base="phong" plain label={`Tủ ${g.title} cùng ${getSave().princess} và Mochi. Phím mũi tên để xoay.`} calm={getSave().settings.calm} onReady={ready} onFail={fail} show={{ ...show, epoch: `chup:${level}`, pose: 1, still: true, outfit }} />} />
      <header><Btn icon="back" label="Quay lại màn" bare onClick={onClose} /><h1>{g.title}<small>{nameOf(g.level)}</small></h1><ViewSwitch /></header>
      <footer><p role="status">{note || (pic === '3d' ? 'Xoay phòng chọn góc đẹp rồi bấm Chụp nhé.' : `${getSave().princess} và Mochi đứng cạnh tủ rồi, bấm Chụp nhé.`)}</p><Btn icon="camera" kind="main" label="Chụp" onClick={() => { const s = snapNow('phong', 1); if (s || pic !== '3d') { play('win'); set({ snap: s }) } else say('Chưa chụp được. Bé thử lại nhé.') }} /></footer>
      {shot && <PhotoDialog snap={shot.snap} shot={{ type: 'man', title: g.title, level, board, outfit }} onClose={() => set(null)} />}
    </main>
  )
}
