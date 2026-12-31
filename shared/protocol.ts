import {duo,type Duo,type pairView} from './duo'
import { COSMETICS } from '../src/data/cosmetics'
import { FAIRS } from './fairs'
import { STAGES } from '../src/data/stages'
import { about, baysOf, CAP, LAST, puzzle, SIZES } from '../src/engine/studio'
import { challenges, type Mission, MARKET_LEVELS, PRODUCTS, type Cart, type Fair, type Place, type Trip } from './market'

export { puzzle }

/** Hợp đồng giữa trình duyệt và dịch vụ LAN. Đổi sự kiện hoặc dữ liệu thì tăng PROTOCOL. */
export const PROTOCOL = 13
export const SEATS = 4
export const NAME_MAX = 14
export const TICK = 50
export const COUNTDOWN = 3500
export const LOAD_LIMIT = 25_000
export const HOLD = 30_000
export const EMPTY_LIMIT = 5 * 60_000
export const IDLE_LIMIT = 2 * 60 * 60_000
export const RACE_LIMIT = 5 * 60_000
export const RACE_TAIL = 15_000
export const BLITZ_LIMIT = 90_000

import { shops, isShop, type ShopMode } from './shops'
export type Mode = ShopMode | Duo | 'coop' | 'free' | 'race' | 'blitz' | 'market'
export type Badge = 'tho' | 'meo' | 'dau' | 'may'
export const MODES: Record<Mode, { name: string; text: string }> = {
  coop: { name: 'Chung một kệ', text: 'Cả nhóm dùng chung giỏ và kệ. Xếp đúng mẫu là cùng thắng, không tính giờ.' },
  free: { name: 'Trang trí tự do', text: 'Cùng bày một căn phòng theo ý thích. Chủ phòng bấm Hoàn tất khi đã xinh.' },
  race: { name: 'Đua xếp kệ', text: 'Mỗi người một bàn, cùng một đề. Ai xếp xong trước thì thắng.' },
  ...shops, ...duo,
  market: { name: 'Đi chợ', text: 'Chọn luật đua tốc độ hoặc thi tính tiền và tìm đường.' },
  blitz: { name: 'Đua 90 giây', text: 'Cùng chuỗi kệ, mỗi ô đúng được một điểm. Hết giờ ai nhiều điểm hơn thì thắng.' },
}
export const BADGES: Record<Badge, { name: string; icon: string }> = {
  tho: { name: 'Thỏ', icon: '🐰' }, meo: { name: 'Mèo', icon: '🐱' }, dau: { name: 'Dâu', icon: '🍓' }, may: { name: 'Mây', icon: '☁️' },
}
/** Màu luôn đi kèm ký hiệu để phân biệt được cả khi khó nhìn màu. */
export const COLORS = [
  { hex: '#c9356a', mark: '●' }, { hex: '#2f6fd0', mark: '▲' }, { hex: '#1f8463', mark: '■' }, { hex: '#8a49c4', mark: '★' },
] as const

export const isRace = (m: Mode) => isShop(m) || m === 'race' || m === 'blitz' || m === 'market'
export { SIZES }
/** level = 0 nghĩa là bốc thăm. size là thứ tự trong SIZES. */
export const shoppingRules = {
  classic: { name: 'Tự chọn', text: 'Chọn đường đi tùy ý. Mua đúng và thanh toán trước trong 5 phút.' },
  math: { name: 'Hóa đơn bí mật', text: 'Danh sách xáo trộn, bé lấy món nào trước cũng được. Ở quầy, tính tổng 2–3 dòng được hỏi để thắng nhé!' },
  plan: { name: 'Ví nhỏ thông minh', text: 'Chọn một món mỗi khu trong ngân sách rồi mua đúng kế hoạch. Mỗi sao thêm 10 điểm. Đường ngắn và ít trả đồ sẽ có lợi.' },
  green: { name: 'Đường về ngắn nhất', text: 'Cùng danh sách, tự chọn thứ tự ghé các khu. Mua đúng, đi ít bước và ít trả hàng để thắng.' },
  ...challenges,
  rush: { name: 'Chớp nhoáng', text: 'Chỉ có 90–180 giây tùy số món. Không được lấy món vượt số tiền còn lại.' },
  order: { name: 'Theo thứ tự', text: 'Lấy đủ từng dòng từ trên xuống. Muốn sửa, trả món cuối trước.' },
}
export type ShoppingRule = keyof typeof shoppingRules
export interface Config { rule?: ShoppingRule; mode: Mode; size: number; level: number }
export type Phase = 'lobby' | 'loading' | 'countdown' | 'playing' | 'result'
export interface SeatView { next?: boolean; seat: number; name: string; badge: Badge; online: boolean; ready: boolean; loaded: boolean; left: boolean; /** Mã các món Mây của bạn này đang mặc. */ look: string }
export interface RoomView { cottage?:number[]; present?:number[]; code: string; phase: Phase; config: Config; host: number; seats: SeatView[]; notice: string }
/** count là số món đã đặt, không nói đúng hay sai. bank là điểm các kệ đã chốt. Đi chợ: count là số đơn vị đã lấy đúng danh sách. */
export interface Progress { seat: number; count: number; total: number; bank: number; round: number; finished: number | null; trip?: Trip }
export interface Rank { seat: number; name: string; badge: Badge; rank: number | null; count: number; time: number | null; left: boolean }
export interface Result { mode: Mode; level: number; won: boolean; time: number; ranks: Rank[]; record: { text: string; fresh: boolean } | null }
export interface MatchView {
  pair?:ReturnType<typeof pairView>
  id: string; mode: Mode; size: number; level: number; round: number
  start: number | null; end: number | null
  rev: number; board: (number | null)[]; owners: (number | null)[]
  progress: Progress[]; result: Result | null
  shop: ShopView | null
}
/** Phần riêng của một người đi chợ. */
export interface ShopView { mission?:Mission; distance?: number; returns?:number; fair: Fair; cart: Cart; trip: Trip; rev: number; paid: boolean }
/** other là món đang đứng ở ô đích, null nếu ô trống. */
export type Action =
  | { kind: 'place'; item: number; to: number; other: number | null }
  | { kind: 'move'; item: number; from: number; to: number; other: number | null }
  | { kind: 'store'; item: number; from: number }
