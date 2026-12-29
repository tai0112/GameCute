import { faceZone } from '../src/engine/cat'
import { expect, test } from 'vitest'
import { Cat, FEEL, type Touch, type World, type Zone } from '../src/engine/cat'

const world = (): World => ({ spots: { ghe: { x: -4, z: 6, y: 0.5, lie: true }, tham: { x: 1, z: 4, y: 0, lie: false }, o: { x: 4.5, z: 1.5, y: 0.1, lie: true } }, hub: { x: 0, z: 4.5 }, bounds: { x0: -6, x1: 5, z0: 1.2, z1: 8 }, posts: [{ x: -4.6, z: 3.2, r: 0.9 }, { x: 4.6, z: 4.6, r: 1.1 }] })
const make = () => { const c = new Cat(world()); c.put({ x: 0, z: 4, y: 0, lie: false }); return c }
/** Vuốt qua lại trên một đoạn 0,5 đơn vị với tốc độ đều. */
function rub(c: Cat, zone: Zone, secs: number, hz: number, speed = 1.6, brush = false) {
  const side = zone === 'ma-phai' ? -1 : 1
  for (let i = 1; i <= Math.round(secs * hz); i++) { const u = Math.abs((((i / hz) * speed) % 1) - 0.5); c.feel({ zone, p: [side * 0.35, u, 0.3], s: u * 2, brush }); c.tick(1 / hz) }
}
const count = (c: Cat, e: string) => c.events.filter((x) => x === e).length

