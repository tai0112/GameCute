import type { ReactNode } from 'react'
import { SHELVES, WALLS, type ShelfStyle, type StickerKind, type Wall } from '../data/shelves'
import type { Layout } from '../engine/save'
import { CLEAR, LIP, shelfHeight, surface, TOP, toX, W, X0, X1 } from '../engine/shelf'
import { INK, line, thin } from './base'
import { CosmeticArt, heartPath, star } from './Cosmetic'

function Crest({ style }: { style: ShelfStyle }) {
  const s = SHELVES[style]
  if (style === 'may') return <><path d="M120 46 Q104 44 108 30 Q112 19 126 23 Q132 6 152 10 Q164 -2 182 6 Q200 -2 212 10 Q230 7 235 23 Q250 20 253 32 Q254 44 240 46Z" fill={s.lip} {...line} /><path d={star(9)} transform="translate(180 26)" fill="#FFE39B" {...thin} /></>
  if (style === 'banh') return <><path d="M60 46 V28 Q60 14 74 14 H286 Q300 14 300 28 V46Z" fill="#FFF7EA" {...line} />{Array.from({ length: 6 }, (_, i) => <path key={i} d={`M${60 + i * 40} 14 h40 v16 q-20 16 -40 0Z`} fill={i % 2 ? '#FFF7EA' : '#FFABC4'} {...line} />)}</>
  if (style === 'laudai') return <><path d="M40 46 V20 L60 2 L80 20 V46Z M280 46 V20 L300 2 L320 20 V46Z" fill="#FFC9D9" {...line} /><path d="M80 46 V26 h16 v8 h16 v-8 h16 v8 h16 v-8 h72 v8 h16 v-8 h16 v8 h16 v-8 h16 V46Z" fill={s.lip} {...line} /><path d={heartPath(18)} transform="translate(180 35)" fill="#FF86A9" {...thin} /></>
  return <><path d="M70 46 Q74 18 110 24 Q140 2 180 12 Q220 2 250 24 Q286 18 290 46Z" fill={s.lip} {...line} /><path d="M180 30 L160 17 Q154 30 160 43Z M180 30 L200 17 Q206 30 200 43Z" fill="#FF86A9" {...line} /><circle cx={180} cy={30} r={6} fill="#FFE4EC" {...line} /></>
}

/** Khung kệ trống. Mọi thuộc tính nằm trong SVG để xuất ảnh được. */
export function ShelfFrame({ style, rows }: { style: ShelfStyle; rows: number }) {
  const s = SHELVES[style]
  const h = shelfHeight(rows)
  return (
    <g>
      <path d={`M34 ${h - 8} v7 M326 ${h - 8} v7`} {...line} strokeWidth={9} />
      <Crest style={style} />
      <rect x={6} y={TOP - 4} width={W - 12} height={h - TOP - 4} rx={18} fill={s.frame} {...line} />
      {Array.from({ length: rows }, (_, t) => (
        <g key={t}>
          <rect x={X0 - 8} y={surface(t) - CLEAR} width={X1 - X0 + 16} height={CLEAR + 4} rx={10} fill={s.back} {...line} />
          <path d={`M${X0 - 4} ${surface(t) - CLEAR + 6} H${X1 + 4}`} stroke={s.frame} strokeWidth={8} opacity={0.3} strokeLinecap="round" />
          <rect x={X0 - 12} y={surface(t)} width={X1 - X0 + 24} height={LIP} rx={8} fill={s.lip} {...line} />
          <path d={`M${X0 - 2} ${surface(t) + 5} H${X1 + 2}`} stroke="#FFF" strokeWidth={2.4} opacity={0.7} strokeLinecap="round" />
        </g>
      ))}
    </g>
  )
}

export function StickerArt({ kind }: { kind: StickerKind }) {
  switch (kind) {
    case 'no': case 'nokem': { const f = kind === 'no' ? '#FF86A9' : '#FFE9C4'; return <><path d="M-3 4 L-12 24 L-3 20 L0 8 L3 20 L12 24 L3 4Z" fill={f} {...line} /><path d="M0 0 L-22 -14 Q-28 0 -22 14Z M0 0 L22 -14 Q28 0 22 14Z" fill={f} {...line} /><circle r={6} fill="#FFF7EA" {...line} /></> }
    case 'den': return <><path d="M-56 -8 Q-28 14 0 -6 Q28 14 56 -8" fill="none" {...line} />{[-42, -21, 0, 21, 42].map((x, i) => <ellipse key={x} cx={x} cy={i % 2 ? 8 : i === 2 ? 0 : 4} rx={5} ry={7} fill={['#FFE08A', '#FFABC4', '#A8E5D3', '#C9B9FF', '#FFE08A'][i]} {...thin} />)}</>
    case 'sao': return <path d={star(17)} fill="#FFE08A" {...line} />
    case 'tim': return <path d={heartPath(32)} fill="#FF86A9" {...line} />
    case 'nhan': return <><rect x={-30} y={-13} width={60} height={26} rx={13} fill="#FFF7EA" {...line} /><path d="M-22 -10 L-20 -20 L-12 -13 M22 -10 L20 -20 L12 -13" fill="#FFF7EA" {...line} /><text y={5} textAnchor="middle" fontSize={13} fontWeight={700} fontFamily="Nunito, sans-serif" fill={INK}>Mochi</text></>
  }
}

export function WallPattern({ wall, w, h }: { wall: Wall; w: number; h: number }) {
  const p = WALLS[wall]
  const dots = []
  for (let y = 14, r = 0; y < h; y += 34, r++) for (let x = r % 2 ? 34 : 12; x < w; x += 44) dots.push(<circle key={`${x}-${y}`} cx={x} cy={y} r={4} fill={p.dot} />)
  return <><rect width={w} height={h} fill={p.bg} />{dots}</>
}

/** Kệ với đồ đã đặt, dùng cho ảnh, phòng chính và danh sách bố cục. */
export function ShelfContents({ layout, children }: { layout: Pick<Layout, 'shelf' | 'rows' | 'items' | 'stickers'>; children?: ReactNode }) {
  return (
    <g>
      <ShelfFrame style={layout.shelf} rows={layout.rows} />
      {layout.items.map((i) => <g key={i.uid} transform={`translate(${toX(i.u)} ${surface(i.tier)})`}><CosmeticArt model={i.model} /></g>)}
      {layout.stickers.map((s) => <g key={s.uid} transform={`translate(${s.x} ${s.y})`}><StickerArt kind={s.kind} /></g>)}
      {children}
    </g>
  )
}
export function ShelfPicture({ layout, title }: { layout: Layout; title?: string }) {
  const h = shelfHeight(layout.rows) + 40
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 400 ${h}`} role="img" aria-label={title ?? layout.name}><WallPattern wall={layout.wall} w={400} h={h} /><g transform="translate(20 20)"><ShelfContents layout={layout} /></g></svg>
}
