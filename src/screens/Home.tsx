import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Name } from '../ui/Name'
import { LEVELS } from '../data/levels'
import { ROOMS, WALLS, type RoomTheme } from '../data/shelves'
import { parseSave, newSave, type Layout } from '../engine/save'
import { FEAST_ALL, feastOf } from '../engine/feast'
import { play, syncMusic } from '../ui/audio'
import { Btn, Confirm, Dialog, PhotoDialog, useSnap } from '../ui/common'
import { download } from '../ui/files'
import { dropImage, exportSave, getSave, go, importImages, saveProblem, update, useOwned, useSave } from '../ui/store'
import { decorItems, decorPlan } from '../engine/decor'
import type { RoomDecor, RoomSpace } from '../engine/plan'
import type { DollAct } from '../art/doll'
import { PLANS, RoomContents } from './RoomScene'
import { Scene, type SceneApi } from '../ui/Scene'
import { applyCareBoost, readCare, ROOM_META, RoomDock, type Care } from '../ui/RoomDock'
import { world } from '../art/lazy'
import { CatNook } from '../ui/CatNook'
import { setGrid, useView } from '../ui/view'
import { enterStudio, Views, ViewSwitch } from '../ui/Views'

/** Món nội thất dẫn tới hoạt động nào. */
const DOORS = [['guong', '🪞', 'Xếp theo mẫu', 'man'], ['tu', '🎀', 'Tự trang trí', 'trang-tri'], ['tu-ao', '👗', 'Thay đồ', 'tu-do'], ['album', '📖', 'Album', 'album']] as const
const ROOM_DECOR_KEY = 'bbisummer-room-decor'
const ROOM_NAMES: Record<RoomSpace, string> = { khach: 'Phòng khách', ngu: 'Phòng ngủ', tam: 'Phòng tắm' }
const ROOM_PRESETS: { id: string; name: string; decor: RoomDecor }[] = [
  { id: 'dau', name: '🍓 Sữa dâu', decor: { wall: '#ffe6ee', dot: '#ffffff', floorA: '#f7cfae', floorB: '#fcdcbf', rug: '#ffc9da', accent: '#ffabc4' } },
  { id: 'tim', name: '💜 Oải hương', decor: { wall: '#f0e6ff', dot: '#ffffff', floorA: '#f2d9c8', floorB: '#fae8dc', rug: '#dfd0ff', accent: '#c5a8f7' } },
  { id: 'baoha', name: '🌿 Bạc hà', decor: { wall: '#dff7f1', dot: '#ffffff', floorA: '#e3f7f2', floorB: '#f5fffd', rug: '#fff6ee', accent: '#9ae0ce' } },
  { id: 'kem', name: '🍮 Kem bơ', decor: { wall: '#fff3dc', dot: '#ffffff', floorA: '#f3ca9e', floorB: '#fae0be', rug: '#ffe0b5', accent: '#f7c580' } },
  { id: 'troi', name: '☁️ Bầu trời', decor: { wall: '#e4f2ff', dot: '#ffffff', floorA: '#eef5fb', floorB: '#ffffff', rug: '#cbe4ff', accent: '#9bc8f7' } },
  { id: 'dem', name: '🌙 Đêm sao', decor: { wall: '#dcd4f5', dot: '#fff5b8', floorA: '#dec4b6', floorB: '#ebd5c8', rug: '#c4b5eb', accent: '#b49be8' } },
]
function readRoomDecors(): Partial<Record<RoomSpace, RoomDecor>> {
  try { return JSON.parse(localStorage.getItem(ROOM_DECOR_KEY) ?? '{}') || {} } catch { return {} }
}
export function Home() {
  const s = useSave()
  const [open, setOpen] = useState<'settings' | 'photo' | 'decor' | null>(null)
  const [space, setSpace] = useState<RoomSpace>('khach')
  const [acting, setActing] = useState<DollAct | null>(null)
  const [care, setCare] = useState<Care>(readCare)
  const [solo, setSolo] = useState(false)
  const [curtain, setCurtain] = useState<{ to: RoomSpace; phase: 'in' | 'out' } | null>(null)
  const curtainTimers = useRef<number[]>([])
  const sceneApi = useRef<SceneApi>(null)
  const [decors, setDecors] = useState<Partial<Record<RoomSpace, RoomDecor>>>(readRoomDecors)
  const pickDecor = (d: RoomDecor | null) => {
    setDecors((old) => {
      const next = { ...old }
      if (d) next[space] = d; else delete next[space]
      try { localStorage.setItem(ROOM_DECOR_KEY, JSON.stringify(next)) } catch { /* bỏ qua */ }
      return next
    })
  }
  const shelf = s.layouts.find((l) => l.id === s.favorite) ?? null, feast = useMemo(() => feastOf(s), [s.done, s.fairs, s.studio.stars]), plan = useMemo(() => decorPlan(shelf, s.room, space === 'khach' ? feast : [], space, decors[space]), [shelf, s.room, feast, space, decors]), items = useMemo(() => (shelf && space === 'khach' ? decorItems(shelf) : []), [shelf, space])
  const [nook, setNook] = useState(false), [menu, setMenu] = useState(false), menuBox = useRef<HTMLDivElement>(null), { pic } = useView(), [snap, take] = useSnap('phong', 1, feast)
  // Tiếp tục màn đang dở; nếu đã xong thì tới màn chưa qua kế tiếp.
  const next = !s.done.includes(s.lastLevel) || s.drafts[s.lastLevel] || s.drafts[1000 + s.lastLevel] ? s.lastLevel : LEVELS.find((l) => !s.done.includes(l.id))?.id
  useEffect(() => { if (pic === '3d') setNook(false) }, [pic])
  useEffect(() => () => { curtainTimers.current.forEach((t) => clearTimeout(t)) }, [])
  useEffect(() => {
    if (!menu) return
    const away = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !menuBox.current?.contains(e.target as Node)) setMenu(false) }
    addEventListener('pointerdown', away, true); addEventListener('keydown', away)
    return () => { removeEventListener('pointerdown', away, true); removeEventListener('keydown', away) }
  }, [menu])
  const clearCurtainTimers = () => { curtainTimers.current.forEach((t) => clearTimeout(t)); curtainTimers.current = [] }
  const switchRoom = (r: RoomSpace) => {
    if (r === space) return
    clearCurtainTimers()
    if (s.settings.calm) {
      setActing(null)
      if (pic === '3d') world().perform(null)
      setSpace(r)
      return
    }
    setCurtain({ to: r, phase: 'in' })
    const t1 = window.setTimeout(() => {
      setActing(null)
      if (pic === '3d') world().perform(null)
      setSpace(r)
      const t2 = window.setTimeout(() => {
        setCurtain({ to: r, phase: 'out' })
        const t3 = window.setTimeout(() => setCurtain(null), 260)
        curtainTimers.current.push(t3)
      }, 70)
      curtainTimers.current.push(t2)
    }, 180)
    curtainTimers.current = [t1]
  }
  const doAct = (act: DollAct) => {
    const nextAct = acting === act ? null : act
    if (pic === '3d') world().perform(nextAct, true)
    if (nextAct) {
      play(nextAct === 'hat' ? 'sing' : nextAct === 'nhay' ? 'dance' : nextAct === 'meo' ? 'meow' : nextAct === 'votay' ? 'clap' : 'tap')
    } else play('tap')
    setActing(nextAct)
  }
  const tapAct = (act: DollAct) => {
    const starting = acting !== act
    doAct(act)
    if (starting) setCare((old) => applyCareBoost(old, act))
  }
  return (
    <main className="home">
      <h1 className="sr">BBiSummer Princess, căn phòng nhỏ của công chúa</h1>
      <Views calm={s.settings.calm} plane={() => <Room2 feast={feast} shelf={shelf} space={space} decor={decors[space]} act={acting} onAct={tapAct} onMochi={() => setNook(true)} />}
        solid={(ready, fail) => <Scene api={sceneApi} base="phong" plain label={`${ROOM_NAMES[space]} 3D của ${s.princess}. Phím mũi tên để xoay, cộng và trừ để phóng.`} calm={s.settings.calm} onSolo={setSolo} show={{ plan, items, epoch: `nha:${space}:${shelf?.id}`, pose: 0 }} onReady={ready} onFail={fail}
          onTap={(h) => {
            const to = space === 'khach' && h?.t === 'do' ? DOORS.find((d) => d[0] === h.name)?.[3] : h?.t === 'may' ? 'tu-do' : space === 'khach' && h && ['item', 'cell', 'tu', 'lung'].includes(h.t) ? 'trang-tri' : null
            if (to) { go(to); return }
            if (h?.t !== 'do') return
            const w = world()
            if (h.name === 'o') w.goTo(w.cat.world.spots.o)
            else if (h.name === 'ghe') tapAct('ngoi')
            else if (h.name === 'giuong') tapAct('ngu')
            else if (h.name === 'ban') tapAct('uong')
            else if (h.name === 'kesach') tapAct('vuon')
            else if (h.name === 'bon-tam') tapAct('tam')
            else if (h.name === 'lavabo') tapAct('rua')
            else if (h.name === 've-sinh') tapAct('vesinh')
          }} />} />
      {!nook && !solo && (
        <RoomDock
          space={space}
          acting={acting}
          care={care}
          onCare={setCare}
          onRoom={switchRoom}
          onAct={doAct}
          onDecor={() => setOpen('decor')}
          onCallCat={pic === '3d' ? () => world().callCat() : undefined}
          onNearCat={() => { if (pic === '3d') sceneApi.current?.cat(true); else setNook(true) }}
        />
      )}
      {curtain && (
        <div className="roomCurtain" data-phase={curtain.phase} aria-hidden="true">
          <div className="roomCurtainCard">
            <span className="roomCurtainIco" style={{ background: ROOM_META[curtain.to].tint }}>{ROOM_META[curtain.to].icon}</span>
            <b>{ROOM_META[curtain.to].name}</b>
            <small>{ROOM_META[curtain.to].sub}</small>
          </div>
        </div>
      )}
      {nook && <CatNook calm={s.settings.calm} onClose={() => setNook(false)} />}
      <div className="hud"><strong className="logo">BBiSummer Princess{feast.length > 0 && <small><span>Buổi tiệc của {s.princess} · </span>{feast.length}/{FEAST_ALL} món</small>}</strong><span className="grow" /><ViewSwitch /><Btn icon="camera" label="Chụp căn phòng" bare onClick={() => { take(); setOpen('photo') }} /><Btn icon="gear" label="Cài đặt" bare onClick={() => setOpen('settings')} /></div>
      <div className="continue">
        <div className="homeMenuWrap" ref={menuBox}>
          <Btn label={menu ? 'Đóng ▾' : 'Khám phá ▴'} pressed={menu} onClick={() => setMenu((v) => !v)} />
          {menu && (
            <nav className="homeDrawer" aria-label="Hoạt động trong phòng">
              {DOORS.map(([id, ico, name, to]) => <button key={id} type="button" onClick={() => { setMenu(false); go(to) }}><i aria-hidden="true">{ico}</i><span>{name}</span></button>)}
              <hr />
              <button type="button" className="drawerAccent" onClick={() => { setMenu(false); enterStudio(pic === '3d' ? '2d' : '3d') }}><i aria-hidden="true">✨</i><span>Mở {pic === '3d' ? 'Phòng 2D' : 'Phòng 3D'}</span></button>
            </nav>
          )}
        </div>
        <Btn kind="soft" label="Chơi cùng nhau" onClick={() => go('choi-chung')} />
        <Btn label={pic === '3d' ? 'Phòng 3D' : 'Phòng 2D'} onClick={() => enterStudio(pic === '3d' ? '3d' : '2d')} />
        <Btn icon="play" kind="main" label={next ? `Màn ${next}` : 'Các màn'} onClick={() => go(next ? `man/${next}` : 'man')} />
      </div>
      {saveProblem && <p className="warn" role="alert">{saveProblem}</p>}
      {open === 'photo' && <PhotoDialog snap={snap} shot={{ type: 'room', title: `${ROOM_NAMES[space]} của ${s.princess}`, layout: shelf, outfit: s.outfit, room: s.room, feast }} onClose={() => setOpen(null)} />}
      {open === 'decor' && (
        <Dialog title={`Trang trí ${ROOM_NAMES[space]}`} onClose={() => setOpen(null)}>
          <p>Chọn phong cách riêng cho <b>{ROOM_NAMES[space]}</b>. Mỗi phòng lưu kiểu trang trí riêng biệt!</p>
          <div className="choices">
            {ROOM_PRESETS.map((p) => {
              const cur = decors[space]
              const active = !!cur && cur.wall === p.decor.wall && cur.accent === p.decor.accent
              return (
                <button key={p.id} type="button" aria-pressed={active} onClick={() => pickDecor(p.decor)}>
                  <svg viewBox="0 0 120 70" aria-hidden="true">
                    <rect width="120" height="44" fill={p.decor.wall} />
                    <rect y="44" width="120" height="26" fill={p.decor.floorA} />
                    <ellipse cx="60" cy="57" rx="34" ry="8" fill={p.decor.rug} />
                    <circle cx="96" cy="22" r="10" fill={p.decor.accent} />
                  </svg>
                  {p.name}
                </button>
              )
            })}
          </div>
          <div className="row end" style={{ marginTop: 10 }}>
            {decors[space] && <Btn label="Về mặc định" onClick={() => pickDecor(null)} />}
            <Btn kind="main" label="Xong" onClick={() => setOpen(null)} />
          </div>
        </Dialog>
      )}
      {open === 'settings' && <Settings onClose={() => setOpen(null)} />}
    </main>
  )
}

