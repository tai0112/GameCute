import { FEAST_ALL, feastReal } from './feast'
import { LAST, OLD, puzzle, readBoard, readStudio, type Board, type Studio } from './studio'
import { COSMETIC } from '../data/cosmetics'
import { FASHIONS, INVITES, type Slot } from '../data/fashion'
import { LEVEL } from '../data/levels'
import { ROOMS, SHELVES, STICKERS, WALLS, type RoomTheme, type ShelfStyle, type StickerKind, type Wall } from '../data/shelves'
import { SHOP_BY_ID, starterCoins, WELCOME_COINS } from '../data/shop'
import type { Aim } from './orbit'
import { DEFAULT_OUTFIT, type Outfit } from './outfit'
import { cleanPlacement, type Placement } from './rules'
import type { FreeItem } from './shelf'

/** 2: phòng 3D lưu theo mã bản sao, giữ cả món đang xếp sai. 3: ảnh 3D mở lại được, góc xoay của món và hình dán mặt lưng. 4: đề mới cho mọi màn, ván dở giữ theo mã đề cũ. Bản cũ được chuyển khi đọc. */
export const SAVE_VERSION = 4
/** Tăng khi hình khối đổi nhiều, để biết ảnh cũ được chụp bằng bộ mô hình nào. */
export const ASSETS = 1
/** Góc máy và tư thế lúc chụp. Tệp ảnh gốc nằm riêng theo mã ảnh, cảnh thì dựng lại từ trạng thái. */
export interface View3 { scene: 'phong' | 'tu' | 'may'; aim: Aim; turn: number; pose: number; assets: number; room: RoomTheme; /** Buổi tiệc lúc chụp. */ feast?: number[] }
export interface Sticker { uid: string; kind: StickerKind; x: number; y: number; /** Dán ở mặt lưng tủ. */ back?: boolean }
export interface Layout {
  id: string; name: string; shelf: ShelfStyle; rows: number; wall: Wall; even: boolean
  items: FreeItem[]; stickers: Sticker[]
  /** Đồ mượn từ màn, chỉ dùng được trong bố cục này cho tới khi được tặng. */
  borrowed: string[]
}
export type Backdrop = 'dau' | 'tim' | 'baoha' | 'dem'
export interface SavedOutfit { id: string; name: string; outfit: Outfit; backdrop: Backdrop }
export type Photo = { id: string; title: string; at: number; view?: View3; /** Chụp ở chế độ 2D mới; ảnh cũ không có dấu này nên giữ nguyên cách vẽ cũ. */ tranh?: true } & (
  | { type: 'shelf'; layout: Layout }
  | { type: 'outfit'; pose?: number; outfit: Outfit; backdrop: Backdrop }
  /** Tủ của một màn phòng 3D, chụp cùng Mây và Mochi. */
  | { type: 'man'; level: number; board: Board; outfit: Outfit }
  | { type: 'room'; layout: Layout | null; outfit: Outfit; room: RoomTheme; feast?: number[] }
)
export interface Settings { music: boolean; sfx: boolean; calm: boolean }
export function princessName(raw: unknown) {
  const text = typeof raw === 'string' ? raw.normalize('NFC').replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\s+/g, ' ').trim() : ''
  return Array.from(text).slice(0, 14).join('').trim() || 'Mây'
}
export interface Save {
  princess: string
  studio: Studio
  version: number
  done: number[]
  /** Màn đi chợ đã qua trên máy này. */
  fairs: number[]
  invites: string[]
  drafts: Record<string, Placement>
  inviteDrafts: Record<string, Outfit>
  lastLevel: number
  layouts: Layout[]
  favorite: string | null
  outfit: Outfit
  backdrop: Backdrop
  outfits: SavedOutfit[]
  album: Photo[]
  room: RoomTheme
  /** Ví xu kiếm được khi qua màn để mua đồ trang trí trong Chợ. */
  coins: number
  /** Danh sách ID đồ trang trí đã mua trong Chợ. */
  ownedDecor: string[]
  settings: Settings
}
export const newSave = (calm = false): Save => ({
  princess: 'Mây', studio: readStudio(null), version: SAVE_VERSION, done: [], fairs: [], invites: [], drafts: {}, inviteDrafts: {}, lastLevel: 1, layouts: [], favorite: null,
  outfit: { ...DEFAULT_OUTFIT }, backdrop: 'dau', outfits: [], album: [], room: 'dau', coins: WELCOME_COINS, ownedDecor: [], settings: { music: true, sfx: true, calm },
})
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Obj) : {})
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])
const str = (v: unknown, d: string) => (typeof v === 'string' && v ? v.slice(0, 60) : d)
const num = (v: unknown, lo: number, hi: number, d: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d)
const key = <T extends object>(table: T, v: unknown, d: keyof T): keyof T => (typeof v === 'string' && Object.hasOwn(table, v) ? (v as keyof T) : d)
const BACKDROPS = { dau: 1, tim: 1, baoha: 1, dem: 1 }

