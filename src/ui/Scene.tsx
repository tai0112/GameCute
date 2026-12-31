import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState, type PointerEvent as RPE, type ReactNode, type Ref } from 'react'
import type { DollAct } from '../art/doll'
import { dropWorld, mount, world } from '../art/lazy'
import type { Hit, Mode, Show, ViewInfo } from '../art/world'
import type { Tool } from '../engine/cat'
import type { Aim, V3 } from '../engine/orbit'
import { play, purr } from './audio'
import { CareHint, careMark, careStatus, HELP, TOOLS } from './CatNook'
import { useOwnedOutfit } from './outfit'
import { update } from './store'
import { ViewSwitch } from './Views'
import './scene.css'

export interface Pin { id: string; at: V3; node: ReactNode; /** Chỉ hiện khi nhìn từ phía trước tủ. */ front?: boolean; /** Bề rộng thật trong cảnh, để chữ co theo. */ wide?: number }
export interface SceneApi {
  inspect: (id: number, model: string, name: string, from: { x: number; y: number }, bagAt?: () => { x: number; y: number }) => void
  /** Mở góc nhìn gần Mochi. */
  cat: (v: boolean) => void
}
interface Props {
  api?: Ref<SceneApi>
  base: Exclude<Mode, 'meo'>
  show: Pick<Show, 'plan' | 'epoch' | 'items'> & Partial<Pick<Show, 'held' | 'hint' | 'wait' | 'pose' | 'set' | 'light' | 'still' | 'bagAt' | 'snap' | 'outfit' | 'whole'>>
  calm: boolean
  pins?: Pin[]
  /** Chạm mà không kéo. Trả về true nếu đã xử lý. */
  onTap?: (h: Hit) => void
  /** Bắt đầu chạm vào một món; người gọi tự theo dõi ngón tay. */
  onItem?: (e: RPE, id: number) => boolean
  /** Ngón thứ hai chạm xuống: bỏ thao tác đang làm với món đồ. */
  onCancel?: () => void
  onReady?: () => void
  onFail?: () => void
  onView?: (v: ViewInfo) => void
  /** Thêm nút vào bảng khung nhìn. */
  tools?: ReactNode
  /** Nút mở bảng khung nhìn chỉ cần ở cảnh tủ. */
  plain?: boolean
  /** Góc máy lúc mở, dùng khi xem lại ảnh. */
  start?: { aim: Aim; turn: number }
  /** Vừa đổi từ chế độ khác sang, giữa lúc đang chơi: vào thẳng khoang đang xem, không diễn cảnh mở tủ. */
  resume?: { bay: number; all: boolean } | null
  /** Đang nhìn gần Mochi hoặc soi món. */
  onSolo?: (v: boolean) => void
  children?: ReactNode
  label: string
}
const CARE_KEY = 'bbisummer-care'
interface Care { clean: number; chill: number; energy: number; joy: number; at: number }
function readCare(): Care {
  const now = Date.now()
  try {
    const c = JSON.parse(localStorage.getItem(CARE_KEY) ?? 'null')
    if (c && typeof c.clean === 'number') {
      const mins = Math.max(0, (now - (c.at || now)) / 60_000), drop = Math.min(40, mins * 0.4)
      return { clean: Math.max(20, Math.round(c.clean - drop)), chill: Math.max(20, Math.round(c.chill - drop)), energy: Math.max(20, Math.round(c.energy - drop)), joy: Math.max(20, Math.round(c.joy - drop)), at: now }
    }
  } catch { /* Dùng mặc định. */ }
  return { clean: 72, chill: 76, energy: 80, joy: 75, at: now }
}
const saveCare = (c: Care) => { try { localStorage.setItem(CARE_KEY, JSON.stringify(c)) } catch { /* bỏ qua */ } }
const HOLD = 8

