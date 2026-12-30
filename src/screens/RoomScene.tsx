import type { ReactNode } from 'react'
import { AlbumTable, Chair, Mirror, Mochi, Postcard, RoomShell, Wardrobe, Window } from '../art/Room'
import { Princess } from '../art/Princess'
import { ShelfContents } from '../art/Shelf'
import { CaseArt } from '../art/Case'
import { FeastFloor, FeastWall, type Spots } from '../art/feast2'
import { decorItems, decorPlan } from '../engine/decor'
import { MochiLive } from '../ui/Mochi2'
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

/** `apart`: nhãn tên được vẽ riêng ở lớp trên cùng để đồ tiệc không che. */
function Spotlight({ label, x, y, onClick, children, apart }: { label: string; x: number; y: number; onClick?: () => void; children: ReactNode; apart?: boolean }) {
  if (!onClick) return <g>{children}</g>
  return (
    <g className="spot" role="button" tabIndex={0} aria-label={label} onClick={onClick} onKeyDown={onKey(onClick)}>
      {children}
      {!apart && <Tag label={label} x={x} y={y} />}
    </g>
  )
}
function Tag({ label, x, y, onClick }: { label: string; x: number; y: number; onClick?: () => void }) {
  const w = label.length * 8.1 + 26
  return <g className="tag" transform={`translate(${x} ${y})`} onClick={onClick} style={onClick && { cursor: 'pointer' }} aria-hidden={onClick ? true : undefined}><rect x={-w / 2} y={-15} width={w} height={30} rx={15} fill="#FFFDF8" {...line} /><text textAnchor="middle" y={5.500} fontSize={15} fontWeight={700} fill="#50334B">{label}</text></g>
}
export interface RoomActions { levels: () => void; decor: () => void; dress: () => void; album: () => void; mochi: () => void }
/** Chỗ bày tiệc của từng cách kê phòng. */
const PARTY: Record<'tall' | 'wide', Omit<Spots, 'w' | 'h' | 'floor' | 'rug'>> = {
  tall: { table: [330, 588], gifts: [262, 672], mirror: [93, 150, 72, 84], balls: [[168, 86], [374, 316]], roses: [150, 270], stars: [150, 392, 26], pack: 0.72, prizes: [66, 288, 25] },
  wide: { table: [742, 486], gifts: [905, 566], mirror: [141, 196, 84, 98], balls: [[556, 120], [958, 96]], roses: [294, 72], stars: [440, 590, 20], pack: 1, prizes: [332, 296, 36] },
}