function readOutfit(v: unknown): Outfit {
  const out: Outfit = {}
  for (const [slot, id] of Object.entries(obj(v))) if (typeof id === 'string' && FASHIONS.get(id)?.slot === slot) out[slot as Slot] = id
  if (!out.hair) out.hair = 'h-dai'
  if (out.dress) { delete out.top; delete out.bottom }
  return out
}
const SCENES = { phong: 1, tu: 1, may: 1 }
function readView(v: unknown): View3 | undefined {
  const o = obj(v), a = obj(o.aim)
  if (typeof o.scene !== 'string' || !Object.hasOwn(SCENES, o.scene)) return undefined
  const n = (k: string, lo: number, hi: number, d: number) => num(a[k], lo, hi, d)
  return { scene: o.scene as View3['scene'], aim: { yaw: n('yaw', -1e4, 1e4, 0), pitch: n('pitch', 0, 1.57, 0.2), x: n('x', -60, 60, 0), y: n('y', -20, 40, 3), z: n('z', -30, 30, 0), span: n('span', 1, 80, 10) }, turn: num(o.turn, -1e4, 1e4, 0), pose: Math.round(num(o.pose, 0, 2, 0)), assets: Math.round(num(o.assets, 0, 999, 0)), room: key(ROOMS, o.room, 'dau'), ...(Array.isArray(o.feast) ? { feast: o.feast.filter(feastReal).slice(0, FEAST_ALL) } : {}) }
}
function readLayout(v: unknown): Layout {
  const o = obj(v)
  const rows = Math.round(num(o.rows, 1, 3, 3))
  return {
    id: str(o.id, uid()), name: str(o.name, 'Kệ của Mây'), shelf: key(SHELVES, o.shelf, 'keo'), rows, wall: key(WALLS, o.wall, 'kem'), even: o.even === true,
    items: arr(o.items).map(obj).filter((i) => COSMETIC.has(i.model as string) && typeof i.tier === 'number' && Number.isInteger(i.tier) && i.tier >= 0 && i.tier < rows)
      .map((i) => ({ uid: str(i.uid, uid()), model: i.model as string, tier: i.tier as number, u: num(i.u, 0, 1, 0.5), ...(typeof i.r === 'number' && Number.isFinite(i.r) && i.r ? { r: i.r % (Math.PI * 2) } : {}) })),
    stickers: arr(o.stickers).map(obj).filter((s) => typeof s.kind === 'string' && Object.hasOwn(STICKERS, s.kind))
      .map((s) => ({ uid: str(s.uid, uid()), kind: s.kind as StickerKind, x: num(s.x, 0, 360, 180), y: num(s.y, 0, 420, 60), ...(s.back === true ? { back: true } : {}) })),
    borrowed: arr(o.borrowed).filter((m): m is string => COSMETIC.has(m as string)),
  }
}

