import { FASHIONS, LOOKS, type Slot } from '../src/data/fashion'
import type { Outfit } from '../src/engine/outfit'

/** Dáng của người chơi gửi qua mạng: chỉ là mã các món đã có trong game, không gửi mô hình hay tư thế. */
export const encodeLook = (o: Outfit) => Object.values(o).filter(Boolean).join('.')
/** Mã lạ, trùng chỗ hoặc thiếu tóc thì bỏ; máy cũ không gửi mã sẽ dùng dáng Dâu sữa. */
export function readLook(v: unknown): Outfit {
  const out: Partial<Record<Slot, string>> = {}
  if (typeof v === 'string' && v.length <= 120) for (const id of v.split('.').slice(0, 8)) { const f = FASHIONS.get(id); if (f && !out[f.slot]) out[f.slot] = id }
  if (out.dress) { delete out.top; delete out.bottom }
  return out.hair ? out : { ...LOOKS[0].outfit }
}
export const cleanLook = (v: unknown) => encodeLook(readLook(v))
