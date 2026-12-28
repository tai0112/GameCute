import { CHAPTERS } from '../data/chapters'

/** Buổi tiệc của Mây: mỗi màn hoàn thành thêm đúng một món vào phòng chính.
 *  Mã: 1–20 là màn hướng dẫn, 101–210 là màn Studio 1–110, 301–330 là màn đi chợ.
 *  Studio 111–230 thưởng theo chương: xong đủ mười màn thì có một kỷ vật, mã 401–412, bày trên kệ kỷ vật. */
export type Feast = number[]
const NAMES = ['lá cờ hoa', 'cây kẹo bông', 'ly trà sữa', 'bông hoa quanh gương', 'viên ngọc trai trên thảm', 'đóa hồng bên cửa sổ', 'chú thiên nga nhỏ', 'ngôi sao treo', 'mảnh pha lê trên tường', 'ngọn nến trên bánh kem', 'hộp quà']
/** Các chương thưởng kỷ vật, theo đúng thứ tự trên kệ. */
export const PRIZES = CHAPTERS.filter((c) => c.prize)
export const FEAST_ALL = 160 + PRIZES.length
/** Màn Studio này thưởng ngay một món (mã), hay góp vào kỷ vật của chương (null)? */
export const feastCode = (kind: 'x' | 's' | 'c', n: number): number | null => (kind === 'x' ? n : kind === 'c' ? 300 + n : n <= 110 ? 100 + n : null)
export const feastReal = (c: unknown): c is number => typeof c === 'number' && Number.isInteger(c) && ((c >= 1 && c <= 20) || (c >= 101 && c <= 210) || (c >= 301 && c <= 330) || (c > 400 && c <= 400 + PRIZES.length))
export const feastName = (c: number) => (c > 400 ? PRIZES[c - 401].prize! : c > 300 ? 'lá cờ chợ' : c > 100 ? NAMES[Math.floor((c - 101) / 10)] : 'quả bóng bay')
export const feastOf = (s: { done: number[]; fairs: number[]; studio: { stars: number[] } }): Feast => {
  const had = new Set(s.studio.stars), whole = PRIZES.flatMap((p, i) => (Array.from({ length: 10 }, (_, k) => p.from + k).every((n) => had.has(n)) ? [401 + i] : []))
  return [...new Set([...s.done.map((n) => feastCode('x', n)), ...s.studio.stars.map((n) => feastCode('s', n)), ...s.fairs.map((n) => feastCode('c', n)), ...whole].filter(feastReal))].sort((a, b) => a - b)
}
/** Lời báo phần thưởng sau khi xong một màn Studio, tính cả màn vừa xong. */
export function prizeLine(level: number, stars: number[]): string {
  const code = feastCode('s', level)
  if (code) return `Phòng tiệc của Mây có thêm một ${feastName(code)}.`
  const i = PRIZES.findIndex((p) => level >= p.from && level <= p.to), p = PRIZES[i], n = new Set([...stars, level].filter((x) => x >= p.from && x <= p.to)).size
  return n === 10 ? `Đủ 10 màn ${p.name}! Kệ kỷ vật có thêm ${p.prize}.` : `${p.name} được ${n}/10 màn. Đủ 10 là có ${p.prize} trên kệ kỷ vật.`
}
