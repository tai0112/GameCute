import * as T from 'three'
import { beforeAll, describe, expect, it } from 'vitest'
import { cleanLook, encodeLook, readLook } from '../shared/look'
import { DOLL_CAPS, makeDoll, REST } from '../src/art/doll'
import { makeKit, Pile, type Kit } from '../src/art/three'
import { FASHION, LOOKS } from '../src/data/fashion'
import { DEFAULT_OUTFIT, type Outfit } from '../src/engine/outfit'

let kit: Kit
beforeAll(() => { kit = makeKit() })
const load = Array.from({ length: 11 }, () => ({ color: '#fff', geo: 'ball' as const }))

describe('nhân vật Mây', () => {
  it('cả 53 món và ba dáng đều vẽ đủ khối, không món nào rơi mất', () => {
    const doll = makeDoll(), pile = new Pile(kit, new T.Scene(), DOLL_CAPS), ids = (slot: string) => FASHION.filter((f) => f.slot === slot).map((f) => f.id), wear: Outfit[] = LOOKS.map((l) => l.outfit)
    const bodies: Partial<Outfit>[] = [...ids('dress').map((dress) => ({ dress })), ...ids('top').flatMap((top) => ids('bottom').map((bottom) => ({ top, bottom })))]
    // Mọi cách ghép tóc, thân và cài đầu; giày, túi, trang sức luân phiên.
    let n = 0; const turn = (slot: string) => { const l = ids(slot); return l[n % l.length] }
    for (const hair of ids('hair')) for (const body of bodies) for (const head of [undefined, ...ids('head')]) { n++; wear.push({ hair, ...body, ...(head && { head }), shoes: turn('shoes'), bag: turn('bag'), jewel: turn('jewel') } as Outfit) }
    for (const o of wear) {
      doll.dress(o, null); pile.dropped = 0; pile.begin()
      doll.draw(pile, null, 100, 0, false, { ...REST, basket: { load, color: '#f00', mark: 3 } })
      expect(pile.dropped, JSON.stringify(o)).toBe(0)
    }
  })
  it('đi thẳng thì bàn chân chạm đất đứng yên, không trượt', () => {
    const doll = makeDoll(), pile = new Pile(kit, new T.Scene(), DOLL_CAPS), move = { ...REST, go: 1 }, k = doll.root.scale.x * 0.37; let worst = 0, planted = 0
    doll.dress(DEFAULT_OUTFIT, null); doll.root.scale.setScalar(k)
    let before = doll.feet()
    for (let i = 0; i < 400; i++) {
      const z = i * 0.02; doll.root.position.z = z; move.dist = z; pile.begin(); doll.draw(pile, null, 1000 + i * 5, 0, false, move)
      const now = doll.feet()
      now.forEach((f, n) => { if (i > 2 && f.y < 14 * k + 1e-6 && before[n].y < 14 * k + 1e-6) { planted++; worst = Math.max(worst, Math.hypot(f.x - before[n].x, f.z - before[n].z)) } })
      before = now
    }
    expect(planted).toBeGreaterThan(200); expect(worst).toBeLessThan(0.002)
  })
  it('rẽ góc vuông khi thân còn đang xoay dần: chân đang bám đất vẫn đứng yên', () => {
    const doll = makeDoll(), pile = new Pile(kit, new T.Scene(), DOLL_CAPS), k = doll.root.scale.x * 0.37, move = { ...REST, go: 1 }, slip: number[] = []; let x = 0, z = 0, yaw = 0
    doll.dress(DEFAULT_OUTFIT, null); doll.root.scale.setScalar(k); let before = doll.feet()
    for (let i = 0; i < 600; i++) {
      const way = [0, Math.PI / 2, 0, -Math.PI / 2][Math.floor(i / 60) % 4]; x += Math.sin(way) * 0.045; z += Math.cos(way) * 0.045; move.dist += 0.045
      yaw += (way - yaw) * (1 - Math.exp(-13 / 60)); doll.root.position.set(x, 0, z); doll.root.rotation.y = yaw
      pile.begin(); doll.draw(pile, null, 1000 + (i * 1000) / 60, 0, false, move)
      const now = doll.feet(); now.forEach((f, n) => { if (i > 2 && f.y < 14 * k + 1e-6 && before[n].y < 14 * k + 1e-6) slip.push(Math.hypot(f.x - before[n].x, f.z - before[n].z)) }); before = now
    }
    slip.sort((a, b) => a - b); expect(slip.length).toBeGreaterThan(300); // Thân đi 0,045 mỗi khung; chỉ lúc với hết tầm chân mới được lết nhẹ.
    expect(slip[Math.floor(slip.length * 0.9)]).toBeLessThan(0.001); expect(slip[Math.floor(slip.length * 0.95)]).toBeLessThan(0.01)
  })
})
describe('mã dáng gửi qua mạng', () => {
  it('đi một vòng không đổi', () => { for (const l of LOOKS) expect(readLook(encodeLook(l.outfit))).toEqual(l.outfit) })
  it('mã lạ, máy cũ không gửi mã hay thiếu tóc đều về dáng mặc định', () => {
    for (const v of [undefined, null, 7, {}, '', 'x'.repeat(500), 'zzz.<script>', 'd-may']) expect(readLook(v)).toEqual(LOOKS[0].outfit)
    expect(cleanLook('h-dai.h-bob.d-may.t-dau.lạ.s-bup')).toBe('h-dai.d-may.s-bup')
  })
})
