import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { CosmeticIcon } from '../art/Cosmetic'
import { PlanShot, ShelfShot, WearShot } from '../art/pictures'
import { PrincessPicture } from '../art/Princess'
import { CasePicture } from '../art/Case'
import { ShelfPicture } from '../art/Shelf'
import { useThumbs } from '../art/thumbs'
import { world } from '../art/lazy'
import type { Item } from '../art/world'
import { COSMETIC } from '../data/cosmetics'
import { FASHIONS } from '../data/fashion'
import type { Reward } from '../data/rewards'
import { ROOMS, SHELVES } from '../data/shelves'
import { decorItems, decorPlan } from '../engine/decor'
import { ASSETS, uid, type Photo, type View3 } from '../engine/save'
import { studioPlan } from '../engine/plan'
import { modelOf, type Board } from '../engine/studio'
import { RoomPicture } from '../screens/RoomScene'
import { play } from './audio'
import { dataPng, savePng } from './files'
import { Scene } from './Scene'
import { getView } from './view'
import { getImage, getSave, putImage, update } from './store'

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

const Goodie = ({ id }: { id: string }) => { const src = useThumbs()?.get(id); return src ? <img className="thumb" src={src} alt="" width={76} height={76} /> : <CosmeticIcon model={id} /> }
export function RewardList({ reward }: { reward: Reward }) {
  return (
    <ul className="rewards">
      {reward.cosmetics?.map((id) => <li key={id}><span className="pic"><Goodie id={id} /></span>{COSMETIC.get(id)?.name}</li>)}
      {reward.fashion?.map((id) => <li key={id}><span className="pic"><WearShot id={id} /></span>{FASHIONS.get(id)?.name}</li>)}
      {reward.shelf && <li><span className="pic"><ShelfShot layout={{ id: 'qua', name: SHELVES[reward.shelf].name, shelf: reward.shelf, rows: 2, wall: 'dau', even: false, items: [], stickers: [], borrowed: [] }} /></span>{SHELVES[reward.shelf].name}</li>}
      {reward.room && <li><span className="pic"><svg viewBox="0 0 60 60"><rect width="60" height="60" rx="12" fill={ROOMS[reward.room].wall} /><rect y="40" width="60" height="20" fill={ROOMS[reward.room].floor} /></svg></span>{ROOMS[reward.room].name}</li>}
    </ul>
  )
}

