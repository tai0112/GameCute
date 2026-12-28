import { expect, test, type Page } from '@playwright/test'
import { ANGLES, where, at, canvas, face, fingers, inWorld, middle, saved, settle, spot, watch } from './tools'

const errors: string[] = []
test.beforeEach(async ({ page }) => { errors.length = 0; watch(page, errors); await page.addInitScript(() => localStorage.setItem('bbisummer-huong-dan', '1')) })
test.afterEach(() => expect(errors).toEqual([]))
const mobile = (n: string) => n === 'dien-thoai'
async function studio(p: Page) { await p.goto('/#/studio'); await p.getByText('Tự do', { exact: true }).click(); await p.getByLabel('Cỡ phòng').selectOption('1'); await canvas(p).waitFor(); await p.waitForTimeout(700); await settle(p) }
const cells = (p: Page) => p.locator('.sayline strong').textContent()

test('xoay đủ mọi góc: chạm đúng món đang thấy, không chạm xuyên lưng và thành tủ', async ({ page }) => {
  await studio(page)
  for (const i of [0, 5, 8, 15, 18, 23]) { await page.locator('.goods3 button').first().click(); const q = await spot(page, i); await page.mouse.click(q.x, q.y); await page.waitForTimeout(60) }
  await page.waitForTimeout(500)
  for (const a of ANGLES) {
    await face(page, a, 0.2)
    // Tia từ mắt tới tâm từng món: vật gần nhất chắn tia phải là thứ được chọn.
    const seen = await inWorld<{ cell: number; hit: { t: string; id?: number }; id: number; clear: boolean }[]>(page, `(() => { const out = []; for (let id = 0; id < 9000; id++) { const k = w.peek(id); if (!k) continue; const s = w.spotOf(id), h = w.pick(s.x, s.y); out.push({ id, cell: k.cell, hit: h }) } return out })()`)
    expect(seen).toHaveLength(6)
    const own = seen.filter((s) => s.hit?.t === 'item' && s.hit.id === s.id).length, turn = Math.cos((a * Math.PI) / 180)
    if (turn > 0.99) expect(own, `${a}°`).toBe(6)
    else if (turn > 0.5) expect(own, `${a}°`).toBeGreaterThanOrEqual(4)
    else expect(own, `${a}°`).toBe(0)
    if (turn < -0.5) for (const s of seen) expect(s.hit?.t, `${a}°: món ở ô ${s.cell} nằm sau lưng tủ`).not.toBe('item')
  }
  // Nhìn từ phía sau vẫn có đường về mặt xếp, và chạm lưng tủ không đổi bàn chơi.
  await face(page, 180); const before = await cells(page), q = await spot(page, 8); await page.mouse.click(q.x, q.y)
  expect(await cells(page)).toBe(before)
  await page.getByRole('button', { name: 'Về mặt xếp' }).click(); await settle(page)
  expect(Math.cos(await inWorld<number>(page, 'w.where().yaw'))).toBeGreaterThan(0.99)
})

