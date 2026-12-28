import { useCallback, useEffect, useImperativeHandle, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode, type Ref } from 'react'
import { CosmeticIcon } from '../art/Cosmetic'
import { createRoom } from '../art/Studio3D'
import { COSMETIC } from '../data/cosmetics'
import { CAP, type Board } from '../engine/studio'

export interface StageApi {
  /** Ô ở dưới điểm chạm, -1 là Mochi. Dùng chung cho 3D và lưới. */
  pick: (x: number, y: number) => number | undefined
  locate: (i: number) => { x: number; y: number } | null
  stats: () => ReturnType<ReturnType<typeof createRoom>['stats']> | null
}
interface Props {
  api: Ref<StageApi>
  board: Board; size: number; chapter: number
  focus: number; onFocus: (k: number) => void
  angle: number; onTurn: (a: number) => void
  calm: boolean; marks: number[]; shelfHint: number[]; wait?: number[]
  pet: number; light?: boolean
  flat: boolean; onFlat: (v: boolean) => void
  onCell: (i: number) => void
  /** Gọi một lần khi cảnh hoặc lưới đã hiện. */
  onReady?: () => void
  /** Tự phóng gần nửa kệ khi ô nhỏ hơn 44 px. */
  zoom?: boolean
  children?: ReactNode
}
/** Kệ 3D và lưới dự phòng. Không biết gì về bản lưu hay mạng. */
export function Stage(p: Props) {
  const { size, chapter, flat } = p
  const canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null)
  const room = useRef<ReturnType<typeof createRoom> | null>(null)
  const live = useRef(p)
  const [cell, setCell] = useState(99), [half, setHalf] = useState(1)
  const small = !!p.zoom && cell < 44
  useEffect(() => { live.current = p })
  useEffect(() => {
    const ready = () => live.current.onReady?.()
    if (flat) { ready(); return }
    let timer = 0
    const el = canvas.current!
    try {
      room.current = createRoom(el, size, chapter, {
        onDraw: ready,
        onCell: setCell,
        // Chờ trình duyệt khôi phục WebGL; quá ba giây thì chuyển sang lưới, vẫn ở nguyên trong ván.
        onLost: () => { clearTimeout(timer); timer = window.setTimeout(() => live.current.onFlat(true), 3000) },
      })
    } catch { live.current.onFlat(true); return }
    const back = () => clearTimeout(timer)
    el.addEventListener('webglcontextrestored', back)
    return () => { clearTimeout(timer); el.removeEventListener('webglcontextrestored', back); room.current?.dispose(); room.current = null }
  }, [size, chapter, flat])
  useEffect(() => { room.current?.refresh({ board: p.board, focus: p.focus, angle: p.angle, calm: p.calm, hint: p.marks, wait: p.wait, pet: p.pet, light: p.light, half: small ? half : 0 }) })
  const pick = useCallback((x: number, y: number) => {
    if (room.current) return room.current.pick(x, y)
    const at = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-i]')
    return at && box.current?.contains(at) ? Number(at.dataset.i) : undefined
  }, [])
  const locate = useCallback((i: number) => {
    if (room.current) return room.current.locate(i)
    const b = box.current, c = b?.querySelector(`[data-i="${i}"]`)
    if (!b || !c) return null
    const o = b.getBoundingClientRect(), r = c.getBoundingClientRect()
    return { x: r.x - o.x + r.width / 2, y: r.y - o.y + r.height / 2 }
  }, [])
  useImperativeHandle(p.api, () => ({ pick, locate, stats: () => room.current?.stats() ?? null }), [pick, locate])
  // Kiểm thử tự động và công cụ đo cần biết vị trí ô trên khung vẽ.
  useEffect(() => { if (canvas.current) Object.assign(canvas.current, { locate, stats: () => room.current?.stats() }) }, [locate, flat])
  const shelves = Array.from({ length: Math.ceil(p.board.length / CAP) }, (_, k) => k)
  return (
    <>
      <div className="studioStage" ref={box}>
        {p.children}
        {flat ? (
          <div className="flat">
            {p.board.map((id, i) => (
              <button key={i} data-i={i} data-wait={p.wait?.includes(i) || undefined} aria-label={'Ô ' + (i + 1)} title={id ? COSMETIC.get(id)?.name : undefined} aria-pressed={p.marks.includes(i)} onClick={() => { if (p.focus === -1) p.onFocus(0); p.onCell(i) }}>
                {id && <CosmeticIcon model={id} size={0.55} />}
              </button>
            ))}
          </div>
        ) : (
          <canvas
            ref={canvas}
            aria-label="Kệ 3D và mèo Mochi"
            onPointerMove={(e) => { const w = e.currentTarget.clientWidth; room.current?.look(Math.round((e.nativeEvent.offsetX / w - 0.5) * 6) / 3) }}
            onClick={(e) => { const i = pick(e.clientX, e.clientY); if (i !== undefined) p.onCell(i) }}
          />
        )}
        {!flat && <button className="flatSwitch" onClick={() => p.onFlat(true)}>Lưới</button>}
        {flat && <button onClick={() => p.onFlat(false)}>Xem 3D</button>}
      </div>
      {!flat && (
        <nav>
          <button aria-label="Xoay trái" onClick={() => p.onTurn(Math.max(-0.42, p.angle - 0.21))}>↶</button>
          {shelves.length > 1 && <button aria-pressed={p.focus === -1} onClick={() => { p.onFocus(-1); p.onTurn(0) }}>Toàn cảnh</button>}
          {shelves.map((k) => (
            <button aria-pressed={p.focus === k} key={k} onClick={() => p.onFocus(k)}>
              {p.shelfHint.some((i) => Math.floor(i / CAP) === k) ? '✦ ' : ''}Kệ {k + 1}
            </button>
          ))}
          {small && p.focus >= 0 && <button aria-label={half === 1 ? 'Xem nửa dưới của kệ' : 'Xem nửa trên của kệ'} onClick={() => setHalf(3 - half)}>{half === 1 ? '▼ Dưới' : '▲ Trên'}</button>}
          <button aria-label="Xoay phải" onClick={() => p.onTurn(Math.min(0.42, p.angle + 0.21))}>↷</button>
        </nav>
      )}
    </>
  )
}