/** Khung cảnh 3D dùng chung: gắn khung vẽ, phân xử cử chỉ, nhìn gần Mochi và soi món đồ. */
export function Scene(p: Props) {
  const host = useRef<HTMLDivElement>(null), pins = useRef<HTMLDivElement>(null), live = useRef(p), stop = useRef(() => {}), fingers = useRef(new Map<number, { x: number; y: number }>()), last = useRef({ t: 0, x: 0, y: 0 })
  const [info, setInfo] = useState<ViewInfo>({ bay: 0, all: false, zoom: 1, back: false, turned: false }), [near, setNear] = useState(false), [tool, setTool] = useState<Tool>('tay'), [open, setOpen] = useState(false), [bare, setBare] = useState(false)
  const [look, setLook] = useState<{ name: string } | null>(null), [say, setSay] = useState(''), [lost, setLost] = useState(false), [prior, setPrior] = useState(false), [acting, setActing] = useState<DollAct | null>(null), [playMenu, setPlayMenu] = useState(false), [care, setCare] = useState<Care>(readCare), [roomZone, setRoomZone] = useState<'all' | 'tam' | 'khach' | 'ngu'>('all')
  const playBox = useRef<HTMLDivElement>(null)
  useEffect(() => () => { if (canvas.current) world().perform(null) }, [])
  useEffect(() => {
    if (!playMenu) return
    const away = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !playBox.current?.contains(e.target as Node)) setPlayMenu(false) }
    addEventListener('pointerdown', away, true); addEventListener('keydown', away)
    return () => { removeEventListener('pointerdown', away, true); removeEventListener('keydown', away) }
  }, [playMenu])
  const ACT_LABEL: Record<DollAct, string> = { hat: 'Hát', nhay: 'Nhảy', votay: 'Vỗ tay', meo: 'Chơi với Mochi', ngoi: 'Ngồi ghế', ngu: 'Ngủ', uong: 'Uống trà', vuon: 'Vươn vai', tam: 'Tắm bọt', rua: 'Rửa mặt', vesinh: 'Đi vệ sinh' }
  const boostCare = (act: DollAct) => {
    setCare((old) => {
      const next: Care = { ...old, at: Date.now() }
      if (act === 'tam' || act === 'rua' || act === 'vesinh') next.clean = Math.min(100, old.clean + (act === 'tam' ? 28 : 18))
      if (act === 'ngoi' || act === 'uong') next.chill = Math.min(100, old.chill + 22)
      if (act === 'ngu' || act === 'vuon') next.energy = Math.min(100, old.energy + (act === 'ngu' ? 30 : 18))
      if (act === 'hat' || act === 'nhay' || act === 'votay' || act === 'meo') next.joy = Math.min(100, old.joy + 24)
      saveCare(next)
      return next
    })
    if (!live.current.show.still) update((s) => ({ studio: { ...s.studio, hearts: s.studio.hearts + 1 } }))
  }
  const doAct = (act: DollAct) => {
    const next = acting === act ? null : act
    world().perform(next, true)
    if (next) {
      play(next === 'hat' ? 'sing' : next === 'nhay' ? 'dance' : next === 'meo' ? 'meow' : next === 'votay' ? 'clap' : 'tap')
      boostCare(next)
      if (mode === 'phong') {
        const z = next === 'tam' || next === 'rua' || next === 'vesinh' ? 'tam' : next === 'ngu' || next === 'uong' ? 'ngu' : 'khach'
        setRoomZone(z); world().focusRoom(z)
      }
    } else play('tap')
    setActing(next)
    setPlayMenu(false)
  }
  const goZone = (z: 'all' | 'tam' | 'khach' | 'ngu') => {
    play('tap'); setRoomZone(z); world().focusRoom(z); setPlayMenu(false)
  }
  const lookBag = useRef<(() => { x: number; y: number }) | undefined>(undefined), nearRef = useRef(near), toolRef = useRef(tool), canvas = useRef<HTMLCanvasElement | null>(null)
  const guide = useRef<HTMLSpanElement>(null)
  const mark = useRef<HTMLSpanElement>(null)
  const saved = useOwnedOutfit()
  live.current = p; nearRef.current = near; toolRef.current = tool
  const mode: Mode = near ? 'meo' : p.base

  const full = (): Show => ({ held: null, hint: null, wait: [], pose: 0, set: null, light: false, still: false, outfit: saved, bagAt: () => ({ x: innerWidth / 2, y: innerHeight }), ...p.show, mode, calm: p.calm, bare: bare && !near })
  useLayoutEffect(() => {
    let timer = 0, m: ReturnType<typeof mount>
    let w: ReturnType<typeof world>
    try {
      w = world(); w.show(full())
      if (p.resume !== undefined) w.settle()
      if (p.resume && w.info().bay !== p.resume.bay) { w.bay(p.resume.bay); w.orbit.snap() }
      if (p.resume && w.info().all !== p.resume.all) { w.overview(); w.orbit.snap() }
      if (p.start) { w.aim(p.start.aim, true); w.turned = p.start.turn }
      m = mount(host.current!, w, {
        draw: () => live.current.onReady?.(),
        // Chờ trình duyệt khôi phục WebGL; quá ba giây thì chuyển sang lưới, vẫn ở nguyên trong ván.
        lost: () => { setLost(true); clearTimeout(timer); timer = window.setTimeout(() => live.current.onFail?.(), 3000) }, back: () => { clearTimeout(timer); setLost(false) },
      })
    } catch { live.current.onFail?.(); return }
    const el = m.canvas; canvas.current = el
    el.tabIndex = 0; el.setAttribute('role', 'application'); el.setAttribute('aria-label', live.current.label)
    w.on.wake = m.request; w.on.view = (v) => { setInfo(v); setPrior(w.hasPrevious()); live.current.onView?.(v) }; const v0 = w.info(); setInfo(v0); live.current.onView?.(v0)
    w.on.draw = () => { place(); purr(w.cat.purr) }
    w.on.cat = (e) => {
      if (e === 'tim') { if (!live.current.show.still) update((s) => ({ studio: { ...s.studio, hearts: s.studio.hearts + 1 } })); setSay('Mochi thích lắm! ♥'); play('tap') }
      if (e === 'an') { setSay('Nhồm nhoàm… Ngon quá!'); play('tap') }
      if (e === 'day') play('tap')
    }
    const wheel = (e: WheelEvent) => { e.preventDefault(); if (w.looking) return; const r = el.getBoundingClientRect(); w.zoomAt(Math.exp(-e.deltaY * 0.0016), e.clientX - r.left, e.clientY - r.top) }
    const menu = (e: Event) => e.preventDefault(), key = (e: KeyboardEvent) => {
      const q = Math.PI / 12, k = e.key
      el.dataset.keys = ''
      if (w.looking) { if (k === 'ArrowLeft') w.spin(-24, 0); else if (k === 'ArrowRight') w.spin(24, 0); else if (k === 'ArrowUp') w.spin(0, -20); else if (k === 'ArrowDown') w.spin(0, 20); else return; e.preventDefault(); return }
      if (k === 'ArrowLeft') w.rotate(-q); else if (k === 'ArrowRight') w.rotate(q); else if (k === 'ArrowUp') w.rotate(0, q / 2); else if (k === 'ArrowDown') w.rotate(0, -q / 2); else if (k === '+' || k === '=') w.zoomAt(1.25); else if (k === '-') w.zoomAt(0.8); else if (k === '0') w.fit(); else if (k === 'Home') w.front(); else return
      e.preventDefault()
    }
    const tabbed = (e: KeyboardEvent) => { if (e.key === 'Tab') el.dataset.keys = '' }
    const down = (e: PointerEvent) => begin(e as unknown as RPE)
    el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('contextmenu', menu); el.addEventListener('keydown', key); el.addEventListener('keyup', tabbed); el.addEventListener('pointerdown', down)
    // Kiểm thử tự động và công cụ đo cần biết vị trí vật trên khung vẽ.
    Object.assign(el, { world: w, locate: (i: number) => w.locate(i), stats: () => w.stats(), peek: (id: number) => w.peek(id) })
    m.request()
    return () => {
      clearTimeout(timer); stop.current(); purr(0); w.tool('tay'); w.unfeel()
      w.on.wake = () => {}; w.on.view = w.on.draw = w.on.cat = undefined
      el.removeEventListener('wheel', wheel); el.removeEventListener('contextmenu', menu); el.removeEventListener('keydown', key); el.removeEventListener('keyup', tabbed); el.removeEventListener('pointerdown', down)
      m.stop()
      if (!el.getContext('webgl2') || (el.getContext('webgl2') as WebGL2RenderingContext).isContextLost()) dropWorld()
    }
  }, [])
  useLayoutEffect(() => { if (canvas.current) { const w = world(); w.show(full()); place() } })
  useEffect(() => { live.current.onSolo?.(near || !!look) }, [near, look])
  useEffect(() => { if (canvas.current) world().tool(near ? tool : 'tay') }, [near, tool])
  useEffect(() => {
    if (!near) return
    setSay(HELP[tool])
    const timer = setInterval(() => {
      const cat = world().cat
      if (tool === 'luoc' || tool === 'khan' || cat.touching || cat.treat || cat.mode === 'an') setSay(careStatus(cat, tool))
    }, 250)
    return () => clearInterval(timer)
  }, [near, tool])
  useEffect(() => { if (!look && !near) return; const f = (e: KeyboardEvent) => { if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return; if (look) closeLook(); else { setTool('tay'); setNear(false) } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [look, near])
  useImperativeHandle(p.api, () => ({ inspect(id, model, name, from, bagAt) { if (!canvas.current) return; lookBag.current = bagAt; world().inspect(id, model, from); setLook({ name }); play('lift') }, cat: setNear }), [])
  function closeLook() { world().done(lookBag.current?.()); setLook(null); play('back') }

  /** Dời nhãn DOM theo máy quay, không qua React. */
  function place() {
    const box = pins.current
    if (!box || !canvas.current) return
    const w = world(), out = w.orbit.out()
    const hint = guide.current, t = toolRef.current
    if (hint) {
      hint.hidden = !!(w.cat.touching || w.cat.treat || w.cat.busy || w.cat.feather || t === 'can-cau')
      if (!hint.hidden) {
        const at = w.catPoint(t === 'luoc' ? 'lung' : t === 'khan' ? 'ma-trai' : t === 'banh' ? 'cam' : 'tran', 0.55)
        hint.style.transform = `translate3d(${at.x}px,${at.y}px,0)`
      }
    }
    live.current.pins?.forEach((q, i) => {
      const el = box.children[i] as HTMLElement | undefined
      if (!el) return
      const s = w.project(q.at), hide = nearRef.current || w.looking || (q.front && out[2] < 0.3) || s.x < -80 || s.y < -30 || s.x > w.orbit.W + 80 || s.y > w.orbit.H + 30
      el.style.visibility = hide ? 'hidden' : 'visible'
      if (hide) return
      if (q.wide) { const px = (q.wide * w.orbit.H) / w.orbit.now.span; el.style.setProperty('--w', `${px * Math.abs(Math.cos(w.orbit.now.yaw))}px`); el.style.setProperty('--f', `${Math.min(17, px * 0.09, w.orbit.H / w.orbit.now.span * 0.2)}px`) }
      el.style.transform = `translate(-50%,-50%) translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`
    })
  }

  // ───── Cử chỉ: ngay lúc chạm đã biết ngón tay này thuộc về ai.
  const local = (e: { clientX: number; clientY: number }) => { const r = canvas.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }
  /** Theo một ngón tới khi nhấc, hủy, mất tiêu điểm hoặc xoay máy. */
  function track(e: RPE, move: (m: PointerEvent, dx: number, dy: number, on: boolean, dt: number) => void, end: (m: PointerEvent | null, on: boolean, still: number) => void) {
    stop.current()
    const id = e.pointerId, x0 = e.clientX, y0 = e.clientY
    let x = x0, y = y0, on = false, t = performance.now(), ended = false
    const mv = (m: PointerEvent) => {
      if (m.pointerId !== id) return
      if (!on && Math.hypot(m.clientX - x0, m.clientY - y0) >= HOLD) on = true
      const now = performance.now(); move(m, m.clientX - x, m.clientY - y, on, now - t); x = m.clientX; y = m.clientY; t = now
    }
    const fin = (m: PointerEvent | null) => {
      if (ended || (m && m.pointerId !== id)) return
      ended = true
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', no); removeEventListener('blur', off); removeEventListener('resize', off)
      stop.current = () => {}
      end(m, on, performance.now() - t)
    }
    const up = (m: PointerEvent) => fin(m), no = (m: PointerEvent) => { if (m.pointerId === id) fin(null) }, off = () => fin(null)
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', no); addEventListener('blur', off); addEventListener('resize', off)
    stop.current = off
  }
  function begin(e: RPE) {
    const el = canvas.current!, w = world(), at = local(e), f = fingers.current
    if (e.button > 2 || e.button === 1) return
    delete el.dataset.keys; el.focus({ preventScroll: true }); try { el.setPointerCapture(e.pointerId) } catch { /* Con trỏ vừa nhấc. */ }
    f.set(e.pointerId, at)
    const forget = (m: PointerEvent) => { f.delete(m.pointerId); if (!f.size) { removeEventListener('pointerup', forget); removeEventListener('pointercancel', forget); removeEventListener('blur', clear) } }, clear = () => { f.clear(); removeEventListener('pointerup', forget); removeEventListener('pointercancel', forget); removeEventListener('blur', clear) }
    addEventListener('pointerup', forget); addEventListener('pointercancel', forget); addEventListener('blur', clear)
    if (f.size === 2) { stop.current(); live.current.onCancel?.(); w.let(false); pinch(); return }
    if (f.size > 2) return
    w.let(false)
    if (w.looking) { track(e, (_, dx, dy) => w.spin(dx, dy), (m, on) => { if (m && !on) closeLook() }); return }
    if (e.button === 2) { track(e, (_, dx, dy) => w.pan(dx, dy), () => {}); return }
    const h = w.pick(at.x, at.y), t = nearRef.current ? toolRef.current : 'tay'
    if (nearRef.current && (t === 'can-cau' || t === 'banh')) { w.lure(at.x, at.y); track(e, (m) => { const q = local(m); w.lure(q.x, q.y) }, (m) => w.unlure(!m)); return }
    const contact = h?.t === 'meo' || (nearRef.current && t === 'luoc') ? w.feel(at.x, at.y) : null
    if (h?.t === 'meo' || contact || (nearRef.current && (t === 'khan' || t === 'luoc'))) {
      careMark(mark.current, t, e, contact)
      track(e, (m) => { const q = local(m); careMark(mark.current, t, m, w.feel(q.x, q.y)) }, (m, on) => { careMark(mark.current, t); w.unfeel(); if (m && !on && m.timeStamp - e.timeStamp < 600 && t === 'tay') { w.cheer(); play('tap') } })
      return
    }
    if (h?.t === 'bong') {
      let vx = 0, vz = 0, moved = false
      w.ball(at.x, at.y)
      track(e, (m, _dx, _dy, on, dt) => { if (!on) return; moved = true; const b = w.cat.ball, x = b.x, z = b.z, q = local(m); w.ball(q.x, q.y); const k = 1000 / Math.max(6, dt); vx = vx * 0.5 + (b.x - x) * k * 0.5; vz = vz * 0.5 + (b.z - z) * k * 0.5 }, (_m, _on, still) => { if (!moved) { const a = Math.random() * 6.28; vx = Math.sin(a) * 1.6; vz = Math.cos(a) * 1.6 } w.roll(still > 120 ? 0 : vx, still > 120 ? 0 : vz) })
      return
    }
    if (h?.t === 'item' && !nearRef.current && live.current.onItem?.(e, h.id)) return
    if (h?.t === 'may') { track(e, (_, dx, _dy, on, dt) => { if (on) w.twirl(dx, dt) }, (m, on, still) => { if (on) { w.twirlLet(!!m && still < 80); return } if (m) live.current.onTap?.(h) }); return }
    track(e, (_, dx, dy, on, dt) => { if (on) w.turn(dx, dy, dt) }, (m, on, still) => {
      if (on) { w.let(!!m && still < 70); return }
      if (!m) return
      const l = last.current, now = performance.now(), twice = now - l.t < 320 && Math.hypot(m.clientX - l.x, m.clientY - l.y) < 30
      last.current = { t: twice ? 0 : now, x: m.clientX, y: m.clientY }
      if (twice && h?.t !== 'do' && !live.current.show.held) { if (w.info().zoom > 1.05) w.fit(); else w.zoomAt(1.8, at.x, at.y); return }
      if (!nearRef.current) live.current.onTap?.(h)
    })
  }
  /** Hai ngón: dời và phóng quanh điểm giữa hai ngón. */
  function pinch() {
    const f = fingers.current, w = world(), read = () => { const [a, b] = [...f.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) } }
    let old = read()
    const move = (m: PointerEvent) => { if (!f.has(m.pointerId)) return; f.set(m.pointerId, local(m)); if (f.size < 2) return; const now = read(); w.pan(now.x - old.x, now.y - old.y); w.zoomAt(now.d / old.d, now.x, now.y); old = now }
    const end = () => { if (f.size > 1) return; off() }, off = () => { removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end); removeEventListener('blur', off); stop.current = () => {} }
    addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end); addEventListener('blur', off)
    stop.current = off
  }

  const w = () => world()
  return (
    <div className="scene3" ref={host} data-near={near || undefined} data-look={look ? true : undefined} data-bare={(bare && !near) || undefined}>
      <span className="careMark" ref={mark} hidden aria-hidden="true" />
      <div className="pins" ref={pins}>{p.pins?.map((q) => <div key={q.id} className={q.wide ? 'pin lip' : 'pin'} style={{ visibility: 'hidden' }}>{q.node}</div>)}</div>
      {!near && !look && p.children}
      {lost && <p className="lostgl" role="alert">Cảnh 3D vừa tạm dừng. Đang mở lại, mọi thứ vẫn còn nguyên.</p>}
      {mode === 'phong' && !p.show.still && !look && (
        <div className="roomPlayDock" ref={playBox}>
          <div className="roomPlayBar">
            <button type="button" aria-expanded={playMenu} onClick={() => { play('tap'); setPlayMenu((v) => !v) }}>✨ Tương tác {playMenu ? '▴' : '▾'}</button>
            {acting && <button type="button" className="stopAct" onClick={() => doAct(acting)}>■ Dừng {ACT_LABEL[acting].toLowerCase()}</button>}
          </div>
          {playMenu && (
            <div className="roomPlayMenu" role="menu" aria-label="Tương tác với Mây và Mochi">
              <div className="careStats" aria-label="Chỉ số sinh hoạt">
                <span title="Sạch sẽ">🫧 {care.clean}%</span>
                <span title="Thư giãn">🍵 {care.chill}%</span>
                <span title="Năng lượng">💤 {care.energy}%</span>
                <span title="Niềm vui">💖 {care.joy}%</span>
              </div>
              <div className="zoneRow" role="group" aria-label="Chọn gian phòng">
                {([['all', '🏠 Cả nhà'], ['tam', '🛁 Tắm'], ['khach', '🛋️ Khách'], ['ngu', '🛏️ Ngủ']] as const).map(([z, label]) => (
                  <button key={z} type="button" aria-pressed={roomZone === z} onClick={() => goZone(z)}>{label}</button>
                ))}
              </div>
              <hr />
              <button type="button" aria-pressed={acting === 'tam'} onClick={() => doAct('tam')}>🛁 Tắm bọt bong bóng</button>
              <button type="button" aria-pressed={acting === 'rua'} onClick={() => doAct('rua')}>🪥 Rửa mặt & đánh răng</button>
              <button type="button" aria-pressed={acting === 'vesinh'} onClick={() => doAct('vesinh')}>🚽 Đi vệ sinh</button>
              <button type="button" aria-pressed={acting === 'ngoi'} onClick={() => doAct('ngoi')}>🪑 Ngồi ghế phòng khách</button>
              <button type="button" aria-pressed={acting === 'ngu'} onClick={() => doAct('ngu')}>🛏️ Đi ngủ trên giường</button>
              <button type="button" aria-pressed={acting === 'uong'} onClick={() => doAct('uong')}>🍵 Uống trà phòng ngủ</button>
              <button type="button" aria-pressed={acting === 'vuon'} onClick={() => doAct('vuon')}>🌅 Vươn vai buổi sáng</button>
              <hr />
              <button type="button" aria-pressed={acting === 'hat'} onClick={() => doAct('hat')}>🎵 Hát</button>
              <button type="button" aria-pressed={acting === 'nhay'} onClick={() => doAct('nhay')}>💃 Nhảy</button>
              <button type="button" aria-pressed={acting === 'votay'} onClick={() => doAct('votay')}>👏 Vỗ tay</button>
              <button type="button" aria-pressed={acting === 'meo'} onClick={() => doAct('meo')}>🐱 Chơi với Mochi</button>
              <hr />
              <button type="button" onClick={() => { w().callCat(); play('tap'); setPlayMenu(false) }}>🐾 Gọi Mochi ra thảm</button>
              <button type="button" className="accent" onClick={() => { setOpen(false); setPlayMenu(false); setTool('tay'); setNear(true) }}>🐱 Chăm Mochi gần hơn</button>
            </div>
          )}
        </div>
      )}
      {mode === 'may' && !p.show.still && !look && <div className="mayDock" role="group" aria-label="Tương tác với công chúa">
        {([['hat', '🎵', 'Hát'], ['nhay', '💃', 'Nhảy'], ['votay', '👏', 'Vỗ tay']] as const).map(([id, icon, label]) => (
          <button key={id} type="button" aria-pressed={acting === id} onClick={() => doAct(id)}><i aria-hidden="true">{icon}</i>{acting === id ? `Dừng ${label.toLowerCase()}` : label}</button>
        ))}
      </div>}
      {!look && <div className="viewTools">
        {mode === 'tu' && !p.show.still && !open && <button aria-label="Tới chỗ Mochi" onClick={() => setNear(true)}>🐱</button>}
        {(near || !p.plain) && <button aria-label="Khung nhìn" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? '×' : '⤢'}</button>}
        {(open || (p.plain && !near)) && <>
          {open && <><button aria-label="Phóng to" onClick={() => w().zoomAt(1.35)}>+</button>
          <button aria-label="Thu nhỏ" onClick={() => w().zoomAt(1 / 1.35)}>−</button>
          <button onClick={() => w().fit()}>Vừa khung</button></>}
          {open && mode === 'tu' && p.show.plan.lines.length > 1 && <button aria-pressed={info.all} onClick={() => w().overview()}>Toàn cảnh</button>}
          <button aria-label="Xoay trái" onClick={() => w().rotate(-Math.PI / 4)}>⟲</button>
          <button aria-label="Xoay phải" onClick={() => w().rotate(Math.PI / 4)}>⟳</button>
          {open && (prior ? <button onClick={() => w().previous()}>Góc trước</button> : <button onClick={() => w().front()}>Chính diện</button>)}
          {open && mode === 'tu' && <button aria-pressed={bare} onClick={() => setBare(!bare)}>{bare ? 'Thu lại' : 'Toàn màn hình tủ'}</button>}
          {open && !near && p.tools}
          {bare && !near && <ViewSwitch />}
        </>}
      </div>}
      {mode === 'tu' && info.back && !look && <button className="toFront" onClick={() => w().front()}>Về mặt xếp</button>}
      {near && !look && (
        <>
        <span className="catGuide" ref={guide} aria-hidden="true" data-tool={tool} />

        <section className="catBar" aria-label="Chơi với Mochi">
          <CareHint say={say} />
          <div className="catTricks" role="group" aria-label="Trò vui với Mochi">
            <button type="button" onClick={() => { w().catMeow(); play('meow'); setSay('Meo meo~! Mochi gọi bé đó! 🐱') }}>🗣️ Gọi Meo</button>
            <button type="button" onClick={() => { w().catWave(); play('clap'); setSay('Mochi giơ chân đập tay với bé nè! 🐾') }}>🐾 Đập tay</button>
            <button type="button" onClick={() => { w().catSpin(); play('dance'); setSay('Mochi bật nhảy xoay vòng vui quá! ✨') }}>✨ Xoay vòng</button>
            <button type="button" onClick={() => { w().catToss(); play('lift'); setSay('Ném bóng rồi! Xem Mochi vồ bóng kìa! 🎾') }}>🎾 Ném bóng</button>
            <button type="button" onClick={() => { const sleeping = w().catNap(); play('tap'); setSay(sleeping ? 'Mochi cuộn tròn ngủ khò khò… 💤' : 'Mochi tỉnh dậy vươn vai rồi! ☀️') }}>💤 Ngủ / Dậy</button>
            {tool === 'banh' && <button type="button" onClick={() => { if (w().offerTreat()) setSay(careStatus(w().cat, 'banh')) }}>🍪 Đưa bánh</button>}
          </div>
          <div>
            {TOOLS.map(([k, name, mark]) => <button key={k} aria-pressed={tool === k} onClick={() => { if (tool === k) w().tool(k); else setTool(k) }}><i aria-hidden="true">{mark}</i>{name}</button>)}
            <button className="leave" onClick={() => { setNear(false); setTool('tay') }}>Xong</button>
          </div>
        </section>
        </>
      )}
      {look && (
        <section className="lookBar" aria-label={`Đang soi ${look.name}`}>
          <p><b>{look.name}</b><small>Kéo để xoay đủ mọi phía</small></p>
          <div><button aria-label="Xoay món sang trái" onClick={() => w().spin(-72, 0)}>⟲</button><button aria-label="Xem mặt sau" onClick={() => w().spin(Math.PI / 0.011, 0)}>Mặt sau</button><button aria-label="Xoay món sang phải" onClick={() => w().spin(72, 0)}>⟳</button><button className="leave" onClick={closeLook}>Đặt lại</button></div>
        </section>
      )}
    </div>
  )
}
