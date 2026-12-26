import type { ReactNode } from 'react'
import { AlbumTable, Chair, Mirror, Mochi, Postcard, RoomShell, Wardrobe, Window } from '../art/Room'
import { Princess } from '../art/Princess'
import { ShelfContents } from '../art/Shelf'
import { line } from '../art/base'
import { ROOMS, type RoomTheme } from '../data/shelves'
import type { Outfit } from '../engine/outfit'
import type { Layout } from '../engine/save'
import { shelfHeight } from '../engine/shelf'
import { onKey } from '../ui/useDrag'

type Spot = [x: number, y: number, scale: number]
interface Plan { w: number; h: number; floor: number; window: Spot | null; mirror: Spot; shelf: Spot; wardrobe: Spot; chair: Spot; table: Spot; princess: Spot; rug: [number, number, number, number] }
/** Hai cách kê phòng cho màn hình dọc và ngang. */
export const PLANS: Record<'tall' | 'wide', Plan> = {
  tall: { w: 400, h: 690, floor: 455, window: null, mirror: [14, 66, 1.04], shelf: [186, 62, 0.56], wardrobe: [270, 344, 0.78], chair: [8, 332, 0.84], table: [6, 566, 0.86], princess: [98, 300, 0.92], rug: [208, 640, 120, 30] },
  wide: { w: 1000, h: 600, floor: 445, window: [262, 60, 1], mirror: [50, 92, 1.2], shelf: [598, 66, 0.62], wardrobe: [842, 196, 1.12], chair: [36, 344, 1.12], table: [212, 420, 1.15], princess: [392, 136, 1.1], rug: [525, 545, 190, 34] },
}
const EMPTY: Layout = { id: '', name: '', shelf: 'keo', rows: 3, wall: 'kem', even: false, items: [], stickers: [], borrowed: [] }
const at = ([x, y, s]: Spot) => `translate(${x} ${y}) scale(${s})`

function Spotlight({ label, x, y, onClick, children }: { label: string; x: number; y: number; onClick?: () => void; children: ReactNode }) {
  if (!onClick) return <g>{children}</g>
  const w = label.length * 8.1 + 26
  return (
    <g className="spot" role="button" tabIndex={0} aria-label={label} onClick={onClick} onKeyDown={onKey(onClick)}>
      {children}
      <g className="tag" transform={`translate(${x} ${y})`}><rect x={-w / 2} y={-15} width={w} height={30} rx={15} fill="#FFFDF8" {...line} /><text textAnchor="middle" y={5.500} fontSize={15} fontWeight={700} fill="#50334B">{label}</text></g>
    </g>
  )
}
export interface RoomActions { levels: () => void; decor: () => void; dress: () => void; album: () => void }

/** Cảnh phòng. Không truyền `actions` thì ra bản sạch để chụp ảnh. */
export function RoomContents({ plan, room, shelf, outfit, actions }: { plan: Plan; room: RoomTheme; shelf: Layout | null; outfit: Outfit; actions?: RoomActions }) {
  const l = shelf ?? EMPTY
  const [sx, sy, ss] = plan.shelf
  const drop = (3 - l.rows) * 118 * ss
  const mid = (s: Spot, half: number) => s[0] + half * s[2]
  return (
    <>
      <RoomShell theme={room} w={plan.w} h={plan.h} floor={plan.floor} />
      {plan.window && <g transform={at(plan.window)}><Window /></g>}
      <ellipse cx={plan.rug[0]} cy={plan.rug[1]} rx={plan.rug[2]} ry={plan.rug[3]} fill={ROOMS[room].rug} {...line} />
      <ellipse cx={plan.rug[0]} cy={plan.rug[1]} rx={plan.rug[2] - 14} ry={plan.rug[3] - 8} fill="none" stroke="#FFF" strokeWidth={3} strokeDasharray="8 8" />
      <Spotlight label="Xếp theo mẫu" x={mid(plan.mirror, 76)} y={plan.mirror[1] + 160 * plan.mirror[2]} onClick={actions?.levels}>
        <g transform={at(plan.mirror)}><Mirror /><g transform="translate(98 104)"><Postcard /></g></g>
      </Spotlight>
      <Spotlight label="Tự trang trí" x={mid(plan.shelf, 180)} y={sy + shelfHeight(3) * ss + 12} onClick={actions?.decor}>
        <g transform={`translate(${sx} ${sy + drop}) scale(${ss})`}><ShelfContents layout={l} /></g>
      </Spotlight>
      <Spotlight label="Thay đồ" x={mid(plan.wardrobe, 70)} y={plan.wardrobe[1] + 252 * plan.wardrobe[2]} onClick={actions?.dress}>
        <g transform={at(plan.wardrobe)}><Wardrobe /></g>
      </Spotlight>
      <g transform={at(plan.chair)}><Chair /><g transform="translate(16 40)"><Mochi pose="sleep" /></g></g>
      <g transform={at(plan.princess)}><Princess outfit={outfit} /></g>
      <Spotlight label="Album" x={mid(plan.table, 70)} y={plan.table[1] + 112 * plan.table[2]} onClick={actions?.album}>
        <g transform={at(plan.table)}><AlbumTable /></g>
      </Spotlight>
    </>
  )
}
/** Ảnh phòng: kệ yêu thích và bộ đồ đang mặc trong một khung hình. */
export function RoomPicture({ room, shelf, outfit }: { room: RoomTheme; shelf: Layout | null; outfit: Outfit }) {
  const p = PLANS.tall
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 40 ${p.w} ${p.h - 40}`} role="img" aria-label="Căn phòng của Mây"><RoomContents plan={p} room={room} shelf={shelf} outfit={outfit} /></svg>
}
