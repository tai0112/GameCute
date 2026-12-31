import type { Item, Spot } from '../art/world'
import { shapeOf } from '../art/models'
import type { RoomTheme } from '../data/shelves'
import { BACK, looseX, looseY, TIER, uToX, type Plan, type RoomDecor, type RoomSpace } from './plan'
import type { Layout, Sticker } from './save'
import { widthOf, type FreeItem } from './shelf'

/** Tủ đặt tự do của một bố cục. Chưa có bố cục thì là kệ kẹo dâu ba tầng còn trống. */
export const decorPlan = (l: Pick<Layout, 'shelf' | 'rows' | 'wall'> | null, room: RoomTheme, feast: number[] = [], space?: RoomSpace, decor?: RoomDecor): Plan => ({
  key: `kệ:${l ? `${l.shelf}:${l.rows}:${l.wall}` : 'keo:3:kem'}:${room}${feast.length ? `:${feast.join('.')}` : ''}${space && space !== 'khach' ? `:sp:${space}` : ''}${decor ? `:dc:${decor.wall}:${decor.floorA}:${decor.rug}:${decor.accent}:${(decor.props ?? []).slice().sort().join(',')}` : ''}`,
  feast, loose: true, style: l?.shelf ?? 'keo', wall: l?.wall ?? 'kem', room, ...(space ? { space } : {}), ...(decor ? { decor } : {}), lines: [Array.from({ length: l?.rows ?? 3 }, () => 1)],
})
// Bản lưu dùng mã chữ, cảnh 3D dùng mã số: một bảng tra chung để cùng món thì luôn cùng số.
const ids = new Map<string, number>(), names: string[] = []
export const numOf = (uid: string) => { let n = ids.get(uid); if (n === undefined) { n = names.push(uid) - 1; ids.set(uid, n) } return n }
export const uidOf = (n: number) => names[n]
export const scaleOf = (model: string, w: number) => Math.min(1, ((w / 52) * 1.1) / shapeOf(model).w)
export const itemSpot = (i: Omit<FreeItem, 'uid'>, rows: number, w: number): Spot => ({ x: uToX(i.u), y: (rows - 1 - i.tier) * TIER, z: 0, s: scaleOf(i.model, w), r: i.r ?? 0 })
/** Hình dán bám mặt trước khung tủ, hoặc tấm lưng khi được dán từ phía sau. */
export const stickerSpot = (s: Omit<Sticker, 'uid'>, rows: number): Spot => { const q = shapeOf('st:' + s.kind); return { x: looseX(s.x), y: looseY(s.y, rows) - q.h / 2, z: s.back ? BACK - 0.12 : 0.78, s: 1, r: s.back ? Math.PI : 0 } }
export function decorItems(l: Pick<Layout, 'items' | 'stickers' | 'rows'>): Item[] {
  return [...l.items.map((i): Item => ({ id: numOf(i.uid), model: i.model, cell: 0, at: itemSpot(i, l.rows, widthOf(i.model)) })), ...l.stickers.map((s): Item => ({ id: numOf(s.uid), model: 'st:' + s.kind, cell: 0, at: stickerSpot(s, l.rows) }))]
}
