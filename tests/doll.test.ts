import * as T from 'three'
import { beforeAll, describe, expect, it } from 'vitest'
import { cleanLook, encodeLook, readLook } from '../shared/look'
import { DOLL_CAPS, makeDoll, REST } from '../src/art/doll'
import { makeKit, Pile, type Kit } from '../src/art/three'
import { FASHION, LOOKS } from '../src/data/fashion'
import { DEFAULT_OUTFIT, toggleWear, type Outfit } from '../src/engine/outfit'

let kit: Kit
beforeAll(() => { kit = makeKit() })
const load = Array.from({ length: 11 }, () => ({ color: '#fff', geo: 'ball' as const }))

describe('nhân vật Mây', () => {
  it('cả 53 món và ba dáng đều vẽ đủ khối, không món nào rơi mất', () => {
    const doll = makeDoll(), pile = new Pile(kit, new T.Scene(), DOLL_CAPS), wear: Outfit[] = [...LOOKS.map((l) => l.outfit), ...FASHION.map((f) => { const o = toggleWear(DEFAULT_OUTFIT, f.id); return o[f.slot] ? o : toggleWear(o, f.id) })]
    // Bộ nhiều chi tiết nhất cùng lúc.
    wear.push({ hair: 'h-sao', dress: 'd-tapde', shoes: 's-bot', head: 'a-hoa', bag: 'g-cheo', jewel: 'j-ngoc' }, { hair: 'h-bim', dress: 'd-bacha', shoes: 's-tho', head: 'a-munho', bag: 'g-dau', jewel: 'j-xanh' })
    for (const o of wear) {
      doll.dress(o, null); pile.dropped = 0; pile.begin()
      doll.draw(pile, null, 100, 0, false, { ...REST, basket: { load, color: '#f00', mark: 3 } }); pile.end()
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
})
describe('mã dáng gửi qua mạng', () => {
  it('đi một vòng không đổi', () => { for (const l of LOOKS) expect(readLook(encodeLook(l.outfit))).toEqual(l.outfit) })
  it('mã lạ, máy cũ không gửi mã hay thiếu tóc đều về dáng mặc định', () => {
    for (const v of [undefined, null, 7, {}, '', 'x'.repeat(500), 'zzz.<script>', 'd-may']) expect(readLook(v)).toEqual(LOOKS[0].outfit)
    expect(cleanLook('h-dai.h-bob.d-may.t-dau.lạ.s-bup')).toBe('h-dai.d-may.s-bup')
  })
})
