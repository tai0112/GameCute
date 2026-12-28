import { useEffect, useState } from 'react'
import { LEVELS } from '../data/levels'
import { ROOMS, type RoomTheme } from '../data/shelves'
import { parseSave, newSave } from '../engine/save'
import { syncMusic } from '../ui/audio'
import { Btn, Confirm, Dialog, PhotoDialog } from '../ui/common'
import { download } from '../ui/files'
import { getSave, go, saveProblem, update, useOwned, useSave } from '../ui/store'
import { PLANS, RoomContents } from './RoomScene'

const useWide = () => {
  const q = '(min-aspect-ratio: 1/1)'
  const [wide, set] = useState(() => matchMedia(q).matches)
  useEffect(() => { const m = matchMedia(q), f = () => set(m.matches); m.addEventListener('change', f); return () => m.removeEventListener('change', f) }, [])
  return wide
}
export function Home() {
  const s = useSave()
  const wide = useWide()
  const plan = PLANS[wide ? 'wide' : 'tall']
  const [open, setOpen] = useState<'settings' | 'photo' | null>(null)
  const shelf = s.layouts.find((l) => l.id === s.favorite) ?? null
  // Tiếp tục màn đang dở; nếu đã xong thì tới màn chưa qua kế tiếp.
  const next = !s.done.includes(s.lastLevel) || s.drafts[s.lastLevel] ? s.lastLevel : LEVELS.find((l) => !s.done.includes(l.id))?.id
  return (
    <main className="home">
      <h1 className="sr">bbisummer princes, căn phòng nhỏ của công chúa</h1>
      <svg className="room" viewBox={`0 0 ${plan.w} ${plan.h}`}>
        <RoomContents plan={plan} room={s.room} shelf={shelf} outfit={s.outfit} actions={{ levels: () => go('man'), decor: () => go('trang-tri'), dress: () => go('tu-do'), album: () => go('album') }} />
      </svg>
      <div className="hud"><strong className="logo">bbisummer princes</strong><span className="grow" /><Btn icon="camera" label="Chụp căn phòng" bare onClick={() => setOpen('photo')} /><Btn icon="gear" label="Cài đặt" bare onClick={() => setOpen('settings')} /></div>
      <div className="continue"><Btn kind="soft" label="Chơi cùng nhau" onClick={() => go('choi-chung')} /><Btn label="Phòng 3D" onClick={() => go('studio')} /><Btn icon="play" kind="main" label={next ? `Chơi tiếp màn ${next}` : 'Xem lại các màn'} onClick={() => go(next ? `man/${next}` : 'man')} /></div>
      {saveProblem && <p className="warn" role="alert">{saveProblem}</p>}
      {open === 'photo' && <PhotoDialog shot={{ type: 'room', title: 'Căn phòng của Mây', layout: shelf, outfit: s.outfit, room: s.room }} onClose={() => setOpen(null)} />}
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
      const next = parseSave(JSON.parse(await file.text()))
      setAsk({ title: 'Dùng bản lưu này?', text: `Bản lưu có ${next.done.length} màn đã qua và ${next.layouts.length} kệ. Tiến độ đang có trên máy sẽ được thay thế.`, yes: 'Thay bằng bản lưu', run: () => { update(next); syncMusic(); setMsg('Đã nhập bản lưu.') } })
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
        <Btn label="Xuất bản lưu" onClick={() => download(new Blob([JSON.stringify(getSave())], { type: 'application/json' }), 'bbisummer-ban-luu.json')} />
        <label className="btn"><span>Nhập bản lưu</span><input className="sr" type="file" accept="application/json,.json" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }} /></label>
        <Btn label="Chơi lại từ đầu" onClick={() => setAsk({ title: 'Chơi lại từ đầu?', text: 'Mọi màn đã qua, kệ, bộ đồ và album trên máy này sẽ bị xóa.', yes: 'Xóa hết', run: () => { update({ ...newSave(settings.calm), settings }); setMsg('Đã bắt đầu lại.') } })} />
      </div>
      {msg && <p role="status">{msg}</p>}
      {ask && <Confirm title={ask.title} text={ask.text} yes={ask.yes} onYes={ask.run} onClose={() => setAsk(null)} />}
    </Dialog>
  )
}
