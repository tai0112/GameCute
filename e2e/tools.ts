import { expect, type Page } from '@playwright/test'

export const ANGLES = [0, 45, 89, 90, 135, 180, 270, 359, 765, -1080]
export interface Point { x: number; y: number }
/** Lỗi trên trang làm hỏng bài thử ngay, kể cả lỗi chỉ in ra bảng điều khiển. */
export function watch(page: Page, errors: string[]) {
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
}
export const canvas = (p: Page) => p.locator('.scene3 canvas')
/** Chạy một hàm trên cảnh 3D của trang, viết dạng chuỗi để dùng được các tên chỉ có trong trang. */
export const inWorld = <T,>(p: Page, code: string) => canvas(p).evaluate((c, code) => new Function('w', `return (${code})`)((c as unknown as { world: unknown }).world) as T, code) as Promise<T>
/** Điểm trên trang ứng với một điểm của khung vẽ. */
export async function at(p: Page, code: string): Promise<Point> {
  const q = await inWorld<Point>(p, code), r = (await canvas(p).boundingBox())!
  return { x: q.x + r.x, y: q.y + r.y }
}
export const spot = (p: Page, i: number) => at(p, `w.locate(${i})`)
export const settle = (p: Page) => expect.poll(() => inWorld<number>(p, 'Math.abs(w.orbit.now.yaw - w.orbit.goal.yaw) + Math.abs(w.orbit.now.span - w.orbit.goal.span) + Math.abs(w.orbit.now.x - w.orbit.goal.x)'), { timeout: 12_000 }).toBeLessThan(0.004)
/** Góc máy đích, làm tròn để so sánh. */
export const where = (p: Page) => inWorld<Record<string, number>>(p, 'Object.fromEntries(Object.entries(w.where()).map(([k, v]) => [k, Math.round(v * 1e4) / 1e4 + 0]))')
export const face = async (p: Page, degrees: number, pitch = 0.3) => { await inWorld(p, `w.aim({ yaw: ${(degrees * Math.PI) / 180}, pitch: ${pitch} }, true)`); await p.waitForTimeout(80) }

export async function mouseDrag(p: Page, a: Point, b: Point, steps = 8) {
  await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.move(a.x + 2, a.y - 24, { steps: 3 }); await p.mouse.move(b.x, b.y, { steps }); await p.mouse.up()
}
/** Ngón tay thật của trình duyệt Chromium. Mỗi bước là vị trí của mọi ngón đang chạm. */
export async function fingers(p: Page) {
  const cdp = await p.context().newCDPSession(p), send = (type: string, l: Point[]) => cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: l.map((q, id) => ({ ...q, id })) })
  return { down: (...l: Point[]) => send('touchStart', l), move: (...l: Point[]) => send('touchMove', l), up: (...l: Point[]) => send('touchEnd', l), cancel: () => send('touchCancel', []) }
}
/** Kéo món từ giỏ lên kệ: chuột trên máy tính, chạm thật trên điện thoại. */
export async function carry(p: Page, from: Point, to: Point, mobile: boolean) {
  if (!mobile) return mouseDrag(p, from, to)
  const f = await fingers(p), lift = 46
  await f.down(from)
  for (let i = 1; i <= 10; i++) await f.move({ x: from.x + ((to.x - from.x) * Math.max(0, i - 3)) / 7, y: from.y + ((to.y + lift - from.y) * i) / 10 })
  await f.up()
}
/** Mở bảng nút phụ rồi bấm một nút trong đó. */
export async function more(p: Page, name: string) { await p.getByLabel('Thêm', { exact: true }).click(); await p.locator('.morebox').getByText(name, { exact: true }).click() }
/** Lật giỏ tới trang có món này. */
export async function page(p: Page, model: string) {
  const l = p.locator(`.goods3 [data-model="${model}"]`), next = p.getByLabel('Trang sau'), back = p.getByLabel('Trang trước')
  await p.locator('.goods3 :is(button, p)').first().waitFor()
  for (const way of [next, back]) while (!(await l.count()) && (await way.isEnabled())) await way.click()
  return l
}
export const middle = async (p: Page, model: string) => { const l = await page(p, model), b = (await l.boundingBox())!; return { x: b.x + b.width / 2, y: b.y + b.height / 2 } }
/** Bật lưới trợ năng. Lưới được nhớ trên máy, nên đang bật rồi thì thôi. */
export const grid = async (p: Page) => { await expect(p.locator('.layer[data-at=top]').first()).toBeVisible(); if (await p.locator('.flat').isVisible()) return; const b = p.getByRole('button', { name: 'Lưới', exact: true }); if (!(await p.getByRole('button', { name: 'Trợ năng' }).isVisible())) await p.locator('.layer[data-at=top]').getByLabel('Khung nhìn').click(); if (!(await b.isVisible())) await p.getByRole('button', { name: 'Trợ năng' }).click(); await b.click(); await expect(p.locator('.flat')).toBeVisible() }
/** Bản lưu đang có trên máy, đọc cả bản chờ ghi. */
export const saved = <T,>(p: Page) => p.evaluate(async () => {
  const old = localStorage.getItem('bbisummer-princes-pending')
  if (old) return JSON.parse(old)
  const db = await new Promise<IDBDatabase>((ok) => { const r = indexedDB.open('bbisummer-princes'); r.onsuccess = () => ok(r.result) })
  return new Promise((ok) => { const r = db.transaction('save').objectStore('save').get('main'); r.onsuccess = () => { db.close(); ok(r.result) } })
}) as Promise<T>

/** Chọn 2D hoặc 3D ở thanh trên và chờ cảnh mới lên hẳn. */
export async function look(p: Page, v: '2D' | '3D') { await p.locator('.view23').first().getByRole('button', { name: v }).click(); await expect(p.locator(`.layer[data-pic="${v.toLowerCase()}"][data-at=top]`).first()).toBeVisible({ timeout: 20_000 }); await expect(p.locator('.layer:is([data-at=trail], [data-at=next])')).toHaveCount(0) }
/** Đường vào thử tranh 2D: vị trí và món đang đứng, đọc từ chính cảnh đang hiện. */
export const inPlane = <T,>(p: Page, code: string) => p.locator('svg.plane').evaluate((c, code) => new Function('w', `return (${code})`)((c as unknown as { plane: unknown }).plane) as T, code) as Promise<T>
