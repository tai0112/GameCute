import { useEffect, useRef, useState, type ReactNode } from 'react'

/** Bảng nhỏ gom các nút ít dùng, để thanh trên chỉ còn lối về, tên màn và tiến độ. */
export function More({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !box.current?.contains(e.target as Node)) setOpen(false) }
    addEventListener('pointerdown', away, true); addEventListener('keydown', away)
    return () => { removeEventListener('pointerdown', away, true); removeEventListener('keydown', away) }
  }, [open])
  return <div className="more" ref={box}><button aria-label="Thêm" aria-expanded={open} onClick={() => setOpen(!open)}>⋯</button><div className="morebox" hidden={!open} onClick={(e) => { if ((e.target as HTMLElement).closest('button')) setOpen(false) }}>{children}</div></div>
}
