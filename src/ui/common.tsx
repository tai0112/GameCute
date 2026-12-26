import { useEffect, useRef, useState, type ReactNode } from 'react'
import { CosmeticIcon } from '../art/Cosmetic'
import { FashionIcon, PrincessPicture } from '../art/Princess'
import { ShelfFrame, ShelfPicture } from '../art/Shelf'
import { COSMETIC } from '../data/cosmetics'
import { FASHIONS } from '../data/fashion'
import type { Reward } from '../data/rewards'
import { ROOMS, SHELVES } from '../data/shelves'
import { uid, type Photo } from '../engine/save'
import { RoomPicture } from '../screens/RoomScene'
import { play } from './audio'
import { savePng } from './files'
import { update } from './store'

const ICONS = {
  back: 'M15 5l-7 7 7 7', undo: 'M9 7L4 12l5 5M4 12h10a5 5 0 010 10h-2', redo: 'M15 7l5 5-5 5M20 12H10a5 5 0 000 10h2',
  close: 'M6 6l12 12M18 6L6 18', camera: 'M3 8h4l2-3h6l2 3h4v11H3zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7',
  gear: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5M9 19.500a2.500 2.500 0 100-5 2.500 2.500 0 000 5',
  hint: 'M9 18h6M10 21h4M12 3a6 6 0 00-3.500 10.900V15h7v-1.100A6 6 0 0012 3', photo: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9h.01',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13', heart: 'M12 20C2 13 4 5 9 5c2 0 3 2 3 2s1-2 3-2c5 0 7 8-3 15',
  copy: 'M8 8h12v12H8zM16 8V4H4v12h4', play: 'M8 5l11 7-11 7z', plus: 'M12 5v14M5 12h14', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 017 0v3', check: 'M5 13l4 4L19 7',
} as const
export type IconName = keyof typeof ICONS
export const Icon = ({ name }: { name: IconName }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} fill="none" stroke="currentColor" strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" /></svg>

export function Btn({ icon, label, onClick, disabled, kind = '', bare, pressed }: { icon?: IconName; label: string; onClick: () => void; disabled?: boolean; kind?: '' | 'main' | 'soft' | 'danger'; /** Chỉ hiện biểu tượng. */ bare?: boolean; pressed?: boolean }) {
  return <button type="button" className={`btn ${kind} ${bare ? 'bare' : ''}`} aria-label={bare ? label : undefined} title={bare ? label : undefined} aria-pressed={pressed} disabled={disabled} onClick={() => { play('tap'); onClick() }}>{icon && <Icon name={icon} />}{!bare && <span>{label}</span>}</button>
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); return () => d.close() }, [])
  return (
    <dialog ref={ref} className={wide ? 'wide' : ''} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => { if (e.target === ref.current) onClose() }}>
      <div className="sheet"><header><h2>{title}</h2><Btn icon="close" label="Đóng" bare onClick={onClose} /></header>{children}</div>
    </dialog>
  )
}
export function Confirm({ title, text, yes, onYes, onClose }: { title: string; text: string; yes: string; onYes: () => void; onClose: () => void }) {
  return <Dialog title={title} onClose={onClose}><p>{text}</p><div className="row end"><Btn label="Giữ lại" onClick={onClose} /><Btn label={yes} kind="danger" onClick={() => { onYes(); onClose() }} /></div></Dialog>
}

export function RewardList({ reward }: { reward: Reward }) {
  return (
    <ul className="rewards">
      {reward.cosmetics?.map((id) => <li key={id}><span className="pic"><CosmeticIcon model={id} /></span>{COSMETIC.get(id)?.name}</li>)}
      {reward.fashion?.map((id) => <li key={id}><span className="pic"><FashionIcon id={id} /></span>{FASHIONS.get(id)?.name}</li>)}
      {reward.shelf && <li><span className="pic"><svg viewBox="0 0 360 306"><ShelfFrame style={reward.shelf} rows={2} /></svg></span>{SHELVES[reward.shelf].name}</li>}
      {reward.room && <li><span className="pic"><svg viewBox="0 0 60 60"><rect width="60" height="60" rx="12" fill={ROOMS[reward.room].wall} /><rect y="40" width="60" height="20" fill={ROOMS[reward.room].floor} /></svg></span>{ROOMS[reward.room].name}</li>}
    </ul>
  )
}

export function PhotoArt({ photo }: { photo: Photo }) {
  if (photo.type === 'shelf') return <ShelfPicture layout={photo.layout} title={photo.title} />
  if (photo.type === 'outfit') return <PrincessPicture outfit={photo.outfit} backdrop={photo.backdrop} />
  return <RoomPicture room={photo.room} shelf={photo.layout} outfit={photo.outfit} />
}
export type Shot = Photo extends infer P ? (P extends Photo ? Omit<P, 'id' | 'at'> : never) : never
export const keepPhoto = (shot: Shot) => update((s) => ({ album: [{ ...shot, id: uid(), at: Date.now() } as Photo, ...s.album] }))

/** Xem ảnh vừa chụp, lưu PNG hoặc cất vào album. */
export function PhotoDialog({ shot, onClose, saved, onDelete }: { shot: Shot; onClose: () => void; saved?: boolean; onDelete?: () => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [kept, setKept] = useState(!!saved)
  const [note, setNote] = useState('')
  const png = async () => {
    try { await savePng(box.current!.querySelector('svg')!, 'bbisummer-princes') } catch { setNote('Chưa tạo được ảnh. Bạn thử lại nhé.') }
  }
  return (
    <Dialog title={shot.title} onClose={onClose}>
      <div className="photo" ref={box}><PhotoArt photo={{ ...shot, id: '', at: 0 } as Photo} /></div>
      {note && <p role="alert">{note}</p>}
      <div className="row end">
        {onDelete && <Btn icon="trash" label="Xóa ảnh" onClick={onDelete} />}
        {!saved && <Btn icon={kept ? 'check' : 'photo'} label={kept ? 'Đã vào album' : 'Cất vào album'} disabled={kept} onClick={() => { keepPhoto(shot); setKept(true) }} />}
        <Btn icon="camera" label="Lưu ảnh PNG" kind="main" onClick={png} />
      </div>
    </Dialog>
  )
}