/** Đọc bản lưu lạ một cách an toàn: bỏ ID không tồn tại, ném lỗi nếu sai định dạng hoặc phiên bản. */
export function parseSave(raw: unknown): Save {
  const o = obj(raw)
  if (typeof o.version !== 'number' || !Array.isArray(o.done)) throw new Error('Tệp này không phải bản lưu của game.')
  if (o.version > SAVE_VERSION) throw new Error('Bản lưu này đến từ phiên bản game mới hơn. Bé tải lại trang rồi thử lại nhé.')
  if (![1, 2, 3, SAVE_VERSION].includes(o.version)) throw new Error('Phiên bản của bản lưu không được hỗ trợ.')
  const base = newSave()
  const drafts: Save['drafts'] = {}
  for (const [id, p] of Object.entries(obj(o.drafts))) {
    // Màn đã đổi đề: ván dở của bản trước chuyển sang mã đề cũ, không đọc vị trí cũ bằng sơ đồ mới.
    const n = o.version < 4 && LEVEL.has(OLD + Number(id)) ? OLD + Number(id) : Number(id), level = LEVEL.get(n)
    if (level && !(n > OLD && !Object.keys(obj(p)).length)) drafts[n] = cleanPlacement(level, obj(p) as Placement)
  }
  // Ai chưa từng đổi đồ thì Mây chuyển sang bộ mặc định mới; bộ đã tự phối luôn được giữ.
  const worn = o.outfit ? readOutfit(o.outfit) : base.outfit, plain = o.version < 3 && Object.keys(worn).length === 3 && worn.hair === 'h-dai' && worn.dress === 'd-may' && worn.shoes === 's-bup'
  const layouts = arr(o.layouts).map(readLayout)
  const s = obj(o.settings)
  const studio = readStudio(o.studio, o.version < 4)
  const done = [...new Set(arr(o.done).filter((n): n is number => LEVEL.has(n as number) && (n as number) < OLD))]
  const fairs = [...new Set(arr(o.fairs).filter((n): n is number => Number.isInteger(n) && (n as number) >= 1 && (n as number) <= 30))]
  const coins = typeof o.coins === 'number' && Number.isFinite(o.coins) ? Math.max(0, Math.round(o.coins)) : starterCoins(done, fairs, studio.stars)
  const ownedDecor = [...new Set(arr(o.ownedDecor).filter((id): id is string => typeof id === 'string' && SHOP_BY_ID.has(id)))]
  return {
    princess: princessName(o.princess), studio, version: SAVE_VERSION,
    done,
    fairs,
    invites: [...new Set(arr(o.invites).filter((n): n is string => INVITES.some((i) => i.id === n)))],
    drafts, layouts,
    inviteDrafts: Object.fromEntries(Object.entries(obj(o.inviteDrafts)).filter(([id]) => INVITES.some((i) => i.id === id)).map(([id, v]) => [id, readOutfit(v)])),
    lastLevel: LEVEL.has(o.lastLevel as number) && (o.lastLevel as number) < OLD ? (o.lastLevel as number) : 1,
    favorite: layouts.some((l) => l.id === o.favorite) ? (o.favorite as string) : null,
    outfit: plain ? base.outfit : worn,
    backdrop: key(BACKDROPS, o.backdrop, 'dau'),
    outfits: arr(o.outfits).map(obj).map((x) => ({ id: str(x.id, uid()), name: str(x.name, 'Bộ đồ'), outfit: readOutfit(x.outfit), backdrop: key(BACKDROPS, x.backdrop, 'dau') })),
    album: arr(o.album).map(obj).filter((p) => p.type === 'shelf' || p.type === 'outfit' || p.type === 'room' || (p.type === 'man' && Number.isInteger(p.level) && (p.level as number) >= 1 && (p.level as number) <= LAST)).map((p): Photo => {
      const head = { id: str(p.id, uid()), title: str(p.title, 'Ảnh kỷ niệm'), at: num(p.at, 0, 8e15, 0), ...(readView(p.view) ? { view: readView(p.view) } : {}), ...(p.tranh === true ? { tranh: true as const } : {}) }
      if (p.type === 'man') { const level = p.level as number; return { ...head, type: 'man', level, board: readBoard(level, p.board, puzzle(level).target.length), outfit: readOutfit(p.outfit) } }
      if (p.type === 'room') return { ...head, type: 'room', layout: p.layout ? readLayout(p.layout) : null, outfit: readOutfit(p.outfit), room: key(ROOMS, p.room, 'dau'), ...(Array.isArray(p.feast) ? { feast: p.feast.filter(feastReal) } : {}) }
      return p.type === 'shelf' ? { ...head, type: 'shelf', layout: readLayout(p.layout) } : { ...head, type: 'outfit', ...(typeof p.pose === 'number' ? { pose: Math.round(num(p.pose, 0, 2, 0)) } : {}), outfit: readOutfit(p.outfit), backdrop: key(BACKDROPS, p.backdrop, 'dau') }
    }),
    room: key(ROOMS, o.room, 'dau'),
    coins,
    ownedDecor,
    settings: { music: s.music !== false, sfx: s.sfx !== false, calm: s.calm === true },
  }
}