/** Căn phòng 2D, đổi cách kê theo khổ màn hình. */
function Room2({ feast, shelf, space, decor, act, onAct, onMochi }: { feast: number[]; shelf: Layout | null; space: RoomSpace; decor?: RoomDecor; act: DollAct | null; onAct: (a: DollAct) => void; onMochi: () => void }) {
  const s = useSave(), box = useRef<HTMLDivElement>(null), [wide, set] = useState(() => innerWidth > innerHeight), p = wide ? PLANS.wide : PLANS.tall
  useLayoutEffect(() => { const el = box.current!, f = () => set(el.clientWidth > el.clientHeight), ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect() }, [])
  const wallBg = decor?.wall ?? (space === 'ngu' ? '#efe5ff' : space === 'tam' ? '#e0f7f2' : shelf ? WALLS[shelf.wall].bg : ROOMS[s.room].wall)
  const floorBg = decor?.floorA ?? (space === 'ngu' ? '#f0d8c8' : space === 'tam' ? '#d7f1ec' : ROOMS[s.room].floor)
  return <div className="room2" ref={box} data-wide={wide || undefined} style={{ '--wall': wallBg, '--floor': floorBg } as React.CSSProperties}><svg className="room" viewBox={`0 0 ${p.w} ${p.h}`}><RoomContents princess={s.princess} plan={p} room={s.room} shelf={shelf} outfit={s.outfit} feast={space === 'khach' ? feast : undefined} space={space} decor={decor} act={act} onAct={onAct} calm={s.settings.calm} actions={{ levels: () => go('man'), decor: () => go('trang-tri'), dress: () => go('tu-do'), album: () => go('album'), mochi: onMochi }} /></svg></div>
}

