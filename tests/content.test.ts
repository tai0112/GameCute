import { describe, expect, it } from 'vitest'
import { COSMETIC, COSMETICS, silhouetteKey } from '../src/data/cosmetics'
import { FASHION, FASHIONS, INVITES } from '../src/data/fashion'
import { LEVELS } from '../src/data/levels'
import { INVITE_REWARDS, LEVEL_REWARDS, ownedFrom } from '../src/data/rewards'
import { SHELVES } from '../src/data/shelves'
import { inviteDone, toggleWear, type Outfit } from '../src/engine/outfit'
import { cells, check, hint, pieces, type Placement } from '../src/engine/rules'
import { CLEAR, INNER } from '../src/engine/shelf'

const sample = (l: (typeof LEVELS)[number]): Placement => Object.fromEntries(cells(l).map((c) => [`m${c.id}`, c.id]))
const permute = <T,>(a: T[]): T[][] => (a.length < 2 ? [a] : a.flatMap((x, i) => permute([...a.slice(0, i), ...a.slice(i + 1)]).map((r) => [x, ...r])))

describe('dữ liệu', () => {
  it('đủ số lượng của bản phát hành đầu, không trùng ID', () => {
    expect(COSMETICS).toHaveLength(48); expect(COSMETIC.size).toBe(48)
    expect(FASHION).toHaveLength(40); expect(FASHIONS.size).toBe(40)
    expect(LEVELS.map((l) => l.id)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
    expect(INVITES).toHaveLength(5)
  })
  it('mọi mẫu có bóng riêng và vừa chiều cao tầng', () => {
    expect(new Set(COSMETICS.map(silhouetteKey)).size).toBe(48)
    for (const c of COSMETICS) expect(c.h, c.id).toBeLessThanOrEqual(CLEAR)
  })
  it('mỗi món được tặng đúng một lần, không quà lạ', () => {
    const rs = [...Object.values(LEVEL_REWARDS), ...Object.values(INVITE_REWARDS)]
    const start = ownedFrom([], [])
    expect([start.cosmetics.size, start.fashion.size, start.shelves.size]).toEqual([16, 16, 2])
    expect([...start.cosmetics, ...rs.flatMap((r) => r.cosmetics ?? [])].sort()).toEqual(COSMETICS.map((c) => c.id).sort())
    expect([...start.fashion, ...rs.flatMap((r) => r.fashion ?? [])].sort()).toEqual(FASHION.map((c) => c.id).sort())
    expect([...start.shelves, ...rs.flatMap((r) => r.shelf ?? [])].sort()).toEqual(Object.keys(SHELVES).sort())
    expect(Object.keys(INVITE_REWARDS).sort()).toEqual(INVITES.map((i) => i.id).sort())
  })
})

describe.each(LEVELS)('màn $id', (l) => {
  it('lời giải mẫu hợp lệ và món vừa ô', () => {
    for (const row of l.solution) for (const m of row) { expect(COSMETIC.has(m), m).toBe(true); expect(COSMETIC.get(m)!.w).toBeLessThanOrEqual(INNER / row.length) }
    expect(new Set(l.solution.flat()).size).toBe(l.solution.flat().length)
    expect(check(l, sample(l))).toMatchObject({ filled: true, ok: true })
  })
  it('giỏ đồ không bày sẵn lời giải', () => expect(pieces(l).map((p) => p.model)).not.toEqual(l.solution.flat()))
  it('làm theo gợi ý từ kệ xếp ngược luôn tới đích', () => {
    const cs = cells(l).map((c) => c.id)
    const p: Placement = Object.fromEntries([...cs].reverse().map((c, i) => [`m${cs[i]}`, c]))
    for (let n = 0; n < 60 && !check(l, p).ok; n++) {
      const h = hint(l, p)!
      if (h.blocker) delete p[h.blocker]
      else p[h.piece] = h.cell
    }
    expect(check(l, p).ok).toBe(true)
  })
})

describe('màn 03', () => {
  const l = LEVELS[2]
  const top = ['0-0', '0-1', '0-2'], low = ['1-0', '1-1', '1-2']
  const place = (a: string[], b: string[]) => Object.fromEntries([...top, ...low].map((c, i) => [`m${c}`, [...a, ...b][i]]))
  it('chấp nhận đủ 36 cách xếp', () => {
    const all = permute(top).flatMap((a) => permute(low).map((b) => check(l, place(a, b)).ok))
    expect(all).toHaveLength(36); expect(all.every(Boolean)).toBe(true)
  })
  it('từ chối sai tầng, thiếu món, trùng ô', () => {
    expect(check(l, place(low, top)).ok).toBe(false)
    expect(check(l, place(low, top))).toMatchObject({ filled: true, ok: false, right: 0 })
    const missing = place(top, low); delete missing['m0-0']
    expect(check(l, missing).ok).toBe(false)
    expect(check(l, place(['0-0', '0-0', '0-2'], low)).ok).toBe(false)
  })
})

describe('thư mời', () => {
  it.each(INVITES)('$title có bộ phù hợp', (inv) => {
    const search = (o: Outfit, i: number): boolean => {
      if (i === inv.conditions.length) return inviteDone(o, inv)
      const c = inv.conditions[i]
      return FASHION.filter((f) => c.slots.includes(f.slot) && (!c.tag || f.tags.includes(c.tag))).some((f) => search(o[f.slot] === f.id ? o : toggleWear(o, f.id), i + 1))
    }
    expect(search({}, 0)).toBe(true)
    expect(inviteDone({}, inv)).toBe(false)
  })
})
