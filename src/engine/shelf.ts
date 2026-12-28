import { COSMETIC } from '../data/cosmetics'

/** Hệ tọa độ kệ: rộng 360, mỗi tầng cao 118, món đồ neo giữa đáy. */
export const W = 360
export const X0 = 24
export const X1 = 336
export const INNER = X1 - X0
export const TOP = 46
export const TIER = 118
export const CLEAR = 92
export const LIP = 20
export const surface = (tier: number) => TOP + 6 + CLEAR + tier * TIER
export const shelfHeight = (rows: number) => TOP + rows * TIER + 16

export interface FreeItem { uid: string; model: string; tier: number; /** Tâm món, 0–1 theo bề rộng tầng. */ u: number; /** Góc xoay quanh trục đứng, radian. */ r?: number }
export const toX = (u: number) => X0 + u * INNER
export const toU = (x: number) => (x - X0) / INNER
export const widthOf = (model: string) => COSMETIC.get(model)?.w ?? 30

/** Tầng gần điểm đáy nhất, null nếu ở ngoài kệ. */
export function tierAt(x: number, y: number, rows: number): number | null {
  if (x < 0 || x > W) return null
  let best: number | null = null
  let dist = 74
  for (let t = 0; t < rows; t++) {
    const d = Math.abs(y - surface(t))
    if (d < dist) { dist = d; best = t }
  }
  return best
}
export const slotX = (count: number, i: number) => X0 + (INNER / count) * (i + 0.5)

const NUDGE = 30
/** Tìm chỗ trống gần x nhất trong phạm vi đẩy nhẹ; null nếu bị chồng hoặc quá cao. */
export function findSpot(items: FreeItem[], model: string, tier: number, x: number, ignore?: string): number | null {
  const item = COSMETIC.get(model)
  if (!item || item.h > CLEAR) return null
  const half = item.w / 2
  const clamp = (v: number) => Math.min(X1 - half, Math.max(X0 + half, v))
  const others = items.filter((i) => i.tier === tier && i.uid !== ignore).map((i) => ({ x: toX(i.u), half: widthOf(i.model) / 2 }))
  const free = (v: number) => others.every((o) => Math.abs(o.x - v) >= o.half + half - 0.01)
  const want = clamp(x)
  const options = [want, ...others.flatMap((o) => [o.x - o.half - half, o.x + o.half + half])]
    .filter((v) => v === clamp(v) && Math.abs(v - want) <= NUDGE && free(v))
    .sort((a, b) => Math.abs(a - want) - Math.abs(b - want))
  return options[0] ?? null
}

/** Chia đều khoảng trống trên một tầng, giữ nguyên thứ tự trái sang phải. */
export function spread(items: FreeItem[], tier: number): FreeItem[] {
  const line = items.filter((i) => i.tier === tier).sort((a, b) => a.u - b.u)
  const gap = (INNER - line.reduce((s, i) => s + widthOf(i.model), 0)) / (line.length + 1)
  const at = new Map<string, number>()
  let x = X0
  for (const i of line) {
    const w = widthOf(i.model)
    at.set(i.uid, toU(x + gap + w / 2))
    x += gap + w
  }
  return items.map((i) => (at.has(i.uid) ? { ...i, u: at.get(i.uid)! } : i))
}

/** Đặt hoặc dời một món. Trả về danh sách mới, hoặc null nếu không đặt được. */
export function placeFree(items: FreeItem[], item: Omit<FreeItem, 'u'>, x: number, even: boolean): FreeItem[] | null {
  const rest = items.filter((i) => i.uid !== item.uid)
  if (even) {
    const used = rest.filter((i) => i.tier === item.tier).reduce((s, i) => s + widthOf(i.model), 0)
    if (used + widthOf(item.model) > INNER) return null
    return spread([...rest, { ...item, u: toU(x) }], item.tier)
  }
  const spot = findSpot(rest, item.model, item.tier, x)
  return spot === null ? null : [...rest, { ...item, u: toU(spot) }]
}