function Settings({ onClose }: { onClose: () => void }) {
  const { settings, room } = useSave(), { grid } = useView()
  const owned = useOwned()
  const [msg, setMsg] = useState('')
  const [ask, setAsk] = useState<{ title: string; text: string; yes: string; run: () => void } | null>(null)
  const set = (k: keyof typeof settings) => { update({ settings: { ...settings, [k]: !settings[k] } }); syncMusic() }
  const [sharing, setSharing] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const backup = async (share: boolean) => {
    setBusy(true); setMsg('Đang tạo bản lưu…'); setSharing(null)
    try {
      const name = 'bbisummer-' + new Date().toISOString().slice(0, 19).replace(/:/g, '-') + '.json'
      const file = new File([await exportSave()], name, { type: 'application/json' })
      if (share && navigator.canShare?.({ files: [file] })) {
        setSharing(file); setMsg('Tệp đã sẵn sàng. Bé mở bảng chia sẻ để chọn Lưu vào Tệp hoặc AirDrop nhé!')
      } else {
        download(file, name)
        setMsg('Bé kiểm tra mục tải về để tìm ' + name)
      }
    } catch { setMsg('Chưa tạo được bản lưu. Bé thử lại nhé!') }
    finally { setBusy(false) }
  }
  const load = async (file?: File) => {
    if (!file) return
    setSharing(null); setMsg('')
    try {
      const raw = JSON.parse(await file.text()), next = parseSave(raw)
      setAsk({ title: 'Dùng bản lưu này?', text: `Bản lưu của ${next.princess} có ${next.done.length} màn đã qua và ${next.layouts.length} kệ. Tiến độ đang có trên máy sẽ được thay thế.`, yes: 'Thay bằng bản lưu', run: () => { importImages(raw, next); update(next); syncMusic(); setMsg('Đã nhập bản lưu.') } })
    } catch (e) { setMsg(e instanceof SyntaxError ? 'Tệp này không phải JSON hợp lệ.' : (e as Error).message) }
  }
  return (
    <Dialog title="Cài đặt" onClose={onClose}>
      <Name key={msg} />
      {([['music', 'Nhạc nền'], ['sfx', 'Hiệu ứng âm thanh'], ['calm', 'Giảm chuyển động']] as const).map(([k, label]) => (
        <label key={k} className="switch"><span>{label}</span><input type="checkbox" role="switch" checked={settings[k]} onChange={() => set(k)} /></label>
      ))}
      <div className="switch"><span>Hình ảnh</span><ViewSwitch /></div>
      <label className="switch"><span>Lưới trợ năng (bàn phím, trình đọc màn hình)</span><input type="checkbox" role="switch" checked={grid} onChange={() => setGrid(!grid)} /></label>
      <label className="switch"><span>Chủ đề phòng</span>
        <select value={room} onChange={(e) => update({ room: e.target.value as RoomTheme })}>{(Object.keys(ROOMS) as RoomTheme[]).map((r) => <option key={r} value={r} disabled={!owned.rooms.has(r)}>{ROOMS[r].name}{owned.rooms.has(r) ? '' : ' (quà màn 10)'}</option>)}</select>
      </label>
      <h3>Chuyển tiến độ</h3>
      <p>Bé xuất bản lưu ở trình duyệt cũ rồi nhập tệp .json ở nơi muốn chơi. Nhập sẽ thay thế tiến độ ở nơi đó. Bé nhớ sao lưu trước nhé!</p>
      <details><summary>Ghim game trên iPhone và iPad</summary>
        <p>Trong Safari, mở trang chủ game, chọn Chia sẻ → Thêm vào Màn hình chính. Bật Mở dưới dạng ứng dụng web nếu có, rồi chọn Thêm. Mở biểu tượng mèo và nhập bản lưu nếu chưa thấy tiến độ.</p>
      </details>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        <Btn label="Xuất bản lưu" disabled={busy} onClick={() => void backup(false)} />
        {typeof navigator.share === 'function' && <Btn label="Chia sẻ bản lưu" disabled={busy} onClick={() => void backup(true)} />}
        <label className="btn"><span>Nhập bản lưu</span><input className="sr" type="file" accept="application/json,.json" onChange={(e) => { void load(e.target.files?.[0]); e.target.value = '' }} /></label>
        <Btn label="Chơi lại từ đầu" onClick={() => setAsk({ title: 'Chơi lại từ đầu?', text: 'Mọi màn đã qua, kệ, bộ đồ và album trên máy này sẽ bị xóa.', yes: 'Xóa hết', run: () => { getSave().album.forEach((p) => dropImage(p.id)); update({ ...newSave(settings.calm), settings }); setMsg('Đã bắt đầu lại.') } })} />
      </div>
      {msg && <p role="status">{msg}</p>}
      {sharing && <Btn label="Mở bảng chia sẻ" kind="main" onClick={() => {
        void navigator.share({ files: [sharing] }).then(() => { setSharing(null); setMsg('') }).catch(e => {
          if (e.name !== 'AbortError') setMsg('Không chia sẻ được tệp. Bé chọn Xuất bản lưu để tải về nhé!')
        })
      }} />}
      {ask && <Confirm title={ask.title} text={ask.text} yes={ask.yes} onYes={ask.run} onClose={() => setAsk(null)} />}
    </Dialog>
  )
}
