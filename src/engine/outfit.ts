import { FASHIONS, type Condition, type Invite, type Slot } from '../data/fashion'

export type Outfit = Partial<Record<Slot, string>>
export const DEFAULT_OUTFIT: Outfit = { hair: 'h-dai', dress: 'd-may', shoes: 's-bup' }

/** Mặc hoặc tháo một món. Váy liền và áo/chân váy loại trừ nhau; tóc luôn có một kiểu. */
export function toggleWear(o: Outfit, id: string): Outfit {
  const item = FASHIONS.get(id)
  if (!item) return o
  const next = { ...o }
  if (o[item.slot] === id) {
    if (item.slot !== 'hair') delete next[item.slot]
    return next
  }
  next[item.slot] = id
  if (item.slot === 'dress') { delete next.top; delete next.bottom }
  if (item.slot === 'top' || item.slot === 'bottom') delete next.dress
  return next
}
export const meets = (o: Outfit, c: Condition) =>
  c.slots.some((s) => { const it = o[s] && FASHIONS.get(o[s]!); return !!it && (!c.tag || it.tags.includes(c.tag)) })
export const inviteDone = (o: Outfit, i: Invite) => i.conditions.every((c) => meets(o, c))
