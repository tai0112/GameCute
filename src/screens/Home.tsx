import { useMemo, useState } from 'react'
import { LEVELS } from '../data/levels'
import { ROOMS, type RoomTheme } from '../data/shelves'
import { parseSave, newSave } from '../engine/save'
import { FEAST_ALL, feastOf } from '../engine/feast'
import { syncMusic } from '../ui/audio'
import { Btn, Confirm, Dialog, PhotoDialog, useSnap } from '../ui/common'
import { download } from '../ui/files'
import { dropImage, exportSave, getSave, go, importImages, saveProblem, update, useOwned, useSave } from '../ui/store'
import { decorItems, decorPlan } from '../engine/decor'
import { PLANS, RoomContents } from './RoomScene'
import { doorAt } from '../art/hall'
import { Scene } from '../ui/Scene'
import { world } from '../art/world'

/** Món nội thất dẫn tới hoạt động nào. */
const DOORS = [['guong', 'Xếp theo mẫu', 'man'], ['tu', 'Tự trang trí', 'trang-tri'], ['tu-ao', 'Thay đồ', 'tu-do'], ['album', 'Album', 'album']] as const
export function Home() {
  const s = useSave()
  const [open, setOpen] = useState<'settings' | 'photo' | null>(null)
  const shelf = s.layouts.find((l) => l.id === s.favorite) ?? null, feast = useMemo(() => feastOf(s), [s.done, s.fairs, s.studio.stars]), plan = useMemo(() => decorPlan(shelf, s.room, feast), [shelf, s.room, feast]), items = useMemo(() => (shelf ? decorItems(shelf) : []), [shelf])
  const [flat, setFlat] = useState(false), [snap, take] = useSnap('phong', 1, feast)
  // Tiếp tục màn đang dở; nếu đã xong thì tới màn chưa qua kế tiếp.
  const next = !s.done.includes(s.lastLevel) || s.drafts[s.lastLevel] || s.drafts[1000 + s.lastLevel] ? s.lastLevel : LEVELS.find((l) => !s.done.includes(l.id))?.id
  return (
    <main className="home">
      <h1 className="sr">bbisummer princes, căn phòng nhỏ của công chúa</h1>
      {flat ? <svg className="room" viewBox={`0 0 ${PLANS.tall.w} ${PLANS.tall.h}`}><RoomContents plan={PLANS.tall} room={s.room} shelf={shelf} outfit={s.outfit} actions={{ levels: () => go('man'), decor: () => go('trang-tri'), dress: () => go('tu-do'), album: () => go('album') }} /></svg>
        : <Scene base="phong" plain label="Căn phòng 3D của Mây. Phím mũi tên để xoay, cộng và trừ để phóng." calm={s.settings.calm} show={{ plan, items, epoch: `nha:${shelf?.id}`, pose: 1 }} onFail={() => setFlat(true)}
          pins={DOORS.map(([id, name, to]) => ({ id, at: doorAt(plan, id), node: <button type="button" className="tagbtn" onClick={() => go(to)}>{name}</button> }))}
          onTap={(h) => { const to = h?.t === 'do' ? DOORS.find((d) => d[0] === h.name)?.[2] : h?.t === 'may' ? 'tu-do' : h && ['item', 'cell', 'tu', 'lung'].includes(h.t) ? 'trang-tri' : null; if (to) go(to); else if (h?.t === 'do' && (h.name === 'ghe' || h.name === 'o')) world().goTo(world().cat.world.spots[h.name]) }} />}
      <div className="hud"><strong className="logo">bbisummer princes{feast.length > 0 && <small>Buổi tiệc của Mây · {feast.length}/{FEAST_ALL} món</small>}</strong><span className="grow" /><Btn icon="camera" label="Chụp căn phòng" bare onClick={() => { if (!flat) take(); setOpen('photo') }} /><Btn icon="gear" label="Cài đặt" bare onClick={() => setOpen('settings')} /></div>
      <div className="continue"><Btn kind="soft" label="Chơi cùng nhau" onClick={() => go('choi-chung')} /><Btn label="Phòng 3D" onClick={() => go('studio')} /><Btn icon="play" kind="main" label={next ? `Chơi tiếp màn ${next}` : 'Xem lại các màn'} onClick={() => go(next ? `man/${next}` : 'man')} /></div>
      {saveProblem && <p className="warn" role="alert">{saveProblem}</p>}
      {open === 'photo' && <PhotoDialog snap={flat ? undefined : snap} shot={{ type: 'room', title: 'Căn phòng của Mây', layout: shelf, outfit: s.outfit, room: s.room }} onClose={() => setOpen(null)} />}
      {open === 'settings' && <Settings onClose={() => setOpen(null)} />}
    </main>
  )
}

