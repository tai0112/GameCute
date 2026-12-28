import { COSMETICS } from '../src/data/cosmetics'
import { CAP, MAX, challenge } from '../src/engine/studio'

/** Hợp đồng giữa trình duyệt và dịch vụ LAN. Đổi sự kiện hoặc dữ liệu thì tăng PROTOCOL. */
export const PROTOCOL = 1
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

export type Mode = 'coop' | 'free' | 'race' | 'blitz'
export type Badge = 'tho' | 'meo' | 'dau' | 'may'
export const MODES: Record<Mode, { name: string; text: string }> = {
  coop: { name: 'Chung một kệ', text: 'Cả nhóm dùng chung giỏ và kệ. Xếp đủ là cùng thắng, không tính giờ.' },
  free: { name: 'Trang trí tự do', text: 'Cùng bày một căn phòng theo ý thích. Chủ phòng bấm Hoàn tất khi đã xinh.' },
  race: { name: 'Đua xếp kệ', text: 'Mỗi người một bàn, cùng một đề. Ai xếp xong trước thì thắng.' },
  blitz: { name: 'Đua 90 giây', text: 'Cùng chuỗi kệ, mỗi món đúng được một điểm. Hết giờ ai nhiều điểm hơn thì thắng.' },
}
export const BADGES: Record<Badge, { name: string; icon: string }> = {
  tho: { name: 'Thỏ', icon: '🐰' }, meo: { name: 'Mèo', icon: '🐱' }, dau: { name: 'Dâu', icon: '🍓' }, may: { name: 'Mây', icon: '☁️' },
}
/** Màu luôn đi kèm ký hiệu để phân biệt được cả khi khó nhìn màu. */
export const COLORS = [
  { hex: '#c9356a', mark: '●' }, { hex: '#2f6fd0', mark: '▲' }, { hex: '#1f8463', mark: '■' }, { hex: '#8a49c4', mark: '★' },
] as const

export const isRace = (m: Mode) => m === 'race' || m === 'blitz'
/** level = 0 nghĩa là bốc thăm. */
export interface Config { mode: Mode; size: number; level: number }
export type Phase = 'lobby' | 'loading' | 'countdown' | 'playing' | 'result'
export interface SeatView { seat: number; name: string; badge: Badge; online: boolean; ready: boolean; loaded: boolean; left: boolean }
export interface RoomView { code: string; phase: Phase; config: Config; host: number; seats: SeatView[]; notice: string }
export interface Progress { seat: number; count: number; total: number; round: number; finished: number | null }
export interface Rank { seat: number; name: string; badge: Badge; rank: number | null; count: number; time: number | null; left: boolean }
export interface Result { mode: Mode; won: boolean; time: number; ranks: Rank[]; record: { text: string; fresh: boolean } | null }
export interface MatchView {
  id: string; mode: Mode; size: number; level: number; round: number
  start: number | null; end: number | null
  rev: number; board: (number | null)[]; owners: (number | null)[]
  progress: Progress[]; result: Result | null
}
export type Action =
  | { kind: 'place'; item: number; to: number }
  | { kind: 'move'; item: number; from: number; to: number; other: number | null }
  | { kind: 'store'; item: number; from: number }
export interface Op { match: string; round: number; id: string; rev: number; act: Action }
export type Reason = 'item' | 'cell' | 'wrong' | 'locked' | 'moved' | 'bad' | 'early' | 'late' | 'old' | 'busy'
export interface OpAck { ok: boolean; reason?: Reason; by?: number; rev: number }
export type Change = [cell: number, item: number | null, seat: number | null]
export interface Patch { match: string; round: number; rev: number; changes: Change[]; by: number; op: string }
export type Reply<T> = ({ ok: true } & T) | { ok: false; error: string }
export type Joined = Reply<{ seat: number; key: string; room: RoomView; match: MatchView | null }>

export interface ToServer {
  time: (ack: (now: number) => void) => void
  create: (p: { name: string; badge: Badge; data: string }, ack: (r: Joined) => void) => void
  join: (p: { code: string; name: string; badge: Badge; data: string }, ack: (r: Joined) => void) => void
  resume: (p: { code: string; key: string; data: string }, ack: (r: Joined) => void) => void
  sync: (ack: (r: { room: RoomView; match: MatchView | null } | null) => void) => void
  config: (c: Config) => void
  ready: (on: boolean) => void
  loaded: (match: string) => void
  op: (op: Op, ack: (r: OpAck) => void) => void
  heart: () => void
  finish: () => void
  lobby: () => void
  leave: () => void
}
export interface ToClient {
  room: (r: RoomView) => void
  match: (m: MatchView) => void
  patch: (p: Patch) => void
  round: (r: { match: string; round: number; level: number }) => void
  progress: (p: { match: string; end: number | null; list: Progress[] }) => void
  heart: (seat: number) => void
  gone: (why: string) => void
}

const cache = new Map<number, ReturnType<typeof challenge>>()
export function puzzle(level: number) {
  let g = cache.get(level)
  if (!g) cache.set(level, (g = challenge(level)))
  return g
}
/** Các màn vừa cỡ phòng, không cắt bớt món nào. */
export const levelsFor = (size: number) => Array.from({ length: MAX }, (_, i) => i + 1).filter((n) => puzzle(n).target.length <= size * CAP)
const FREE_BAG = COSMETICS.flatMap((m) => [m.id, m.id])
/** Mỗi phần tử là một bản sao; mã món chính là vị trí của nó ở đây. level = 0 là giỏ trang trí tự do. */
export const itemsOf = (level: number) => (level ? puzzle(level).bag : FREE_BAG)

let version = ''
/** Dấu vân tay của danh mục và đề, để không trộn trình duyệt cũ với máy chủ mới. */
export function dataVersion() {
  if (version) return version
  let h = 2166136261
  const text = JSON.stringify([PROTOCOL, CAP, COSMETICS, levelsFor(3).map((n) => [puzzle(n).target, puzzle(n).bag, puzzle(n).rule])])
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619)
  return (version = `${PROTOCOL}-${(h >>> 0).toString(36)}`)
}
