import { BAY, CREST, INSIDE, SHELF, type Frame } from './plan'

/** Khung nhìn thẳng của tủ: tâm và chiều cao nhìn thấy, đơn vị cảnh. Dùng chung cho 2D và 3D nên ô có cùng cỡ ở hai chế độ. */
export interface Fit { x: number; y: number; span: number }
export const paired = (f: Frame, W: number, H: number) => f.bays > 1 && H / Math.max(f.top + CREST + 0.3, ((BAY * 2 + 0.42) / 0.97 / W) * H) >= 52
export function fitShelf(f: Frame, bottom: number, W: number, H: number, bay: number, all: boolean): Fit {
  const a = W / H, two = paired(f, W, H), crest = a < 1 && H / ((BAY + 0.42) / 0.95 / a) >= H / (f.top + CREST + SHELF + 0.15) ? 0.55 : CREST, shelf = f.top + crest + SHELF + 0.15
  const x = all ? 0 : two ? f.bayX(Math.min(f.bays - 2, bay - (bay % 2))) + BAY / 2 : f.bayX(bay)
  if (all) return { x, y: (f.top + CREST + bottom) / 2, span: Math.max(shelf + 2, (f.width + 0.8) / a) }
  const tall = H / (shelf + 2.1) >= 56 ? shelf + 2.1 : shelf
  let span = two ? Math.max((BAY * 2 + 0.42) / 0.97 / a, Math.min(tall, H / 52), shelf) : Math.max(tall, (BAY + 0.42) / 0.95 / a)
  // Màn rất thấp: phóng sẵn để mỗi ô vẫn đủ 44 px cho ngón tay, xem các tầng khác bằng cách kéo hai ngón.
  const cell = Math.min(...f.plan.lines.flat().map((n) => INSIDE / n), 1)
  // Nếu thu vừa cả tủ mà mỗi ô vẫn từ 35 px thì ưu tiên thấy đủ các tầng, để kéo một mạch tới tầng nào cũng được.
  span = Math.min(span, Math.max(4.2, (cell * H) / 44, (cell * H) / shelf >= 35 ? shelf : 0))
  // Màn dọc thừa chiều cao thì hạ tủ xuống gần ngón cái, thay vì dồn khoảng trống hết xuống dưới.
  const spare = Math.max(0, span - (f.top + crest - bottom + 1.6))
  return { x, y: f.top + crest + 0.12 - span / 2 + spare * 0.5, span }
}
/** Máy thấp cắt mất tầng dưới của tủ. Hai mốc cao thấp mà tâm nhìn được phép nằm; bằng nhau khi cả tủ đã vừa khung. */
export function reach(g: Fit): [low: number, high: number] { return [Math.min(g.y, g.span / 2 - SHELF - 0.35), g.y] }
/** Tâm nhìn để thấy trọn một tầng. */
export function tierY(f: Frame, g: Fit, tier: number) { const [low, high] = reach(g); return Math.min(high, Math.max(low, f.floor(tier) + 0.75)) }