/** Giỏ đồ: chạm để chọn hoặc kéo lên kệ. Món bám ngón tay bằng transform, không gọi React theo từng điểm rê. */
export function Tray({ bag, model, onSelect, onDrop, empty }: { bag: string[]; model: string | null | undefined; onSelect: (id: string) => void; onDrop: (x: number, y: number, id: string) => void; empty?: ReactNode }) {
  const dragged = useRef(false)
  const ghost = useRef<HTMLDivElement>(null)
  const cancel = useRef(() => {})
  const live = useRef({ onSelect, onDrop })
  useEffect(() => { live.current = { onSelect, onDrop } })
  const counts = new Map<string, number>()
  for (const id of bag) counts.set(id, (counts.get(id) ?? 0) + 1)
  useEffect(() => () => cancel.current(), [])
  /** Nghe trên window vì nút có thể biến mất giữa chừng khi bạn khác lấy mất món. */
  function grab(e: ReactPointerEvent<HTMLElement>, id: string) {
    dragged.current = false
    if (!e.isPrimary || e.button) return
    cancel.current()
    const { pointerId, clientX, clientY } = e, side = getComputedStyle(e.currentTarget).touchAction === 'pan-y', mouse = e.pointerType === 'mouse'
    let on = false
    const move = (m: PointerEvent) => {
      if (m.pointerId !== pointerId || !ghost.current) return
      if (!on) {
        const dx = Math.abs(m.clientX - clientX), dy = Math.abs(m.clientY - clientY)
        if ((mouse ? Math.max(dx, dy) : side ? dx : dy) < 9) return
        on = dragged.current = true
        live.current.onSelect(id)
        ghost.current.hidden = false
      }
      ghost.current.style.transform = `translate3d(${m.clientX}px,${m.clientY}px,0)`
    }
    const up = (m: PointerEvent) => { if (m.pointerId !== pointerId) return; const drop = on; end(); if (drop) live.current.onDrop(m.clientX, m.clientY, id) }
    const drop = (m: PointerEvent) => { if (m.pointerId === pointerId) end() }
    const end = () => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', drop)
      // Xoay máy hoặc chuyển ứng dụng giữa lúc kéo thì trả món về giỏ.
      removeEventListener('resize', end); removeEventListener('blur', end)
      if (ghost.current) ghost.current.hidden = true
      cancel.current = () => {}
    }
    cancel.current = end
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', drop)
    addEventListener('resize', end); addEventListener('blur', end)
  }
  return (
    <>
      <footer>
        {[...counts].map(([id, n]) => (
          <button
            key={id}
            aria-label={COSMETIC.get(id)!.name}
            aria-pressed={id === model}
            onClick={() => { if (dragged.current) { dragged.current = false; return } onSelect(id) }}
            onPointerDown={(e) => grab(e, id)}
          >
            <CosmeticIcon model={id} size={0.77} />
            {n > 1 && <small>×{n}</small>}
          </button>
        ))}
        {!bag.length && empty}
      </footer>
      <div hidden className="floatingItem" ref={ghost}>{model && <CosmeticIcon model={model} />}</div>
    </>
  )
}
