import { useEffect, useRef, useState } from 'react'
import type { DollAct } from '../art/doll'
import type { RoomSpace } from '../engine/plan'
import { play } from './audio'
import { update } from './store'

const CARE_KEY = 'bbisummer-care'
export interface Care { clean: number; chill: number; energy: number; joy: number; at: number }

export function readCare(): Care {
  const now = Date.now()
  try {
    const c = JSON.parse(localStorage.getItem(CARE_KEY) ?? 'null')
    if (c && typeof c.clean === 'number') {
      const mins = Math.max(0, (now - (c.at || now)) / 60_000), drop = Math.min(40, mins * 0.4)
      return {
        clean: Math.max(20, Math.round(c.clean - drop)),
        chill: Math.max(20, Math.round(c.chill - drop)),
        energy: Math.max(20, Math.round(c.energy - drop)),
        joy: Math.max(20, Math.round(c.joy - drop)),
        at: now,
      }
    }
  } catch { /* Dùng mặc định. */ }
  return { clean: 72, chill: 76, energy: 80, joy: 75, at: now }
}

export function saveCare(c: Care) {
  try { localStorage.setItem(CARE_KEY, JSON.stringify(c)) } catch { /* bỏ qua */ }
}

export const ROOM_META: Record<RoomSpace, { icon: string; short: string; name: string; sub: string; tint: string }> = {
  khach: { icon: '🛋️', short: 'Khách', name: 'Phòng khách', sub: 'Tiếp khách & vui chơi', tint: '#ff90b8' },
  ngu: { icon: '🛏️', short: 'Ngủ', name: 'Phòng ngủ', sub: 'Nghỉ ngơi & đọc sách', tint: '#a98cf2' },
  tam: { icon: '🛁', short: 'Tắm', name: 'Phòng tắm', sub: 'Thư giãn & sạch sẽ', tint: '#6ccbb8' },
}

export const ACT_LABEL: Record<DollAct, string> = {
  hat: 'Hát', nhay: 'Nhảy', votay: 'Vỗ tay', meo: 'Chơi với Mochi',
  ngoi: 'Ngồi ghế', ngu: 'Ngủ', uong: 'Uống trà', vuon: 'Vươn vai',
  tam: 'Tắm bọt', rua: 'Rửa mặt', vesinh: 'Đi vệ sinh',
}

export const ROOM_ACTS: Record<RoomSpace, readonly (readonly [DollAct, string, string])[]> = {
  khach: [
    ['ngoi', '🪑', 'Ngồi ghế'],
    ['hat', '🎵', 'Hát vui'],
    ['nhay', '💃', 'Nhảy múa'],
    ['votay', '👏', 'Vỗ tay'],
    ['meo', '🐱', 'Chơi Mochi'],
  ],
  ngu: [
    ['ngu', '🛏️', 'Đi ngủ'],
    ['vuon', '🌅', 'Vươn vai'],
    ['uong', '🍵', 'Uống trà'],
    ['ngoi', '🪑', 'Ngồi nghỉ'],
    ['hat', '🎵', 'Hát ru'],
    ['meo', '🐱', 'Chơi Mochi'],
  ],
  tam: [
    ['tam', '🛁', 'Tắm bọt'],
    ['rua', '🪥', 'Rửa mặt'],
    ['vesinh', '🚽', 'Đi vệ sinh'],
    ['vuon', '✨', 'Sảng khoái'],
  ],
}

interface Props {
  space: RoomSpace
  acting: DollAct | null
  onRoom: (r: RoomSpace) => void
  onAct: (a: DollAct) => void
  onDecor: () => void
  onShop: () => void
  onCallCat?: () => void
  onNearCat: () => void
  care: Care
  onCare: (next: Care) => void
}

export function applyCareBoost(old: Care, act: DollAct): Care {
  const next: Care = { ...old, at: Date.now() }
  if (act === 'tam' || act === 'rua' || act === 'vesinh') next.clean = Math.min(100, old.clean + (act === 'tam' ? 28 : 18))
  if (act === 'ngoi' || act === 'uong') next.chill = Math.min(100, old.chill + 22)
  if (act === 'ngu' || act === 'vuon') next.energy = Math.min(100, old.energy + (act === 'ngu' ? 30 : 18))
  if (act === 'hat' || act === 'nhay' || act === 'votay' || act === 'meo') next.joy = Math.min(100, old.joy + 24)
  saveCare(next)
  update((s) => ({ studio: { ...s.studio, hearts: s.studio.hearts + 1 } }))
  return next
}

