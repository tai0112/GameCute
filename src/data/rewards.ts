import { STARTER_COSMETICS } from './cosmetics'
import { STARTER_FASHION } from './fashion'
import { STARTER_SHELVES, type RoomTheme, type ShelfStyle } from './shelves'

export interface Reward { cosmetics?: string[]; fashion?: string[]; shelf?: ShelfStyle; room?: RoomTheme }

export const LEVEL_REWARDS: Record<number, Reward> = {
  1: { fashion: ['a-nodau'], cosmetics: ['son-no'] },
  2: { fashion: ['h-bui'], cosmetics: ['duong-no'] },
  3: { fashion: ['t-no'], cosmetics: ['nuochoa-la'] },
  4: { fashion: ['b-tutu'], cosmetics: ['mong-tim'] },
  5: { shelf: 'laudai', cosmetics: ['phan-no'] },
  6: { fashion: ['d-anhdao'], cosmetics: ['duong-tron'] },
  7: { fashion: ['s-tho'], cosmetics: ['mat-no', 'nen-la'] },
  8: { fashion: ['h-duoi'], cosmetics: ['mascara-la'] },
  9: { fashion: ['j-sao', 'b-hoa'], cosmetics: ['phan-banh'] },
  10: { room: 'banh', fashion: ['d-hong'], cosmetics: ['son-tron'] },
  11: { fashion: ['g-tho'], cosmetics: ['phan-tho'] },
  12: { fashion: ['b-caro'], cosmetics: ['mat-tho', 'duong-tho'] },
  13: { fashion: ['t-tho'], cosmetics: ['mascara-tho', 'mong-tron'] },
  14: { fashion: ['d-tho'], cosmetics: ['mat-banh', 'mong-banh'] },
  15: { shelf: 'banh', fashion: ['h-bob'], cosmetics: ['nen-tho'] },
  16: { fashion: ['g-gio', 's-ung'], cosmetics: ['ke-tho', 'son-sao'] },
  17: { fashion: ['t-mua', 'd-mua'], cosmetics: ['nuochoa-tho'] },
  18: { fashion: ['j-xanh'], cosmetics: ['mat-sao', 'ke-sao'] },
  19: { fashion: ['a-mien', 's-tinh'], cosmetics: ['nuochoa-banh', 'nen-banh'] },
  20: { fashion: ['d-dahoi', 'h-xoan'], cosmetics: ['son-mu'] },
}
export const INVITE_REWARDS: Record<string, Reward> = {
  'tiec-tra-dau': { cosmetics: ['nuochoa-am'] },
  'tiem-banh': { cosmetics: ['mong-tho'] },
  'ngay-mua': { cosmetics: ['mascara-sao'] },
  'da-ngoai': { cosmetics: ['duong-sao'] },
  'anh-trang': { cosmetics: ['nuochoa-sao'] },
}

export interface Owned { cosmetics: Set<string>; fashion: Set<string>; shelves: Set<ShelfStyle>; rooms: Set<RoomTheme> }
/** Kho đồ luôn suy ra từ tiến độ, nên chơi lại không thể nhân đôi quà. */
export function ownedFrom(done: number[], invites: string[]): Owned {
  const o: Owned = { cosmetics: new Set(STARTER_COSMETICS), fashion: new Set(STARTER_FASHION), shelves: new Set(STARTER_SHELVES), rooms: new Set(['dau']) }
  for (const r of [...done.map((i) => LEVEL_REWARDS[i]), ...invites.map((i) => INVITE_REWARDS[i])]) {
    r?.cosmetics?.forEach((x) => o.cosmetics.add(x))
    r?.fashion?.forEach((x) => o.fashion.add(x))
    if (r?.shelf) o.shelves.add(r.shelf)
    if (r?.room) o.rooms.add(r.room)
  }
  return o
}
