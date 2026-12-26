export type ShelfStyle = 'keo' | 'may' | 'banh' | 'laudai'
export const SHELVES: Record<ShelfStyle, { name: string; frame: string; back: string; lip: string }> = {
  keo: { name: 'Kệ kẹo dâu', frame: '#FFABC4', back: '#FFF1F4', lip: '#FFC9D9' },
  may: { name: 'Kệ mây tím', frame: '#C9B9FF', back: '#F6F2FF', lip: '#DED4FF' },
  banh: { name: 'Kệ tiệm bánh', frame: '#E2B48C', back: '#FFF6E6', lip: '#F3D2AE' },
  laudai: { name: 'Kệ lâu đài', frame: '#A8E5D3', back: '#F0FCF8', lip: '#C9F0E4' },
}
export const STARTER_SHELVES: ShelfStyle[] = ['keo', 'may']

export const WALLS = {
  kem: { name: 'Kem sữa', bg: '#FFF7EA', dot: '#FFE3C2' },
  dau: { name: 'Hồng dâu', bg: '#FFE4EC', dot: '#FFC6D6' },
  tim: { name: 'Mây tím', bg: '#ECE6FF', dot: '#D5CAFF' },
  baoha: { name: 'Bạc hà', bg: '#E0F6EE', dot: '#BDE9DA' },
} as const
export type Wall = keyof typeof WALLS

export const STICKERS = {
  no: 'Nơ hồng', nokem: 'Nơ kem', den: 'Dây đèn', sao: 'Ngôi sao', tim: 'Trái tim', nhan: 'Nhãn Mochi',
} as const
export type StickerKind = keyof typeof STICKERS

export const ROOMS = {
  dau: { name: 'Phòng sữa dâu', wall: '#FFE9EF', dot: '#FFD3DF', floor: '#F6CFA9', line: '#E8B58A', rug: '#FFABC4' },
  banh: { name: 'Phòng tiệm bánh', wall: '#FFF1D8', dot: '#FFDFB0', floor: '#D9AE8A', line: '#C3946E', rug: '#A8E5D3' },
} as const
export type RoomTheme = keyof typeof ROOMS