function Settings({ onClose }: { onClose: () => void }) {
  const { settings, room } = useSave()
  const owned = useOwned()
  const [msg, setMsg] = useState('')
  const [ask, setAsk] = useState<{ title: string; text: string; yes: string; run: () => void } | null>(null)
  const set = (k: keyof typeof settings) => { update({ settings: { ...settings, [k]: !settings[k] } }); syncMusic() }
  const load = async (file?: File) => {
    if (!file) return
    try {
      const raw = JSON.parse(await file.text()), next = parseSave(raw)
      setAsk({ title: 'Dùng bản lưu này?', text: `Bản lưu có ${next.done.length} màn đã qua và ${next.layouts.length} kệ. Tiến độ đang có trên máy sẽ được thay thế.`, yes: 'Thay bằng bản lưu', run: () => { importImages(raw, next); update(next); syncMusic(); setMsg('Đã nhập bản lưu.') } })
    } catch (e) { setMsg(e instanceof SyntaxError ? 'Tệp này không phải JSON hợp lệ.' : (e as Error).message) }
  }
  return (
    <Dialog title="Cài đặt" onClose={onClose}>
      {([['music', 'Nhạc nền'], ['sfx', 'Hiệu ứng âm thanh'], ['calm', 'Giảm chuyển động']] as const).map(([k, label]) => (
        <label key={k} className="switch"><span>{label}</span><input type="checkbox" role="switch" checked={settings[k]} onChange={() => set(k)} /></label>
      ))}
      <label className="switch"><span>Chủ đề phòng</span>
        <select value={room} onChange={(e) => update({ room: e.target.value as RoomTheme })}>{(Object.keys(ROOMS) as RoomTheme[]).map((r) => <option key={r} value={r} disabled={!owned.rooms.has(r)}>{ROOMS[r].name}{owned.rooms.has(r) ? '' : ' (quà màn 10)'}</option>)}</select>
      </label>
      <h3>Bản lưu</h3>
      <p>Tiến độ chỉ nằm trong trình duyệt này. Xuất bản lưu để giữ lại hoặc chuyển sang máy khác.</p>
      <div className="row">
        <Btn label="Xuất bản lưu" onClick={() => void exportSave().then((t) => download(new Blob([t], { type: 'application/json' }), 'bbisummer-ban-luu.json'))} />
        <label className="btn"><span>Nhập bản lưu</span><input className="sr" type="file" accept="application/json,.json" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }} /></label>
        <Btn label="Chơi lại từ đầu" onClick={() => setAsk({ title: 'Chơi lại từ đầu?', text: 'Mọi màn đã qua, kệ, bộ đồ và album trên máy này sẽ bị xóa.', yes: 'Xóa hết', run: () => { getSave().album.forEach((p) => dropImage(p.id)); update({ ...newSave(settings.calm), settings }); setMsg('Đã bắt đầu lại.') } })} />
      </div>
      {msg && <p role="status">{msg}</p>}
      {ask && <Confirm title={ask.title} text={ask.text} yes={ask.yes} onYes={ask.run} onClose={() => setAsk(null)} />}
    </Dialog>
  )
}