test('kéo nền để xoay: một ngón chỉ xoay, hai ngón phóng và dời, ngón thứ hai trả món về chỗ', async ({ page }, info) => {
  await studio(page)
  const b = (await canvas(page).boundingBox())!, yaw = () => inWorld<number>(page, 'w.where().yaw'), span = () => inWorld<number>(page, 'w.where().span')
  const sky = { x: b.x + b.width * 0.5, y: b.y + b.height * 0.06 + 40 }, y0 = await yaw(), s0 = await span()
  await page.mouse.move(sky.x, sky.y); await page.mouse.down(); await page.mouse.move(sky.x - 120, sky.y, { steps: 10 }); await page.mouse.up()
  await expect.poll(yaw).not.toBeCloseTo(y0, 1); expect(await span()).toBeCloseTo(s0, 5); expect(await cells(page)).toMatch(/^0\//)
  await page.waitForTimeout(400); await page.getByLabel('Khung nhìn').click(); await page.getByRole('button', { name: /Chính diện|Góc trước/ }).click(); await page.getByLabel('Khung nhìn').click(); await settle(page)
  if (!mobile(info.project.name)) return
  const f = await fingers(page), c = { x: b.x + b.width / 2, y: b.y + b.height / 2 }, y1 = await yaw()
  await f.down({ x: c.x - 40, y: c.y }); await f.down({ x: c.x - 40, y: c.y }, { x: c.x + 40, y: c.y })
  for (let i = 1; i <= 8; i++) await f.move({ x: c.x - 40 - i * 6, y: c.y }, { x: c.x + 40 + i * 6, y: c.y })
  await f.up()
  expect(await span()).toBeLessThan(s0 * 0.7); expect(await yaw()).toBeCloseTo(y1, 1)
  await page.getByLabel('Khung nhìn').click(); await page.getByRole('button', { name: 'Vừa khung' }).click(); await page.getByLabel('Khung nhìn').click(); await settle(page)
  // Đang kéo món từ giỏ thì ngón thứ hai chạm nền: hủy kéo, không đặt món.
  const from = await middle(page, (await page.locator('.goods3 button').first().getAttribute('data-model'))!), to = await spot(page, 8)
  await f.down(from); for (let i = 1; i <= 6; i++) await f.move({ x: from.x + ((to.x - from.x) * i) / 6, y: from.y + ((to.y + 40 - from.y) * i) / 6 })
  await expect.poll(() => inWorld(page, 'w.stats().things')).toBe(1)
  await f.down({ x: to.x, y: to.y + 40 }, { x: c.x, y: b.y + 60 }); await f.up()
  await expect.poll(() => inWorld(page, 'w.stats().things')).toBe(0); expect(await cells(page)).toMatch(/^0\//)
  // Hệ thống hủy chạm giữa chừng cũng vậy.
  await f.down(from); for (let i = 1; i <= 6; i++) await f.move({ x: from.x + ((to.x - from.x) * i) / 6, y: from.y + ((to.y + 40 - from.y) * i) / 6 })
  await f.cancel(); await expect.poll(() => inWorld(page, 'w.stats().things')).toBe(0); expect(await cells(page)).toMatch(/^0\//)
})

test('chạm Mochi, vuốt từng vùng, chơi bóng, rồi về đúng khoang và góc cũ', async ({ page }) => {
  await studio(page)
  await inWorld(page, 'w.aim({ yaw: 0.35, pitch: 0.3 }, true)'); await page.waitForTimeout(100)
  const view = await where(page)
  await page.getByLabel('Tới chỗ Mochi').click(); await expect(page.getByLabel('Chơi với Mochi')).toBeVisible(); await settle(page)
  const rolls: Record<string, number> = {}, unit = await inWorld<number>(page, 'w.orbit.H / w.orbit.now.span')
  for (const [zone, dx, dy] of [['tran', 0.2, 0.06], ['ma-trai', 0.13, 0.08], ['ma-phai', 0.13, 0.08], ['cam', 0.18, 0.04]] as const) {
    // Biên độ tính theo cỡ đầu mèo trên màn hình, để máy nào cũng là một cái vuốt như nhau.
    const p = await at(page, `w.catPoint("${zone}")`), got = new Set<string>()
    await page.mouse.move(p.x, p.y); await page.mouse.down()
    for (let i = 0; i < 70; i++) { await page.mouse.move(p.x + Math.sin(i / 5) * dx * unit, p.y + Math.sin(i / 5 + 0.6) * dy * unit); await page.waitForTimeout(12); if (i > 20) got.add((await inWorld<string | null>(page, 'w.cat.touching?.zone ?? null')) ?? 'trượt') }
    expect([...got], zone).toEqual([zone])
    expect(await inWorld<number>(page, 'w.cat.stroke'), zone).toBeGreaterThan(0.2)
    rolls[zone] = await inWorld<number>(page, 'w.cat.pose.roll')
    await page.mouse.up(); await page.waitForTimeout(900)
  }
  expect(Math.sign(rolls['ma-trai'])).toBe(-Math.sign(rolls['ma-phai']))
  const ball = await at(page, 'w.project([w.cat.ball.x, w.cat.ball.y + w.bottom, w.cat.ball.z])'), box = (await canvas(page).boundingBox())!
  if (ball.x > box.x + 10 && ball.x < box.x + box.width - 10 && ball.y < box.y + box.height - 10) {
    const old = await inWorld<number>(page, 'w.cat.ball.x'); await page.mouse.move(ball.x, ball.y); await page.mouse.down(); await page.mouse.move(ball.x - 70, ball.y - 6, { steps: 8 }); await page.mouse.up()
    expect(await inWorld<number>(page, 'w.cat.ball.x')).not.toBeCloseTo(old, 2)
  }
  await page.getByRole('button', { name: 'Xong' }).click(); await settle(page)
  expect(await where(page)).toEqual(view)
})

test('phòng chính: xoay 360°, vào từng nơi bằng nhãn, mất WebGL vẫn có phòng phẳng', async ({ page }) => {
  await page.goto('/#/'); await canvas(page).waitFor(); await page.waitForTimeout(500)
  for (let k = 0; k < 8; k++) await page.getByLabel('Xoay phải').click()
  await settle(page)
  expect(await inWorld<number>(page, 'w.where().yaw')).toBeCloseTo(0.62 + Math.PI * 2, 1)
  for (const [name, where] of [['Xếp theo mẫu', 'man'], ['Tự trang trí', 'trang-tri'], ['Thay đồ', 'tu-do'], ['Album', 'album']]) {
    await page.goto('/#/'); await page.getByRole('button', { name, exact: true }).click(); await expect(page).toHaveURL(new RegExp(`#/${where}$`))
  }
  await page.goto('/#/'); await canvas(page).waitFor()
  await canvas(page).evaluate((c) => { (c as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!.loseContext() })
  await expect(page.locator('svg.room')).toBeVisible({ timeout: 6000 })
})

test('ảnh 3D cất vào album, mở lại đúng góc và tư thế, xuất rồi nhập vẫn còn ảnh gốc', async ({ page }) => {
  await page.goto('/#/tu-do'); await canvas(page).waitFor(); await page.waitForTimeout(500)
  await page.locator('[data-look="tho"]').click(); await face(page, 150, 0.12)
  const view = await inWorld<{ yaw: number; span: number }>(page, 'w.where()')
  await page.getByLabel('Chụp ảnh').click(); await page.getByRole('button', { name: 'Cất vào album' }).click()
  await page.goto('/#/album'); await page.reload()
  const open = async () => { await page.goto('/#/'); await page.goto('/#/album'); await page.locator('.cards button').first().click(); await expect.poll(() => page.locator('dialog img.photo3').evaluate((i) => (i as HTMLImageElement).naturalWidth)).toBeGreaterThan(800) }
  await open()
  await page.getByRole('button', { name: 'Xem lại trong 3D' }).click(); await canvas(page).waitFor(); await page.waitForTimeout(300)
  const again = await inWorld<{ yaw: number; span: number }>(page, 'w.where()')
  expect(again.yaw).toBeCloseTo(view.yaw, 3); expect(again.span).toBeCloseTo(view.span, 3)
  await page.getByRole('button', { name: 'Đóng' }).click()
  await page.goto('/#/'); await page.getByRole('button', { name: 'Cài đặt' }).click()
  const file = page.waitForEvent('download'); await page.getByRole('button', { name: 'Xuất bản lưu' }).click(); const path = await (await file).path()
  await page.getByRole('button', { name: 'Chơi lại từ đầu' }).click(); await page.getByRole('button', { name: 'Xóa hết' }).click()
  expect((await saved<{ album: unknown[] }>(page)).album).toHaveLength(0)
  await page.setInputFiles('input[type=file]', path); await page.getByRole('button', { name: 'Thay bằng bản lưu' }).click(); await expect(page.getByText('Đã nhập bản lưu.')).toBeVisible()
  await open()
})

test('đổi cảnh 10 lần không tăng khung vẽ, hình khối hay ảnh trong bộ nhớ', async ({ page }) => {
  const tour = async () => { for (const r of ['', 'studio', 'tu-do', 'trang-tri', 'man/1']) { await page.goto('/#/' + r); await canvas(page).waitFor(); await page.waitForTimeout(250) } return inWorld<{ geometries: number; textures: number }>(page, 'w.stats()') }
  await tour(); const a = await tour(); let b = a
  for (let k = 0; k < 3; k++) b = await tour()
  expect(await page.locator('canvas').count()).toBe(1)
  expect(b.geometries).toBeLessThanOrEqual(a.geometries); expect(b.textures).toBeLessThanOrEqual(a.textures)
})
