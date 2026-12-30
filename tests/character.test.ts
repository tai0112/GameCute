import { expect, test, vi } from 'vitest'
import { createWorld, type Show } from '../src/art/world'
import { decorPlan } from '../src/engine/decor'
import { newSave, parseSave } from '../src/engine/save'
import { deg } from '../src/engine/orbit'

// Exercise the real scene graph, orbit, projection and hit tests without a GPU.
vi.mock('../src/art/gl', async () => {
  const { makeKit } = await import('../src/art/three')
  return { gl: () => ({ kit: makeKit(), pace: { level: 0 }, renderer: { render() {} } }) }
})

test('đổi tên, xuất nhập và mở bản lưu chưa có tên', () => {
  const save = newSave()
  expect(parseSave({ ...save, princess: undefined }).princess).toBe('Mây')
  expect(parseSave({ ...save, princess: '  ' }).princess).toBe('Mây')
  expect(parseSave(JSON.parse(JSON.stringify({ ...save, princess: '  Bông   Nhỏ ' }))).princess).toBe('Bông Nhỏ')
})

function room() {
  const w = createWorld()
  const show: Show = { plan: decorPlan(null, 'dau'), items: [], epoch: 'test', mode: 'phong', held: null, hint: null, wait: [], set: null, outfit: newSave().outfit, pose: 1, light: false, bare: false, calm: false, still: false, bagAt: () => ({ x: 0, y: 0 }) }
  w.resize(390, 844)
  w.show(show)
  w.draw(40)
  return { w, show }
}

test('xoay phòng trọn vòng giữ nguyên kích thước, kéo ngang không trôi dọc', () => {
  const { w } = room()
  const pitch = w.orbit.now.pitch
  for (let i = 1; i <= 36; i++) {
    w.turn(37, 3, 16)
    w.draw(40 + i * 16)
    for (const item of [...w.hall.props, ...w.hall.walls]) expect(item.joint.scale.toArray()).toEqual([1, 1, 1])
  }
  expect(w.orbit.now.pitch).toBeCloseTo(pitch)
  w.turn(0, 1000)
  expect(w.orbit.now.pitch).toBeLessThanOrEqual(deg(38))
  w.dispose()
})

test('góc chải lông nhận cả vai và cuối lưng, thả bánh nhanh vẫn ăn được', () => {
  const { w, show } = room()
  w.show({ ...show, mode: 'meo' })
  w.tool('luoc')
  w.orbit.snap()
  w.draw(80)
  for (const s of [0, 0.5, 1]) {
    const at = w.catPoint('lung', s)
    expect(w.feel(at.x, at.y)).toBe('lung')
    expect(w.cat.touching?.s).toBeCloseTo(s, 0)
  }
  w.unfeel()
  w.tool('banh')
  w.orbit.snap()
  w.draw(120)
  const [x, y, z] = w.cat.mouth()
  const at = w.orbit.project([x, w.bottom + y, z])
  w.lure(at.x, at.y)
  w.unlure(true)
  expect(w.cat.treat).toBeNull()
  w.lure(at.x, at.y)
  w.unlure()
  for (let i = 0; i < 60; i++) w.cat.tick(1 / 60)
  expect(w.cat.mode).toBe('an')
  expect(w.cat.y).toBeCloseTo(w.cat.world.spots.ghe.y)
  w.dispose()
})

test('Mochi chạy tới thảm không làm thay đổi nội thất hay máy quay', () => {
  const { w } = room()
  const view = { ...w.orbit.now }
  const state = () => w.hall.props.map(p => [p.joint.visible, p.k])
  const furniture = state()
  w.callCat()
  for (let i = 1; i <= 150; i++) {
    w.draw(40 + 40 * i)
    expect(state()).toEqual(furniture)
  }
  expect(w.orbit.now).toEqual(view)
  expect(w.cat.mode).toBe('ngoi')
  expect(w.cat.x).toBeCloseTo(w.cat.world.spots.tham.x, 1)
  const head = w.catPoint('tran')
  expect(w.pick(head.x, head.y)?.t).toBe('meo')
  w.dispose()
})

test('chăm Mochi có vùng chỉ dẫn chạm được và ra khỏi góc chăm sóc về đúng phòng', () => {
  const { w, show } = room()
  const before = { ...w.orbit.now }
  w.show({ ...show, mode: 'meo' })
  let t = 40
  for (const [tool, zone] of [['tay','tran'], ['luoc','lung'], ['khan','ma-trai']] as const) {
    w.tool(tool)
    for (let i = 0; i < 35; i++) w.draw(t += 40)
    const at = w.catPoint(zone, 0.55)
    expect(at.x).toBeGreaterThan(0)
    expect(at.x).toBeLessThan(w.orbit.W)
    expect(at.y).toBeLessThan(w.orbit.H - 160)
    expect(w.feel(at.x, at.y)).toBeTruthy()
    w.unfeel()
  }
  w.show(show)
  w.draw(t + 40)
  expect(w.orbit.now.yaw).toBeCloseTo(before.yaw)
  expect(w.orbit.now.span).toBeCloseTo(before.span)
  expect(w.cat.grooming).toBe(false)
  w.dispose()
})