export function RoomDock({ space, acting, onRoom, onAct, onDecor, onShop, onCallCat, onNearCat, care, onCare }: Props) {
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const meta = ROOM_META[space]

  useEffect(() => {
    if (!open) return
    const away = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false)
    }
    addEventListener('pointerdown', away, true)
    addEventListener('keydown', away)
    return () => { removeEventListener('pointerdown', away, true); removeEventListener('keydown', away) }
  }, [open])

  const triggerAct = (act: DollAct) => {
    const starting = acting !== act
    onAct(act)
    if (starting) onCare(applyCareBoost(care, act))
    setOpen(false)
  }

  return (
    <div className="roomPlayDock" ref={box}>
      <div className="roomPlayBar" data-open={open || undefined}>
        <button type="button" className="roomTrigger" aria-expanded={open} onClick={() => { play('tap'); setOpen((v) => !v) }}>
          <span className="roomBadge" style={{ background: meta.tint }} aria-hidden="true">{meta.icon}</span>
          <span className="roomName">{meta.name}</span>
          <svg className="roomChev" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        {acting && (
          <button type="button" className="stopAct" onClick={() => { play('tap'); onAct(acting) }} title={`Dừng ${ACT_LABEL[acting].toLowerCase()}`}>
            <i className="actDot" aria-hidden="true" />
            <span>{ACT_LABEL[acting]}</span>
            <span className="actX" aria-hidden="true">×</span>
          </button>
        )}
      </div>

      <div
        className="roomPlayMenu"
        role="menu"
        aria-label={`Hoạt động trong ${meta.name}`}
        aria-hidden={!open}
        data-open={open || undefined}
        inert={!open}
      >
        <div className="roomMenuHead dropItem">
          <div className="zoneRow" role="group" aria-label="Chuyển sang phòng khác">
            {(['khach', 'ngu', 'tam'] as const).map((r) => {
              const m = ROOM_META[r]
              return (
                <button key={r} type="button" className="zoneTab" aria-pressed={space === r} onClick={() => { play('tap'); setOpen(false); onRoom(r) }}>
                  <span className="zoneIco" aria-hidden="true">{m.icon}</span>
                  <b>{m.short}</b>
                </button>
              )
            })}
          </div>
        </div>

        <div className="careStats dropItem" aria-label="Chỉ số sinh hoạt">
          {([
            ['🫧', care.clean, 'Sạch sẽ', '#5cc6d0'],
            ['🍵', care.chill, 'Thư giãn', '#6fc99c'],
            ['💤', care.energy, 'Năng lượng', '#a687eb'],
            ['💖', care.joy, 'Niềm vui', '#f57ca8'],
          ] as const).map(([ico, val, title, col]) => (
            <div key={title} className="carePill" title={title}>
              <span>{ico} <b>{val}%</b></span>
              <div className="careTrack"><i style={{ width: `${val}%`, background: col }} /></div>
            </div>
          ))}
        </div>

        <div className="decorBannerRow dropItem">
          <button type="button" className="decorBanner" onClick={() => { play('tap'); setOpen(false); onDecor() }}>
            <span>🎨 Trang trí {meta.name.toLowerCase()}</span>
            <i aria-hidden="true">›</i>
          </button>
          <button type="button" className="decorBanner shop" onClick={() => { play('tap'); setOpen(false); onShop() }}>
            <span>🛍️ Chợ đồ</span>
            <i aria-hidden="true">›</i>
          </button>
        </div>

        <div className="actGrid dropItem" role="group" aria-label={`Hoạt động ở ${meta.name}`}>
          {ROOM_ACTS[space].map(([act, ico, label]) => (
            <button key={act} type="button" className="actTile" aria-pressed={acting === act} onClick={() => triggerAct(act)}>
              <i aria-hidden="true">{ico}</i>
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="mochiRow dropItem">
          {space === 'khach' && onCallCat && (
            <button type="button" className="mochiBtn soft" onClick={() => { onCallCat(); play('tap'); setOpen(false) }}>🐾 Gọi Mochi</button>
          )}
          <button type="button" className="mochiBtn accent" onClick={() => { play('tap'); setOpen(false); onNearCat() }}>🐱 Chăm Mochi</button>
        </div>
      </div>
    </div>
  )
}
