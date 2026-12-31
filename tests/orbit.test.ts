import { describe, expect, test } from 'vitest'
import { along, deg, hitBox, nearest, Orbit, type V3 } from '../src/engine/orbit'
import { Frame, levelPlan, looseX, looseY, studioPlan, svgX, svgY, TIER } from '../src/engine/plan'
import { LEVELS } from '../src/data/levels'
import { surface } from '../src/engine/shelf'

const ANGLES = [0, 45, 89, 90, 135, 180, 270, 359, 360 + 45, 720, 720 + 89, -45]
function camera(yaw: number, f: Frame, pitch = 0.17) { const o = new Orbit(); o.W = 800; o.H = 700; Object.assign(o.goal, { yaw: deg(yaw), pitch, x: 0, y: f.top / 2, z: 0, span: 12 }); o.snap(); return o }

describe('máy quay', () => {
  test('đi từ 359° sang 0° theo đường ngắn, kể cả sau nhiều vòng', () => {
    expect(nearest(deg(359), 0)).toBeCloseTo(deg(360)); expect(nearest(deg(1), deg(359))).toBeCloseTo(deg(-1)); expect(nearest(deg(721), deg(0))).toBeCloseTo(deg(720)); expect(nearest(deg(-700), deg(10))).toBeCloseTo(deg(-710))
  })
  test('xoay liên tục hai vòng không nhảy, góc dọc bị chặn', () => {
    const o = new Orbit(); let old = o.now.yaw
    for (let i = 0; i < 2700; i++) { o.turn(-1, 0.6); o.step(16, false); expect(Math.abs(o.now.yaw - old)).toBeLessThan(0.02); old = o.now.yaw }
    expect(o.now.yaw).toBeGreaterThan(deg(720)); expect(o.now.pitch).toBeLessThanOrEqual(o.high + 1e-9)
  })
  test.each([30, 60, 120])('bám tay, dừng trong 3° sau khi vuốt ở %i Hz', (hz) => {
    const o = new Orbit(), dt = 1000 / hz, steps = hz / 5
    for (let i = 0; i < steps; i++) { o.turn(-100 / steps, 0, dt); o.step(dt, false) }
    const release = o.now.yaw
    expect(release).toBeCloseTo(0.4875, 6)
    o.let(true)
    for (let i = 0; i < hz; i++) o.step(dt, false)
    expect(o.now.yaw - release).toBeGreaterThan(deg(2.5))
    expect(o.now.yaw - release).toBeLessThanOrEqual(deg(3))
    expect(o.step(dt, false)).toBe(false)
  })
  test('dừng khi chạm lại, kéo chậm, hủy hoặc giảm chuyển động', () => {
    const o = new Orbit()
    o.turn(-50, 0); o.let(true); o.step(16, false); o.let(false)
    const stop = o.now.yaw
    o.step(300, false); expect(o.now.yaw).toBe(stop)
    o.turn(1, 0, 50); o.let(true); expect(o.step(16, false)).toBe(false)
    o.turn(30, 0); o.let(true); const held = o.now.yaw
    expect(o.step(16, true)).toBe(false); expect(o.now.yaw).toBe(held)
  })
  test('trớn dọc vẫn vẽ và trớn chéo không vượt giới hạn', () => {
    const o = new Orbit()
    o.turn(0, 12); o.let(true); expect(o.step(16, false)).toBe(true)
    o.let(false); o.turn(30, 30)
    const { yaw, pitch } = o.now
    o.let(true); o.step(1000, false)
    expect(Math.hypot(o.now.yaw - yaw, o.now.pitch - pitch)).toBeLessThanOrEqual(deg(3))
  })
  test('bước nhảy thời gian không đổi kết quả; phóng giữ điểm dưới ngón tay', () => {
    const run = (hz: number) => { const o = new Orbit(); o.fly({ yaw: 2, x: 3, span: 5 }); for (let i = 0; i < hz * 0.3; i++) o.step(1000 / hz, false); return o.now }
    expect(run(30).yaw).toBeCloseTo(run(120).yaw, 5); expect(run(60).span).toBeCloseTo(run(120).span, 5)
    const o = camera(130, new Frame(studioPlan(1, 12)), 0.7), at = (() => { const r = o.ray(600, 200); return along(r.o, r.d, 55) })(), a = o.project(at)
    o.zoomAt(1.8, 600, 200); o.snap(); const b = o.project(at); expect(b.x).toBeCloseTo(a.x, 4); expect(b.y).toBeCloseTo(a.y, 4)
  })
  test('tia nhìn và phép chiếu ngược nhau ở mọi góc', () => {
    for (const d of ANGLES) { const o = camera(d, new Frame(studioPlan(1, 12)), 0.5), r = o.ray(123, 456), q = o.project(along(r.o, r.d, 20)); expect(q.x).toBeCloseTo(123, 5); expect(q.y).toBeCloseTo(456, 5) }
  })
})
describe('chọn ô theo tia nhìn', () => {
  const f = new Frame(studioPlan(106, 144)), bottom = -1.66
  test('hộp: tia song song với mặt không chia cho 0', () => {
    expect(hitBox([0, 0, 5], [0, 0, -1], [-1, -1, -1], [1, 1, 1])).toBe(4); expect(hitBox([2, 0, 5], [0, 0, -1], [-1, -1, -1], [1, 1, 1])).toBeNull()
  })
  test.each(ANGLES)('góc %i°: điểm nhìn thấy trong lòng tủ trả đúng ô, lưng và hông không chọn xuyên', (yaw) => {
    const o = camera(yaw, f), front = Math.cos(deg(yaw)) > 0.05
    let seen = 0
    f.slots.forEach((s, i) => {
      const p: V3 = [s.x, s.y + 0.02, 0.3], q = o.project(p), r = o.ray(q.x, q.y), hit = f.solid(r.o, r.d, bottom)!
      const reach = o.reach - q.depth
      if (hit.inside && hit.t > reach - 0.08) { seen++; expect(f.cellAt(p[0], p[1], 0.12)).toBe(i) }
      if (!front) expect(hit.inside && Math.abs(hit.t - reach) < 0.05, `ô ${i}`).toBe(false)
      const drop = f.through(r.o, r.d, 0, bottom)
      if (!front) expect(drop).toBeNull(); else if (drop) { expect(Number.isFinite(drop[0])).toBe(true) }
    })
    if (Math.abs(Math.sin(deg(yaw))) < 0.1 && front) expect(seen).toBe(144)
    if (Math.round(yaw / 45) % 8 === 1) expect(seen).toBeGreaterThan(60)
  })
  test('20 màn cũ: mỗi tầng giữ đúng số ô riêng', () => {
    for (const l of LEVELS) { const f = new Frame(levelPlan(l)); expect(f.slots).toHaveLength(l.solution.flat().length); f.slots.forEach((s, i) => expect(f.cellAt(s.x, s.y + 0.5)).toBe(i)) }
  })
  test('tọa độ góc trang trí đổi qua lại không lệch', () => {
    for (const rows of [1, 2, 3]) { expect(looseY(surface(rows - 1), rows)).toBeCloseTo(0); expect(looseY(surface(0), rows)).toBeCloseTo((rows - 1) * TIER) }
    expect(svgX(looseX(77))).toBeCloseTo(77); expect(svgY(looseY(133, 3), 3)).toBeCloseTo(133)
  })
})
