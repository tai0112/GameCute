/** Trang giỏ. Mỗi trang giữ nguyên chỗ của từng món; món đã lấy đi để lại chỗ trống nên các món khác không chạy. */
export interface Pages { slots: string[]; page: number; per: number }

const chunks = (slots: string[], per: number) => Array.from({ length: Math.ceil(slots.length / per) }, (_, k) => slots.slice(k * per, k * per + per))
export const pageCount = (p: Pages) => Math.max(1, Math.ceil(p.slots.length / p.per))
export const onPage = (p: Pages) => p.slots.slice(p.page * p.per, p.page * p.per + p.per)

/** Dồn các chỗ trống rồi mở trang có món `at`. */
function pack(slots: string[], has: Set<string>, per: number, at?: string): Pages {
  const list = slots.filter((m) => has.has(m)), i = at === undefined ? -1 : list.indexOf(at)
  return { slots: list, per, page: i < 0 ? 0 : Math.floor(i / per) }
}
/** Khớp trang với giỏ hiện có. Trang chỉ đổi khi nó trống hẳn. */
export function settle(old: Pages | null, models: string[], per: number): Pages {
  if (!old) return { slots: [...models], page: 0, per }
  const has = new Set(models)
  if (old.per !== per) return pack([...old.slots, ...models.filter((m) => !old.slots.includes(m))], has, per, onPage(old).find((m) => has.has(m)))
  const fresh = models.filter((m) => !old.slots.includes(m))
  if (!fresh.length && old.slots.every((m) => has.has(m))) return old
  const slots = [...old.slots]
  // Món trả về giỏ mà chỗ cũ không còn: vào chỗ trống của trang đang xem, hết chỗ thì xuống cuối.
  for (const m of fresh) { const i = slots.findIndex((s, i) => !has.has(s) && Math.floor(i / per) === old.page); if (i < 0) slots.push(m); else slots[i] = m }
  const all = chunks(slots, per), full = all.map((c) => c.some((m) => has.has(m)))
  if (full.every(Boolean) && slots.length === old.slots.length && slots.every((m, i) => m === old.slots[i])) return old
  const kept = all.filter((_, k) => full[k]), page = Math.max(0, Math.min(kept.length - 1, full.slice(0, old.page).filter(Boolean).length))
  return { slots: kept.flat(), page, per }
}
/** Sang trang theo yêu cầu: dồn chỗ trống nhưng không nhảy qua món nào chưa xem. */
export function turn(old: Pages, models: string[], dir: 1 | -1): Pages {
  const has = new Set(models), all = chunks(old.slots, old.per), next = all[old.page + dir]
  if (!next) return old
  const list = dir > 0 ? next : [...next].reverse()
  return pack(old.slots, has, old.per, list.find((m) => has.has(m)))
}

/** A short flick commits sooner than a slow drag. No wrap at either edge. */
export function swipeDirection(dx: number, elapsed: number): -1 | 0 | 1 {
  const flick = Math.abs(dx) / Math.max(16, elapsed) > 0.42
  return Math.abs(dx) < (flick ? 20 : 32) ? 0 : dx < 0 ? 1 : -1
}