export type ShopAction = {kind:'stash'} | { kind:'plan'; skus:string[] } | { kind: 'go'; to: Place } | { kind: 'take'; sku: string; grams?:number } | { kind: 'drop'; sku: string } | { kind: 'pay'; answer?: number; voucher?:number; steps?:number[] }
export type Act = {kind:'serve'; answer:string[]} | Action | { kind: 'check' } | ShopAction
export interface Op { match: string; round: number; id: string; rev: number; act: Act }
export type Reason = 'scale' | 'bag' | 'locked' | 'pace' | 'item' | 'cell' | 'moved' | 'bad' | 'early' | 'late' | 'old' | 'busy' | 'away' | 'full' | 'stale' | 'bill' | 'order' | 'budget'
export type { Grade } from '../src/engine/studio'
import type { Grade } from '../src/engine/studio'
export interface OpAck { ok: boolean; reason?: Reason; by?: number; rev: number; grade?: Grade; trip?: Trip; issues?: string[] }
export type Change = [cell: number, item: number | null, seat: number | null]
export interface Patch { match: string; round: number; rev: number; changes: Change[]; by: number; op: string }
export type Reply<T> = ({ ok: true } & T) | { ok: false; error: string }
export type Joined = Reply<{ seat: number; key: string; room: RoomView; match: MatchView | null }>

export interface ToServer {
  furnish:(v:number[])=>void
  time: (ack: (now: number) => void) => void
  create: (p: { name: string; badge: Badge; data: string; look?: string }, ack: (r: Joined) => void) => void
  join: (p: { code: string; name: string; badge: Badge; data: string; look?: string }, ack: (r: Joined) => void) => void
  resume: (p: { code: string; key: string; data: string }, ack: (r: Joined) => void) => void
  sync: (ack: (r: { room: RoomView; match: MatchView | null } | null) => void) => void
  config: (c: Config) => void
  ready: (on: boolean) => void
  steer: (v: {match:string; x:number; z:number}) => void
  look: (look: string) => void
  loaded: (match: string) => void
  op: (op: Op, ack: (r: OpAck) => void) => void
  heart: () => void
  finish: () => void
  nextLevel: (id: string, on: boolean) => void
  stopRound: (id: string) => void
  lobby: () => void
  leave: () => void
}
export interface ToClient {
  ink:(p:{id:string;step:number;stroke:number[];rev:number;index:number})=>void
  room: (r: RoomView) => void
  match: (m: MatchView) => void
  patch: (p: Patch) => void
  round: (r: { match: string; round: number; level: number }) => void
  /** Kết quả Kiểm tra của kệ chung, chỉ có tổng số. */
  graded: (g: { match: string; by: number; grade: Grade }) => void
  walk: (w: { distance?:number; match: string; seat: number; trip: Trip }) => void
  progress: (p: { match: string; end: number | null; list: Progress[] }) => void
  heart: (seat: number) => void
  gone: (why: string) => void
}

/** Các màn vừa cỡ phòng, không cắt bớt món nào. Màn tủ lớn chỉ dành cho cỡ XL trở lên. */
export const levelsFor = (size: number) => Array.from({ length: LAST }, (_, i) => i + 1).filter((n) => about(n).bays <= baysOf(size))
export const levelsOf = (mode: Mode, size: number) => isShop(mode) ? Array.from({length:mode==='cup'?3:mode==='cats'?100:12},(_,i)=>i+1) : (mode === 'market' ? Array.from({ length: MARKET_LEVELS }, (_, i) => i + 1) : levelsFor(size))

let version = ''
/** Dấu vân tay của danh mục và đề, để không trộn trình duyệt cũ với máy chủ mới. */
export function dataVersion() {
  if (version) return version
  let h = 2166136261
  const text = JSON.stringify([PROTOCOL, CAP, COSMETICS, PRODUCTS, FAIRS, levelsFor(5).map((n) => [puzzle(n).target, puzzle(n).bag, STAGES[n - 1]])])
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return (version = `${PROTOCOL}-${(h >>> 0).toString(36)}`)
}

/** Dùng đề thực tế kể cả khi phòng chọn bốc thăm. */
export function following(result: Result, size: number) {
  if (!result.won || result.mode === 'free') return undefined
  const levels = levelsOf(result.mode, size)
  return levels.find(n => n > result.level) ?? levels[0]
}
