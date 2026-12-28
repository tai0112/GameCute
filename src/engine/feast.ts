/** Buổi tiệc của Mây: mỗi màn hoàn thành thêm đúng một món vào phòng chính.
 *  Mã: 1–20 là màn hướng dẫn, 101–210 là màn phòng 3D, 301–330 là màn đi chợ. */
export type Feast = number[]
const NAMES = ['lá cờ hoa', 'cây kẹo bông', 'ly trà sữa', 'bông hoa quanh gương', 'viên ngọc trai trên thảm', 'đóa hồng bên cửa sổ', 'chú thiên nga nhỏ', 'ngôi sao treo', 'mảnh pha lê trên tường', 'ngọn nến trên bánh kem', 'hộp quà']
export const FEAST_ALL = 160
export const feastCode = (kind: 'x' | 's' | 'c', n: number) => (kind === 'x' ? n : kind === 's' ? 100 + n : 300 + n)
export const feastReal = (c: unknown): c is number => typeof c === 'number' && Number.isInteger(c) && ((c >= 1 && c <= 20) || (c >= 101 && c <= 210) || (c >= 301 && c <= 330))
export const feastName = (c: number) => (c > 300 ? 'lá cờ chợ' : c > 100 ? NAMES[Math.floor((c - 101) / 10)] : 'quả bóng bay')
export const feastOf = (s: { done: number[]; fairs: number[]; studio: { stars: number[] } }): Feast =>
  [...new Set([...s.done.map((n) => feastCode('x', n)), ...s.studio.stars.map((n) => feastCode('s', n)), ...s.fairs.map((n) => feastCode('c', n))].filter(feastReal))].sort((a, b) => a - b)