test('cùng đường vuốt ở 30, 60, 120 Hz cho phản ứng như nhau', () => {
  const r = [30, 60, 120].map((hz) => { const c = make(); rub(c, 'ma-trai', 2.4, hz); return c })
  for (const c of r) { expect(c.stroke).toBeCloseTo(r[2].stroke, 1); expect(c.pose.roll).toBeCloseTo(r[2].pose.roll, 1); expect(c.pose.lid).toBeCloseTo(r[2].pose.lid, 1); expect(count(c, 'tim')).toBe(count(r[2], 'tim')) }
  expect(count(r[0], 'tim')).toBe(1)
})
test('báo điểm chạm dày hơn trong cùng một khung không làm tăng mức yêu thích', () => {
  const a = make(), b = make()
  for (let i = 1; i <= 90; i++) { const t: Touch = { zone: 'tran', p: [0, Math.abs(((i / 60) * 1.6) % 1 - 0.5), 0], s: 0, brush: false }; a.feel(t); for (let k = 0; k < 8; k++) b.feel(t); a.tick(1 / 60); b.tick(1 / 60) }
  expect(a.stroke).toBe(b.stroke); expect(a.events).toEqual(b.events)
})
test('má trái và má phải nghiêng hai bên khác nhau; cằm ngẩng, trán không ngẩng bằng', () => {
  const pose = (z: Zone) => { const c = make(); rub(c, z, 1.6, 60); return { ...c.pose } }
  const l = pose('ma-trai'), r = pose('ma-phai'), chin = pose('cam'), top = pose('tran'), back = pose('lung')
  expect(l.roll).toBeLessThan(-0.2); expect(r.roll).toBeGreaterThan(0.2); expect(l.yaw).toBeGreaterThan(0.1); expect(r.yaw).toBeLessThan(-0.1)
  expect(chin.pitch).toBeLessThan(-0.35); expect(chin.pitch).toBeLessThan(top.pitch - 0.1); expect(top.lid).toBeGreaterThan(0.75)
  expect(back.arch).toBeGreaterThan(0.6); expect(l.arch).toBeLessThan(0.05); expect(back.wag).toBeGreaterThan(l.wag)
})
test('chạm nhanh chỉ giật tai và nhìn; dụi bắt đầu trong khoảng 0,4 đến 0,8 giây', () => {
  const c = make(); c.feel({ zone: 'ma-trai', p: [0.3, 0, 0.3], s: 0, brush: false }); c.tick(0.05); expect(Math.abs(c.pose.earL)).toBeGreaterThan(0.02); c.feel(null)
  for (let i = 0; i < 60; i++) c.tick(1 / 60)
  expect(c.stroke).toBe(0); expect(c.events).toEqual([]); expect(c.mode).not.toBe('mung'); expect(c.y).toBeCloseTo(0)
  const d = make(); let at = 0
  for (let i = 1; i < 120 && !at; i++) { d.feel({ zone: 'ma-trai', p: [0.3, Math.abs(((i / 60) * 1.6) % 1 - 0.5), 0.3], s: 0, brush: false }); d.tick(1 / 60); if (d.stroke > 0.5) at = i / 60 }
  expect(at).toBeGreaterThan(0.25); expect(at).toBeLessThan(0.85)
})
test('giữ yên không sinh tim; buông giữa chừng thì phản ứng giảm dần', () => {
  const c = make(); for (let i = 0; i < 60 * 30; i++) { c.feel({ zone: 'tran', p: [0, 0.3, 0], s: 0, brush: false }); c.tick(1 / 60) }
  expect(count(c, 'tim')).toBe(0); expect(c.stroke).toBe(0)
  const d = make(); rub(d, 'cam', 1, 60); const s = d.stroke, p = d.pose.pitch; d.feel(null); d.tick(0.1); expect(d.stroke).toBeLessThan(s); expect(d.stroke).toBeGreaterThan(0.5); expect(d.pose.pitch).toBeGreaterThan(p - 0.1)
  for (let i = 0; i < 180; i++) d.tick(1 / 60); expect(d.stroke).toBe(0); expect(d.pose.pitch).toBeGreaterThan(-0.12)
})
test('vuốt mãi cũng không có tim vô hạn', () => { const c = make(); rub(c, 'lung', 120, 60); expect(count(c, 'tim')).toBeLessThanOrEqual(FEEL.full + 7); const n = count(c, 'tim'); rub(c, 'lung', 10, 60); expect(count(c, 'tim') - n).toBeLessThanOrEqual(1) })
test('vuốt quá nhanh thì quay đầu đi và không hưởng ứng', () => { const c = make(); rub(c, 'ma-trai', 1.2, 60, 14); expect(c.stroke).toBeLessThan(0.1); expect(c.pose.yaw).toBeLessThan(-0.3); expect(c.events).toEqual([]) })
test('chải làm gọn đúng vùng lông được chải', () => { const c = make(), old = [...c.tidy]; for (let i = 0; i < 90; i++) { c.feel({ zone: 'lung', p: [0, (i % 2) * 0.03, 0], s: 0, brush: true }); c.tick(1 / 60) } expect(c.tidy[0]).toBeGreaterThan(old[0] + 0.2); expect(c.tidy[5]).toBe(old[5]) })
test('lăn bóng: rình, vồ, đẩy bóng; không xuyên đồ đạc hay ra khỏi phòng', () => {
  const c = make(); Object.assign(c.ball, { x: 2, z: 5, vx: 2.5, vz: 0.5 }); const seen = new Set<string>(), w = c.world
  for (let i = 0; i < 60 * 25; i++) { c.tick(1 / 60); seen.add(c.mode); expect(c.x).toBeGreaterThanOrEqual(w.bounds.x0); expect(c.x).toBeLessThanOrEqual(w.bounds.x1); for (const p of w.posts) if (c.mode === 'rinh' || c.mode === 'vo') expect(Math.hypot(c.x - p.x, c.z - p.z)).toBeGreaterThan(p.r - 0.01); if (c.mode === 'ngoi' || c.mode === 'rinh') expect(c.y).toBeLessThan(0.56) }
  expect([...seen]).toEqual(expect.arrayContaining(['rinh', 'vo', 'ngoi'])); expect(count(c, 'day')).toBeGreaterThanOrEqual(2); expect(count(c, 'day')).toBeLessThanOrEqual(8)
})
test('bánh thưởng: thả xa thì không ăn, đưa tới miệng thì ăn đúng một lần', () => {
  const c = make(); c.treat = [5, 1, 8]; for (let i = 0; i < 120; i++) c.tick(1 / 60); expect(c.mode).not.toBe('an'); expect(c.treat).not.toBeNull()
  c.treat = [0, 0.8, 5.6]; for (let i = 0; i < 240 && c.treat; i++) { c.treat = c.mouth(); c.tick(1 / 60) }
  expect(c.treat).toBeNull(); for (let i = 0; i < 240; i++) c.tick(1 / 60); expect(count(c, 'an')).toBe(1)
})
test('trong trận Mochi đứng yên một chỗ, chỉ phản ứng nhẹ', () => { const c = make(); c.still = true; c.ball.vx = 3; for (let i = 0; i < 60 * 60; i++) { if (i % 90 === 0) c.cheer(); c.tick(1 / 60) } expect([c.x, c.z]).toEqual([0, 4]); expect(c.y).toBeCloseTo(0) })
test('vùng mặt: đúng vùng khi mới chạm, tay lệch nhẹ không nhảy vùng, sang hẳn chỗ khác thì đổi', () => {
  expect(faceZone(0, 0.8, 0.5)).toBe('tran'); expect(faceZone(0.6, -0.1, 0.6)).toBe('ma-trai'); expect(faceZone(-0.6, -0.1, 0.6)).toBe('ma-phai'); expect(faceZone(0, -0.6, 0.7)).toBe('cam')
  for (const [x, y] of [[0.45, 0.35], [0.4, -0.45], [0.9, 0.2]]) expect(faceZone(x, y, 0.6, 'ma-trai')).toBe('ma-trai')
  expect(faceZone(0, 0.8, 0.5, 'ma-trai')).toBe('tran'); expect(faceZone(-0.6, -0.1, 0.6, 'ma-trai')).toBe('ma-phai')
})

test('nút Đưa bánh cho ăn một lần và chặn bấm trùng', () => {
  const c = make()
  expect(c.offerTreat()).toBe(true)
  expect(c.offerTreat()).toBe(false)
  for (let i = 0; i < 180; i++) c.tick(1 / 60)
  expect(c.treat).toBeNull()
  expect(count(c, 'an')).toBe(1)
})

test('khăn làm sạch khi vuốt mặt, giữ khăn yên hoặc vuốt lưng không tăng tiến độ', () => {
  const c = make()
  function wipe(zone: Zone, moving: boolean) {
    for (let i = 0; i < 60; i++) {
      c.feel({ zone, p: [0.3, moving ? (i % 2) * 0.03 : 0, 0.3], s: 0, brush: false, wipe: true })
      c.tick(1 / 60)
    }
    c.feel(null)
  }
  wipe('ma-trai', false)
  wipe('lung', true)
  expect(c.clean).toBe(0)
  wipe('ma-trai', true)
  expect(c.clean).toBeGreaterThan(0.25)
  expect(c.clean).toBeLessThanOrEqual(1)
})