/** Cảnh phòng. Không truyền `actions` thì ra bản sạch để chụp ảnh. */
export function RoomContents({ princess = 'Mây', plan, room, shelf, outfit, actions, feast, calm }: { princess?: string; plan: Plan; room: RoomTheme; shelf: Layout | null; outfit: Outfit; actions?: RoomActions; /** Có danh sách tiệc (kể cả rỗng) là tranh mới; ảnh cũ không có thì vẽ như cũ. */ feast?: number[]; calm?: boolean }) {
  const l = shelf ?? EMPTY
  const [sx, sy, ss] = plan.shelf
  const drop = (3 - l.rows) * 118 * ss
  const mid = (s: Spot, half: number) => s[0] + half * s[2]
  const fun: Spots = { ...PARTY[plan === PLANS.wide ? 'wide' : 'tall'], w: plan.w, h: plan.h, floor: plan.floor, rug: plan.rug }, full = plan === PLANS.wide ? 47 : 28
  const tags: [string, number, number, (() => void) | undefined][] = [['Xếp theo mẫu', mid(plan.mirror, 76), plan.mirror[1] + 160 * plan.mirror[2], actions?.levels], ['Tự trang trí', mid(plan.shelf, 180), sy + shelfHeight(3) * ss + 12, actions?.decor], ['Thay đồ', mid(plan.wardrobe, 70), plan.wardrobe[1] + 252 * plan.wardrobe[2], actions?.dress], ['Mochi', plan.chair[0] + 56 * plan.chair[2], plan.chair[1] + 108 * plan.chair[2], actions?.mochi], ['Album', mid(plan.table, 70), plan.table[1] + 112 * plan.table[2], actions?.album]]
  return (
    <>
      <RoomShell theme={room} wall={feast ? shelf?.wall : undefined} w={plan.w} h={plan.h} floor={plan.floor} />
      {plan.window && <g transform={at(plan.window)}><Window /></g>}
      {feast && <FeastWall has={feast} at={fun} />}
      <ellipse cx={plan.rug[0]} cy={plan.rug[1]} rx={plan.rug[2]} ry={plan.rug[3]} fill={ROOMS[room].rug} {...line} />
      <ellipse cx={plan.rug[0]} cy={plan.rug[1]} rx={plan.rug[2] - 14} ry={plan.rug[3] - 8} fill="none" stroke="#FFF" strokeWidth={3} strokeDasharray="8 8" />
      <Spotlight label="Xếp theo mẫu" x={mid(plan.mirror, 76)} y={plan.mirror[1] + 160 * plan.mirror[2]} onClick={actions?.levels} apart={!!feast}>
        <g transform={at(plan.mirror)}><Mirror /><g transform="translate(98 104)"><Postcard /></g></g>
      </Spotlight>
      <Spotlight label="Tự trang trí" x={mid(plan.shelf, 180)} y={sy + shelfHeight(3) * ss + 12} onClick={actions?.decor} apart={!!feast}>
        {feast ? <g transform={`translate(${sx + 180 * ss} ${sy + shelfHeight(3) * ss + 0.95 * -full}) scale(${full})`}><CaseArt plan={decorPlan(l, room)} items={decorItems(l)} /></g> : <g transform={`translate(${sx} ${sy + drop}) scale(${ss})`}><ShelfContents layout={l} /></g>}
      </Spotlight>
      <Spotlight label="Thay đồ" x={mid(plan.wardrobe, 70)} y={plan.wardrobe[1] + 252 * plan.wardrobe[2]} onClick={actions?.dress} apart={!!feast}>
        <g transform={at(plan.wardrobe)}><Wardrobe /></g>
      </Spotlight>
      {feast ? <><g transform={at(plan.chair)}><Chair /></g><Spotlight label="Mochi" x={plan.chair[0] + 56 * plan.chair[2]} y={plan.chair[1] + 108 * plan.chair[2]} onClick={actions?.mochi} apart><g transform={`translate(${plan.chair[0] + 44 * plan.chair[2]} ${plan.chair[1] + 88 * plan.chair[2]}) scale(${36 * plan.chair[2]})`}><MochiLive live={!!actions} calm={calm} /></g></Spotlight></> : <g transform={at(plan.chair)}><Chair /><g transform="translate(16 40)"><Mochi pose="sleep" /></g></g>}
      <g transform={at(plan.princess)} className={actions ? 'spot' : undefined} role={actions ? 'button' : undefined}
        tabIndex={actions ? 0 : undefined} aria-label={actions && `Mở tủ đồ cho ${princess}`}
        onClick={actions?.dress} onKeyDown={actions && onKey(actions.dress)}>
        <Princess outfit={outfit} />
      </g>
      <Spotlight label="Album" x={mid(plan.table, 70)} y={plan.table[1] + 112 * plan.table[2]} onClick={actions?.album} apart={!!feast}>
        <g transform={at(plan.table)}><AlbumTable /></g>
      </Spotlight>
      {feast && <FeastFloor has={feast} at={fun} />}
      {feast && actions && tags.map(([label, x, y, f]) => <Tag key={label} label={label} x={x} y={y} onClick={f} />)}
    </>
  )
}
/** Ảnh phòng: kệ yêu thích và bộ đồ đang mặc trong một khung hình. */
export function RoomPicture({ room, shelf, outfit, feast }: { room: RoomTheme; shelf: Layout | null; outfit: Outfit; feast?: number[] }) {
  const p = PLANS.tall
  return <svg xmlns="http://www.w3.org/2000/svg" viewBox={`0 ${feast ? 0 : 40} ${p.w} ${p.h - (feast ? 0 : 40)}`} role="img" aria-label="Căn phòng của Mây"><RoomContents plan={p} room={room} shelf={shelf} outfit={outfit} feast={feast} /></svg>
}
