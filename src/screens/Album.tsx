import { useState } from 'react'
import type { Photo } from '../engine/save'
import { Btn, Confirm, PhotoArt, PhotoDialog } from '../ui/common'
import { ViewSwitch } from '../ui/Views'
import { dropImage, go, update, useSave } from '../ui/store'

export function Album() {
  const { album } = useSave()
  const [view, setView] = useState<Photo | null>(null)
  const [del, setDel] = useState(false)
  return (
    <main className="page"><header className="bar"><Btn icon="back" label="Về phòng" bare onClick={() => go('')} /><h1>Album</h1><span className="count">{album.length} ảnh</span><ViewSwitch /></header>
      <div className="scroll">
        {!album.length && <p className="empty">Album đang trống. Xếp xong một màn hoặc bấm nút chụp để có ảnh đầu tiên.</p>}
        <ul className="cards">{album.map((p) => <li key={p.id}><button type="button" onClick={() => setView(p)}><PhotoArt photo={p} /><span>{p.title}</span><small>{new Date(p.at).toLocaleDateString('vi-VN')}</small></button></li>)}</ul>
      </div>
      {view && <PhotoDialog shot={view} saved onClose={() => setView(null)} onDelete={() => setDel(true)} />}
      {view && del && <Confirm title="Xóa ảnh này?" text={`“${view.title}” sẽ bị xóa khỏi album.`} yes="Xóa ảnh" onYes={() => { dropImage(view.id); update((s) => ({ album: s.album.filter((x) => x.id !== view.id) })); setView(null) }} onClose={() => setDel(false)} />}
    </main>
  )
}