/** Ảnh cũ giữ nguyên hình đã lưu; ảnh 3D dùng tệp gốc, mất tệp thì dựng lại từ trạng thái. */
export function PhotoArt({ photo, image }: { photo: Photo; image?: string }) {
  const [src, set] = useState<string | null | undefined>(image ?? (photo.view ? undefined : null))
  useEffect(() => { if (image || !photo.view) return; let live = true; void getImage(photo.id).then((v) => { if (live) set(v) }); return () => { live = false } }, [photo.id, photo.view, image])
  if (src) return <img className="photo3" src={src} alt={photo.title} />
  if (src === undefined) return <img className="photo3" alt={photo.title} />
  if (photo.type === 'shelf' && photo.tranh) return <CasePicture plan={decorPlan(photo.layout, 'dau')} items={decorItems(photo.layout)} title={photo.title} />
  if (photo.type === 'shelf') return photo.view ? <ShelfShot big layout={photo.layout} /> : <ShelfPicture layout={photo.layout} title={photo.title} />
  if (photo.type === 'man') { const s = standing(photo.level, photo.board); return photo.tranh ? <CasePicture plan={s.plan} items={s.items} title={photo.title} beside={photo.outfit} /> : <PlanShot plan={s.plan} items={s.items} alt={photo.title} /> }
  if (photo.type === 'outfit') return <PrincessPicture pose={photo.pose} name={getSave().princess} outfit={photo.outfit} backdrop={photo.backdrop} />
  return <RoomPicture room={photo.room} shelf={photo.layout} outfit={photo.outfit} feast={photo.tranh ? photo.feast ?? [] : undefined} />
}
export type Shot = Photo extends infer P ? (P extends Photo ? Omit<P, 'id' | 'at' | 'view'> : never) : never
export interface Snap { image: string; view: View3 }
/** Chụp đúng góc đang thấy và nhớ đủ để mở lại cảnh. Máy không có 3D thì trả về undefined. */
export function snapNow(scene: View3['scene'], pose = 0, feast?: number[]): Snap | undefined {
  if (getView().pic !== '3d') return undefined
  try {
    const w = world(), tall = w.orbit.W < w.orbit.H, r = (n: number) => Math.round(n * 1e4) / 1e4, a = w.where()
    return { image: w.photo(tall && scene !== 'phong' ? 900 : 1200, tall && scene !== 'phong' ? 1125 : 960).toDataURL('image/jpeg', 0.92), view: { scene, aim: { yaw: r(a.yaw), pitch: r(a.pitch), x: r(a.x), y: r(a.y), z: r(a.z), span: r(a.span) }, turn: r(w.turned), pose, assets: ASSETS, room: getSave().room, ...(scene === 'phong' && feast ? { feast } : {}) } }
  } catch { return undefined }
}
export function useSnap(scene: View3['scene'], pose = 0, feast?: number[]) { const [snap, set] = useState<Snap>(); return [snap, () => set(snapNow(scene, pose, feast))] as const }
export function keepPhoto(shot: Shot, snap?: Snap) {
  const id = uid()
  if (snap) putImage(id, snap.image)
  update((s) => ({ album: [{ ...shot, ...(snap ? { view: snap.view } : { tranh: true }), id, at: Date.now() } as Photo, ...s.album] }))
}
/** Tủ của một màn phòng 3D với những món đang đứng trên đó. */
export const standing = (level: number, board: Board) => ({ plan: studioPlan(level, 0), items: board.flatMap((id, cell): Item[] => (id === null ? [] : [{ id, model: modelOf(level, id), cell }])) })
/** Mở lại cảnh của một ảnh, đúng góc máy và tư thế đã chụp, rồi xoay tiếp được. */
function Reopen({ photo, onFail }: { photo: Photo; onFail: () => void }) {
  const v = photo.view!, layout = photo.type === 'outfit' || photo.type === 'man' ? null : photo.layout, { plan, items } = useMemo(() => (photo.type === 'man' ? standing(photo.level, photo.board) : { plan: decorPlan(layout, v.room, v.feast), items: layout ? decorItems(layout) : [] }), [photo])
  return <div className="reopen"><Scene base={v.scene} plain start={{ aim: v.aim, turn: v.turn }} label={`${photo.title}, xem lại trong 3D`} calm={getSave().settings.calm} onFail={onFail} show={{ plan, items, epoch: `anh:${photo.id}`, pose: v.pose, still: true, set: photo.type === 'outfit' ? photo.backdrop : null, ...(photo.type === 'shelf' ? {} : { outfit: photo.outfit }) }} /></div>
}

/** Xem ảnh vừa chụp, lưu PNG hoặc cất vào album. */
export function PhotoDialog({ shot, onClose, saved, onDelete, snap }: { shot: Shot | Photo; onClose: () => void; saved?: boolean; onDelete?: () => void; snap?: Snap }) {
  const box = useRef<HTMLDivElement>(null)
  const [kept, setKept] = useState(!!saved), [note, setNote] = useState(''), [live, setLive] = useState(false)
  const photo = (saved ? shot : { ...shot, id: '', at: 0, ...(snap ? {} : { tranh: true }) }) as Photo
  const png = async () => {
    try { const img = box.current!.querySelector<HTMLImageElement>('img:not(.thumb)'), svg = box.current!.querySelector('svg'); if (img?.src) await dataPng(img.src, 'bbisummer-princess'); else await savePng(svg!, 'bbisummer-princess') } catch { setNote('Chưa tạo được ảnh. Bé thử lại nhé.') }
  }
  return (
    <Dialog title={shot.title} onClose={onClose}>
      <div className="photo" ref={box}>{live ? <Reopen photo={photo} onFail={() => { setLive(false); setNote('Máy này chưa mở được cảnh 3D.') }} /> : <PhotoArt photo={photo} image={snap?.image} />}</div>
      {note && <p role="alert">{note}</p>}
      <div className="row end">
        {onDelete && <Btn icon="trash" label="Xóa ảnh" onClick={onDelete} />}
        {saved && photo.view && <Btn label={live ? 'Xem ảnh gốc' : 'Xem lại trong 3D'} pressed={live} onClick={() => setLive(!live)} />}
        {!saved && <Btn icon={kept ? 'check' : 'photo'} label={kept ? 'Đã vào album' : 'Cất vào album'} disabled={kept} onClick={() => { keepPhoto(shot as Shot, snap); setKept(true) }} />}
        {!live && <Btn icon="camera" label="Lưu ảnh PNG" kind="main" onClick={png} />}
      </div>
    </Dialog>
  )
}
/** Màn hình chờ dễ thương với mèo Mochi nhún nhảy và hạt sao lấp lánh. */
export function CuteLoading({ text = 'Đang mở', inline = false }: { text?: string; inline?: boolean }) {
  return (
    <div className={`pageLoading${inline ? ' inline' : ''}`} role="status" aria-live="polite">
      <div className="loadCard">
        <div className="loadMascot" aria-hidden="true">
          <i className="loadSpark s1">♡</i>
          <i className="loadSpark s2">✦</i>
          <i className="loadSpark s3">✦</i>
          <svg viewBox="0 0 100 96">
            <path d="M22 40 L14 14 L38 26 Z" fill="#f7a05b" stroke="#6b3850" strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M78 40 L86 14 L62 26 Z" fill="#f7a05b" stroke="#6b3850" strokeWidth="3.5" strokeLinejoin="round" />
            <path d="M21 34 L18 20 L32 27 Z" fill="#ffc4d6" />
            <path d="M79 34 L82 20 L68 27 Z" fill="#ffc4d6" />
            <ellipse cx="50" cy="54" rx="34" ry="29" fill="#fff3e2" stroke="#6b3850" strokeWidth="3.5" />
            <path d="M24 38 Q50 22 76 38 Q68 26 50 25 Q32 26 24 38 Z" fill="#f7a05b" />
            <path d="M46 26 L46 34 M50 25 L50 35 M54 26 L54 34" stroke="#c86531" strokeWidth="2.8" strokeLinecap="round" />
            <ellipse cx="30" cy="59" rx="6" ry="3.8" fill="#ff94b2" opacity=".75" />
            <ellipse cx="70" cy="59" rx="6" ry="3.8" fill="#ff94b2" opacity=".75" />
            <circle cx="37" cy="51" r="4.8" fill="#431c2e" />
            <circle cx="63" cy="51" r="4.8" fill="#431c2e" />
            <circle cx="35.4" cy="49.3" r="1.7" fill="#fff" />
            <circle cx="61.4" cy="49.3" r="1.7" fill="#fff" />
            <ellipse cx="50" cy="56" rx="3" ry="2.2" fill="#f27a96" />
            <path d="M44 60 Q47 64 50 60 Q53 64 56 60" fill="none" stroke="#6b3850" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
        </div>
        <span className="loadText">{text.replace(/…+$/, '')}<span className="loadDots" aria-hidden="true"><i /><i /><i /></span></span>
      </div>
    </div>
  )
}
/** Lời dặn dài bị gọn còn hai dòng trên máy nhỏ; chạm vào để đọc hết, chạm lần nữa để gọn lại. */
export const unfold = (e: { currentTarget: HTMLElement }) => { e.currentTarget.toggleAttribute('data-full') }
